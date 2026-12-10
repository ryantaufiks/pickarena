import { z } from "zod";

const slug = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and dashes");
const hour = z.coerce.number().int().min(0).max(24);
const dollars = z.coerce.number().min(0).max(10_000).transform((v) => Math.round(v * 100));

export const venueSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    slug,
    area: z.string().trim().min(2).max(40),
    address: z.string().trim().min(5).max(200),
    description: z.string().trim().max(500).optional().or(z.literal("")),
    openHour: hour,
    closeHour: hour,
    slotMinutes: z.coerce.number().refine((v) => [30, 60, 90, 120].includes(v), "Choose 30, 60, 90 or 120"),
    basePrice: dollars,
    isPublished: z.preprocess((v) => v === "on" || v === "true", z.boolean()),
  })
  .refine((v) => v.closeHour > v.openHour, { message: "Closing must be after opening", path: ["closeHour"] });

export const courtSchema = z.object({
  name: z.string().trim().min(1).max(40),
  surface: z.enum(["INDOOR", "OUTDOOR"]),
});

export const priceRuleSchema = z
  .object({
    label: z.string().trim().min(1).max(40),
    daysOfWeek: z.array(z.coerce.number().int().min(0).max(6)).min(1, "Pick at least one day"),
    startHour: hour,
    endHour: hour,
    price: dollars,
    priority: z.coerce.number().int().min(0).max(100).default(0),
  })
  .refine((v) => v.endHour > v.startHour, { message: "End must be after start", path: ["endHour"] });

export const eventSchema = z.object({
  venueId: z.string().min(1, "Choose a venue"),
  title: z.string().trim().min(2).max(80),
  subtitle: z.string().trim().max(120).optional().or(z.literal("")),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Pick a time"),
});

export const orgSettingsSchema = z.object({
  name: z.string().trim().min(2).max(80),
  hitpayApiKey: z.string().trim().max(200).optional(),
  hitpaySalt: z.string().trim().max(200).optional(),
  clearHitpay: z.preprocess((v) => v === "on", z.boolean()),
});

export const memberSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  role: z.enum(["OWNER", "MANAGER", "STAFF"]),
});

export const createOrgSchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug,
  ownerEmail: z.string().trim().toLowerCase().email(),
});
