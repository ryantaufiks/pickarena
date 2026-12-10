import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarPlus, MapPin, Navigation } from "lucide-react";
import { Photo } from "@/components/brand/photo";
import { CourtPattern } from "@/components/brand/court-pattern";
import { requireUser } from "@/features/auth/session";
import { CancelOrderButton } from "@/features/booking/components/cancel-order-button";
import { OrderStatusBadge } from "@/features/booking/components/order-status-badge";
import { getOrderForUser } from "@/features/booking/queries";
import { NotificationPrompt } from "@/features/notifications/components/notification-settings";
import { syncOrderWithProvider } from "@/features/payments/service";
import { env } from "@/lib/env";
import { formatMoney } from "@/lib/money";
import { formatDate, formatTime } from "@/lib/time";

export const dynamic = "force-dynamic";

const HEADLINE: Record<string, string> = {
  PAID: "Game on!",
  PENDING: "Almost there",
  FAILED: "Payment failed",
  EXPIRED: "Hold expired",
  CANCELLED: "Cancelled",
  REFUND_REQUIRED: "Refund pending",
};

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/bookings/${id}`);
  // Returning from HitPay checkout: confirm status directly with HitPay
  // (webhooks cannot reach localhost during development).
  await syncOrderWithProvider(id).catch(() => undefined);
  const order = await getOrderForUser(id, user.id);
  if (!order) notFound();

  const tz = order.venue.timezone;
  const first = order.bookings[0];
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.venue.address)}`;

  return (
    <div className="container-page py-8 md:py-12">
      <div className="mx-auto max-w-3xl">
      <Link href="/bookings" className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-ink">
        <ArrowLeft className="size-4" /> My bookings
      </Link>

      <article className="overflow-hidden rounded-[2rem] bg-card shadow-xl ring-1 ring-border">
        <header className="relative isolate overflow-hidden bg-ink px-6 py-10 text-white sm:px-10">
          {order.venue.imageUrl ? (
            <Photo src={order.venue.imageUrl} width={1200} height={500} className="-z-10 opacity-40" />
          ) : (
            <CourtPattern className="-z-10" />
          )}
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink to-ink/30" />
          <OrderStatusBadge status={order.status} />
          <h1 className="display mt-4 text-6xl sm:text-7xl">{HEADLINE[order.status]}</h1>
          <p className="mt-2 text-white/70">
            {order.venue.name}
            {first && ` · ${formatDate(first.startAt, tz, "EEEE, d MMMM")}`}
          </p>
        </header>

        <div className="relative border-b-2 border-dashed border-border">
          <span className="absolute -left-3 -top-3 size-6 rounded-full bg-background" />
          <span className="absolute -right-3 -top-3 size-6 rounded-full bg-background" />
        </div>

        <div className="flex flex-col gap-6 px-6 py-8 sm:px-10">
          {order.status === "PAID" && <NotificationPrompt publicKey={env.VAPID_PUBLIC_KEY} />}
          {order.status === "PENDING" && (
            <p className="rounded-2xl bg-amber-100 px-4 py-3 text-sm text-amber-950">
              Your slots are held until <b>{formatTime(order.expiresAt, tz)}</b>. Complete payment to confirm.
            </p>
          )}
          {order.status === "REFUND_REQUIRED" && (
            <p className="rounded-2xl bg-orange-100 px-4 py-3 text-sm text-orange-950">
              Your payment arrived after the hold expired and the slot was taken. The venue will refund you.
            </p>
          )}

          <div className="grid gap-3">
            {order.bookings.map((b) => (
              <div key={b.id} className="flex items-center gap-4 rounded-2xl bg-secondary/60 p-4">
                <span className="display grid size-14 shrink-0 place-items-center rounded-xl bg-ink text-2xl text-brand">
                  {b.court.name.replace(/\D/g, "") || "C"}
                </span>
                <div className="flex-1">
                  <p className="font-semibold">{b.court.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatTime(b.startAt, tz)} – {formatTime(b.endAt, tz)} · {b.court.surface.toLowerCase()}
                  </p>
                </div>
                <span className="font-semibold">{formatMoney(b.priceCents)}</span>
              </div>
            ))}
          </div>

          <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="eyebrow text-[10px] text-muted-foreground">Reference</dt>
              <dd className="mt-1 font-mono font-semibold">{order.reference}</dd>
            </div>
            <div>
              <dt className="eyebrow text-[10px] text-muted-foreground">Total</dt>
              <dd className="display mt-1 text-3xl">{formatMoney(order.totalCents)}</dd>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <dt className="eyebrow text-[10px] text-muted-foreground">Where</dt>
              <dd className="mt-1 flex gap-1.5"><MapPin className="size-4 shrink-0 text-court" />{order.venue.address}</dd>
            </div>
          </dl>

          <div className="flex flex-col gap-2 sm:flex-row">
            {order.status === "PENDING" && order.paymentUrl && (
              <a href={order.paymentUrl} className="flex h-12 flex-1 items-center justify-center rounded-full bg-ink font-semibold text-brand">
                Pay {formatMoney(order.totalCents)}
              </a>
            )}
            {order.status === "PAID" && (
              <>
                <a href={mapsUrl} target="_blank" rel="noreferrer" className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-ink font-semibold text-white">
                  <Navigation className="size-4 text-brand" /> Directions
                </a>
                <Link href={`/v/${order.venue.slug}/book`} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-brand font-semibold text-ink">
                  <CalendarPlus className="size-4" /> Book another
                </Link>
              </>
            )}
          </div>
          {order.status === "PENDING" && <CancelOrderButton orderId={order.id} />}
        </div>
      </article>
      </div>
    </div>
  );
}
