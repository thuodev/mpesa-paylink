import { z } from "zod";

export const receiptParamSchema = z.object({
  paymentId: z.string().uuid("Invalid receipt link"),
});

// Tokens are 24 random bytes as hex (see issueReceipt)
export const receiptQuerySchema = z.object({
  token: z
    .string({ error: "Invalid receipt link" })
    .regex(/^[a-f0-9]{48}$/, "Invalid receipt link"),
});
