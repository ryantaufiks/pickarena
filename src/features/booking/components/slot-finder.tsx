"use client";

import { useMemo, useState } from "react";
import { Sparkles } from "lucide-react";
import { formatMoney } from "@/lib/money";
import { formatMinutes } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { Availability } from "../availability";
import { DAY_PARTS, durationChoices, findSlotOptions, type DayPart, type SlotOption } from "../find-slots";
import { MAX_SLOTS_PER_ORDER } from "../schemas";

type Props = {
  availability: Availability;
  /** Key of the option currently in the basket, to highlight it. */
  activeKey: string | null;
  onPick: (option: SlotOption) => void;
};

export const optionKey = (o: Pick<SlotOption, "courtId" | "start" | "end">) => `${o.courtId}:${o.start}-${o.end}`;

function formatLength(minutes: number) {
  return minutes % 60 === 0 ? `${minutes / 60} h` : `${(minutes / 60).toFixed(1)} h`;
}

/** "How long, roughly when?" → the bookable windows, one tap to select. */
export function SlotFinder({ availability, activeKey, onPick }: Props) {
  const durations = durationChoices(availability.slotMinutes, MAX_SLOTS_PER_ORDER);
  const [minutes, setMinutes] = useState(durations[0] ?? availability.slotMinutes);
  const [part, setPart] = useState<DayPart>("any");

  const options = useMemo(() => findSlotOptions(availability, minutes, part), [availability, minutes, part]);
  // Only call out "best price" when prices actually differ (e.g. off-peak vs peak).
  const prices = options.map((o) => o.priceCents);
  const cheapest = prices.length > 1 && Math.min(...prices) < Math.max(...prices) ? Math.min(...prices) : null;
  const partLabel = DAY_PARTS.find((p) => p.value === part)!.label.toLowerCase();

  const chip = (active: boolean) =>
    cn(
      "shrink-0 rounded-full px-3.5 py-1.5 text-sm transition",
      active ? "bg-ink font-semibold text-white" : "bg-card text-muted-foreground ring-1 ring-border hover:text-foreground",
    );

  return (
    <section aria-label="Find a time" className="flex flex-col gap-4 rounded-3xl bg-secondary/60 p-4 ring-1 ring-border sm:p-5">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <p className="flex items-center gap-2 font-semibold">
          <Sparkles className="size-4 text-court" /> Find a time
        </p>
        <div className="flex items-center gap-1.5" role="group" aria-label="Game length">
          {durations.map((m) => (
            <button key={m} type="button" aria-pressed={m === minutes} className={chip(m === minutes)} onClick={() => setMinutes(m)}>
              {formatLength(m)}
            </button>
          ))}
        </div>
        <div className="scrollbar-none -mx-1 flex items-center gap-1.5 overflow-x-auto px-1" role="group" aria-label="Time of day">
          {DAY_PARTS.map((p) => (
            <button key={p.value} type="button" aria-pressed={p.value === part} className={chip(p.value === part)} onClick={() => setPart(p.value)}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {options.length === 0 ? (
        <p className="rounded-2xl bg-card px-4 py-5 text-center text-sm text-muted-foreground">
          Nothing free for {formatLength(minutes)} {part === "any" ? "on this day" : `in the ${partLabel}`} — try a shorter game or another day.
        </p>
      ) : (
        <div className="scrollbar-none -mx-4 -mt-2 flex snap-x gap-2.5 overflow-x-auto px-4 pb-1 pt-2 sm:-mx-5 sm:px-5">
          {options.map((o) => {
            const active = optionKey(o) === activeKey;
            return (
              <button
                key={o.start}
                type="button"
                onClick={() => onPick(o)}
                aria-pressed={active}
                className={cn(
                  "relative flex w-40 shrink-0 snap-start flex-col items-start gap-0.5 rounded-2xl px-4 py-3 text-left transition",
                  active ? "bg-brand text-ink ring-2 ring-ink" : "bg-card ring-1 ring-border hover:-translate-y-0.5 hover:ring-ink",
                )}
              >
                {o.priceCents === cheapest && (
                  <span className="eyebrow absolute -top-2 right-3 rounded-full bg-court px-2 py-0.5 text-[9px] text-white">Best price</span>
                )}
                <span className="display text-2xl leading-none">{formatMinutes(o.start)}</span>
                <span className="text-xs text-muted-foreground">until {formatMinutes(o.end)}</span>
                <span className="mt-1.5 text-xs font-semibold">
                  {o.courtName}
                  {o.alsoFree > 0 && <span className="font-normal text-muted-foreground"> · +{o.alsoFree} more</span>}
                </span>
                <span className="text-sm font-semibold tabular-nums">{formatMoney(o.priceCents)}</span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
