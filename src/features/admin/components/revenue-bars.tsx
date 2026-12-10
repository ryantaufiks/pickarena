import { format } from "date-fns";
import { formatMoney } from "@/lib/money";

const label = (date: string) => format(new Date(`${date}T12:00:00`), "d MMM");

export function RevenueBars({ data }: { data: { date: string; cents: number }[] }) {
  const max = Math.max(...data.map((d) => d.cents), 1);
  const total = data.reduce((s, d) => s + d.cents, 0);
  return (
    <div className="flex flex-col gap-4 rounded-3xl bg-card p-6 ring-1 ring-border">
      <div className="flex items-baseline justify-between">
        <p className="eyebrow text-[10px] text-muted-foreground">Revenue · last 14 days</p>
        <p className="display text-3xl">{formatMoney(total)}</p>
      </div>
      <div className="flex h-36 items-end gap-1.5">
        {data.map((d, i) => (
          <div key={d.date} className="group relative flex h-full flex-1 flex-col justify-end">
            <div
              className={i === data.length - 1 ? "rounded-t-lg bg-brand ring-1 ring-ink" : "rounded-t-lg bg-ink/80 group-hover:bg-ink"}
              style={{ height: `${Math.max((d.cents / max) * 100, d.cents ? 4 : 1.5)}%` }}
            />
            <span className="pointer-events-none absolute -top-7 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-foreground px-2 py-0.5 text-[11px] text-background group-hover:block">
              {label(d.date)} · {formatMoney(d.cents)}
            </span>
          </div>
        ))}
      </div>
      <div className="flex justify-between text-[11px] text-muted-foreground">
        <span>{data[0] && label(data[0].date)}</span>
        <span>Today</span>
      </div>
    </div>
  );
}
