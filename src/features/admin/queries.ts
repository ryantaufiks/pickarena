import "server-only";
import { addDays } from "date-fns";
import type { OrderStatus, Prisma } from "@prisma/client";
import { releaseExpiredHolds } from "@/features/booking/holds";
import { db } from "@/lib/db";
import { DEFAULT_TZ, todayIn, zonedDateTime } from "@/lib/time";

const TZ = DEFAULT_TZ;

function dayRange(date: string) {
  return { start: zonedDateTime(date, 0, TZ), end: zonedDateTime(date, 24 * 60, TZ) };
}

export async function getDashboard(orgId: string) {
  await releaseExpiredHolds();
  const today = todayIn(TZ);
  const { start: todayStart, end: todayEnd } = dayRange(today);
  const monthStart = zonedDateTime(`${today.slice(0, 8)}01`, 0, TZ);
  const chartStart = zonedDateTime(addDays(new Date(`${today}T00:00:00Z`), -13).toISOString().slice(0, 10), 0, TZ);

  const venueFilter = { venue: { orgId } };
  const [venues, todayBookings, monthRevenue, pendingCount, upcoming, recentPaid] = await Promise.all([
    db.venue.findMany({
      where: { orgId },
      orderBy: { name: "asc" },
      include: { courts: { where: { isActive: true }, orderBy: { sortOrder: "asc" } } },
    }),
    db.booking.findMany({
      where: { status: "CONFIRMED", court: venueFilter, startAt: { gte: todayStart, lt: todayEnd } },
      select: { courtId: true, startAt: true, endAt: true, court: { select: { venueId: true } } },
    }),
    db.order.aggregate({
      where: { ...venueFilter, status: "PAID", paidAt: { gte: monthStart } },
      _sum: { totalCents: true },
      _count: true,
    }),
    db.order.count({ where: { ...venueFilter, status: "PENDING" } }),
    db.booking.findMany({
      where: { status: "CONFIRMED", court: venueFilter, startAt: { gte: new Date() } },
      orderBy: { startAt: "asc" },
      take: 8,
      include: {
        court: { select: { name: true, venue: { select: { name: true } } } },
        order: { select: { reference: true, guestName: true, user: { select: { name: true } } } },
      },
    }),
    db.order.findMany({
      where: { ...venueFilter, status: "PAID", paidAt: { gte: chartStart } },
      select: { paidAt: true, totalCents: true },
    }),
  ]);

  const openMinutes = venues.reduce((sum, v) => sum + v.courts.length * (v.closeHour - v.openHour) * 60, 0);
  const bookedMinutes = todayBookings.reduce((sum, b) => sum + (b.endAt.getTime() - b.startAt.getTime()) / 60_000, 0);

  const revenueByDay = Array.from({ length: 14 }, (_, i) => {
    const date = addDays(new Date(`${today}T00:00:00Z`), i - 13).toISOString().slice(0, 10);
    const { start, end } = dayRange(date);
    const cents = recentPaid
      .filter((o) => o.paidAt && o.paidAt >= start && o.paidAt < end)
      .reduce((s, o) => s + o.totalCents, 0);
    return { date, cents };
  });

  return {
    today,
    venues,
    todayBookings,
    stats: {
      bookingsToday: todayBookings.length,
      revenueMonthCents: monthRevenue._sum.totalCents ?? 0,
      paidOrdersMonth: monthRevenue._count,
      utilization: openMinutes ? Math.round((bookedMinutes / openMinutes) * 100) : 0,
      pendingCount,
    },
    upcoming,
    revenueByDay,
  };
}

export type BookingFilters = { venueId?: string; date?: string; status?: OrderStatus };

export async function listOrgOrders(orgId: string, filters: BookingFilters) {
  await releaseExpiredHolds();
  const where: Prisma.OrderWhereInput = { venue: { orgId } };
  if (filters.venueId) where.venueId = filters.venueId;
  if (filters.status) where.status = filters.status;
  if (filters.date) {
    const { start, end } = dayRange(filters.date);
    where.bookings = { some: { startAt: { gte: start, lt: end } } };
  }
  return db.order.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      user: { select: { name: true, email: true, phone: true } },
      venue: { select: { name: true, timezone: true } },
      bookings: { orderBy: { startAt: "asc" }, include: { court: { select: { name: true } } } },
    },
  });
}

export function listOrgVenues(orgId: string) {
  return db.venue.findMany({
    where: { orgId },
    orderBy: { name: "asc" },
    include: { _count: { select: { courts: true, events: true, orders: true } } },
  });
}

export function getOrgVenue(orgId: string, venueId: string) {
  return db.venue.findFirst({
    where: { id: venueId, orgId },
    include: {
      courts: { orderBy: { sortOrder: "asc" }, include: { _count: { select: { bookings: true } } } },
      priceRules: { orderBy: [{ priority: "desc" }, { startHour: "asc" }] },
      photos: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { id: true, url: true } },
      _count: { select: { orders: true, events: true } },
    },
  });
}

/** Upcoming events soonest first, then past events most recent first. */
export async function listOrgEvents(orgId: string) {
  const now = new Date();
  const include = { venue: { select: { name: true, timezone: true } } } as const;
  const [upcoming, past] = await Promise.all([
    db.event.findMany({ where: { venue: { orgId }, startsAt: { gte: now } }, orderBy: { startsAt: "asc" }, include }),
    db.event.findMany({ where: { venue: { orgId }, startsAt: { lt: now } }, orderBy: { startsAt: "desc" }, take: 20, include }),
  ]);
  return { upcoming, past };
}

export function getOrgSettings(orgId: string) {
  return db.organization.findUniqueOrThrow({
    where: { id: orgId },
    include: {
      members: { include: { user: { select: { name: true, email: true } } }, orderBy: { role: "asc" } },
    },
  });
}

export function listAllOrgsWithCounts() {
  return db.organization.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: { select: { venues: true, members: true } },
      members: { where: { role: "OWNER" }, include: { user: { select: { name: true, email: true } } } },
    },
  });
}
