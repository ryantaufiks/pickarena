import "server-only";
import { randomBytes } from "node:crypto";
import { BookingError, isOverlapViolation } from "@/features/booking/errors";
import { slotStarts } from "@/features/booking/availability";
import { releaseExpiredHolds } from "@/features/booking/holds";
import { priceForSlot } from "@/features/booking/pricing";
import { db } from "@/lib/db";
import { zonedDateTime } from "@/lib/time";
import type { CourtBlockInput, WalkInInput } from "./schemas";

function newReference(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return `PH-${Array.from(randomBytes(6), (b) => alphabet[b % alphabet.length]).join("")}`;
}

async function venueWithCourt(orgId: string, venueId: string, courtId: string) {
  const venue = await db.venue.findFirst({
    where: { id: venueId, orgId },
    include: { courts: { where: { isActive: true } }, priceRules: true },
  });
  if (!venue || !venue.courts.some((c) => c.id === courtId)) throw new BookingError("Court not found");
  return venue;
}

/**
 * Front-desk booking: paid at the counter, confirmed immediately.
 * Allowed for a slot already in progress (players walking in now), not for one that has ended.
 */
export async function createWalkIn(orgId: string, staffId: string, input: WalkInInput) {
  const venue = await venueWithCourt(orgId, input.venueId, input.courtId);
  const valid = new Set(slotStarts(venue.openHour, venue.closeHour, venue.slotMinutes));
  const starts = Array.from({ length: input.slots }, (_, i) => input.start + i * venue.slotMinutes);
  if (!starts.every((s) => valid.has(s))) throw new BookingError("That time is outside opening hours");

  const tz = venue.timezone;
  const endMinutes = input.start + input.slots * venue.slotMinutes;
  const endAt = zonedDateTime(input.date, endMinutes, tz);
  if (endAt.getTime() <= Date.now()) throw new BookingError("That time has already passed");

  const priceCents = starts.reduce(
    (sum, s) => sum + priceForSlot(venue.priceRules, venue.basePriceCents, input.date, s, venue.slotMinutes).priceCents,
    0,
  );
  await releaseExpiredHolds();

  const now = new Date();
  try {
    return await db.order.create({
      data: {
        reference: newReference(),
        venueId: venue.id,
        guestName: input.guestName,
        guestPhone: input.guestPhone || null,
        createdById: staffId,
        totalCents: priceCents,
        provider: "COUNTER",
        status: "PAID",
        paidAt: now,
        expiresAt: now,
        bookings: {
          create: {
            courtId: input.courtId,
            startAt: zonedDateTime(input.date, input.start, tz),
            endAt,
            priceCents,
            status: "CONFIRMED",
          },
        },
      },
    });
  } catch (error) {
    if (isOverlapViolation(error)) throw new BookingError("That court is already taken for part of this time");
    throw error;
  }
}

/** Blocks one court (or every active court of the venue) for a window of the day. */
export async function createCourtBlocks(orgId: string, staffId: string, input: CourtBlockInput) {
  const venue = await venueWithCourt(orgId, input.venueId, input.courtId);
  const courtIds = input.allCourts ? venue.courts.map((c) => c.id) : [input.courtId];
  const startAt = zonedDateTime(input.date, input.start, venue.timezone);
  const endAt = zonedDateTime(input.date, input.end, venue.timezone);
  await releaseExpiredHolds();

  try {
    await db.courtBlock.createMany({
      data: courtIds.map((courtId) => ({
        courtId,
        startAt,
        endAt,
        kind: input.kind,
        title: input.title || null,
        note: input.note || null,
        createdById: staffId,
      })),
    });
    return courtIds.length;
  } catch (error) {
    if (isOverlapViolation(error)) {
      throw new BookingError(
        error instanceof Error && error.message.includes("court_has_bookings")
          ? "There are bookings in that window — cancel or move them first"
          : "That window overlaps an existing block",
      );
    }
    throw error;
  }
}

export async function deleteCourtBlock(orgId: string, blockId: string) {
  const { count } = await db.courtBlock.deleteMany({ where: { id: blockId, court: { venue: { orgId } } } });
  if (!count) throw new BookingError("Block not found");
}
