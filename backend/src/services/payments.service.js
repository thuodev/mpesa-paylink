import { HttpError } from "../middleware/error.js";
import * as Payment from "../models/payment.model.js";
import * as linksService from "./links.service.js";
import { initiateStkPush, queryStkStatus } from "./mpesa.service.js";
import * as Link from "../models/link.model.js";
import { maskPhone } from "../utils/phone.js";

import { issueReceipt, emailReceipt } from "./receipt.service.js";

// An STK prompt stays open on the phone for about a minute
const PENDING_WINDOW_SECONDS = 90;

const BLOCKED_MESSAGES = {
  paid: "This payment link has already been paid",
  cancelled: "This payment link has been cancelled",
  expired: "This payment link has expired",
};

export const startPayment = async (slug, phone) => {
  const link = await linksService.getLinkBySlug(slug);

  if (link.status !== "active") {
    throw new HttpError(
      409,
      BLOCKED_MESSAGES[link.status] ?? "This payment link is not available",
    );
  }

  if (await Payment.findRecentPendingByLink(link.id, PENDING_WINDOW_SECONDS)) {
    throw new HttpError(
      409,
      "A payment prompt was just sent. Check your phone, or wait a minute and try again.",
    );
  }

  // Save first, so every prompt we send has a database record
  const payment = await Payment.createPending({
    linkId: link.id,
    phone,
    amount: link.amount,
  });

  try {
    const ids = await initiateStkPush({
      phone,
      amount: link.amount,
      reference: link.slug,
      description: "Payment",
    });
    const updated = await Payment.attachRequestIds(payment.id, ids);
    return Payment.toPublic(updated);
  } catch (err) {
    // No prompt was sent, so no callback will arrive: close the record ourselves
    await Payment.markStartFailed(payment.id, err.message);
    throw err;
  }
};

const CANCELLED_BY_USER = 1032;
// Safaricom's interim answer: the payment is in progress, not finished or failed
const STILL_PROCESSING = 4999;

const statusFromResultCode = (code) =>
  code === 0 ? "success" : code === CANCELLED_BY_USER ? "cancelled" : "failed";

const metaValue = (items = [], name) =>
  items.find((item) => item.Name === name)?.Value;

// Safaricom sends dates as 20261213100000 (YYYYMMDDHHmmss, Nairobi time)
const parseMpesaDate = (value) => {
  const m = String(value ?? "").match(
    /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/,
  );
  return m
    ? new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}+03:00`)
    : new Date();
};

export const handleCallback = async (payload) => {
  const cb = payload?.Body?.stkCallback;
  if (!cb?.CheckoutRequestID) {
    console.warn("Callback ignored: malformed body");
    return;
  }

  const payment = await Payment.findByCheckoutRequestId(cb.CheckoutRequestID);
  if (!payment) {
    console.warn(
      "Callback ignored: unknown CheckoutRequestID",
      cb.CheckoutRequestID,
    );
    return;
  }

  const resultCode = Number(cb.ResultCode);

  if (resultCode === STILL_PROCESSING) {
    console.warn(
      "Callback says still processing, waiting for the final result:",
      cb.CheckoutRequestID,
    );
    return;
  }

  const items = cb.CallbackMetadata?.Item;

  const status = statusFromResultCode(resultCode);
  // A receipt or email failure must never undo or block a payment that already went through
  const markPaid = async (payment) => {
    await Link.updateStatus(payment.link_id, "paid");

    try {
      await issueReceipt(payment.id);
    } catch (err) {
      console.error("Receipt creation failed:", err);
      return;
    }

    // Sent in the background: Safaricom's callback and the pay page must not wait for SMTP
    emailReceipt(payment.id).catch((err) =>
      console.error("Receipt email failed:", err.message),
    );
  };

  let receipt;
  let paidAt;

  if (status === "success") {
    const paidAmount = Number(metaValue(items, "Amount"));
    receipt = metaValue(items, "MpesaReceiptNumber");

    // Safaricom says paid but the details don't match what we asked for: don't guess, flag it
    if (paidAmount !== payment.amount || !receipt) {
      console.error("CALLBACK NEEDS MANUAL REVIEW", {
        paymentId: payment.id,
        expectedAmount: payment.amount,
        paidAmount,
        receipt,
      });
      return;
    }
    paidAt = parseMpesaDate(metaValue(items, "TransactionDate"));
  }

  // Only updates a payment that is still pending, so a repeated callback changes nothing
  const updated = await Payment.completeFromCallback(cb.CheckoutRequestID, {
    status,
    resultCode,
    resultDesc: cb.ResultDesc,
    mpesaReceiptNumber: receipt,
    paidAt,
    rawCallback: payload,
  });
  if (!updated) return;

  if (status === "success") await markPaid(payment);

  return updated;
};

// A prompt expires after about a minute. If we still have no callback after that,
// ask Safaricom directly, but not more than once per 20 seconds per payment.
const RECONCILE_AFTER_SECONDS = 60;
const RECONCILE_EVERY_MS = 20000;
const lastQueried = new Map(); // paymentId -> timestamp of the last query

// Runs in the background so the status endpoint never waits on Safaricom
const settleFromQuery = async (payment) => {
  const result = await queryStkStatus(payment.checkout_request_id);
  if (!result) return; // still undecided, or the lookup failed: a later poll tries again

  if (result.resultCode === STILL_PROCESSING) return; // not final: ask again on a later poll

  const status = statusFromResultCode(result.resultCode);

  // Same "only if still pending" guard as the callback, so the two can never double-apply
  const updated = await Payment.completeFromCallback(
    payment.checkout_request_id,
    {
      status,
      resultCode: result.resultCode,
      resultDesc: result.resultDesc,
      mpesaReceiptNumber: null, // the query API does not return the M-Pesa code
      paidAt: status === "success" ? new Date() : null,
      rawCallback: null,
    },
  );
  if (!updated) return; // the real callback got there first

  if (status === "success") await markPaid(payment);
};

// A prompt expires after about a minute. If we still have no callback after that,
// start a background lookup, at most once per 20 seconds per payment.
const reconcilePending = (payment) => {
  const ageSeconds =
    (Date.now() - new Date(payment.created_at).getTime()) / 1000;
  if (ageSeconds < RECONCILE_AFTER_SECONDS || !payment.checkout_request_id)
    return;

  if (Date.now() - (lastQueried.get(payment.id) ?? 0) < RECONCILE_EVERY_MS)
    return;
  lastQueried.set(payment.id, Date.now());

  settleFromQuery(payment).catch((err) =>
    console.error("Reconcile failed:", err.message),
  );
};

// The pay page polls this after starting a payment
export const getPaymentStatus = async (slug) => {
  const link = await linksService.getLinkBySlug(slug);
  const payment = await Payment.findLatestByLink(link.id);

  if (payment?.status === "pending") reconcilePending(payment); // not awaited, on purpose

  // issueReceipt is safe to repeat: it returns the existing receipt, or creates a missing one
  let receiptUrl = null;
  if (payment?.status === "success") {
    const receipt = await issueReceipt(payment.id);
    receiptUrl = `/api/receipts/${payment.id}?token=${receipt.download_token}`;
  }

  return {
    linkStatus: payment?.status === "success" ? "paid" : link.status,
    payment: payment ? Payment.toPublic(payment) : null,
    receiptUrl,
  };
};

// Owner view of one link's payment attempts, newest first.
// Phone numbers are masked, and successful payments carry their receipt link.
export const listLinkPayments = async (linkId) => {
  const payments = await Payment.findAllByLink(linkId);

  return Promise.all(
    payments.map(async (p) => {
      let receiptUrl = null;
      if (p.status === "success") {
        const receipt = await issueReceipt(p.id); // returns the existing one, or creates a missing one
        receiptUrl = `/api/receipts/${p.id}?token=${receipt.download_token}`;
      }
      return { ...Payment.toPublic(p), phone: maskPhone(p.phone), receiptUrl };
    }),
  );
};
