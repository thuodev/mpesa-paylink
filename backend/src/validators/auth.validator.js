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

export const updateProfileSchema = z.object({
  businessName: required("Business name")
    .trim()
    .min(2, "Business name is too short")
    .max(100, "Business name must be at most 100 characters"),
  ownerName: required("Your name")
    .trim()
    .min(2, "Your name is too short")
    .max(100, "Your name must be at most 100 characters"),
  // Empty means "remove my phone number"
  phone: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || kenyanPhone.test(value),
      "Enter a valid Kenyan phone number",
    )
    .optional(),
});

export const changePasswordSchema = z
  .object({
    currentPassword: required("Current password").min(
      1,
      "Current password is required",
    ),
    newPassword: required("New password")
      .min(8, "New password must be at least 8 characters")
      .max(72, "New password must be at most 72 characters"),
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "New password must be different from the current one",
    path: ["newPassword"],
  });
