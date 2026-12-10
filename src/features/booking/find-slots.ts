import type { Availability } from "./availability";

export const DAY_PARTS = [
  { value: "any", label: "Any time", from: 0, to: 24 * 60 },
  { value: "morning", label: "Morning", from: 0, to: 12 * 60 },
  { value: "afternoon", label: "Afternoon", from: 12 * 60, to: 17 * 60 },
  { value: "evening", label: "Evening", from: 17 * 60, to: 24 * 60 },
] as const;

export type DayPart = (typeof DAY_PARTS)[number]["value"];

export type SlotOption = {
  start: number;
  end: number;
  courtId: string;
  courtName: string;
  /** Other courts free for the same window. */
  alsoFree: number;
  priceCents: number;
  starts: number[];
};

/** Game lengths offered by the finder, in minutes, for a venue's slot size. */
export function durationChoices(slotMinutes: number, maxSlots: number): number[] {
  return [60, 90, 120, 180].filter((m) => m % slotMinutes === 0 && m / slotMinutes <= maxSlots);
}

/**
 * Every start time with at least one court free for the whole game,
 * earliest first. Within a start, the first court in display order is offered.
 */
export function findSlotOptions(availability: Availability, minutes: number, part: DayPart): SlotOption[] {
  const { slots, courts, slotMinutes } = availability;
  const window = DAY_PARTS.find((p) => p.value === part)!;
  const price = new Map(slots.map((s) => [s.start, s.priceCents]));
  const count = Math.max(1, Math.round(minutes / slotMinutes));
  const options: SlotOption[] = [];

  for (const slot of slots) {
    if (slot.start < window.from || slot.start >= window.to) continue;
    const starts = Array.from({ length: count }, (_, i) => slot.start + i * slotMinutes);
    if (!starts.every((s) => price.has(s))) continue;
    const free = courts.filter((c) => starts.every((s) => c.states[s] === "available"));
    if (free.length === 0) continue;
    options.push({
      start: slot.start,
      end: slot.start + count * slotMinutes,
      courtId: free[0].id,
      courtName: free[0].name,
      alsoFree: free.length - 1,
      priceCents: starts.reduce((sum, s) => sum + (price.get(s) ?? 0), 0),
      starts,
    });
  }
  return options;
}
