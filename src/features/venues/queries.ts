import "server-only";
import { db } from "@/lib/db";

export async function listPublishedVenues() {
  return db.venue.findMany({
    where: { isPublished: true },
    orderBy: [{ area: "asc" }, { name: "asc" }],
    include: {
      org: { select: { name: true } },
      courts: { where: { isActive: true }, select: { surface: true } },
      _count: { select: { courts: { where: { isActive: true } } } },
      priceRules: { select: { priceCents: true } },
    },
  });
}

export async function getVenueBySlug(slug: string) {
  return db.venue.findFirst({
    where: { slug, isPublished: true },
    include: {
      org: { select: { id: true, name: true } },
      courts: { where: { isActive: true }, orderBy: { sortOrder: "asc" } },
      photos: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { id: true, url: true, width: true, height: true } },
      priceRules: { orderBy: [{ priority: "desc" }, { startHour: "asc" }] },
      events: {
        where: { isPublished: true, startsAt: { gte: new Date() } },
        orderBy: { startsAt: "asc" },
        take: 6,
      },
    },
  });
}

export type VenueDetail = NonNullable<Awaited<ReturnType<typeof getVenueBySlug>>>;

export function listUpcomingEvents(take = 8) {
  return db.event.findMany({
    where: { isPublished: true, startsAt: { gte: new Date() }, venue: { isPublished: true } },
    orderBy: { startsAt: "asc" },
    take,
    include: { venue: { select: { name: true, slug: true, area: true, timezone: true } } },
  });
}

export type UpcomingEvent = Awaited<ReturnType<typeof listUpcomingEvents>>[number];
