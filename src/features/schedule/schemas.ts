import { z } from "zod";

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date");
const minutes = z.coerce.number().int().min(0).max(24 * 60);

export const walkInSchema = z.object({
  venueId: z.string().min(1),
  courtId: z.string().min(1),
  date,
  start: minutes,
  slots: z.coerce.number().int().min(1).max(8),
  guestName: z.string().trim().min(2, "Enter the player's name").max(80),
  guestPhone: z
    .string()
    .trim()
    .max(20)
    .regex(/^[+\d\s-]*$/, "Digits, spaces, + or - only")
    .optional()
    .or(z.literal("")),
});

export const courtBlockSchema = z
  .object({
    venueId: z.string().min(1),
    courtId: z.string().min(1),
    allCourts: z.enum(["on"]).optional(),
    date,
    start: minutes,
    end: minutes,
    kind: z.enum(["MAINTENANCE", "COACHING", "EVENT", "PRIVATE", "CLOSED"]),
    title: z.string().trim().max(60).optional(),
    note: z.string().trim().max(300).optional(),
  })
  .refine((v) => v.end > v.start, { path: ["end"], message: "End must be after start" })
  .refine((v) => v.kind !== "EVENT" || !!v.title, { path: ["title"], message: "Events need a title players will see" });

export type WalkInInput = z.infer<typeof walkInSchema>;
export type CourtBlockInput = z.infer<typeof courtBlockSchema>;
