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
}) => {
  const { rows } = await query(
    `INSERT INTO receipts (payment_id, receipt_no, download_token)
     VALUES ($1, $2, $3)
     ON CONFLICT (payment_id) DO NOTHING
     RETURNING *`,
    [paymentId, receiptNo, downloadToken],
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

// Everything the receipt PDF and the email need, in one query
export const findContext = async (paymentId) => {
  const { rows } = await query(
    `SELECT p.id AS payment_id, p.amount, p.phone, p.status,
            p.mpesa_receipt_number, p.paid_at,
            l.title, l.description, l.client_name, l.client_email,
            u.business_name, u.owner_name, u.email AS business_email, u.phone AS business_phone
       FROM payments p
       JOIN payment_links l ON l.id = p.link_id
       JOIN users u ON u.id = l.user_id
      WHERE p.id = $1`,
    [paymentId],
  );
  return rows[0] ?? null;
};
