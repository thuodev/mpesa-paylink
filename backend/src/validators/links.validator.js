import { z } from "zod";

const kenyanPhone = /^(?:\+?254|0)[17]\d{8}$/;

// Forms often send "" for fields the user left blank: treat that as "not provided"
const optional = (schema) =>
  z.preprocess(
    (value) => (value === "" ? undefined : value),
    schema.optional(),
  );

export const createLinkSchema = z.object({
  title: z
    .string({ error: "Title is required" })
    .trim()
    .min(2, "Title is too short")
    .max(120, "Title must be at most 120 characters"),

  description: optional(
    z.string().trim().max(500, "Description must be at most 500 characters"),
  ),

  // Whole shillings. 150,000 is a safe cap for a single STK push.
  amount: z
    .number({ error: "Amount must be a number" })
    .int("Amount must be a whole number of shillings")
    .min(1, "Amount must be at least KES 1")
    .max(150000, "Amount must be at most KES 150,000"),

  clientName: optional(z.string().trim().max(100, "Client name is too long")),
  clientEmail: optional(
    z.string().trim().toLowerCase().email("Enter a valid client email"),
  ),
  clientPhone: optional(
    z.string().trim().regex(kenyanPhone, "Enter a valid Kenyan phone number"),
  ),

  expiresAt: optional(
    z.coerce
      .date({ error: "Expiry must be a valid date" })
      .refine(
        (date) => date.getTime() > Date.now(),
        "Expiry must be in the future",
      ),
  ),
});

// For routes like /api/links/:id
export const linkIdParamSchema = z.object({
  id: z.string().uuid("Invalid link ID"),
});
