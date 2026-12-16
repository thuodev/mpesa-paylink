import pg from "pg";
import { config } from "../config/env.js";

const { Pool } = pg;

export const pool = new Pool({
  connectionString: config.databaseUrl,
  connectionTimeoutMillis: 15000,
  // Hosted databases (Render, Railway) usually require SSL; local does not.
  ssl: config.nodeEnv === "production" ? { rejectUnauthorized: false } : false,
});

pool.on("error", (err) => {
  console.error("Unexpected database error:", err.message);
});

export const query = (text, params) => pool.query(text, params);
