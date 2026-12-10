import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { verifyEventWebhook, verifyLegacyWebhook } from "@/features/payments/hitpay-client";
import { markOrderFailed, markOrderPaid, resolveHitpayCredentials } from "@/features/payments/service";

/**
 * HitPay webhook. Supports both the JSON event format (Hitpay-Signature header)
 * and the legacy form-encoded format (hmac field).
 */
export async function POST(request: NextRequest) {
  const raw = await request.text();
  const signature = request.headers.get("hitpay-signature");

  let payload: Record<string, unknown>;
  try {
    payload = signature ? JSON.parse(raw) : Object.fromEntries(new URLSearchParams(raw));
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const reference = String(payload.reference_number ?? payload.reference ?? "");
  const paymentRequestId = String(payload.payment_request_id ?? payload.id ?? "");
  const order = await db.order.findFirst({
    where: { OR: [{ reference }, { paymentRequestId }] },
    include: { venue: { include: { org: true } } },
  });

  const salt = order ? resolveHitpayCredentials(order.venue.org)?.salt : undefined;
  const verified =
    !!salt &&
    (signature
      ? verifyEventWebhook(raw, signature, salt)
      : verifyLegacyWebhook(payload as Record<string, string>, salt));

  await db.webhookEvent.create({
    data: { provider: "hitpay", payload: payload as object, verified },
  });

  if (!order) return NextResponse.json({ error: "Unknown order" }, { status: 404 });
  if (!verified) return NextResponse.json({ error: "Invalid signature" }, { status: 401 });

  const status = String(payload.status ?? "").toLowerCase();
  if (status === "completed" || status === "succeeded") await markOrderPaid(order.id);
  else if (status === "failed") await markOrderFailed(order.id);

  return NextResponse.json({ received: true });
}
