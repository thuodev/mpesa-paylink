import { z } from "zod";

// Slugs are 10 characters from our nanoid alphabet (see links.service.js)
export const slugParamSchema = z.object({
  slug: z.string().regex(/^[A-Za-z0-9]{10}$/, "Invalid payment link"),
});
