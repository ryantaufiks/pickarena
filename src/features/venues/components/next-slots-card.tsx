import Link from "next/link";
import { ArrowRight, Zap } from "lucide-react";
import type { Availability } from "@/features/booking/availability";
import { formatMoneyShort } from "@/lib/money";

/** Sticky "book now" card with the soonest open slots for a day. */
export function NextSlotsCard({ slug, availability, dayLabel }: { slug: string; availability: Availability; dayLabel: string }) {
  const openStarts = availability.slots.filter((s) => availability.courts.some((c) => c.states[s.start] === "available"));
  const freeCourts = (start: number) => availability.courts.filter((c) => c.states[start] === "available").length;
  const fromPrice = Math.min(...availability.slots.map((s) => s.priceCents));

  return (
    <div className="flex flex-col gap-5 rounded-3xl bg-ink p-6 text-white shadow-2xl">
      <div className="flex items-start justify-between">
        <div>
          <p className="eyebrow text-brand">Book now</p>
          <p className="display mt-2 text-4xl">
            {formatMoneyShort(fromPrice)}<span className="text-lg text-white/50">/h</span>
          </p>
        </div>
        <span className="flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-xs"><Zap className="size-3 text-brand" /> Instant</span>
      </div>
      <div>
        <p className="mb-3 text-sm text-white/60">Open slots {dayLabel}</p>
        {openStarts.length === 0 ? (
          <p className="text-sm text-white/60">Fully booked — try another day.</p>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {openStarts.slice(0, 9).map((slot) => (
              <Link
                key={slot.start}
                href={`/v/${slug}/book?date=${availability.date}`}
                className="flex flex-col items-center rounded-xl bg-white/5 py-2 ring-1 ring-white/10 transition hover:bg-brand hover:text-ink"
              >
                <span className="text-sm font-semibold">{slot.label}</span>
                <span className="text-[10px] opacity-60">{freeCourts(slot.start)} courts</span>
              </Link>
            ))}
          </div>
        )}
      </div>
      <Link
        href={`/v/${slug}/book?date=${availability.date}`}
        className="flex h-12 items-center justify-center gap-2 rounded-full bg-brand font-semibold text-ink transition hover:gap-3"
      >
        Choose court & time <ArrowRight className="size-4" />
      </Link>
    </div>
  );
}
