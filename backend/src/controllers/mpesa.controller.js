import * as paymentsService from "../services/payments.service.js";

export const handleCallback = async (req, res) => {
  const cb = req.body?.Body?.stkCallback;
  console.log(
    "Callback received:",
    cb?.CheckoutRequestID,
    "| ResultCode",
    cb?.ResultCode,
  );

  try {
    await paymentsService.handleCallback(req.body);
  } catch (err) {
    console.error("Callback processing failed:", err);
  }
  res.json({ ResultCode: 0, ResultDesc: "Accepted" });
};
