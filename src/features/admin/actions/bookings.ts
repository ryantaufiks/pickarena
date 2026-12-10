"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import type { ActionState } from "@/lib/action-state";
import { defer } from "@/features/notifications/defer";
import { notifyCancelledByVenue, notifyRefunded } from "@/features/notifications/events";
import { requireOrgAccess } from "../access";

/**
 * Cancels an order on behalf of the venue and frees its slots.
 * Paid orders move to REFUND_REQUIRED so the refund can be issued in HitPay.
 */
export async function adminCancelOrderAction(orgSlug: string, orderId: string): Promise<ActionState> {
  const { org } = await requireOrgAccess(orgSlug, "MANAGER");
  const order = await db.order.findFirst({
    where: { id: orderId, venue: { orgId: org.id } },
    select: { status: true, provider: true, userId: true },
  });
  if (!order) return { error: "Booking not found" };
  if (!["PENDING", "PAID"].includes(order.status)) return { error: "This booking is already closed" };

  const status = order.status === "PAID" ? "REFUND_REQUIRED" : "CANCELLED";
  await db.$transaction([
    db.booking.updateMany({ where: { orderId }, data: { status: "CANCELLED" } }),
    db.order.update({ where: { id: orderId }, data: { status } }),
  ]);
  revalidatePath(`/admin/o/${orgSlug}`, "layout");
  if (order.userId) defer(() => notifyCancelledByVenue(orderId, status === "REFUND_REQUIRED"));
  return {
    ok: true,
    message:
      status !== "REFUND_REQUIRED"
        ? "Booking cancelled"
        : order.provider === "COUNTER"
          ? "Cancelled — refund the player at the counter, then mark it refunded"
          : "Cancelled — issue the refund from your HitPay dashboard, then mark it refunded",
  };
}

export async function markRefundedAction(orgSlug: string, orderId: string): Promise<ActionState> {
  const { org } = await requireOrgAccess(orgSlug, "MANAGER");
  const { count } = await db.order.updateMany({
    where: { id: orderId, venue: { orgId: org.id }, status: "REFUND_REQUIRED" },
    data: { status: "CANCELLED" },
  });
  if (!count) return { error: "Nothing to mark as refunded" };
  revalidatePath(`/admin/o/${orgSlug}`, "layout");
  defer(() => notifyRefunded(orderId));
  return { ok: true, message: "Marked as refunded" };
}
