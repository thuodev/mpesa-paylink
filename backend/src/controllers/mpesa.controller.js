import * as paymentsService from "../services/payments.service.js";

export const handleCallback = async (req, res) => {
  try {
    await paymentsService.handleCallback(req.body);
  } catch (err) {
    console.error("Callback processing failed:", err);
  }
  res.json({ ResultCode: 0, ResultDesc: "Accepted" });
};
