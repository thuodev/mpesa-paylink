import { rateLimit, ipKeyGenerator } from "express-rate-limit";

const MINUTE = 60 * 1000;

// Same error shape as the rest of the API, so the frontend shows it like any other message
const limiter = (options, message) =>
  rateLimit({
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { error: message },
    ...options,
  });

// Only failed attempts count, so signing in correctly never uses up the allowance
export const loginLimiter = limiter(
  { windowMs: 15 * MINUTE, limit: 10, skipSuccessfulRequests: true },
  "Too many login attempts. Please wait a few minutes and try again.",
);

export const registerLimiter = limiter(
  { windowMs: 60 * MINUTE, limit: 10 },
  "Too many accounts created from this network. Please try again later.",
);

// Keyed by account, so a stolen session cannot be used to guess the current password
export const passwordChangeLimiter = limiter(
  {
    windowMs: 15 * MINUTE,
    limit: 5,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => req.userId ?? ipKeyGenerator(req.ip),
  },
  "Too many failed attempts. Please wait a few minutes and try again.",
);

export const payStartIpLimiter = limiter(
  { windowMs: 10 * MINUTE, limit: 20 },
  "Too many payment attempts. Please wait a few minutes and try again.",
);

// Runs after validation, so it can key on the (normalised) phone number being prompted
export const payStartPhoneLimiter = limiter(
  {
    windowMs: 10 * MINUTE,
    limit: 3,
    keyGenerator: (req) => req.validated?.body?.phone ?? ipKeyGenerator(req.ip),
  },
  "Too many payment prompts have been sent to this number. Please wait a few minutes.",
);

export const payStatusLimiter = limiter(
  { windowMs: MINUTE, limit: 120 },
  "Too many requests. Please slow down.",
);
