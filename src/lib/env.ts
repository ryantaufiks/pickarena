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
  /** Simulated checkout for venues without HitPay. Always on in dev; opt-in in production. */
  ALLOW_MOCK_PAYMENTS: z.enum(["true", "false"]).optional(),
  /** Where uploaded images are stored (served at /media). Back this up with the database. */
  UPLOAD_DIR: z.string().optional().default("storage/uploads"),
  /** Web Push keys (npx web-push generate-vapid-keys). Push is off when unset. */
  VAPID_PUBLIC_KEY: z.string().optional().default(""),
  VAPID_PRIVATE_KEY: z.string().optional().default(""),
  /** Contact for push services: mailto: or https: URL. Defaults to APP_URL. */
  VAPID_SUBJECT: z.string().optional().default(""),
});

const parsed = schema.parse(process.env);

export const env = {
  ...parsed,
  MOCK_PAYMENTS: parsed.ALLOW_MOCK_PAYMENTS ? parsed.ALLOW_MOCK_PAYMENTS === "true" : process.env.NODE_ENV !== "production",
};
