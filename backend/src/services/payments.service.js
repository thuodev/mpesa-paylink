import { HttpError } from "../middleware/error.js";
import * as Payment from "../models/payment.model.js";
import * as linksService from "./links.service.js";
import { initiateStkPush } from "./mpesa.service.js";
import * as Link from "../models/link.model.js";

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
  const items = cb.CallbackMetadata?.Item;

  let status = "failed";
  if (resultCode === 0) status = "success";
  else if (resultCode === CANCELLED_BY_USER) status = "cancelled";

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

  if (status === "success") {
    await Link.updateStatus(payment.link_id, "paid");
  }

  return updated;
};

// The pay page polls this after starting a payment
export const getPaymentStatus = async (slug) => {
  const link = await linksService.getLinkBySlug(slug);
  const payment = await Payment.findLatestByLink(link.id);

  return {
    linkStatus: link.status,
    payment: payment ? Payment.toPublic(payment) : null,
  };
};
