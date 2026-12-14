import { customAlphabet } from "nanoid";
import { HttpError } from "../middleware/error.js";
import * as Link from "../models/link.model.js";
import * as Payment from "../models/payment.model.js";

// 10 characters, no lookalikes (0/O, 1/l/I) so links are easy to read out or retype
const makeSlug = customAlphabet(
  "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789",
  10,
);

// Expiry is checked when a link is read, so no background job is needed.
// The database keeps 'active'; callers see 'expired'.
const applyExpiry = (link) =>
  link.status === "active" &&
  link.expires_at &&
  new Date(link.expires_at) <= new Date()
    ? { ...link, status: "expired" }
    : link;

export const createLink = async (userId, data) => {
  // A slug collision is astronomically unlikely, but the unique constraint is the real guard
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const link = await Link.create({ userId, slug: makeSlug(), ...data });
      return Link.toPublic(link);
    } catch (err) {
      if (err.code === "23505" && err.constraint === "payment_links_slug_key")
        continue;
      throw err;
    }
  }
  throw new HttpError(
    500,
    "Could not generate a unique link, please try again",
  );
};

export const listLinks = async (userId) => {
  const links = await Link.findAllByUser(userId);
  return links.map((link) => Link.toPublic(applyExpiry(link)));
};

export const getLink = async (id, userId) => {
  const link = await Link.findByIdForUser(id, userId);
  if (!link) throw new HttpError(404, "Link not found");
  return Link.toPublic(applyExpiry(link));
};

export const cancelLink = async (id, userId) => {
  const link = await Link.findByIdForUser(id, userId);
  if (!link) throw new HttpError(404, "Link not found");

  const { status } = applyExpiry(link);
  if (status !== "active") {
    throw new HttpError(
      409,
      `Only active links can be cancelled (this one is ${status})`,
    );
  }

  return Link.toPublic(await Link.updateStatus(id, "cancelled"));
};

// What the public pay page is allowed to see: no client email or phone
export const getPublicLink = async (slug) => {
  const raw = await Link.findBySlug(slug);
  if (!raw) throw new HttpError(404, "Payment link not found");

  const link = applyExpiry(raw);
  return {
    slug: link.slug,
    title: link.title,
    description: link.description,
    amount: link.amount,
    businessName: link.business_name,
    status: link.status,
    expiresAt: link.expires_at,
  };
};

// The full link row (with expiry applied), for payment logic that needs the id and amount
export const getLinkBySlug = async (slug) => {
  const link = await Link.findBySlug(slug);
  if (!link) throw new HttpError(404, "Payment link not found");
  return applyExpiry(link);
};

export const getSummary = async (userId) => {
  const [counts, totals] = await Promise.all([
    Link.countsForUser(userId),
    Payment.totalsForUser(userId),
  ]);

  return {
    totalLinks: counts.total,
    paidLinks: counts.paid,
    activeLinks: counts.active,
    totalCollected: totals.total_collected,
    paymentsCount: totals.payments_count,
  };
};
