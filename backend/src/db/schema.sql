-- Active: 1787690661905@@127.0.0.1@5432@paylink
-- Users (business owners)
CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_name TEXT NOT NULL,
  owner_name    TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  phone         TEXT,
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Payment links
CREATE TABLE IF NOT EXISTS payment_links (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  slug         TEXT NOT NULL UNIQUE,
  title        TEXT NOT NULL,
  description  TEXT,
  amount       INTEGER NOT NULL CHECK (amount >= 1),
  client_name  TEXT,
  client_email TEXT,
  client_phone TEXT,
  status       TEXT NOT NULL DEFAULT 'active'
               CHECK (status IN ('active', 'paid', 'expired', 'cancelled')),
  expires_at   TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_links_user ON payment_links(user_id);

-- Payment attempts
CREATE TABLE IF NOT EXISTS payments (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  link_id               UUID NOT NULL REFERENCES payment_links(id) ON DELETE CASCADE,
  phone                 TEXT NOT NULL,
  amount                INTEGER NOT NULL CHECK (amount >= 1),
  merchant_request_id   TEXT,
  checkout_request_id   TEXT UNIQUE,
  status                TEXT NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending', 'success', 'failed', 'cancelled')),
  mpesa_receipt_number  TEXT UNIQUE,
  result_code           INTEGER,
  result_desc           TEXT,
  paid_at               TIMESTAMPTZ,
  raw_callback          JSONB,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_payments_link ON payments(link_id);

-- A link can have many attempts but only one successful payment
CREATE UNIQUE INDEX IF NOT EXISTS idx_one_success_per_link
  ON payments(link_id) WHERE status = 'success';

-- Receipts
CREATE SEQUENCE IF NOT EXISTS receipt_number_seq START 1;

CREATE TABLE IF NOT EXISTS receipts (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id     UUID NOT NULL UNIQUE REFERENCES payments(id) ON DELETE CASCADE,
  receipt_no     TEXT NOT NULL UNIQUE,
  download_token TEXT NOT NULL UNIQUE,
  pdf_path       TEXT,
    business_name  TEXT,
  business_email TEXT,
  business_phone TEXT,
  emailed_at     TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);