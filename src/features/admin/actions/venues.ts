"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { deleteFolder } from "@/lib/uploads";
import type { ActionState } from "@/lib/action-state";
import { assertVenueInOrg, requireOrgAccess } from "../access";
import { courtSchema, priceRuleSchema, venueSchema } from "../schemas";
import { isUniqueViolation, validationFailed } from "./helpers";

function venueData(formData: FormData) {
  return venueSchema.safeParse(Object.fromEntries(formData));
}

export async function createVenueAction(orgSlug: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const { org } = await requireOrgAccess(orgSlug, "OWNER");
  const parsed = venueData(formData);
  if (!parsed.success) return validationFailed(parsed.error);
  const { basePrice, ...data } = parsed.data;

  let venueId: string;
  try {
    const venue = await db.venue.create({
      data: {
        ...data,
        description: data.description || null,
        basePriceCents: basePrice,
        orgId: org.id,
        courts: { create: [{ name: "Court 1", sortOrder: 0 }] },
      },
    });
    venueId = venue.id;
  } catch (error) {
    if (isUniqueViolation(error)) return { fieldErrors: { slug: ["This URL is already taken"] } };
    throw error;
  }
  redirect(`/admin/o/${orgSlug}/venues/${venueId}`);
}

export async function updateVenueAction(
  orgSlug: string,
  venueId: string,
  _: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { org } = await requireOrgAccess(orgSlug, "MANAGER");
  await assertVenueInOrg(venueId, org.id);
  const parsed = venueData(formData);
  if (!parsed.success) return validationFailed(parsed.error);
  const { basePrice, ...data } = parsed.data;

  try {
    await db.venue.update({
      where: { id: venueId },
      data: { ...data, description: data.description || null, basePriceCents: basePrice },
    });
  } catch (error) {
    if (isUniqueViolation(error)) return { fieldErrors: { slug: ["This URL is already taken"] } };
    throw error;
  }
  revalidatePath(`/admin/o/${orgSlug}/venues`, "layout");
  return { ok: true, message: "Venue saved" };
}

export async function addCourtAction(orgSlug: string, venueId: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const { org } = await requireOrgAccess(orgSlug, "MANAGER");
  await assertVenueInOrg(venueId, org.id);
  const parsed = courtSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationFailed(parsed.error);

  if (await courtNameTaken(venueId, parsed.data.name)) return { fieldErrors: { name: ["Another court already uses this name"] } };
  const count = await db.court.count({ where: { venueId } });
  await db.court.create({ data: { ...parsed.data, venueId, sortOrder: count } });
  revalidatePath(`/admin/o/${orgSlug}`, "layout");
  return { ok: true, message: "Court added" };
}

function courtNameTaken(venueId: string, name: string, exceptId?: string) {
  return db.court
    .count({ where: { venueId, name: { equals: name, mode: "insensitive" }, ...(exceptId ? { id: { not: exceptId } } : {}) } })
    .then((n) => n > 0);
}

export async function updateCourtAction(orgSlug: string, courtId: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const { org } = await requireOrgAccess(orgSlug, "MANAGER");
  const court = await db.court.findFirst({ where: { id: courtId, venue: { orgId: org.id } } });
  if (!court) return { error: "Court not found" };
  const parsed = courtSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationFailed(parsed.error);
  if (await courtNameTaken(court.venueId, parsed.data.name, court.id)) {
    return { fieldErrors: { name: ["Another court already uses this name"] } };
  }

  await db.court.update({ where: { id: courtId }, data: parsed.data });
  revalidatePath(`/admin/o/${orgSlug}`, "layout");
  return { ok: true, message: "Court saved" };
}

/**
 * Deletes a court that has never been booked. Bookings cascade with the court,
 * so a court with any booking history must be closed instead to keep orders intact.
 */
export async function deleteCourtAction(orgSlug: string, courtId: string): Promise<ActionState> {
  const { org } = await requireOrgAccess(orgSlug, "MANAGER");
  const court = await db.court.findFirst({
    where: { id: courtId, venue: { orgId: org.id } },
    select: { id: true, name: true, venueId: true, _count: { select: { bookings: true } } },
  });
  if (!court) return { error: "Court not found" };
  if (court._count.bookings > 0) {
    return { error: `${court.name} has booking history — switch it off instead so past orders stay intact` };
  }
  if ((await db.court.count({ where: { venueId: court.venueId } })) <= 1) {
    return { error: "A venue needs at least one court" };
  }

  await db.court.delete({ where: { id: court.id } });
  await deleteFolder(`courts/${court.id}`);
  revalidatePath(`/admin/o/${orgSlug}`, "layout");
  return { ok: true, message: `${court.name} deleted` };
}

export async function toggleCourtAction(orgSlug: string, courtId: string, isActive: boolean): Promise<ActionState> {
  const { org } = await requireOrgAccess(orgSlug, "MANAGER");
  const court = await db.court.findFirst({ where: { id: courtId, venue: { orgId: org.id } } });
  if (!court) return { error: "Court not found" };
  await db.court.update({ where: { id: courtId }, data: { isActive } });
  revalidatePath(`/admin/o/${orgSlug}`, "layout");
  if (isActive) return { ok: true, message: `${court.name} is open for booking` };

  const upcoming = await db.booking.count({ where: { courtId, status: "CONFIRMED", startAt: { gte: new Date() } } });
  return {
    ok: true,
    message: upcoming
      ? `${court.name} closed — ${upcoming === 1 ? "1 upcoming booking still stands" : `${upcoming} upcoming bookings still stand`}; cancel in Bookings if needed`
      : `${court.name} closed for booking`,
  };
}

export async function addPriceRuleAction(orgSlug: string, venueId: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const { org } = await requireOrgAccess(orgSlug, "MANAGER");
  await assertVenueInOrg(venueId, org.id);
  const parsed = priceRuleSchema.safeParse({
    ...Object.fromEntries(formData),
    daysOfWeek: formData.getAll("daysOfWeek"),
  });
  if (!parsed.success) return validationFailed(parsed.error);
  const { price, ...rule } = parsed.data;

  await db.priceRule.create({ data: { ...rule, priceCents: price, venueId } });
  revalidatePath(`/admin/o/${orgSlug}/venues/${venueId}`);
  return { ok: true, message: "Price rule added" };
}

export async function updatePriceRuleAction(orgSlug: string, ruleId: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const { org } = await requireOrgAccess(orgSlug, "MANAGER");
  const rule = await db.priceRule.findFirst({ where: { id: ruleId, venue: { orgId: org.id } } });
  if (!rule) return { error: "Rule not found" };
  const parsed = priceRuleSchema.safeParse({
    ...Object.fromEntries(formData),
    daysOfWeek: formData.getAll("daysOfWeek"),
  });
  if (!parsed.success) return validationFailed(parsed.error);
  const { price, ...data } = parsed.data;

  await db.priceRule.update({ where: { id: ruleId }, data: { ...data, priceCents: price } });
  revalidatePath(`/admin/o/${orgSlug}/venues/${rule.venueId}`);
  return { ok: true, message: "Price rule saved" };
}

export async function deletePriceRuleAction(orgSlug: string, ruleId: string): Promise<ActionState> {
  const { org } = await requireOrgAccess(orgSlug, "MANAGER");
  const rule = await db.priceRule.findFirst({ where: { id: ruleId, venue: { orgId: org.id } } });
  if (!rule) return { error: "Rule not found" };
  await db.priceRule.delete({ where: { id: ruleId } });
  revalidatePath(`/admin/o/${orgSlug}/venues/${rule.venueId}`);
  return { ok: true, message: "Price rule removed" };
}

/**
 * Owner-only. Deletes a venue that has never taken an order, with its courts,
 * price rules, events and blocks. Venues with order history must be hidden
 * instead (orders reference the venue and are kept for accounting).
 */
export async function deleteVenueAction(orgSlug: string, venueId: string, confirmName: string): Promise<ActionState> {
  const { org } = await requireOrgAccess(orgSlug, "OWNER");
  const venue = await db.venue.findFirst({
    where: { id: venueId, orgId: org.id },
    select: { id: true, name: true, courts: { select: { id: true } }, _count: { select: { orders: true } } },
  });
  if (!venue) return { error: "Venue not found" };
  if (confirmName.trim() !== venue.name) return { error: "Type the venue name exactly to confirm" };
  if (venue._count.orders > 0) {
    return { error: `${venue.name} has order history — hide it instead so past bookings and revenue stay intact` };
  }

  await db.venue.delete({ where: { id: venue.id } });
  await Promise.all([
    deleteFolder(`venues/${venue.id}`),
    deleteFolder(`events/${venue.id}`),
    ...venue.courts.map((c) => deleteFolder(`courts/${c.id}`)),
  ]);
  revalidatePath(`/admin/o/${orgSlug}`, "layout");
  redirect(`/admin/o/${orgSlug}/venues?deleted=${encodeURIComponent(venue.name)}`);
}
