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

// import { requireCallbackSecret } from "./middleware/callbackSecret.js";
// import { getAccessToken, initiateStkPush } from "./services/mpesa.service.js";

const app = express();
if (config.trustProxy) app.set("trust proxy", config.trustProxy);

// TEMPORARY: remove once TRUST_PROXY is confirmed
// app.get("/debug/ip", (req, res) =>
//   res.json({ ip: req.ip, forwardedFor: req.headers["x-forwarded-for"] }),
// );

app.use(helmet());

app.use(cors({ origin: config.frontendUrl }));
app.use(express.json({ limit: "10kb" }));

// // TEMPORARY: times each step of the Daraja call from Render. Remove after use.
// app.get("/debug/daraja/:secret", requireCallbackSecret, async (req, res) => {
//   const base = config.mpesa.baseUrl;
//   const out = [];

//   const time = async (label, fn) => {
//     const t = Date.now();
//     try {
//       const result = await fn();
//       out.push(`${label}: ${Date.now() - t} ms (${result})`);
//     } catch (e) {
//       out.push(`${label}: ${Date.now() - t} ms FAILED (${e.message})`);
//     }
//   };

//   await time("1 reach Safaricom, no credentials", async () => {
//     const r = await fetch(
//       `${base}/oauth/v1/generate?grant_type=client_credentials`,
//       {
//         signal: AbortSignal.timeout(15000),
//       },
//     );
//     return `HTTP ${r.status}`;
//   });

//   await time("2 real access token", async () => {
//     await getAccessToken();
//     return "ok";
//   });

//   await time("3 POST to the push endpoint with a bad token", async () => {
//     const r = await fetch(`${base}/mpesa/stkpush/v1/processrequest`, {
//       method: "POST",
//       headers: {
//         Authorization: "Bearer invalid",
//         "Content-Type": "application/json",
//       },
//       body: "{}",
//       signal: AbortSignal.timeout(15000),
//     });
//     return `HTTP ${r.status}`;
//   });

//   await time("4 real push to the sandbox test number", async () => {
//     await initiateStkPush({
//       phone: "254708374149",
//       amount: 1,
//       reference: "DEBUG",
//       description: "Debug",
//     });
//     return "accepted";
//   });

//   res.json(out);
// });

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
