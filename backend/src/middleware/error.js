import { config } from "../config/env.js";

// Throw this anywhere: throw new HttpError(404, 'Link not found')
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const notFound = (req, res) => {
  res
    .status(404)
    .json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
};

export const errorHandler = (err, req, res, next) => {
  // Malformed JSON body
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON in request body" });
  }
  // Body bigger than the limit set in app.js
  if (err.type === "entity.too.large") {
    return res.status(413).json({ error: "Request is too large" });
  }

  // PostgreSQL unique violation (e.g. email already registered)
  if (err.code === "23505") {
    return res.status(409).json({ error: "That record already exists" });
  }

  // PostgreSQL invalid UUID format (e.g. /api/links/abc)
  if (err.code === "22P02") {
    return res.status(400).json({ error: "Invalid ID format" });
  }

  const status = err.status || 500;

  if (status >= 500) {
    console.error(err);
  }

  res.status(status).json({
    error:
      status >= 500 && config.nodeEnv === "production"
        ? "Internal server error"
        : err.message,
  });
};
