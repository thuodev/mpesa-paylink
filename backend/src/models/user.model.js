import { query } from "../db/pool.js";

export const findByEmail = async (email) => {
  const { rows } = await query("SELECT * FROM users WHERE email = $1", [email]);
  return rows[0] ?? null;
};

export const findById = async (id) => {
  const { rows } = await query("SELECT * FROM users WHERE id = $1", [id]);
  return rows[0] ?? null;
};

export const create = async ({
  businessName,
  ownerName,
  email,
  phone,
  passwordHash,
}) => {
  const { rows } = await query(
    `INSERT INTO users (business_name, owner_name, email, phone, password_hash)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [businessName, ownerName, email, phone ?? null, passwordHash],
  );
  return rows[0];
};

// Shape sent to the client: camelCase, never includes password_hash
export const toPublic = (user) => ({
  id: user.id,
  businessName: user.business_name,
  ownerName: user.owner_name,
  email: user.email,
  phone: user.phone,
});
