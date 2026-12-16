import { Router } from "express";
import { validate } from "../middleware/validate.js";
import { requireAuth } from "../middleware/auth.js";
import {
  loginLimiter,
  registerLimiter,
  passwordChangeLimiter,
} from "../middleware/rateLimit.js";
import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
} from "../validators/auth.validator.js";
import * as authController from "../controllers/auth.controller.js";

const router = Router();

router.post(
  "/register",
  registerLimiter,
  validate(registerSchema),
  authController.register,
);
router.post(
  "/login",
  loginLimiter,
  validate(loginSchema),
  authController.login,
);
router.get("/me", requireAuth, authController.me);
router.put(
  "/me",
  requireAuth,
  validate(updateProfileSchema),
  authController.updateMe,
);
router.post(
  "/change-password",
  requireAuth,
  passwordChangeLimiter,
  validate(changePasswordSchema),
  authController.changePassword,
);

export default router;
