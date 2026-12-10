import "server-only";
import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  APP_URL: z.string().url().default("http://localhost:3070"),
  AUTH_SECRET: z.string().min(32, "AUTH_SECRET must be at least 32 characters"),
  HITPAY_ENV: z.enum(["sandbox", "production"]).default("sandbox"),
  HITPAY_API_KEY: z.string().optional().default(""),
  HITPAY_SALT: z.string().optional().default(""),
  BOOKING_HOLD_MINUTES: z.coerce.number().int().positive().default(15),
});

export const env = schema.parse(process.env);
