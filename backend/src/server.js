import app from "./app.js";
import { config } from "./config/env.js";
import { pool } from "./db/pool.js";

const server = app.listen(config.port, () => {
  console.log(
    `Server running on http://localhost:${config.port} (${config.nodeEnv})`,
  );
});

// Close the server and database pool cleanly on Ctrl+C or a platform shutdown
const shutdown = (signal) => {
  console.log(`${signal} received, shutting down...`);
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
