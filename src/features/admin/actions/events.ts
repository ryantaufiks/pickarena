"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import type { ActionState } from "@/lib/action-state";
import { fromZonedTime } from "date-fns-tz";
import { assertVenueInOrg, requireOrgAccess } from "../access";
import { eventSchema } from "../schemas";
import { validationFailed } from "./helpers";

export async function createEventAction(orgSlug: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const { org } = await requireOrgAccess(orgSlug, "MANAGER");
  const parsed = eventSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationFailed(parsed.error);
  const { venueId, title, subtitle, date, time } = parsed.data;
  await assertVenueInOrg(venueId, org.id);
  const venue = await db.venue.findUniqueOrThrow({ where: { id: venueId }, select: { timezone: true } });

  const startsAt = fromZonedTime(`${date}T${time}:00`, venue.timezone);
  if (startsAt <= new Date()) return { fieldErrors: { date: ["Pick a date and time in the future"] } };

  await db.event.create({ data: { venueId, title, subtitle: subtitle || null, startsAt } });
  revalidatePath(`/admin/o/${orgSlug}/events`);
  return { ok: true, message: "Event published" };
}

export async function deleteEventAction(orgSlug: string, eventId: string): Promise<ActionState> {
  const { org } = await requireOrgAccess(orgSlug, "MANAGER");
  const { count } = await db.event.deleteMany({ where: { id: eventId, venue: { orgId: org.id } } });
  if (!count) return { error: "Event not found" };
  revalidatePath(`/admin/o/${orgSlug}/events`);
  return { ok: true, message: "Event removed" };
}
