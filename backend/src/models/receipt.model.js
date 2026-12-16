import { query } from "../db/pool.js";

// RCP-000123, from the sequence created in schema.sql
export const nextReceiptNo = async () => {
  const { rows } = await query("SELECT nextval('receipt_number_seq') AS n");
  return `RCP-${String(rows[0].n).padStart(6, "0")}`;
};

// Returns the new row, or undefined if this payment already has a receipt
export const createIfMissing = async ({
  paymentId,
  receiptNo,
  downloadToken,
  businessName,
  businessEmail,
  businessPhone,
}) => {
  const { rows } = await query(
    `INSERT INTO receipts
       (payment_id, receipt_no, download_token, business_name, business_email, business_phone)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (payment_id) DO NOTHING
     RETURNING *`,
    [
      paymentId,
      receiptNo,
      downloadToken,
      businessName ?? null,
      businessEmail ?? null,
      businessPhone ?? null,
    ],
  );
  return rows[0];
};

export const findByPaymentId = async (paymentId) => {
  const { rows } = await query("SELECT * FROM receipts WHERE payment_id = $1", [
    paymentId,
  ]);
  return rows[0] ?? null;
};

// Download check: both the payment id and the secret token must match
export const findByPaymentIdAndToken = async (paymentId, token) => {
  const { rows } = await query(
    "SELECT * FROM receipts WHERE payment_id = $1 AND download_token = $2",
    [paymentId, token],
  );
  return rows[0] ?? null;
};

export const markEmailed = async (id) => {
  const { rows } = await query(
    "UPDATE receipts SET emailed_at = now() WHERE id = $1 RETURNING *",
    [id],
  );
  return rows[0] ?? null;
};
// Everything the receipt PDF and the email need, in one query.
// Business details come from the receipt's own snapshot once it exists.
export const findContext = async (paymentId) => {
  const { rows } = await query(
    `SELECT p.id AS payment_id, p.amount, p.phone, p.status,
            p.mpesa_receipt_number, p.paid_at,
            l.title, l.description, l.client_name, l.client_email,
            CASE WHEN r.id IS NULL THEN u.business_name  ELSE r.business_name  END AS business_name,
            CASE WHEN r.id IS NULL THEN u.email          ELSE r.business_email END AS business_email,
            CASE WHEN r.id IS NULL THEN u.phone          ELSE r.business_phone END AS business_phone
       FROM payments p
       JOIN payment_links l ON l.id = p.link_id
       JOIN users u ON u.id = l.user_id
       LEFT JOIN receipts r ON r.payment_id = p.id
      WHERE p.id = $1`,
    [paymentId],
  );
  return rows[0] ?? null;
};
