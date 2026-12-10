import { formatMoney, formatMoneyShort } from "@/lib/money";
import { formatMinutes } from "@/lib/time";

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function describeDays(days: number[]) {
  const key = [...days].sort().join(",");
  if (key === "1,2,3,4,5") return "Mon – Fri";
  if (key === "0,6") return "Sat & Sun";
  if (days.length === 7) return "Every day";
  return days.map((d) => DAY_LABELS[d]).join(", ");
}

type Rule = { id: string; label: string; daysOfWeek: number[]; startHour: number; endHour: number; priceCents: number };

export function PriceTable({ rules, basePriceCents }: { rules: Rule[]; basePriceCents: number }) {
  const max = Math.max(basePriceCents, ...rules.map((r) => r.priceCents));
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {rules.map((rule) => {
        const isTop = rule.priceCents === max;
        return (
          <div key={rule.id} className={isTop ? "rounded-3xl bg-ink p-6 text-white" : "rounded-3xl bg-card p-6 ring-1 ring-border"}>
            <p className={isTop ? "eyebrow text-brand" : "eyebrow text-court"}>{rule.label}</p>
            <p className="display mt-3 text-5xl lg:text-[3.25rem]">
              {formatMoneyShort(rule.priceCents)}
              <span className={isTop ? "text-xl text-white/50" : "text-xl text-muted-foreground"}>/h</span>
            </p>
            <p className={isTop ? "mt-2 text-sm text-white/60" : "mt-2 text-sm text-muted-foreground"}>
              {describeDays(rule.daysOfWeek)} · {formatMinutes(rule.startHour * 60)} – {formatMinutes(rule.endHour * 60)}
            </p>
          </div>
        );
      })}
      <p className="text-sm text-muted-foreground sm:col-span-3">Other times: {formatMoney(basePriceCents)}/h · Prices include court use for up to 4 players.</p>
    </div>
  );
}
