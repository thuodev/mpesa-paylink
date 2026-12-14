import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  createLinkSchema,
  linkIdParamSchema,
} from "../validators/links.validator.js";
import * as linksController from "../controllers/links.controller.js";

const router = Router();

router.use(requireAuth);

router.post("/", validate(createLinkSchema), linksController.createLink);
router.get("/", linksController.listLinks);
router.get("/summary", linksController.getSummary);
router.get(
  "/:id",
  validate(linkIdParamSchema, "params"),
  linksController.getLink,
);
router.patch(
  "/:id/cancel",
  validate(linkIdParamSchema, "params"),
  linksController.cancelLink,
);

export default router;
