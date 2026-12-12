import { HttpError } from "./error.js";

// Usage: validate(schema) checks req.body, validate(schema, 'query') checks req.query
export const validate =
  (schema, source = "body") =>
  (req, res, next) => {
    const result = schema.safeParse(req[source] ?? {});

    if (!result.success) {
      const message = result.error.issues
        .map((issue) => issue.message)
        .join("; ");
      throw new HttpError(400, message);
    }

    // Cleaned data (trimmed, unknown fields removed) goes on req.validated
    req.validated = { ...req.validated, [source]: result.data };
    next();
  };
