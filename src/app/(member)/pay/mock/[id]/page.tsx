import { notFound } from "next/navigation";
import { FlaskConical, Lock } from "lucide-react";
import { SubmitButton } from "@/components/forms/submit-button";
import { requireUser } from "@/features/auth/session";
import { mockPaymentAction } from "@/features/booking/actions";
import { getOrderForUser } from "@/features/booking/queries";
import { env } from "@/lib/env";
import { formatMoney } from "@/lib/money";
import { formatDate, formatTime } from "@/lib/time";

export const metadata = { title: "Test checkout" };

/** Stand-in for the HitPay hosted checkout when no API key is configured. */
export default async function MockCheckoutPage({ params }: { params: Promise<{ id: string }> }) {
  if (!env.MOCK_PAYMENTS) notFound();
  const { id } = await params;
  const user = await requireUser(`/pay/mock/${id}`);
  const order = await getOrderForUser(id, user.id);
  if (!order || order.provider !== "MOCK") notFound();
  const tz = order.venue.timezone;

  return (
    <div className="container-page py-10">
      <div className="mx-auto flex max-w-lg flex-col gap-5">
      <div className="flex items-start gap-3 rounded-2xl bg-amber-100 p-4 text-sm text-amber-950">
        <FlaskConical className="mt-0.5 size-5 shrink-0" />
        <p>
          <b>Test mode.</b> No HitPay API key is configured, so this page simulates the HitPay checkout. Add{" "}
          <code className="text-xs">HITPAY_API_KEY</code> to <code className="text-xs">.env</code> to use the real sandbox.
        </p>
      </div>
      <div className="overflow-hidden rounded-[2rem] bg-card shadow-xl ring-1 ring-border">
        <div className="bg-ink px-7 py-8 text-white">
          <p className="eyebrow text-brand">Checkout · {order.reference}</p>
          <p className="display mt-3 text-7xl">{formatMoney(order.totalCents)}</p>
          <p className="mt-2 text-white/60">{order.venue.name}</p>
        </div>
        <ul className="flex flex-col gap-2 px-7 py-6 text-sm">
          {order.bookings.map((b) => (
            <li key={b.id} className="flex justify-between">
              <span>{b.court.name} · {formatDate(b.startAt, tz, "EEE d MMM")} {formatTime(b.startAt, tz)}</span>
              <span className="font-medium">{formatMoney(b.priceCents)}</span>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-2 border-t px-7 py-6">
          {order.status === "PENDING" ? (
            <>
              <form action={mockPaymentAction.bind(null, order.id, "success")}>
                <SubmitButton className="h-12 w-full rounded-full bg-brand text-base font-semibold text-ink hover:bg-brand/90">
                  <Lock className="size-4" /> Simulate successful payment
                </SubmitButton>
              </form>
              <form action={mockPaymentAction.bind(null, order.id, "fail")}>
                <SubmitButton variant="ghost" className="h-12 w-full rounded-full text-muted-foreground">Simulate failed payment</SubmitButton>
              </form>
            </>
          ) : (
            <p className="text-center text-sm text-muted-foreground">This order is no longer awaiting payment.</p>
          )}
        </div>
      </div>
      </div>
    </div>
  );
}
