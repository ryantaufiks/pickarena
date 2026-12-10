"use client";

import { useActionState, useMemo, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { Check, Loader2, ShieldCheck, Sun, Warehouse, X } from "lucide-react";
import { initialActionState } from "@/lib/action-state";
import { formatMoney } from "@/lib/money";
import { formatMinutes } from "@/lib/time";
import { cn } from "@/lib/utils";
import { checkoutAction } from "../actions";
import type { Availability, BlockReason, SlotState } from "../availability";
import type { SlotOption } from "../find-slots";
import { CourtMatrix } from "./court-matrix";
import { optionKey, SlotFinder } from "./slot-finder";
import { MAX_SLOTS_PER_ORDER } from "../schemas";

type Props = {
  venueId: string;
  availability: Availability;
  isSignedIn: boolean;
  loginHref: string;
  holdMinutes: number;
};

type Item = { courtId: string; start: number };
const keyOf = (courtId: string, start: number) => `${courtId}:${start}`;

export function BookingPlanner({ venueId, availability, isSignedIn, loginHref, holdMinutes }: Props) {
  const { courts, slots, date, slotMinutes } = availability;
  const [courtId, setCourtId] = useState(courts[0]?.id);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [state, formAction, pending] = useActionState(checkoutAction, initialActionState);

  const priceByStart = useMemo(() => new Map(slots.map((s) => [s.start, s.priceCents])), [slots]);
  const items: Item[] = [...selected]
    .map((k) => {
      const [cId, start] = k.split(":");
      return { courtId: cId, start: Number(start) };
    })
    .sort((a, b) => a.start - b.start);
  const total = items.reduce((sum, i) => sum + (priceByStart.get(i.start) ?? 0), 0);
  const visibleSlots = slots.filter((s) => courts.some((c) => c.states[s.start] !== "past"));

  function toggle(cId: string, start: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      const k = keyOf(cId, start);
      if (next.has(k)) next.delete(k);
      else if (next.size < MAX_SLOTS_PER_ORDER) next.add(k);
      return next;
    });
  }

  function pick(option: SlotOption) {
    setSelected(new Set(option.starts.map((s) => keyOf(option.courtId, s))));
    setCourtId(option.courtId);
  }

  // The finder highlights its option while the basket is exactly that window.
  const activeKey =
    items.length > 0 && items.every((i) => i.courtId === items[0].courtId) &&
    items.every((i, n) => i.start === items[0].start + n * slotMinutes)
      ? optionKey({ courtId: items[0].courtId, start: items[0].start, end: items.at(-1)!.start + slotMinutes })
      : null;

  if (courts.length === 0) {
    return <p className="py-16 text-center text-muted-foreground">No courts are open for booking yet.</p>;
  }
  if (visibleSlots.length === 0) {
    return <p className="py-16 text-center text-muted-foreground">No more slots on this day — pick another date.</p>;
  }

  const court = courts.find((c) => c.id === courtId) ?? courts[0];
  const courtName = (id: string) => courts.find((c) => c.id === id)?.name ?? "";
  const checkout = (
    <CheckoutButton
      isSignedIn={isSignedIn}
      loginHref={loginHref}
      disabled={items.length === 0 || pending}
      pending={pending}
      payload={JSON.stringify({ venueId, date, items })}
      formAction={formAction}
    />
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <div className="flex min-w-0 flex-col gap-5">
        <SlotFinder availability={availability} activeKey={activeKey} onPick={pick} />
        <Legend />

        {/* Mobile: one court at a time */}
        <div className="flex flex-col gap-4 lg:hidden">
          <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6">
            {courts.map((c) => {
              const free = Object.values(c.states).filter((s) => s === "available").length;
              const picked = items.filter((i) => i.courtId === c.id).length;
              const active = c.id === court.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCourtId(c.id)}
                  className={cn(
                    "relative flex shrink-0 items-center gap-2 rounded-2xl px-4 py-2.5 text-left ring-1 transition",
                    active ? "bg-ink text-white ring-ink" : "bg-card ring-border",
                  )}
                >
                  <SurfaceIcon surface={c.surface} className={active ? "text-brand" : "text-court"} />
                  <span>
                    <span className="block text-sm font-semibold">{c.name}</span>
                    <span className={cn("block text-[11px]", active ? "text-white/60" : "text-muted-foreground")}>{free} open</span>
                  </span>
                  {picked > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-brand text-[11px] font-bold text-ink ring-2 ring-background">
                      {picked}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {visibleSlots.map((slot) => (
              <SlotButton
                key={slot.start}
                state={court.states[slot.start]}
                reason={court.reasons[slot.start]}
                selected={selected.has(keyOf(court.id, slot.start))}
                onClick={() => toggle(court.id, slot.start)}
                label={slot.label}
                price={slot.priceCents}
              />
            ))}
          </div>
        </div>

        {/* Desktop: full court × time matrix */}
        <CourtMatrix
          courts={courts}
          slots={visibleSlots}
          slotMinutes={slotMinutes}
          isSelected={(c, s) => selected.has(keyOf(c, s))}
          onToggle={toggle}
        />
      </div>

      {/* Desktop summary */}
      <aside className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
        <div className="flex flex-col gap-5 rounded-3xl bg-ink p-6 text-white shadow-2xl">
          <div>
            <p className="eyebrow text-brand">Your game</p>
            <p className="mt-1 text-sm text-white/60">
              {format(new Date(`${date}T12:00:00`), "EEEE, d MMMM")}
            </p>
          </div>
          {items.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-white/15 px-4 py-8 text-center text-sm text-white/50">
              Tap open slots in the grid to add them here.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {items.map((i) => (
                <li key={keyOf(i.courtId, i.start)} className="flex items-center gap-3 rounded-2xl bg-white/5 px-4 py-3 ring-1 ring-white/10">
                  <span className="size-2 rounded-full bg-brand" />
                  <span className="flex-1 text-sm">
                    <b className="font-semibold">{courtName(i.courtId)}</b>
                    <span className="block text-xs text-white/60">
                      {formatMinutes(i.start)} – {formatMinutes(i.start + slotMinutes)}
                    </span>
                  </span>
                  <span className="text-sm">{formatMoney(priceByStart.get(i.start) ?? 0)}</span>
                  <button type="button" aria-label="Remove" onClick={() => toggle(i.courtId, i.start)} className="rounded-full p-1 text-white/40 hover:bg-white/10 hover:text-white">
                    <X className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex items-baseline justify-between border-t border-white/10 pt-4">
            <span className="text-sm text-white/60">Total · {items.length} slot{items.length === 1 ? "" : "s"}</span>
            <span className="display text-4xl">{formatMoney(total)}</span>
          </div>
          {state.error && <p className="rounded-xl bg-red-500/15 px-3 py-2 text-sm text-red-200">{state.error}</p>}
          {checkout}
          <p className="flex items-center gap-2 text-xs text-white/50">
            <ShieldCheck className="size-4 text-brand" /> Slots held {holdMinutes} min · PayNow & cards via HitPay
          </p>
        </div>
      </aside>

      {/* Mobile sticky bar */}
      <div className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-ink px-4 pt-3 text-white lg:hidden">
        {state.error && <p className="mb-2 text-sm text-red-300">{state.error}</p>}
        <div className="flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-white/60">
              {items.length === 0 ? "Pick one or more slots" : `${items.length} slot${items.length > 1 ? "s" : ""} · ${items.map((i) => courtName(i.courtId).replace("Court ", "C")).join(", ")}`}
            </p>
            <p className="display text-3xl">{formatMoney(total)}</p>
          </div>
          {checkout}
        </div>
      </div>
    </div>
  );
}

function CheckoutButton(props: {
  isSignedIn: boolean;
  loginHref: string;
  disabled: boolean;
  pending: boolean;
  payload: string;
  formAction: (formData: FormData) => void;
}) {
  const cls =
    "flex h-12 items-center justify-center gap-2 rounded-full bg-brand px-7 font-semibold text-ink transition hover:brightness-95 disabled:bg-white/15 disabled:text-white/40";
  if (!props.isSignedIn) {
    return <Link href={props.loginHref} className={cls}>Sign in to book</Link>;
  }
  return (
    <form action={props.formAction} className="lg:w-full">
      <input type="hidden" name="payload" value={props.payload} />
      <button type="submit" disabled={props.disabled} className={cn(cls, "w-full")}>
        {props.pending && <Loader2 className="size-4 animate-spin" />} Checkout
      </button>
    </form>
  );
}

function SlotButton({
  state,
  reason,
  selected,
  onClick,
  label,
  price,
}: {
  state: SlotState;
  reason?: BlockReason;
  selected: boolean;
  onClick: () => void;
  label: string;
  price: number;
}) {
  const unavailable = state !== "available";
  return (
    <button
      type="button"
      disabled={unavailable}
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "relative flex flex-col items-center rounded-2xl px-1 py-3 transition active:scale-[0.97]",
        selected && "bg-brand text-ink ring-2 ring-ink",
        !selected && !unavailable && "bg-card ring-1 ring-border hover:ring-ink",
        unavailable && "bg-hatch cursor-not-allowed text-muted-foreground/50 ring-1 ring-border/60",
      )}
    >
      {selected && <Check className="absolute right-2 top-2 size-3.5" />}
      <span className="text-base font-semibold">{label}</span>
      <span className="max-w-full truncate px-1 text-[11px] opacity-70">
        {state === "booked" ? "Booked" : state === "blocked" ? reason?.label : state === "past" ? "—" : formatMoney(price)}
      </span>
    </button>
  );
}

function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
      <span className="flex items-center gap-1.5"><span className="size-3.5 rounded bg-card ring-1 ring-border" /> Open</span>
      <span className="flex items-center gap-1.5"><span className="size-3.5 rounded bg-brand ring-1 ring-ink" /> Your pick</span>
      <span className="flex items-center gap-1.5"><span className="bg-hatch size-3.5 rounded ring-1 ring-border" /> Booked</span>
      <span className="flex items-center gap-1.5"><span className="bg-hatch size-3.5 rounded bg-sky-50 ring-1 ring-sky-200" /> Coaching, events &amp; maintenance</span>
      <span className="ml-auto hidden xl:inline">Tip: select back-to-back hours — we merge them into one booking.</span>
    </div>
  );
}

function SurfaceIcon({ surface, className }: { surface: "INDOOR" | "OUTDOOR"; className?: string }) {
  const Icon = surface === "INDOOR" ? Warehouse : Sun;
  return <Icon className={cn("size-4", className)} />;
}
