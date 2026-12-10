"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { formatInTimeZone } from "date-fns-tz";
import { Plus, Store } from "lucide-react";
import { formatMinutes } from "@/lib/time";
import { cn } from "@/lib/utils";
import { BLOCK_KINDS } from "../kinds";
import type { ScheduleBlock, ScheduleBooking, ScheduleDay } from "../queries";
import { EntrySheet, type Entry } from "./entry-sheet";
import { NewEntryDialog, type SlotTarget } from "./new-entry-dialog";

type Props = { day: ScheduleDay; orgSlug: string; canManage: boolean };

/** Minutes since local midnight in the venue's timezone, or null when `date` is not today. */
function useNowMinutes(tz: string, date: string) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => {
      const [d, h, m] = formatInTimeZone(new Date(), tz, "yyyy-MM-dd H m").split(" ");
      setNow(d === date ? Number(h) * 60 + Number(m) : d > date ? Infinity : null);
    };
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, [tz, date]);
  return now;
}

export function ScheduleBoard({ day, orgSlug, canManage }: Props) {
  const { venue, courts, slots, bookings, blocks } = day;
  const open = venue.openHour * 60;
  const close = venue.closeHour * 60;
  const ppm = Math.max(1.1, 40 / venue.slotMinutes); // pixels per minute
  const height = (close - open) * ppm;
  const y = (minutes: number) => (Math.min(Math.max(minutes, open), close) - open) * ppm;

  const now = useNowMinutes(venue.timezone, day.date);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [target, setTarget] = useState<SlotTarget | null>(null);
  const [entry, setEntry] = useState<Entry | null>(null);

  const byCourt = useMemo(() => {
    const map = new Map<string, { bookings: ScheduleBooking[]; blocks: ScheduleBlock[] }>();
    for (const c of courts) map.set(c.id, { bookings: [], blocks: [] });
    for (const b of bookings) map.get(b.courtId)?.bookings.push(b);
    for (const b of blocks) map.get(b.courtId)?.blocks.push(b);
    return map;
  }, [courts, bookings, blocks]);

  const isTaken = (courtId: string, start: number, end: number) => {
    const c = byCourt.get(courtId);
    return !!c && [...c.bookings, ...c.blocks].some((e) => e.start < end && e.end > start);
  };

  /** Number of consecutive free slots on a court from `start` (for walk-in durations). */
  const freeRun = (courtId: string, start: number) => {
    let n = 0;
    for (let s = start; s + venue.slotMinutes <= close && n < 8; s += venue.slotMinutes) {
      if (isTaken(courtId, s, s + venue.slotMinutes)) break;
      n++;
    }
    return n;
  };

  // Open on "now" for today, otherwise on the first thing scheduled.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const entries = [...bookings, ...blocks];
    const first = entries.length ? Math.min(...entries.map((e) => e.start)) : open + 30;
    const focus = now !== null && Number.isFinite(now) ? now - 60 : first - 30;
    el.scrollTop = Math.max(0, y(focus));
    // Only on first paint of a day/venue.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day.date, venue.id, now === null]);

  const showNow = now !== null && Number.isFinite(now) && now >= open && now <= close;

  return (
    <>
      <div className="overflow-hidden rounded-3xl bg-card ring-1 ring-border">
        <div ref={scrollRef} className="relative max-h-[calc(100dvh-260px)] min-h-[460px] overflow-auto overscroll-contain">
          <div
            className="grid min-w-max"
            style={{ gridTemplateColumns: `64px repeat(${courts.length}, minmax(150px, 1fr))` }}
          >
            {/* Header */}
            <div className="sticky left-0 top-0 z-30 border-b border-white/10 bg-ink" />
            {courts.map((c) => {
              const booked = byCourt.get(c.id)!.bookings.reduce((s, b) => s + (b.end - b.start), 0);
              return (
                <div key={c.id} className="sticky top-0 z-20 border-b border-l border-white/10 bg-ink px-3 py-3 text-white">
                  <p className="display text-xl leading-none">{c.name}</p>
                  <p className="mt-1 text-[10px] uppercase tracking-wider text-white/50">
                    {c.surface === "INDOOR" ? "Indoor" : "Outdoor"} · {Math.round((booked / (close - open)) * 100)}% booked
                  </p>
                </div>
              );
            })}

            {/* Time axis */}
            <div className="sticky left-0 z-10 bg-card" style={{ height }}>
              {slots.map((s) => (
                <span
                  key={s.start}
                  className={cn("absolute right-2 -translate-y-1/2 text-[11px] tabular-nums text-muted-foreground", s.start % 60 !== 0 && "opacity-50")}
                  style={{ top: y(s.start) }}
                >
                  {s.start === open ? "" : s.label}
                </span>
              ))}
              {showNow && (
                <span
                  className="absolute right-1 z-10 -translate-y-1/2 rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white"
                  style={{ top: y(now!) }}
                >
                  {formatMinutes(now!).replace(" ", "").toLowerCase()}
                </span>
              )}
            </div>

            {/* Court columns */}
            {courts.map((c) => {
              const col = byCourt.get(c.id)!;
              return (
                <div
                  key={c.id}
                  className="relative border-l"
                  style={{
                    height,
                    backgroundImage: `repeating-linear-gradient(to bottom, var(--border) 0 1px, transparent 1px ${venue.slotMinutes * ppm}px)`,
                  }}
                >
                  {now !== null && (
                    <div
                      className="bg-hatch absolute inset-x-0 top-0 opacity-40"
                      style={{ height: Number.isFinite(now) ? y(now) : height }}
                    />
                  )}

                  {slots.map((s) => {
                    const end = s.start + venue.slotMinutes;
                    if (isTaken(c.id, s.start, end) || (now !== null && end <= now)) return null;
                    return (
                      <button
                        key={s.start}
                        type="button"
                        onClick={() => setTarget({ courtId: c.id, courtName: c.name, start: s.start, maxSlots: freeRun(c.id, s.start) })}
                        aria-label={`New on ${c.name} at ${s.label}`}
                        className="group absolute inset-x-1 flex items-center justify-center rounded-lg text-xs font-semibold text-ink opacity-0 transition hover:bg-brand/25 hover:opacity-100 focus-visible:bg-brand/25 focus-visible:opacity-100"
                        style={{ top: y(s.start) + 2, height: venue.slotMinutes * ppm - 4 }}
                      >
                        <Plus className="size-3.5" /> {s.label}
                      </button>
                    );
                  })}

                  {col.blocks.map((b) => {
                    const kind = BLOCK_KINDS[b.kind];
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setEntry({ type: "block", block: b, courtName: c.name })}
                        className={cn("bg-hatch absolute inset-x-1 flex flex-col justify-start overflow-hidden rounded-xl px-2.5 py-1.5 text-left ring-1 transition hover:ring-2", kind.className)}
                        style={{ top: y(b.start) + 2, height: Math.max(y(b.end) - y(b.start) - 4, 22) }}
                      >
                        <p className="flex items-center gap-1.5 truncate text-xs font-bold">
                          <span className={cn("size-1.5 shrink-0 rounded-full", kind.dot)} />
                          {b.title || kind.label}
                        </p>
                        <p className="truncate text-[11px] opacity-70">{formatMinutes(b.start)} – {formatMinutes(b.end)}</p>
                      </button>
                    );
                  })}

                  {col.bookings.map((b) => {
                    const pending = b.status === "PENDING";
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setEntry({ type: "booking", booking: b, courtName: c.name })}
                        className={cn(
                          "absolute inset-x-1 flex flex-col justify-start overflow-hidden rounded-xl px-2.5 py-1.5 text-left transition hover:-translate-y-px hover:shadow-lg",
                          pending
                            ? "border border-dashed border-amber-400 bg-amber-50 text-amber-950"
                            : "bg-ink text-white shadow-md before:absolute before:inset-y-0 before:left-0 before:w-1 before:bg-brand",
                        )}
                        style={{ top: y(b.start) + 2, height: Math.max(y(b.end) - y(b.start) - 4, 22) }}
                      >
                        <p className="flex items-center gap-1.5 truncate text-xs font-semibold">
                          {b.isWalkIn && <Store className="size-3 shrink-0 text-brand" />}
                          {b.customer}
                        </p>
                        <p className={cn("truncate text-[11px]", pending ? "text-amber-800" : "text-white/60")}>
                          {pending ? "Awaiting payment" : `${formatMinutes(b.start)} – ${formatMinutes(b.end)}`}
                        </p>
                      </button>
                    );
                  })}

                  {showNow && (
                    <div className="pointer-events-none absolute inset-x-0 z-10 h-0.5 bg-red-500" style={{ top: y(now!) }} />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <NewEntryDialog
        target={target}
        onClose={() => setTarget(null)}
        day={day}
        orgSlug={orgSlug}
        canManage={canManage}
      />
      <EntrySheet entry={entry} onClose={() => setEntry(null)} orgSlug={orgSlug} canManage={canManage} />
    </>
  );
}
