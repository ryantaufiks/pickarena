import "server-only";
import { db } from "@/lib/db";

/** Expires unpaid orders whose hold window has passed, freeing their slots. */
export async function releaseExpiredHolds(now = new Date()) {
  await db.$transaction([
    db.booking.updateMany({
      where: { status: "PENDING", order: { status: "PENDING", expiresAt: { lt: now } } },
      data: { status: "EXPIRED" },
    }),
    db.order.updateMany({
      where: { status: "PENDING", expiresAt: { lt: now } },
      data: { status: "EXPIRED" },
    }),
  ]);
}
