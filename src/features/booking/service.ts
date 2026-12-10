import "server-only";
import { randomBytes } from "node:crypto";
import { addDays } from "date-fns";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { todayIn, zonedDateTime } from "@/lib/time";
import { slotStarts } from "./availability";
import { BookingError, isOverlapViolation } from "./errors";
import { releaseExpiredHolds } from "./holds";
import { priceForSlot } from "./pricing";
import { MAX_DAYS_AHEAD, type CheckoutInput } from "./schemas";

type BookingDraft = { courtId: string; start: number; end: number; priceCents: number };

function newReference(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(6);
  return `PA-${Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("")}`;
}

/** Joins back-to-back slots on the same court into a single booking. */
function mergeAdjacent(drafts: BookingDraft[]): BookingDraft[] {
  const sorted = [...drafts].sort((a, b) => a.courtId.localeCompare(b.courtId) || a.start - b.start);
  return sorted.reduce<BookingDraft[]>((acc, d) => {
    const last = acc.at(-1);
    if (last && last.courtId === d.courtId && last.end === d.start) {
      last.end = d.end;
      last.priceCents += d.priceCents;
    } else acc.push({ ...d });
    return acc;
  }, []);
}

/**
 * Validates the requested slots, prices them server-side and places a
 * time-limited hold (PENDING order + bookings). Payment is started separately.
 */
export async function createPendingOrder(userId: string, input: CheckoutInput) {
  const venue = await db.venue.findFirst({
    where: { id: input.venueId, isPublished: true },
    include: { courts: { where: { isActive: true } }, priceRules: true },
  });
  if (!venue) throw new BookingError("Venue not found");

  const tz = venue.timezone;
  const today = todayIn(tz);
  const lastDay = addDays(new Date(`${today}T00:00:00Z`), MAX_DAYS_AHEAD).toISOString().slice(0, 10);
  if (input.date < today || input.date > lastDay) {
    throw new BookingError(`Bookings open up to ${MAX_DAYS_AHEAD} days ahead`);
  }

  const validStarts = new Set(slotStarts(venue.openHour, venue.closeHour, venue.slotMinutes));
  const courtIds = new Set(venue.courts.map((c) => c.id));
  const seen = new Set<string>();
  const now = Date.now();

  const drafts: BookingDraft[] = input.items.map(({ courtId, start }) => {
    const key = `${courtId}:${start}`;
    if (seen.has(key)) throw new BookingError("Duplicate slot selected");
    seen.add(key);
    if (!courtIds.has(courtId)) throw new BookingError("Court is not available");
    if (!validStarts.has(start)) throw new BookingError("Invalid time slot");
    if (zonedDateTime(input.date, start, tz).getTime() <= now) {
      throw new BookingError("One of the selected slots has already started");
    }
    const { priceCents } = priceForSlot(venue.priceRules, venue.basePriceCents, input.date, start, venue.slotMinutes);
    return { courtId, start, end: start + venue.slotMinutes, priceCents };
  });

  const bookings = mergeAdjacent(drafts);
  const totalCents = bookings.reduce((sum, b) => sum + b.priceCents, 0);

  const provider = env.HITPAY_API_KEY || (await orgHasHitpay(venue.orgId)) ? "HITPAY" : "MOCK";
  if (provider === "MOCK" && !env.MOCK_PAYMENTS) {
    throw new BookingError("Online booking isn't available at this venue yet — please contact the venue");
  }

  await releaseExpiredHolds();

  try {
    return await db.order.create({
      data: {
        reference: newReference(),
        userId,
        venueId: venue.id,
        totalCents,
        provider,
        expiresAt: new Date(now + env.BOOKING_HOLD_MINUTES * 60_000),
        bookings: {
          create: bookings.map((b) => ({
            courtId: b.courtId,
            startAt: zonedDateTime(input.date, b.start, tz),
            endAt: zonedDateTime(input.date, b.end, tz),
            priceCents: b.priceCents,
          })),
        },
      },
    });
  } catch (error) {
    if (isOverlapViolation(error)) {
      throw new BookingError("Sorry, one of those slots was just taken. Please pick another.");
    }
    throw error;
  }
}

async function orgHasHitpay(orgId: string) {
  const org = await db.organization.findUnique({ where: { id: orgId }, select: { hitpayApiKey: true } });
  return !!org?.hitpayApiKey;
}

export async function cancelPendingOrder(orderId: string, userId: string) {
  return db.$transaction(async (tx) => {
    const { count } = await tx.order.updateMany({
      where: { id: orderId, userId, status: "PENDING" },
      data: { status: "CANCELLED" },
    });
    if (count === 0) throw new BookingError("This booking can no longer be cancelled");
    await tx.booking.updateMany({ where: { orderId }, data: { status: "CANCELLED" } });
  });
}
