import nodemailer from "nodemailer";
import { config } from "../config/env.js";

let transporter;

// Returns null when SMTP isn't configured, so a missing email setup never breaks payments
const getTransporter = () => {
  const { host, port, user, pass } = config.smtp;
  if (!host || !user || !pass) return null;

  transporter ??= nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
  return transporter;
};

// Anything a person typed (names, titles) must be escaped before it goes into HTML
const escapeHtml = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );

const formatKes = (amount) => `KES ${Number(amount).toLocaleString("en-KE")}`;

// Returns true if sent, false if email isn't configured. Throws if sending fails.
export const sendReceiptEmail = async ({
  to,
  businessName,
  clientName,
  title,
  amount,
  receiptNo,
  pdf,
}) => {
  const mailer = getTransporter();
  if (!mailer) {
    console.warn("Email is not configured, skipping receipt email");
    return false;
  }

  const greeting = clientName ? `Hi ${clientName},` : "Hello,";
  const amountText = formatKes(amount);

  const text = [
    greeting,
    "",
    `Thank you for your payment of ${amountText} to ${businessName} for "${title}".`,
    `Your receipt (${receiptNo}) is attached as a PDF.`,
    "",
    businessName,
  ].join("\n");

  const html = `
<div style="background:#FBF8F3;padding:32px 16px;font-family:Helvetica,Arial,sans-serif;color:#14213D;">
  <div style="max-width:520px;margin:0 auto;">
    <div style="font-size:22px;font-weight:bold;">${escapeHtml(businessName)}</div>
    <div style="height:2px;background:#B8862F;margin:14px 0 24px;"></div>
    <p style="font-size:15px;margin:0 0 14px;">${escapeHtml(greeting)}</p>
    <p style="font-size:15px;line-height:1.5;margin:0 0 14px;">
      Thank you for your payment for <strong>${escapeHtml(title)}</strong>.
    </p>
    <div style="background:#F4EEE2;border:1px solid #E4DCCB;border-radius:6px;padding:16px 18px;margin:0 0 18px;">
      <div style="font-size:11px;letter-spacing:1px;color:#6F6A5F;">AMOUNT PAID</div>
      <div style="font-size:26px;font-weight:bold;margin-top:4px;">${escapeHtml(amountText)}</div>
      <div style="font-size:12px;color:#6F6A5F;margin-top:6px;">Receipt ${escapeHtml(receiptNo)}</div>
    </div>
    <p style="font-size:14px;color:#6F6A5F;margin:0;">Your receipt is attached to this email as a PDF.</p>
  </div>
</div>`;

  await mailer.sendMail({
    from: config.smtp.from || config.smtp.user,
    to,
    subject: `Receipt ${receiptNo} from ${businessName}`,
    text,
    html,
    attachments: [
      {
        filename: `${receiptNo}.pdf`,
        content: pdf,
        contentType: "application/pdf",
      },
    ],
  });

  return true;
};
