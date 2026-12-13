import { Router } from "express";
import { requireCallbackSecret } from "../middleware/callbackSecret.js";
import * as mpesaController from "../controllers/mpesa.controller.js";

const router = Router();

router.post(
  "/callback/:secret",
  requireCallbackSecret,
  mpesaController.handleCallback,
);

export default router;
