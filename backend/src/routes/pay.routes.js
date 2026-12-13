import { Router } from "express";
import { validate } from "../middleware/validate.js";
import {
  slugParamSchema,
  startPaymentSchema,
} from "../validators/pay.validator.js";
import * as payController from "../controllers/pay.controller.js";

const router = Router();

router.get(
  "/:slug",
  validate(slugParamSchema, "params"),
  payController.getPayLink,
);
router.post(
  "/:slug",
  validate(slugParamSchema, "params"),
  validate(startPaymentSchema),
  payController.startPayment,
);

router.get(
  "/:slug/status",
  validate(slugParamSchema, "params"),
  payController.getStatus,
);

export default router;
