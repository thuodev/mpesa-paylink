import PDFDocument from "pdfkit";
import { maskPhone } from "../utils/phone.js";
import crypto from "node:crypto";
import * as Receipt from "../models/receipt.model.js";
import { HttpError } from "../middleware/error.js";
import { sendReceiptEmail } from "./email.service.js";
// Change these to re-skin the receipt (later: a per-business brand colour)
const PALETTE = {
  paper: "#FBF8F3", // page background
  ink: "#14213D", // main text
  muted: "#6F6A5F", // labels and secondary text
  accent: "#B8862F", // header rule and PAID stamp only
  line: "#E4DCCB", // hairline dividers
  tint: "#F4EEE2", // amount box
};

const formatKes = (amount) => `KES ${Number(amount).toLocaleString("en-KE")}`;

const formatDate = (date) =>
  new Intl.DateTimeFormat("en-KE", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Africa/Nairobi",
  }).format(new Date(date));

// ctx comes from receipt.model.js findContext(); returns a Promise<Buffer>
export const buildReceiptPdf = (ctx, receiptNo) =>
  new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: 50,
      info: { Title: `Receipt ${receiptNo}`, Author: ctx.business_name },
    });

    const chunks = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const W = doc.page.width;
    const H = doc.page.height;
    const M = 50;
    const contentWidth = W - M * 2;

    // Warm paper background on every page
    const paintPaper = () => doc.rect(0, 0, W, H).fill(PALETTE.paper);
    paintPaper();
    doc.on("pageAdded", paintPaper);

    // Header
    doc
      .fillColor(PALETTE.ink)
      .font("Helvetica-Bold")
      .fontSize(26)
      .text(ctx.business_name, M, 50, {
        width: contentWidth - 160,
        height: 32,
        ellipsis: true,
      });
    doc
      .fillColor(PALETTE.muted)
      .font("Helvetica")
      .fontSize(9)
      .text("PAYMENT RECEIPT", M, 88, { characterSpacing: 2 });
    doc
      .fillColor(PALETTE.muted)
      .font("Helvetica")
      .fontSize(9)
      .text("RECEIPT NO", M, 54, {
        width: contentWidth,
        align: "right",
        characterSpacing: 1,
      });
    doc
      .fillColor(PALETTE.ink)
      .font("Helvetica-Bold")
      .fontSize(15)
      .text(receiptNo, M, 68, { width: contentWidth, align: "right" });

    doc
      .moveTo(M, 116)
      .lineTo(W - M, 116)
      .lineWidth(1.5)
      .strokeColor(PALETTE.accent)
      .stroke();

    // Detail rows
    let y = 146;
    const labelW = 140;
    const valueX = M + labelW + 10;
    const valueW = W - M - valueX;

    const row = (label, value) => {
      doc
        .fillColor(PALETTE.muted)
        .font("Helvetica")
        .fontSize(9)
        .text(label.toUpperCase(), M, y + 2, {
          width: labelW,
          characterSpacing: 0.8,
        });
      doc
        .fillColor(PALETTE.ink)
        .font("Helvetica")
        .fontSize(12)
        .text(value, valueX, y, { width: valueW });
      y += Math.max(28, doc.heightOfString(value, { width: valueW }) + 14);
    };

    const payer = ctx.client_name
      ? `${ctx.client_name} (${maskPhone(ctx.phone)})`
      : maskPhone(ctx.phone);

    row("Date paid", formatDate(ctx.paid_at ?? new Date()));
    row("Received from", payer);
    row("Payment method", "M-Pesa");
    row("M-Pesa code", ctx.mpesa_receipt_number ?? "Confirmed by M-Pesa");

    // Description
    y += 8;
    doc
      .moveTo(M, y)
      .lineTo(W - M, y)
      .lineWidth(0.75)
      .strokeColor(PALETTE.line)
      .stroke();
    y += 22;
    doc
      .fillColor(PALETTE.muted)
      .font("Helvetica")
      .fontSize(9)
      .text("DESCRIPTION", M, y, { characterSpacing: 0.8 });
    y += 18;
    doc
      .fillColor(PALETTE.ink)
      .font("Helvetica-Bold")
      .fontSize(14)
      .text(ctx.title, M, y, { width: contentWidth });
    y += doc.heightOfString(ctx.title, { width: contentWidth }) + 6;
    if (ctx.description) {
      doc
        .fillColor(PALETTE.muted)
        .font("Helvetica")
        .fontSize(11)
        .text(ctx.description, M, y, { width: contentWidth });
      y += doc.heightOfString(ctx.description, { width: contentWidth }) + 6;
    }

    // Amount box
    y += 22;
    doc
      .lineWidth(0.75)
      .roundedRect(M, y, contentWidth, 86, 6)
      .fillAndStroke(PALETTE.tint, PALETTE.line);
    doc
      .fillColor(PALETTE.muted)
      .font("Helvetica")
      .fontSize(9)
      .text("AMOUNT PAID", M + 22, y + 18, { characterSpacing: 0.8 });
    doc
      .fillColor(PALETTE.ink)
      .font("Helvetica-Bold")
      .fontSize(30)
      .text(formatKes(ctx.amount), M + 22, y + 34);

    // PAID stamp
    const cx = W - M - 90;
    const cy = y + 43;
    doc.save();
    doc.opacity(0.9).rotate(-10, { origin: [cx, cy] });
    doc
      .roundedRect(cx - 48, cy - 20, 96, 40, 3)
      .lineWidth(2)
      .strokeColor(PALETTE.accent)
      .stroke();
    doc
      .fillColor(PALETTE.accent)
      .font("Helvetica-Bold")
      .fontSize(20)
      .text("PAID", cx - 48, cy - 11, {
        width: 96,
        align: "center",
        characterSpacing: 3,
      });
    doc.restore();

    // Footer, pinned near the bottom of the page
    let fy = Math.max(y + 110, H - 140);
    doc
      .moveTo(M, fy)
      .lineTo(W - M, fy)
      .lineWidth(0.75)
      .strokeColor(PALETTE.line)
      .stroke();
    fy += 16;
    doc
      .fillColor(PALETTE.ink)
      .font("Helvetica-Bold")
      .fontSize(11)
      .text(`Issued by ${ctx.business_name}`, M, fy, {
        width: contentWidth,
        align: "center",
      });
    fy += 18;

    const contact = [ctx.business_email, ctx.business_phone]
      .filter(Boolean)
      .join("   |   ");
    if (contact) {
      doc
        .fillColor(PALETTE.muted)
        .font("Helvetica")
        .fontSize(10)
        .text(contact, M, fy, {
          width: contentWidth,
          align: "center",
        });
      fy += 18;
    }
    doc
      .fillColor(PALETTE.muted)
      .font("Helvetica")
      .fontSize(9)
      .text(
        "Thank you for your payment. This receipt was generated automatically.",
        M,
        fy + 4,
        {
          width: contentWidth,
          align: "center",
        },
      );

    doc.end();
  });

// Safe to call more than once: a payment only ever gets one receipt
export const issueReceipt = async (paymentId) => {
  const ctx = await Receipt.findContext(paymentId);
  if (!ctx)
    throw new Error(`Cannot issue a receipt: payment ${paymentId} not found`);

  const created = await Receipt.createIfMissing({
    paymentId,
    receiptNo: await Receipt.nextReceiptNo(),
    downloadToken: crypto.randomBytes(24).toString("hex"),
    // Copied now, so the receipt never changes when the profile does
    businessName: ctx.business_name,
    businessEmail: ctx.business_email,
    businessPhone: ctx.business_phone,
  });
  return created ?? (await Receipt.findByPaymentId(paymentId));
};

export const getReceiptPdf = async (paymentId, token) => {
  const receipt = await Receipt.findByPaymentIdAndToken(paymentId, token);
  if (!receipt) throw new HttpError(404, "Receipt not found");

  const ctx = await Receipt.findContext(paymentId);
  if (!ctx) throw new HttpError(404, "Receipt not found");

  const pdf = await buildReceiptPdf(ctx, receipt.receipt_no);
  return { pdf, filename: `${receipt.receipt_no}.pdf` };
};

// Emails the receipt to the client if the link has a client email and it hasn't gone out yet
export const emailReceipt = async (paymentId) => {
  const receipt = await Receipt.findByPaymentId(paymentId);
  if (!receipt || receipt.emailed_at) return false;

  const ctx = await Receipt.findContext(paymentId);
  if (!ctx?.client_email) return false;

  const pdf = await buildReceiptPdf(ctx, receipt.receipt_no);
  const sent = await sendReceiptEmail({
    to: ctx.client_email,
    businessName: ctx.business_name,
    clientName: ctx.client_name,
    title: ctx.title,
    amount: ctx.amount,
    receiptNo: receipt.receipt_no,
    pdf,
  });

  if (sent) await Receipt.markEmailed(receipt.id);
  return sent;
};
