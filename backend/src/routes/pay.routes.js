import { Router } from "express";
import { validate } from "../middleware/validate.js";
import {
  payStartIpLimiter,
  payStartPhoneLimiter,
  payStatusLimiter,
} from "../middleware/rateLimit.js";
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
router.get(
  "/:slug/status",
  payStatusLimiter,
  validate(slugParamSchema, "params"),
  payController.getStatus,
);
router.post(
  "/:slug",
  payStartIpLimiter,
  validate(slugParamSchema, "params"),
  validate(startPaymentSchema),
  payStartPhoneLimiter,
  payController.startPayment,
);

export default router;
