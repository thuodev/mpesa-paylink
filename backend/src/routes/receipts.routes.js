import { Router } from "express";
import { validate } from "../middleware/validate.js";
import {
  receiptParamSchema,
  receiptQuerySchema,
} from "../validators/receipts.validator.js";
import * as receiptsController from "../controllers/receipts.controller.js";

const router = Router();

router.get(
  "/:paymentId",
  validate(receiptParamSchema, "params"),
  validate(receiptQuerySchema, "query"),
  receiptsController.download,
);

export default router;
