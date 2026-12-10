"use client";

import { Check, Sun, Warehouse } from "lucide-react";
import { BLOCK_KINDS } from "@/features/schedule/kinds";
import { formatMoneyShort } from "@/lib/money";
import { formatMinutes } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { Availability, BlockReason, CourtAvailability } from "../availability";

type Props = {
  courts: CourtAvailability[];
  slots: Availability["slots"];
  slotMinutes: number;
  isSelected: (courtId: string, start: number) => boolean;
  onToggle: (courtId: string, start: number) => void;
};

type Segment =
  | { type: "open"; row: number; start: number }
  | { type: "closed"; row: number; span: number; state: "booked" | "past" | "blocked"; reason?: BlockReason };

/** Collapses consecutive unavailable slots with the same cause into one block. */
function segmentsFor(court: CourtAvailability, slots: Availability["slots"]): Segment[] {
  const out: Segment[] = [];
  slots.forEach((slot, row) => {
    const state = court.states[slot.start];
    if (state === "available") {
      out.push({ type: "open", row, start: slot.start });
      return;
    }
    const reason = court.reasons[slot.start];
    const last = out.at(-1);
    if (last?.type === "closed" && last.row + last.span === row && last.state === state && last.reason?.label === reason?.label) {
      last.span++;
    } else {
      out.push({ type: "closed", row, span: 1, state, reason });
    }
  });
  return out;
}

const PRICE_TONE: Record<string, string> = {
  Peak: "bg-amber-100 text-amber-900",
  Weekend: "bg-violet-100 text-violet-900",
  "Off-peak": "bg-emerald-100 text-emerald-900",
};

/** Desktop court × time grid. Unavailable time shows as one labelled block, not a wall of cells. */
export function CourtMatrix({ courts, slots, slotMinutes, isSelected, onToggle }: Props) {
  return (
    <div className="hidden overflow-clip rounded-3xl bg-card ring-1 ring-border lg:block">
      <div className="grid" style={{ gridTemplateColumns: `104px repeat(${courts.length}, minmax(0, 1fr))` }}>
        <div className="sticky top-16 z-10 flex items-end border-b bg-ink px-4 pb-3 text-white" style={{ gridRow: 1 }}>
          <span className="eyebrow text-[9px] text-white/50">Time</span>
        </div>
        {courts.map((c, ci) => (
          <div
            key={c.id}
            className="sticky top-16 z-10 flex flex-col items-center border-b border-l border-white/10 bg-ink py-3 text-white"
            style={{ gridRow: 1, gridColumn: ci + 2 }}
          >
            <span className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-white/50">
              {c.surface === "INDOOR" ? <Warehouse className="size-3 text-brand" /> : <Sun className="size-3 text-brand" />}
              {c.surface === "INDOOR" ? "Indoor" : "Outdoor"}
            </span>
            <span className="display whitespace-nowrap text-lg leading-tight xl:text-2xl">{c.name}</span>
          </div>
        ))}

        {slots.map((slot, row) => (
          <div key={slot.start} className="flex flex-col items-start justify-center gap-0.5 border-b px-4 py-1.5" style={{ gridRow: row + 2, gridColumn: 1 }}>
            <span className="text-sm font-semibold">{slot.label}</span>
            <span className={cn("rounded-full px-1.5 text-[9px] font-semibold uppercase tracking-wide", PRICE_TONE[slot.priceLabel] ?? "text-muted-foreground")}>
              {slot.priceLabel}
            </span>
          </div>
        ))}

        {courts.map((c, ci) =>
          segmentsFor(c, slots).map((seg) => {
            const placement = { gridColumn: ci + 2, gridRow: seg.type === "open" ? seg.row + 2 : `${seg.row + 2} / span ${seg.span}` };
            if (seg.type === "open") {
              const slot = slots[seg.row];
              const selected = isSelected(c.id, seg.start);
              return (
                <div key={seg.start} className="border-b border-l p-1.5" style={placement}>
                  <button
                    type="button"
                    onClick={() => onToggle(c.id, seg.start)}
                    aria-pressed={selected}
                    aria-label={`${c.name} ${slot.label}`}
                    className={cn(
                      "flex h-11 w-full items-center justify-center gap-1 rounded-xl text-[13px] tabular-nums transition",
                      selected ? "bg-brand font-semibold text-ink ring-2 ring-ink" : "text-muted-foreground hover:bg-accent hover:text-ink",
                    )}
                  >
                    {selected && <Check className="size-4" />}
                    {formatMoneyShort(slot.priceCents)}
                  </button>
                </div>
              );
            }
            const kind = seg.reason ? BLOCK_KINDS[seg.reason.kind] : null;
            return (
              <div key={`x${seg.row}`} className="border-b border-l p-1.5" style={placement}>
                <div
                  className={cn(
                    "bg-hatch flex h-full min-h-11 flex-col items-center justify-center rounded-xl px-2 text-center",
                    kind ? cn(kind.className, "ring-1") : "text-muted-foreground/60",
                  )}
                >
                  {seg.state !== "past" && (
                    <>
                      <span className="flex items-center gap-1.5 text-xs font-semibold">
                        {kind && <span className={cn("size-1.5 rounded-full", kind.dot)} />}
                        {seg.reason?.label ?? "Booked"}
                      </span>
                      {seg.span > 1 && <span className="text-[10px] opacity-70">{slots[seg.row].label} – {formatMinutes(slots[seg.row + seg.span - 1].start + slotMinutes)}</span>}
                    </>
                  )}
                </div>
              </div>
            );
          }),
        )}
      </div>
    </div>
  );
}
