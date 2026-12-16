import net from "node:net";
import pg from "pg";
import { config } from "../config/env.js";

// Node gives each connection attempt only 250 ms by default. On a slower link, such as a mobile
// connection to a distant database, that cancels every attempt before it finishes.
net.setDefaultAutoSelectFamilyAttemptTimeout(5000);

const { Pool } = pg;

export const pool = new Pool({
  connectionString: config.databaseUrl,
  // Hosted databases (Neon) require SSL, with their certificate checked; local does not
  ssl: config.nodeEnv === "production",
  connectionTimeoutMillis: 15000,
});

pool.on("error", (err) => {
  console.error("Unexpected database error:", err.message);
});

export const query = (text, params) => pool.query(text, params);
