-- Business details are copied onto the receipt when it is issued,
-- so later profile edits never change an old receipt.
ALTER TABLE receipts ADD COLUMN IF NOT EXISTS business_name  TEXT;
ALTER TABLE receipts ADD COLUMN IF NOT EXISTS business_email TEXT;
ALTER TABLE receipts ADD COLUMN IF NOT EXISTS business_phone TEXT;

-- Receipts issued before this change get today's profile values, the best information left
UPDATE receipts r
   SET business_name  = u.business_name,
       business_email = u.email,
       business_phone = u.phone
  FROM payments p
  JOIN payment_links l ON l.id = p.link_id
  JOIN users u ON u.id = l.user_id
 WHERE r.payment_id = p.id
   AND r.business_name IS NULL;