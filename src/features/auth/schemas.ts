import { z } from "zod";

export const password = z.string().min(8, "At least 8 characters").max(128, "At most 128 characters");

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  phone: z
    .string()
    .trim()
    .regex(/^(\+65)?\s?[689]\d{3}\s?\d{4}$/, "Enter a valid Singapore mobile number")
    .optional()
    .or(z.literal("")),
  password,
});

/** Only allow same-site relative redirects (blocks `//host` and `/\\host`, which browsers treat as absolute). */
export function safeNext(next: unknown): string {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return "/";
  return next;
}

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: password,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, { message: "Passwords don't match", path: ["confirmPassword"] })
  .refine((v) => v.newPassword !== v.currentPassword, { message: "Choose a password you haven't just used", path: ["newPassword"] });

export const profileSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(80),
  phone: z
    .string()
    .trim()
    .regex(/^(\+65)?\s?[689]\d{3}\s?\d{4}$/, "Enter a valid Singapore mobile number")
    .optional()
    .or(z.literal("")),
});
