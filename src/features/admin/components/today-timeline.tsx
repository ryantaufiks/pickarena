import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { formatInTimeZone } from "date-fns-tz";
import { formatMinutes } from "@/lib/time";

type Venue = { id: string; name: string; timezone: string; openHour: number; closeHour: number; courts: { id: string; name: string }[] };
type Booking = { courtId: string; startAt: Date; endAt: Date };

/** Courts × hours grid of today's confirmed bookings in the venue's local time. */
export function TodayTimeline({ venue, bookings, scheduleHref }: { venue: Venue; bookings: Booking[]; scheduleHref: string }) {
  const hours = Array.from({ length: venue.closeHour - venue.openHour }, (_, i) => venue.openHour + i);
  const sgHour = (d: Date) => Number(formatInTimeZone(d, venue.timezone, "H")) + Number(formatInTimeZone(d, venue.timezone, "m")) / 60;

  return (
    <div className="overflow-x-auto rounded-3xl bg-card p-6 ring-1 ring-border">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <p><span className="eyebrow text-[10px] text-muted-foreground">Today on court</span><span className="display ml-3 text-2xl">{venue.name}</span></p>
        <Link href={scheduleHref} className="inline-flex items-center gap-1 text-xs font-semibold underline underline-offset-4">
          Open schedule <ArrowUpRight className="size-3.5" />
        </Link>
      </div>
      <div className="min-w-[640px]">
        <div className="ml-20 flex text-[10px] text-muted-foreground">
          {hours.map((h) => (
            <span key={h} className="flex-1">{h % 2 === 0 ? formatMinutes(h * 60) : ""}</span>
          ))}
        </div>
        {venue.courts.map((court) => (
          <div key={court.id} className="mt-1.5 flex items-center">
            <span className="w-20 shrink-0 truncate text-xs font-semibold">{court.name}</span>
            <div className="bg-hatch relative h-8 flex-1 rounded-lg bg-secondary">
              {bookings
                .filter((b) => b.courtId === court.id)
                .map((b) => {
                  const start = sgHour(b.startAt) - venue.openHour;
                  const len = sgHour(b.endAt) - sgHour(b.startAt) || 24 - sgHour(b.startAt);
                  return (
                    <span
                      key={`${b.courtId}:${b.startAt.toISOString()}`}
                      className="absolute inset-y-0.5 rounded-md bg-brand ring-1 ring-ink"
                      style={{ left: `${(start / hours.length) * 100}%`, width: `${(len / hours.length) * 100}%` }}
                    />
                  );
                })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
