import dotenv from "dotenv";

dotenv.config();

const required = [
  "DATABASE_URL",
  "JWT_SECRET",
  "MPESA_CONSUMER_KEY",
  "MPESA_CONSUMER_SECRET",
  "MPESA_SHORTCODE",
  "MPESA_PASSKEY",
];
const missing = required.filter((key) => !process.env[key]);

if (missing.length > 0) {
  console.error(
    `Missing required environment variables: ${missing.join(", ")}`,
  );
  process.exit(1);
}
// A space or newline pasted into a hosting dashboard silently breaks requests, so trim every M-Pesa value
const mpesaEnv = (name) => process.env[name]?.trim();
export const config = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  databaseUrl: process.env.DATABASE_URL,
  frontendUrl: process.env.FRONTEND_URL || "http://localhost:5173",
  // Set TRUST_PROXY=1 when deployed behind a host's proxy (Render, Railway), so limits see real client IPs
  trustProxy: process.env.TRUST_PROXY ? Number(process.env.TRUST_PROXY) : false,
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  },
  mpesa: {
    env: mpesaEnv("MPESA_ENV") || "sandbox",
    baseUrl:
      mpesaEnv("MPESA_ENV") === "production"
        ? "https://api.safaricom.co.ke"
        : "https://sandbox.safaricom.co.ke",
    consumerKey: mpesaEnv("MPESA_CONSUMER_KEY"),
    consumerSecret: mpesaEnv("MPESA_CONSUMER_SECRET"),
    shortcode: mpesaEnv("MPESA_SHORTCODE"),
    passkey: mpesaEnv("MPESA_PASSKEY"),
    callbackUrl: mpesaEnv("MPESA_CALLBACK_URL"),
    callbackSecret: mpesaEnv("MPESA_CALLBACK_SECRET"),
  },
  smtp: {
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.MAIL_FROM,
  },
};
