import * as receiptService from "../services/receipt.service.js";

export const download = async (req, res) => {
  const { pdf, filename } = await receiptService.getReceiptPdf(
    req.validated.params.paymentId,
    req.validated.query.token,
  );

  res.set({
    "Content-Type": "application/pdf",
    "Content-Disposition": `inline; filename="${filename}"`,
    "Cache-Control": "private, no-store",
  });
  res.send(pdf);
};
