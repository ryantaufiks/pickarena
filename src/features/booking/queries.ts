import "server-only";
import { db } from "@/lib/db";
import { releaseExpiredHolds } from "./holds";

const orderInclude = {
  venue: { select: { name: true, slug: true, area: true, address: true, timezone: true, imageUrl: true } },
  bookings: {
    include: { court: { select: { name: true, surface: true } } },
    orderBy: { startAt: "asc" as const },
  },
};

export async function listOrdersForUser(userId: string) {
  await releaseExpiredHolds();
  return db.order.findMany({
    where: { userId },
    include: orderInclude,
    orderBy: { createdAt: "desc" },
    take: 50,
  });
}

export async function getOrderForUser(orderId: string, userId: string) {
  await releaseExpiredHolds();
  return db.order.findFirst({ where: { id: orderId, userId }, include: orderInclude });
}

export type UserOrder = NonNullable<Awaited<ReturnType<typeof getOrderForUser>>>;
