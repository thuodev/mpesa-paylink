import { query } from "../db/pool.js";

export const create = async ({
  userId,
  slug,
  title,
  description,
  amount,
  clientName,
  clientEmail,
  clientPhone,
  expiresAt,
}) => {
  const { rows } = await query(
    `INSERT INTO payment_links
       (user_id, slug, title, description, amount, client_name, client_email, client_phone, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING *`,
    [
      userId,
      slug,
      title,
      description ?? null,
      amount,
      clientName ?? null,
      clientEmail ?? null,
      clientPhone ?? null,
      expiresAt ?? null,
    ],
  );
  return rows[0];
};

export const findAllByUser = async (userId) => {
  const { rows } = await query(
    "SELECT * FROM payment_links WHERE user_id = $1 ORDER BY created_at DESC",
    [userId],
  );
  return rows;
};

// Scoped to the owner, so one business can never read another's links
export const findByIdForUser = async (id, userId) => {
  const { rows } = await query(
    "SELECT * FROM payment_links WHERE id = $1 AND user_id = $2",
    [id, userId],
  );
  return rows[0] ?? null;
};

// Used by the public pay page, so it also returns the business name
export const findBySlug = async (slug) => {
  const { rows } = await query(
    `SELECT l.*, u.business_name
       FROM payment_links l
       JOIN users u ON u.id = l.user_id
      WHERE l.slug = $1`,
    [slug],
  );
  return rows[0] ?? null;
};

export const updateStatus = async (id, status) => {
  const { rows } = await query(
    "UPDATE payment_links SET status = $2 WHERE id = $1 RETURNING *",
    [id, status],
  );
  return rows[0] ?? null;
};

export const toPublic = (link) => ({
  id: link.id,
  slug: link.slug,
  title: link.title,
  description: link.description,
  amount: link.amount,
  clientName: link.client_name,
  clientEmail: link.client_email,
  clientPhone: link.client_phone,
  status: link.status,
  expiresAt: link.expires_at,
  createdAt: link.created_at,
});

// "Active" excludes links whose expiry time has passed, matching what the app shows
export const countsForUser = async (userId) => {
  const { rows } = await query(
    `SELECT COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE status = 'paid')::int AS paid,
            COUNT(*) FILTER (
              WHERE status = 'active' AND (expires_at IS NULL OR expires_at > now())
            )::int AS active
       FROM payment_links
      WHERE user_id = $1`,
    [userId],
  );
  return rows[0];
};
