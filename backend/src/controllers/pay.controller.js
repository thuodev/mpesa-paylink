import * as linksService from "../services/links.service.js";

export const getPayLink = async (req, res) => {
  const link = await linksService.getPublicLink(req.validated.params.slug);
  res.json({ link });
};
