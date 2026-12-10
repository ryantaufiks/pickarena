import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { formatMoney } from "@/lib/money";
import { formatDate, formatTime } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { UserOrder } from "../queries";
import { OrderStatusBadge } from "./order-status-badge";

/** Ticket-style booking card: dark date stub + perforated edge + details. */
export function OrderCard({ order }: { order: UserOrder }) {
  const tz = order.venue.timezone;
  const first = order.bookings[0];
  const last = order.bookings.at(-1);
  const muted = !["PAID", "PENDING"].includes(order.status);

  return (
    <Link href={`/bookings/${order.id}`} className={cn("group flex overflow-hidden rounded-3xl bg-card ring-1 ring-border transition hover:-translate-y-0.5 hover:shadow-xl", muted && "opacity-70")}>
      {first && (
        <div className="relative flex w-24 shrink-0 flex-col items-center justify-center bg-ink py-5 text-white sm:w-28">
          <span className="eyebrow text-[10px] text-brand">{formatDate(first.startAt, tz, "EEE")}</span>
          <span className="display text-6xl not-italic">{formatDate(first.startAt, tz, "d")}</span>
          <span className="eyebrow text-[10px] text-white/60">{formatDate(first.startAt, tz, "MMM")}</span>
          <span className="absolute -right-2.5 -top-2.5 size-5 rounded-full bg-background" />
          <span className="absolute -bottom-2.5 -right-2.5 size-5 rounded-full bg-background" />
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-3 border-l-2 border-dashed border-border p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="display truncate text-2xl">{order.venue.name}</p>
            <p className="text-sm text-muted-foreground">{order.venue.area}</p>
          </div>
          <ArrowUpRight className="size-5 shrink-0 text-muted-foreground transition group-hover:text-ink" />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {order.bookings.map((b) => (
            <span key={b.id} className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium">
              {b.court.name} · {formatTime(b.startAt, tz)}–{formatTime(b.endAt, tz)}
            </span>
          ))}
        </div>
        <div className="mt-auto flex items-center justify-between">
          <OrderStatusBadge status={order.status} />
          <span className="font-semibold">{formatMoney(order.totalCents)}</span>
        </div>
        {last && <span className="sr-only">Ends {formatTime(last.endAt, tz)}</span>}
      </div>
    </Link>
  );
}
