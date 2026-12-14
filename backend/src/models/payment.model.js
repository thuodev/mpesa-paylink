import { query } from "../db/pool.js";

export const createPending = async ({ linkId, phone, amount }) => {
  const { rows } = await query(
    `INSERT INTO payments (link_id, phone, amount)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [linkId, phone, amount],
  );
  return rows[0];
};

export const attachRequestIds = async (
  id,
  { merchantRequestId, checkoutRequestId },
) => {
  const { rows } = await query(
    `UPDATE payments
        SET merchant_request_id = $2, checkout_request_id = $3
      WHERE id = $1
      RETURNING *`,
    [id, merchantRequestId, checkoutRequestId],
  );
  return rows[0] ?? null;
};

// The STK push itself was rejected, so no callback will ever arrive
export const markStartFailed = async (id, reason) => {
  const { rows } = await query(
    `UPDATE payments SET status = 'failed', result_desc = $2 WHERE id = $1 RETURNING *`,
    [id, reason],
  );
  return rows[0] ?? null;
};

export const findById = async (id) => {
  const { rows } = await query("SELECT * FROM payments WHERE id = $1", [id]);
  return rows[0] ?? null;
};

export const findByCheckoutRequestId = async (checkoutRequestId) => {
  const { rows } = await query(
    "SELECT * FROM payments WHERE checkout_request_id = $1",
    [checkoutRequestId],
  );
  return rows[0] ?? null;
};

export const findLatestByLink = async (linkId) => {
  const { rows } = await query(
    "SELECT * FROM payments WHERE link_id = $1 ORDER BY created_at DESC LIMIT 1",
    [linkId],
  );
  return rows[0] ?? null;
};

// Used to stop a client from triggering a second prompt while the first is still open
export const findRecentPendingByLink = async (linkId, seconds) => {
  const { rows } = await query(
    `SELECT * FROM payments
      WHERE link_id = $1
        AND status = 'pending'
        AND created_at > now() - make_interval(secs => $2)
      ORDER BY created_at DESC
      LIMIT 1`,
    [linkId, seconds],
  );
  return rows[0] ?? null;
};

// Returns the updated row, or null if the payment was already completed (duplicate callback)
export const completeFromCallback = async (
  checkoutRequestId,
  { status, resultCode, resultDesc, mpesaReceiptNumber, paidAt, rawCallback },
) => {
  const { rows } = await query(
    `UPDATE payments
        SET status = $2,
            result_code = $3,
            result_desc = $4,
            mpesa_receipt_number = $5,
            paid_at = $6,
            raw_callback = $7
      WHERE checkout_request_id = $1
        AND status = 'pending'
      RETURNING *`,
    [
      checkoutRequestId,
      status,
      resultCode,
      resultDesc,
      mpesaReceiptNumber ?? null,
      paidAt ?? null,
      rawCallback ?? null,
    ],
  );
  return rows[0] ?? null;
};

// Shape sent to the client: no phone number, no raw callback
export const toPublic = (p) => ({
  id: p.id,
  status: p.status,
  amount: p.amount,
  mpesaReceiptNumber: p.mpesa_receipt_number,
  resultDesc: p.result_desc,
  paidAt: p.paid_at,
  createdAt: p.created_at,
});

export const findAllByLink = async (linkId) => {
  const { rows } = await query(
    "SELECT * FROM payments WHERE link_id = $1 ORDER BY created_at DESC",
    [linkId],
  );
  return rows;
};

// Money actually received across all of one owner's links
export const totalsForUser = async (userId) => {
  const { rows } = await query(
    `SELECT COALESCE(SUM(p.amount), 0)::int AS total_collected,
            COUNT(*)::int AS payments_count
       FROM payments p
       JOIN payment_links l ON l.id = p.link_id
      WHERE l.user_id = $1 AND p.status = 'success'`,
    [userId],
  );
  return rows[0];
};
