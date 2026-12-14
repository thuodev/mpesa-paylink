import * as linksService from "../services/links.service.js";
import * as paymentsService from "../services/payments.service.js";

export const createLink = async (req, res) => {
  const link = await linksService.createLink(req.userId, req.validated.body);
  res.status(201).json({ link });
};

export const listLinks = async (req, res) => {
  const links = await linksService.listLinks(req.userId);
  res.json({ links });
};

export const getSummary = async (req, res) => {
  const summary = await linksService.getSummary(req.userId);
  res.json({ summary });
};

// The ownership check happens inside getLink: another owner's link is a 404
export const getLink = async (req, res) => {
  const link = await linksService.getLink(req.validated.params.id, req.userId);
  const payments = await paymentsService.listLinkPayments(link.id);
  res.json({ link, payments });
};

export const cancelLink = async (req, res) => {
  const link = await linksService.cancelLink(
    req.validated.params.id,
    req.userId,
  );
  res.json({ link });
};
