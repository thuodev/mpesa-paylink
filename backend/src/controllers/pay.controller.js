import * as linksService from "../services/links.service.js";
import * as paymentsService from "../services/payments.service.js";

export const getPayLink = async (req, res) => {
  const link = await linksService.getPublicLink(req.validated.params.slug);
  res.json({ link });
};

export const startPayment = async (req, res) => {
  const payment = await paymentsService.startPayment(
    req.validated.params.slug,
    req.validated.body.phone,
  );
  // 202 Accepted: the prompt is sent, but the payment isn't complete yet
  res.status(202).json({ payment });
};

export const getStatus = async (req, res) => {
  const status = await paymentsService.getPaymentStatus(
    req.validated.params.slug,
  );
  res.json(status);
};
