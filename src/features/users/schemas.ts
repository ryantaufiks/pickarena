import { z } from "zod";
import { password } from "@/features/auth/schemas";

const email = z.string().trim().toLowerCase().email("Enter a valid email").max(160);
const name = z.string().trim().min(2, "Name is too short").max(80);
const phone = z
  .string()
  .trim()
  .regex(/^(\+65)?\s?[689]\d{3}\s?\d{4}$/, "Enter a valid Singapore mobile number")
  .optional()
  .or(z.literal(""));
const checkbox = z.preprocess((v) => v === "on" || v === "true", z.boolean());

export const platformRole = z.enum(["USER", "SUPER_ADMIN"]);
export const orgRole = z.enum(["OWNER", "MANAGER", "STAFF"]);

export const createUserSchema = z.object({
  name,
  email,
  phone,
  platformRole,
  /** Blank = generate a strong temporary password. */
  password: password.optional().or(z.literal("")),
  mustChangePassword: checkbox,
  orgId: z.string().optional().or(z.literal("")),
  orgRole: orgRole.optional(),
});

export const updateUserSchema = z.object({ name, email, phone });

export const resetPasswordSchema = z.object({
  password: password.optional().or(z.literal("")),
  mustChangePassword: checkbox,
});

export const membershipSchema = z.object({ orgId: z.string().min(1, "Choose an organization"), role: orgRole });

export const userFiltersSchema = z.object({
  q: z.string().trim().max(100).optional().catch(undefined),
  role: z.enum(["all", "SUPER_ADMIN", "USER", "OWNER", "MANAGER", "STAFF"]).optional().catch(undefined),
  status: z.enum(["all", "active", "suspended"]).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(10_000).optional().catch(undefined),
});
export type UserFilters = z.infer<typeof userFiltersSchema>;
