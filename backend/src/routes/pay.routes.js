import { Router } from "express";
import { validate } from "../middleware/validate.js";
import { slugParamSchema } from "../validators/pay.validator.js";
import * as payController from "../controllers/pay.controller.js";

const router = Router();

router.get(
  "/:slug",
  validate(slugParamSchema, "params"),
  payController.getPayLink,
);

export default router;
