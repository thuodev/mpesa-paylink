import { HttpError } from "../middleware/error.js";
import * as Payment from "../models/payment.model.js";
import * as linksService from "./links.service.js";
import { initiateStkPush } from "./mpesa.service.js";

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
