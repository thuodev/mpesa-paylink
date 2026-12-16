import express from "express";
import cors from "cors";
import helmet from "helmet";
import { config } from "./config/env.js";
import { query } from "./db/pool.js";

import { notFound, errorHandler } from "./middleware/error.js";
import authRoutes from "./routes/auth.routes.js";
import linksRoutes from "./routes/links.routes.js";
import payRoutes from "./routes/pay.routes.js";
import mpesaRoutes from "./routes/mpesa.routes.js";
import receiptsRoutes from "./routes/receipts.routes.js";

const app = express();
if (config.trustProxy) app.set("trust proxy", config.trustProxy);

// TEMPORARY: remove once TRUST_PROXY is confirmed
// app.get("/debug/ip", (req, res) =>
//   res.json({ ip: req.ip, forwardedFor: req.headers["x-forwarded-for"] }),
// );

app.use(helmet());

app.use(cors({ origin: config.frontendUrl }));
app.use(express.json({ limit: "10kb" }));

app.get("/health", async (req, res) => {
  try {
    await query("SELECT 1");
    res.json({ status: "ok", database: "connected" });
  } catch (err) {
    res.status(500).json({ status: "error", database: "unreachable" });
  }
});

app.get("/health", (req, res) => {
  res.json({ ok: true });
});

app.use("/api/auth", authRoutes);
app.use("/api/links", linksRoutes);
app.use("/api/pay", payRoutes);
app.use("/api/payments", mpesaRoutes);
app.use("/api/receipts", receiptsRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
