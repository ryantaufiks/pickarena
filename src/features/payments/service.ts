import "server-only";
import type { OrderStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { defer } from "@/features/notifications/defer";
import { notifyOrderConfirmed, notifyRefundRequired } from "@/features/notifications/events";
import { env } from "@/lib/env";
import { centsToDecimal } from "@/lib/money";
import { formatDate } from "@/lib/time";
import { isOverlapViolation } from "@/features/booking/errors";
import { createPaymentRequest, getPaymentRequest, type HitpayCredentials } from "./hitpay-client";

/** Owner-specific HitPay keys win over the platform keys from env. */
export function resolveHitpayCredentials(org: { hitpayApiKey: string | null; hitpaySalt: string | null }): HitpayCredentials | null {
  const apiKey = org.hitpayApiKey || env.HITPAY_API_KEY;
  const salt = org.hitpayApiKey ? org.hitpaySalt ?? "" : env.HITPAY_SALT;
  return apiKey ? { apiKey, salt, env: env.HITPAY_ENV } : null;
}

function orderWithContext(orderId: string) {
  return db.order.findUniqueOrThrow({
    where: { id: orderId },
    include: {
      user: { select: { email: true, name: true } },
      venue: { include: { org: true } },
      bookings: { select: { startAt: true } },
    },
  });
}

/** Creates the payment at the provider and returns the URL to send the customer to. */
export async function startPayment(orderId: string): Promise<string> {
  const order = await orderWithContext(orderId);

  if (order.provider === "MOCK") {
    const url = `/pay/mock/${order.id}`;
    await db.order.update({ where: { id: order.id }, data: { paymentUrl: url } });
    return url;
  }

  if (order.provider !== "HITPAY" || !order.user) throw new Error("This order is not paid online");
  const creds = resolveHitpayCredentials(order.venue.org);
  if (!creds) throw new Error("HitPay is not configured for this venue");

  const firstStart = order.bookings.map((b) => b.startAt).sort((a, b) => +a - +b)[0];
  const payment = await createPaymentRequest(creds, {
    amount: centsToDecimal(order.totalCents),
    currency: order.currency,
    referenceNumber: order.reference,
    purpose: `${order.venue.name} court booking · ${formatDate(firstStart, order.venue.timezone, "d MMM")}`,
    email: order.user.email,
    name: order.user.name,
    redirectUrl: `${env.APP_URL}/bookings/${order.id}`,
    webhookUrl: `${env.APP_URL}/api/webhooks/hitpay`,
    expiresAt: order.expiresAt,
  });

  await db.order.update({
    where: { id: order.id },
    data: { paymentRequestId: payment.id, paymentUrl: payment.url },
  });
  return payment.url;
}

/**
 * Confirms an order after successful payment. Idempotent. If the hold had
 * already expired and someone else took the slot, the order is flagged for refund.
 */
export async function markOrderPaid(orderId: string) {
  const open = { id: orderId, status: { notIn: ["PAID", "REFUND_REQUIRED"] as OrderStatus[] } };
  try {
    // Conditional claim: webhook and redirect sync can race; only the winner notifies.
    const claimed = await db.$transaction(async (tx) => {
      const { count } = await tx.order.updateMany({ where: open, data: { status: "PAID", paidAt: new Date() } });
      if (!count) return false;
      await tx.booking.updateMany({ where: { orderId }, data: { status: "CONFIRMED" } });
      return true;
    });
    if (claimed) defer(() => notifyOrderConfirmed(orderId));
  } catch (error) {
    if (!isOverlapViolation(error)) throw error;
    const { count } = await db.order.updateMany({ where: open, data: { status: "REFUND_REQUIRED", paidAt: new Date() } });
    if (count) defer(() => notifyRefundRequired(orderId));
  }
}

export async function markOrderFailed(orderId: string) {
  await db.$transaction([
    db.order.updateMany({ where: { id: orderId, status: "PENDING" }, data: { status: "FAILED" } }),
    db.booking.updateMany({ where: { orderId, status: "PENDING" }, data: { status: "CANCELLED" } }),
  ]);
}

/**
 * Pulls the latest status from HitPay. Used on the redirect back from checkout
 * so bookings confirm even when webhooks can't reach localhost.
 */
export async function syncOrderWithProvider(orderId: string) {
  const order = await orderWithContext(orderId);
  if (order.provider !== "HITPAY" || !order.paymentRequestId) return;
  if (!["PENDING", "EXPIRED"].includes(order.status)) return;

  const creds = resolveHitpayCredentials(order.venue.org);
  if (!creds) return;
  try {
    const payment = await getPaymentRequest(creds, order.paymentRequestId);
    if (payment.status === "completed") await markOrderPaid(order.id);
  } catch (error) {
    console.error("[hitpay] status sync failed", error);
  }
}
