import { z } from "zod";

const required = (label) => z.string({ error: `${label} is required` });

// Accepts 07XXXXXXXX, 01XXXXXXXX, 2547XXXXXXXX, +2547XXXXXXXX
const kenyanPhone = /^(?:\+?254|0)[17]\d{8}$/;

export const registerSchema = z.object({
  businessName: required("Business name")
    .trim()
    .min(2, "Business name is too short"),
  ownerName: required("Owner name").trim().min(2, "Owner name is too short"),
  email: required("Email")
    .trim()
    .toLowerCase()
    .email("Enter a valid email address"),
  phone: z
    .string()
    .trim()
    .regex(kenyanPhone, "Enter a valid Kenyan phone number")
    .optional(),
  // bcrypt only uses the first 72 bytes, so cap the length
  password: required("Password")
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password must be at most 72 characters"),
});

export const loginSchema = z.object({
  email: required("Email").trim().toLowerCase(),
  password: required("Password").min(1, "Password is required"),
});
