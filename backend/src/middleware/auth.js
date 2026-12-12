import jwt from "jsonwebtoken";
import { config } from "../config/env.js";
import { HttpError } from "./error.js";

export const requireAuth = (req, res, next) => {
  const [scheme, token] = (req.headers.authorization ?? "").split(" ");

  if (scheme !== "Bearer" || !token) {
    throw new HttpError(401, "Authentication required");
  }

  let payload;
  try {
    payload = jwt.verify(token, config.jwt.secret, { algorithms: ["HS256"] });
  } catch (err) {
    const message =
      err.name === "TokenExpiredError"
        ? "Session expired, please log in again"
        : "Invalid token";
    throw new HttpError(401, message);
  }

  req.userId = payload.sub;
  next();
};
