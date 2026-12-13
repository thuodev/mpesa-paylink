import crypto from "node:crypto";
import { config } from "../config/env.js";
import { HttpError } from "./error.js";

// Hash both sides first so the comparison is constant-time and works for any input length
const safeEqual = (a, b) => {
  const hashA = crypto.createHash("sha256").update(String(a)).digest();
  const hashB = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
};

export const requireCallbackSecret = (req, res, next) => {
  const expected = config.mpesa.callbackSecret;

  // No secret configured means every request is rejected, never accepted
  if (!expected || !safeEqual(req.params.secret, expected)) {
    throw new HttpError(404, "Not found");
  }
  next();
};
