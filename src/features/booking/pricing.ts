import { dayOfWeek } from "@/lib/time";

export type PriceRuleLike = {
  label: string;
  daysOfWeek: number[];
  startHour: number;
  endHour: number;
  priceCents: number;
  priority: number;
};

export type SlotPrice = { priceCents: number; label: string };

/** Price of one slot: hourly rate of the best matching rule, pro-rated by slot length. */
export function priceForSlot(
  rules: PriceRuleLike[],
  basePriceCents: number,
  date: string,
  startMinutes: number,
  slotMinutes: number,
): SlotPrice {
  const dow = dayOfWeek(date);
  const match = [...rules]
    .sort((a, b) => b.priority - a.priority)
    .find(
      (r) =>
        r.daysOfWeek.includes(dow) &&
        startMinutes >= r.startHour * 60 &&
        startMinutes < r.endHour * 60,
    );
  const hourly = match?.priceCents ?? basePriceCents;
  return {
    priceCents: Math.round((hourly * slotMinutes) / 60),
    label: match?.label ?? "Standard",
  };
}
