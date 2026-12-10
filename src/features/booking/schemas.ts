import { z } from "zod";

export const MAX_SLOTS_PER_ORDER = 8;
export const MAX_DAYS_AHEAD = 30;

export const checkoutSchema = z.object({
  venueId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  items: z
    .array(z.object({ courtId: z.string().min(1), start: z.number().int().min(0).max(24 * 60) }))
    .min(1, "Select at least one slot")
    .max(MAX_SLOTS_PER_ORDER, `You can book up to ${MAX_SLOTS_PER_ORDER} slots at once`),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
