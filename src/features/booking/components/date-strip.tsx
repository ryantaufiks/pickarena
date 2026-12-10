import Link from "next/link";
import { cn } from "@/lib/utils";

const WEEKDAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Horizontal date picker styled for dark surfaces. */
export function DateStrip({ dates, selected, hrefFor }: { dates: string[]; selected: string; hrefFor: (date: string) => string }) {
  return (
    <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
      {dates.map((date, i) => {
        const d = new Date(`${date}T12:00:00Z`);
        const active = date === selected;
        const weekend = [0, 6].includes(d.getUTCDay());
        return (
          <Link
            key={date}
            href={hrefFor(date)}
            scroll={false}
            replace
            className={cn(
              "flex w-[4.25rem] shrink-0 flex-col items-center rounded-2xl py-2.5 transition",
              active ? "bg-brand text-ink" : "bg-white/5 text-white/60 ring-1 ring-white/10 hover:bg-white/10 hover:text-white",
            )}
          >
            <span className="eyebrow text-[9px] tracking-[0.12em]">{i === 0 ? "Today" : WEEKDAY[d.getUTCDay()]}</span>
            <span className={cn("display text-3xl not-italic", !active && "text-white")}>{d.getUTCDate()}</span>
            <span className="text-[10px]">
              {MONTH[d.getUTCMonth()]}
              {weekend && !active && <span className="ml-1 text-brand">•</span>}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
