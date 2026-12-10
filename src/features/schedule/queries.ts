import "server-only";
import type { BookingStatus, CourtBlockKind, CourtSurface, OrderStatus, PaymentProvider } from "@prisma/client";
import { releaseExpiredHolds } from "@/features/booking/holds";
import { slotStarts } from "@/features/booking/availability";
import { customerOf } from "@/features/booking/customer";
import { priceForSlot } from "@/features/booking/pricing";
import { db } from "@/lib/db";
import { formatMinutes, zonedDateTime } from "@/lib/time";

export type ScheduleBooking = {
  id: string;
  orderId: string;
  courtId: string;
  start: number;
  end: number;
  status: BookingStatus;
  orderStatus: OrderStatus;
  provider: PaymentProvider;
  reference: string;
  customer: string;
  contact: string;
  isWalkIn: boolean;
  priceCents: number;
};

export type ScheduleBlock = {
  id: string;
  courtId: string;
  start: number;
  end: number;
  kind: CourtBlockKind;
  title: string | null;
  note: string | null;
  createdBy: string | null;
};

export type ScheduleDay = {
  date: string;
  venue: { id: string; name: string; timezone: string; openHour: number; closeHour: number; slotMinutes: number };
  courts: { id: string; name: string; surface: CourtSurface }[];
  slots: { start: number; label: string; priceCents: number; priceLabel: string }[];
  bookings: ScheduleBooking[];
  blocks: ScheduleBlock[];
};

export function listScheduleVenues(orgId: string) {
  return db.venue.findMany({ where: { orgId }, orderBy: { name: "asc" }, select: { id: true, name: true } });
}

/** Everything on a venue's courts for one local day, in minutes from local midnight. */
export async function getScheduleDay(orgId: string, venueId: string, date: string): Promise<ScheduleDay | null> {
  await releaseExpiredHolds();
  const venue = await db.venue.findFirst({
    where: { id: venueId, orgId },
    include: { courts: { where: { isActive: true }, orderBy: { sortOrder: "asc" } }, priceRules: true },
  });
  if (!venue) return null;

  const tz = venue.timezone;
  const dayStart = zonedDateTime(date, 0, tz);
  const dayEnd = zonedDateTime(date, 24 * 60, tz);
  const courtIds = venue.courts.map((c) => c.id);
  const range = { courtId: { in: courtIds }, startAt: { lt: dayEnd }, endAt: { gt: dayStart } };
  const toMinutes = (d: Date) => Math.min(24 * 60, Math.max(0, Math.round((d.getTime() - dayStart.getTime()) / 60_000)));

  const [bookings, blocks] = await Promise.all([
    db.booking.findMany({
      where: { ...range, status: { in: ["PENDING", "CONFIRMED"] } },
      include: {
        order: {
          select: {
            id: true,
            reference: true,
            status: true,
            provider: true,
            guestName: true,
            guestPhone: true,
            user: { select: { name: true, email: true, phone: true } },
          },
        },
      },
    }),
    db.courtBlock.findMany({ where: range, include: { createdBy: { select: { name: true } } } }),
  ]);

  return {
    date,
    venue: { id: venue.id, name: venue.name, timezone: tz, openHour: venue.openHour, closeHour: venue.closeHour, slotMinutes: venue.slotMinutes },
    courts: venue.courts.map((c) => ({ id: c.id, name: c.name, surface: c.surface })),
    slots: slotStarts(venue.openHour, venue.closeHour, venue.slotMinutes).map((start) => {
      const price = priceForSlot(venue.priceRules, venue.basePriceCents, date, start, venue.slotMinutes);
      return { start, label: formatMinutes(start), priceCents: price.priceCents, priceLabel: price.label };
    }),
    bookings: bookings.map((b) => {
      const customer = customerOf(b.order);
      return {
        id: b.id,
        orderId: b.order.id,
        courtId: b.courtId,
        start: toMinutes(b.startAt),
        end: toMinutes(b.endAt),
        status: b.status,
        orderStatus: b.order.status,
        provider: b.order.provider,
        reference: b.order.reference,
        customer: customer.name,
        contact: customer.contact,
        isWalkIn: customer.isWalkIn,
        priceCents: b.priceCents,
      };
    }),
    blocks: blocks.map((b) => ({
      id: b.id,
      courtId: b.courtId,
      start: toMinutes(b.startAt),
      end: toMinutes(b.endAt),
      kind: b.kind,
      title: b.title,
      note: b.note,
      createdBy: b.createdBy?.name ?? null,
    })),
  };
}
