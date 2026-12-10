import Link from "next/link";
import { CourtPattern } from "@/components/brand/court-pattern";
import { Photo } from "@/components/brand/photo";
import { formatDate, formatTime } from "@/lib/time";
import { cn } from "@/lib/utils";

type Props = {
  event: { id: string; title: string; subtitle: string | null; startsAt: Date; imageUrl: string | null };
  venue: { name: string; slug: string; timezone: string };
  className?: string;
  showVenue?: boolean;
};

export function EventCard({ event, venue, className, showVenue = true }: Props) {
  const tz = venue.timezone;
  return (
    <Link
      href={`/v/${venue.slug}#event-${event.id}`}
      className={cn("group relative flex aspect-[3/4] flex-col justify-between overflow-hidden rounded-3xl bg-ink p-5 text-white", className)}
    >
      {event.imageUrl ? (
        <Photo src={event.imageUrl} width={480} height={640} className="transition duration-500 group-hover:scale-105" />
      ) : (
        <CourtPattern />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-ink/50 via-transparent to-ink" />
      <div className="relative flex w-fit flex-col items-center rounded-2xl bg-brand px-3 py-2 text-ink">
        <span className="eyebrow text-[10px] tracking-[0.15em]">{formatDate(event.startsAt, tz, "MMM")}</span>
        <span className="display text-3xl not-italic">{formatDate(event.startsAt, tz, "d")}</span>
      </div>
      <div className="relative">
        {showVenue && <p className="eyebrow text-[10px] text-brand">{venue.name}</p>}
        <h3 className="display mt-1 text-[1.75rem]">{event.title}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-white/70">
          {formatDate(event.startsAt, tz, "EEE")} · {formatTime(event.startsAt, tz)}
          {event.subtitle && ` · ${event.subtitle}`}
        </p>
      </div>
    </Link>
  );
}
