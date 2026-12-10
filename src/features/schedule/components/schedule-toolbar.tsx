"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { addDays, format } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { BLOCK_KINDS } from "../kinds";

type Props = { venues: { id: string; name: string }[]; venueId: string; date: string; today: string };

const shift = (date: string, days: number) => format(addDays(new Date(`${date}T12:00:00`), days), "yyyy-MM-dd");

export function ScheduleToolbar({ venues, venueId, date, today }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const href = (patch: Record<string, string>) => `${pathname}?${new URLSearchParams({ ...Object.fromEntries(params), ...patch })}`;
  const nav = "grid size-10 place-items-center rounded-full bg-card ring-1 ring-border transition hover:bg-secondary";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {venues.length > 1 && (
          <div className="scrollbar-none flex gap-1 overflow-x-auto rounded-full bg-card p-1 ring-1 ring-border">
            {venues.map((v) => (
              <Link
                key={v.id}
                href={href({ venue: v.id })}
                className={cn(
                  "whitespace-nowrap rounded-full px-4 py-2 text-sm transition",
                  v.id === venueId ? "bg-ink font-semibold text-white" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {v.name}
              </Link>
            ))}
          </div>
        )}
        <div className="ml-auto flex items-center gap-2">
          <Link href={href({ date: shift(date, -1) })} className={nav} aria-label="Previous day"><ChevronLeft className="size-4" /></Link>
          <Link
            href={href({ date: today })}
            className={cn("h-10 rounded-full px-4 text-sm font-semibold leading-10 ring-1 ring-border", date === today ? "bg-brand text-ink ring-ink" : "bg-card hover:bg-secondary")}
          >
            Today
          </Link>
          <Link href={href({ date: shift(date, 1) })} className={nav} aria-label="Next day"><ChevronRight className="size-4" /></Link>
          <input
            type="date"
            value={date}
            aria-label="Pick a date"
            onChange={(e) => e.target.value && router.push(href({ date: e.target.value }))}
            className="h-10 rounded-full bg-card px-4 text-sm ring-1 ring-border"
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5"><span className="h-3 w-4 rounded border-l-4 border-brand bg-ink" /> Confirmed</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-4 rounded border border-dashed border-amber-400 bg-amber-50" /> Awaiting payment</span>
        {Object.values(BLOCK_KINDS).map((k) => (
          <span key={k.label} className="flex items-center gap-1.5"><span className={cn("size-2 rounded-full", k.dot)} /> {k.label}</span>
        ))}
        <span className="ml-auto hidden md:inline">Click an empty slot to add a walk-in or block the court.</span>
      </div>
    </div>
  );
}
