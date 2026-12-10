import "server-only";
import type { CourtBlockKind } from "@prisma/client";
import { db } from "@/lib/db";
import { formatMinutes, zonedDateTime } from "@/lib/time";
import { publicBlockLabel } from "@/features/schedule/kinds";
import type { VenueDetail } from "@/features/venues/queries";
import { releaseExpiredHolds } from "./holds";
import { priceForSlot } from "./pricing";

export type SlotState = "available" | "booked" | "blocked" | "past";

export type AvailabilitySlot = {
  start: number; // minutes from local midnight
  label: string;
  priceCents: number;
  priceLabel: string;
};

export type BlockReason = { label: string; kind: CourtBlockKind };

export type CourtAvailability = {
  id: string;
  name: string;
  surface: "INDOOR" | "OUTDOOR";
  states: Record<number, SlotState>;
  /** Why a slot is "blocked", e.g. Maintenance or an event title. Internal notes are never included. */
  reasons: Record<number, BlockReason>;
};

export type Availability = {
  date: string;
  slotMinutes: number;
  slots: AvailabilitySlot[];
  courts: CourtAvailability[];
};

export function slotStarts(openHour: number, closeHour: number, slotMinutes: number): number[] {
  const starts: number[] = [];
  for (let m = openHour * 60; m + slotMinutes <= closeHour * 60; m += slotMinutes) starts.push(m);
  return starts;
}

export async function getAvailability(venue: VenueDetail, date: string): Promise<Availability> {
  await releaseExpiredHolds();

  const tz = venue.timezone;
  const starts = slotStarts(venue.openHour, venue.closeHour, venue.slotMinutes);
  const dayStart = zonedDateTime(date, 0, tz);
  const dayEnd = zonedDateTime(date, 24 * 60, tz);
  const now = Date.now();

  const range = { startAt: { lt: dayEnd }, endAt: { gt: dayStart } };
  const courtIds = venue.courts.map((c) => c.id);
  const blocks = await db.courtBlock.findMany({
    where: { courtId: { in: courtIds }, ...range },
    select: { courtId: true, startAt: true, endAt: true, kind: true, title: true },
  });
  const bookings = await db.booking.findMany({
    where: {
      courtId: { in: courtIds },
      status: { in: ["PENDING", "CONFIRMED"] },
      ...range,
    },
    select: { courtId: true, startAt: true, endAt: true },
  });

  const slots = starts.map((start) => {
    const price = priceForSlot(venue.priceRules, venue.basePriceCents, date, start, venue.slotMinutes);
    return { start, label: formatMinutes(start), priceCents: price.priceCents, priceLabel: price.label };
  });

  const courts = venue.courts.map((court) => {
    const courtBookings = bookings.filter((b) => b.courtId === court.id);
    const courtBlocks = blocks.filter((b) => b.courtId === court.id);
    const states: Record<number, SlotState> = {};
    const reasons: Record<number, BlockReason> = {};
    for (const start of starts) {
      const slotStart = zonedDateTime(date, start, tz);
      const slotEnd = zonedDateTime(date, start + venue.slotMinutes, tz);
      const overlaps = (r: { startAt: Date; endAt: Date }) => r.startAt < slotEnd && r.endAt > slotStart;
      const block = courtBlocks.find(overlaps);
      if (slotStart.getTime() <= now) states[start] = "past";
      else if (block) {
        states[start] = "blocked";
        reasons[start] = { label: publicBlockLabel(block), kind: block.kind };
      } else if (courtBookings.some(overlaps)) states[start] = "booked";
      else states[start] = "available";
    }
    return { id: court.id, name: court.name, surface: court.surface, states, reasons };
  });

  return { date, slotMinutes: venue.slotMinutes, slots, courts };
}
