import * as linksService from "../services/links.service.js";

export const createLink = async (req, res) => {
  const link = await linksService.createLink(req.userId, req.validated.body);
  res.status(201).json({ link });
};

export const listLinks = async (req, res) => {
  const links = await linksService.listLinks(req.userId);
  res.json({ links });
};

export const getLink = async (req, res) => {
  const link = await linksService.getLink(req.validated.params.id, req.userId);
  res.json({ link });
};

export const cancelLink = async (req, res) => {
  const link = await linksService.cancelLink(
    req.validated.params.id,
    req.userId,
  );
  res.json({ link });
};
