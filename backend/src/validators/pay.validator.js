import { z } from "zod";

import { normalizePhone } from "../utils/phone.js";

// Slugs are 10 characters from our nanoid alphabet (see links.service.js)
export const slugParamSchema = z.object({
  slug: z.string().regex(/^[A-Za-z0-9]{10}$/, "Invalid payment link"),
});

export const startPaymentSchema = z.object({
  phone: z
    .string({ error: "Phone number is required" })
    .trim()
    .transform((value, ctx) => {
      const normalized = normalizePhone(value);
      if (!normalized) {
        ctx.addIssue({
          code: "custom",
          message: "Enter a valid M-Pesa phone number, e.g. 0712 345 678",
        });
        return z.NEVER;
      }
      return normalized;
    }),
});
