import { PrismaClient, type CourtSurface } from "@prisma/client";
import bcrypt from "bcryptjs";
import { addDays } from "date-fns";
import { fromZonedTime } from "date-fns-tz";
import { formatInTimeZone } from "date-fns-tz";
import { PHOTOS } from "../src/lib/photos";

const db = new PrismaClient();
const TZ = "Asia/Singapore";

// Local demo accounts (test values only — see README).
const DEMO_PASSWORD = "password123";

const WEEKDAYS = [1, 2, 3, 4, 5];
const WEEKEND = [0, 6];

function sgDate(daysFromToday: number, hour: number) {
  const date = formatInTimeZone(addDays(new Date(), daysFromToday), TZ, "yyyy-MM-dd");
  return fromZonedTime(`${date}T${String(hour).padStart(2, "0")}:00:00`, TZ);
}

function priceRules(offPeak: number, peak: number, weekend: number) {
  return [
    { label: "Off-peak", daysOfWeek: WEEKDAYS, startHour: 7, endHour: 17, priceCents: offPeak, priority: 1 },
    { label: "Peak", daysOfWeek: WEEKDAYS, startHour: 17, endHour: 23, priceCents: peak, priority: 1 },
    { label: "Weekend", daysOfWeek: WEEKEND, startHour: 7, endHour: 23, priceCents: weekend, priority: 2 },
  ];
}

function courts(count: number, surface: CourtSurface) {
  return Array.from({ length: count }, (_, i) => ({ name: `Court ${i + 1}`, surface, sortOrder: i }));
}

async function main() {
  await db.$transaction([
    db.webhookEvent.deleteMany(),
    db.booking.deleteMany(),
    db.order.deleteMany(),
    db.organization.deleteMany(),
    db.user.deleteMany(),
  ]);

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const [superAdmin, owner1, owner2, member] = await Promise.all([
    db.user.create({ data: { email: "admin@pickarena.sg", name: "Platform Admin", passwordHash, platformRole: "SUPER_ADMIN" } }),
    db.user.create({ data: { email: "owner@kallangpickle.sg", name: "Marcus Tan", passwordHash } }),
    db.user.create({ data: { email: "owner@sentosapickle.sg", name: "Priya Nair", passwordHash } }),
    db.user.create({ data: { email: "player@example.com", name: "Alex Lim", phone: "+65 9123 4567", passwordHash } }),
  ]);

  await db.organization.create({
    data: {
      name: "Kallang Pickle Co.",
      slug: "kallang-pickle",
      members: { create: [{ userId: owner1.id, role: "OWNER" }] },
      venues: {
        create: [
          {
            name: "Kallang Pickle Arena",
            slug: "kallang-arena",
            imageUrl: PHOTOS.indoorNet,
            area: "Kallang",
            address: "8 Stadium Walk, Singapore 397699",
            description: "Six air-conditioned indoor courts with pro-grade cushioned surfaces, a pro shop and changing rooms.",
            basePriceCents: 3000,
            courts: { create: courts(6, "INDOOR") },
            priceRules: { create: priceRules(2400, 3600, 4000) },
            events: {
              create: [
                { title: "Junior Program", subtitle: "Ages 8–15 · Saturdays", startsAt: sgDate(4, 9), imageUrl: PHOTOS.indoorPlayer },
                { title: "Friday Night Social", subtitle: "Round robin · all levels", startsAt: sgDate(2, 19), imageUrl: PHOTOS.nightGame },
                { title: "December DUPR Open", subtitle: "Doubles 3.0–4.0+", startsAt: sgDate(10, 8), imageUrl: PHOTOS.motionBlur },
              ],
            },
          },
          {
            name: "Tampines Rally Hub",
            slug: "tampines-rally",
            imageUrl: PHOTOS.outdoorFence,
            area: "Tampines",
            address: "1 Tampines Walk, Singapore 528523",
            description: "Neighbourhood hub with four covered courts — great for after-work games.",
            openHour: 8,
            closeHour: 22,
            basePriceCents: 2500,
            courts: { create: courts(4, "INDOOR") },
            priceRules: { create: priceRules(2000, 3000, 3200) },
            events: {
              create: [{ title: "Beginner Clinic", subtitle: "Learn to dink in 90 minutes", startsAt: sgDate(3, 10), imageUrl: PHOTOS.paddleBalls }],
            },
          },
        ],
      },
    },
  });

  await db.organization.create({
    data: {
      name: "Sentosa Paddle & Pickle",
      slug: "sentosa-pickle",
      members: { create: [{ userId: owner2.id, role: "OWNER" }] },
      venues: {
        create: [
          {
            name: "Sentosa Beach Courts",
            slug: "sentosa-beach",
            imageUrl: PHOTOS.outdoorSky,
            area: "Sentosa",
            address: "50 Siloso Beach Walk, Singapore 099000",
            description: "Three outdoor courts steps from the beach. Sunset sessions are the best in town.",
            openHour: 7,
            closeHour: 22,
            basePriceCents: 3500,
            courts: { create: courts(3, "OUTDOOR") },
            priceRules: { create: priceRules(2800, 4200, 4500) },
            events: {
              create: [{ title: "Sunset Doubles", subtitle: "Every Sunday · 6 PM", startsAt: sgDate(5, 18), imageUrl: PHOTOS.socialGroup }],
            },
          },
        ],
      },
    },
  });

  // A few confirmed bookings so the grid and dashboard aren't empty.
  const arena = await db.venue.findUniqueOrThrow({ where: { slug: "kallang-arena" }, include: { courts: true } });
  const samples = [
    { court: 0, day: 0, hour: 19 },
    { court: 1, day: 0, hour: 20 },
    { court: 2, day: 1, hour: 18 },
    { court: 0, day: 1, hour: 7 },
  ];
  for (const [i, s] of samples.entries()) {
    await db.order.create({
      data: {
        reference: `PA-SEED${i}`,
        userId: member.id,
        venueId: arena.id,
        totalCents: 3600,
        status: "PAID",
        provider: "MOCK",
        paidAt: new Date(),
        expiresAt: new Date(),
        bookings: {
          create: {
            courtId: arena.courts.sort((a, b) => a.sortOrder - b.sortOrder)[s.court].id,
            startAt: sgDate(s.day, s.hour),
            endAt: sgDate(s.day, s.hour + 1),
            priceCents: 3600,
            status: "CONFIRMED",
          },
        },
      },
    });
  }

  // Front-desk activity: walk-ins and blocked court time for the schedule view.
  const arenaCourts = arena.courts.sort((a, b) => a.sortOrder - b.sortOrder);
  for (const [i, w] of [{ court: 2, hour: 9, name: "Daniel Koh" }, { court: 3, hour: 21, name: "Sarah Wong" }].entries()) {
    await db.order.create({
      data: {
        reference: `PA-WALK${i}`,
        guestName: w.name,
        guestPhone: "+65 8123 4567",
        createdById: owner1.id,
        venueId: arena.id,
        totalCents: 3600,
        status: "PAID",
        provider: "COUNTER",
        paidAt: new Date(),
        expiresAt: new Date(),
        bookings: {
          create: { courtId: arenaCourts[w.court].id, startAt: sgDate(1, w.hour), endAt: sgDate(1, w.hour + 1), priceCents: 3600, status: "CONFIRMED" },
        },
      },
    });
  }
  await db.courtBlock.createMany({
    data: [
      { courtId: arenaCourts[5].id, startAt: sgDate(1, 7), endAt: sgDate(1, 12), kind: "MAINTENANCE", title: "Net & line repaint", note: "Contractor arrives 6:45 AM", createdById: owner1.id },
      { courtId: arenaCourts[3].id, startAt: sgDate(1, 10), endAt: sgDate(1, 12), kind: "COACHING", title: "Beginner clinic", createdById: owner1.id },
      { courtId: arenaCourts[4].id, startAt: sgDate(1, 10), endAt: sgDate(1, 12), kind: "COACHING", title: "Beginner clinic", createdById: owner1.id },
      ...arenaCourts.slice(0, 4).map((c) => ({ courtId: c.id, startAt: sgDate(2, 19), endAt: sgDate(2, 22), kind: "EVENT" as const, title: "Friday Night Social", createdById: owner1.id })),
    ],
  });

  console.log(`Seeded. Demo password for all accounts: ${DEMO_PASSWORD}`);
  console.log([superAdmin, owner1, owner2, member].map((u) => `  - ${u.email}`).join("\n"));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
