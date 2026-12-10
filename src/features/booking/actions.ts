"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/features/auth/session";
import { markOrderFailed, markOrderPaid, startPayment } from "@/features/payments/service";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import type { ActionState } from "@/lib/action-state";
import { BookingError } from "./errors";
import { checkoutSchema } from "./schemas";
import { cancelPendingOrder, createPendingOrder } from "./service";

export async function checkoutAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please sign in to book" };

  let input: unknown;
  try {
    input = JSON.parse(String(formData.get("payload") ?? ""));
  } catch {
    return { error: "Invalid selection" };
  }
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid selection" };

  let paymentUrl: string;
  try {
    const order = await createPendingOrder(user.id, parsed.data);
    paymentUrl = await startPayment(order.id).catch(async (error) => {
      console.error("[checkout] payment start failed", error);
      await markOrderFailed(order.id);
      throw new BookingError("We couldn't start the payment. Please try again.");
    });
  } catch (error) {
    if (error instanceof BookingError) return { error: error.message };
    throw error;
  }
  redirect(paymentUrl);
}

export async function cancelOrderAction(orderId: string): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Not signed in" };
  try {
    await cancelPendingOrder(orderId, user.id);
  } catch (error) {
    if (error instanceof BookingError) return { error: error.message };
    throw error;
  }
  revalidatePath(`/bookings/${orderId}`);
  return { ok: true, message: "Booking cancelled" };
}

/** Local-only simulated checkout used when HitPay keys are not configured. */
export async function mockPaymentAction(orderId: string, outcome: "success" | "fail") {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!env.MOCK_PAYMENTS) redirect("/bookings");
  const order = await db.order.findFirst({ where: { id: orderId, userId: user.id, provider: "MOCK" } });
  if (!order) redirect("/bookings");

  if (outcome === "success" && ["PENDING", "EXPIRED"].includes(order.status)) await markOrderPaid(order.id);
  if (outcome === "fail" && order.status === "PENDING") await markOrderFailed(order.id);
  redirect(`/bookings/${order.id}`);
}
