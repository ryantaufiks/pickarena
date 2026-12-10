import Link from "next/link";
import { ArrowRight, Clock, MapPin } from "lucide-react";
import { CourtPattern } from "@/components/brand/court-pattern";
import { Photo } from "@/components/brand/photo";
import { formatMoneyShort } from "@/lib/money";
import { formatMinutes } from "@/lib/time";

type Props = {
  venue: {
    slug: string;
    name: string;
    area: string;
    imageUrl: string | null;
    basePriceCents: number;
    openHour: number;
    closeHour: number;
    org: { name: string };
    courts: { surface: "INDOOR" | "OUTDOOR" }[];
    priceRules: { priceCents: number }[];
  };
};

function surfaceLabel(courts: Props["venue"]["courts"]) {
  const kinds = new Set(courts.map((c) => c.surface));
  if (kinds.size > 1) return "Indoor + outdoor";
  return kinds.has("OUTDOOR") ? "Outdoor" : "Indoor";
}

export function VenueCard({ venue }: Props) {
  const fromPrice = Math.min(venue.basePriceCents, ...venue.priceRules.map((r) => r.priceCents));
  return (
    <Link href={`/v/${venue.slug}`} className="group flex flex-col overflow-hidden rounded-3xl bg-card ring-1 ring-border transition hover:-translate-y-1 hover:shadow-xl">
      <div className="relative aspect-[4/3] overflow-hidden bg-ink">
        {venue.imageUrl ? (
          <Photo src={venue.imageUrl} width={640} height={480} className="transition duration-500 group-hover:scale-105" />
        ) : (
          <CourtPattern />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/20 to-transparent" />
        <span className="eyebrow absolute left-4 top-4 rounded-full bg-brand px-3 py-1 text-[10px] text-ink">{venue.area}</span>
        <span className="absolute right-4 top-4 rounded-full bg-ink/70 px-3 py-1 text-xs font-medium text-white backdrop-blur">
          from <b className="text-brand">{formatMoneyShort(fromPrice)}</b>/h
        </span>
        <div className="absolute inset-x-0 bottom-0 p-5 text-white">
          <h3 className="display text-[2rem]">{venue.name}</h3>
          <p className="mt-1 text-sm text-white/70">{venue.org.name}</p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 px-5 py-4 text-sm">
        <div className="flex min-w-0 flex-wrap gap-x-4 gap-y-1 text-muted-foreground">
          <span className="flex items-center gap-1.5"><MapPin className="size-4" />{venue.courts.length} courts · {surfaceLabel(venue.courts)}</span>
          <span className="flex items-center gap-1.5"><Clock className="size-4" />{formatMinutes(venue.openHour * 60)}–{formatMinutes(venue.closeHour * 60)}</span>
        </div>
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-brand transition group-hover:bg-brand group-hover:text-ink">
          <ArrowRight className="size-4" />
        </span>
      </div>
    </Link>
  );
}
