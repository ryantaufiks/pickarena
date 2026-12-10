import { z } from "zod";

export const leadSchema = z.object({
  name: z.string().trim().min(2, "Tell us your name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(120),
  phone: z
    .string()
    .trim()
    .max(30)
    .regex(/^[+\d][\d\s-]{6,}$/, "Enter a valid phone number")
    .optional()
    .or(z.literal("")),
  company: z.string().trim().min(2, "Tell us your venue or company").max(120),
  courts: z.coerce.number().int().min(1).max(500).optional().or(z.literal("").transform(() => undefined)),
  message: z.string().trim().max(1000).optional().or(z.literal("")),
  consent: z.literal("on", { message: "Please agree so we can contact you" }),
  /** Honeypot — real people never fill this in. */
  website: z.string().max(0).optional().or(z.literal("")),
});
