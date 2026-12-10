import Link from "next/link";
import { ArrowRight, CalendarCheck, CreditCard, MapPin, Search, Zap } from "lucide-react";
import { Photo } from "@/components/brand/photo";
import { EmptyState } from "@/components/mobile/empty-state";
import { ScrollRail } from "@/components/layout/scroll-rail";
import { SectionHeading } from "@/components/layout/section-heading";
import { EventCard } from "@/features/venues/components/event-card";
import { VenueCard } from "@/features/venues/components/venue-card";
import { listPublishedVenues, listUpcomingEvents } from "@/features/venues/queries";
import { formatMoneyShort } from "@/lib/money";
import { PHOTOS } from "@/lib/photos";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const STEPS = [
  { icon: MapPin, title: "Pick a venue", body: "Indoor halls, rooftop courts, beachside — across the island." },
  { icon: CalendarCheck, title: "Lock your slot", body: "Live availability. Grab back-to-back hours across courts." },
  { icon: CreditCard, title: "Pay & play", body: "PayNow, cards or GrabPay via HitPay. Confirmed instantly." },
];

export default async function HomePage({ searchParams }: { searchParams: Promise<{ area?: string }> }) {
  const { area } = await searchParams;
  const [venues, events] = await Promise.all([listPublishedVenues(), listUpcomingEvents(8)]);
  const areas = [...new Set(venues.map((v) => v.area))];
  const visible = area ? venues.filter((v) => v.area === area) : venues;
  const courtCount = venues.reduce((n, v) => n + v.courts.length, 0);
  const fromPrice = Math.min(...venues.flatMap((v) => [v.basePriceCents, ...v.priceRules.map((r) => r.priceCents)]));

  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-ink text-white">
        <Photo src={PHOTOS.heroRally} width={1920} height={1080} priority className="-z-10 object-[center_35%] opacity-70" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/75 to-ink/10" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-transparent to-transparent" />
        <div className="container-page flex min-h-[560px] flex-col justify-end gap-8 pb-10 pt-24 md:min-h-[640px] md:pb-16">
          <div className="max-w-2xl">
            <p className="eyebrow inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-white/80 backdrop-blur">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-brand" />
              </span>
              Live court availability · Singapore
            </p>
            <h1 className="display mt-5 text-[4.2rem] sm:text-[6rem] lg:text-[7.5rem]">
              Own the <br />
              <span className="text-brand">kitchen.</span>
            </h1>
            <p className="mt-5 max-w-md text-base text-white/75 sm:text-lg">
              Book pickleball courts across Singapore in seconds. Real-time slots, instant confirmation.
            </p>
          </div>

          <form action="/" className="flex w-full max-w-2xl flex-col gap-2 rounded-3xl bg-white p-2 text-ink shadow-2xl sm:flex-row sm:items-center sm:rounded-full">
            <label className="flex flex-1 items-center gap-3 px-4 py-2">
              <MapPin className="size-5 text-court" />
              <span className="flex flex-1 flex-col">
                <span className="eyebrow text-[10px] text-muted-foreground">Where</span>
                <select name="area" defaultValue={area ?? ""} className="bg-transparent text-base font-medium outline-none">
                  <option value="">Anywhere in Singapore</option>
                  {areas.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
              </span>
            </label>
            <button className="flex h-14 items-center justify-center gap-2 rounded-full bg-ink px-8 font-semibold text-brand transition hover:bg-ink/90">
              <Search className="size-4" /> Find courts
            </button>
          </form>
        </div>
      </section>

      {/* Stats ticker */}
      <section className="border-y border-ink bg-brand text-ink">
        <div className="container-page grid grid-cols-2 divide-ink/15 md:grid-cols-4 md:divide-x">
          {[
            [String(venues.length), "venues"],
            [String(courtCount), "courts"],
            [formatMoneyShort(fromPrice), "from / hour"],
            ["< 60s", "to book"],
          ].map(([value, label]) => (
            <div key={label} className="flex items-baseline gap-2 py-5 md:justify-center">
              <span className="display text-4xl">{value}</span>
              <span className="eyebrow text-[10px]">{label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Venues */}
      <section id="venues" className="container-page mt-16 flex scroll-mt-20 flex-col gap-8">
        <SectionHeading
          eyebrow="Courts near you"
          title={area ? <>Courts in <span className="text-court">{area}</span></> : "Find your court"}
          action={
            <div className="flex flex-wrap gap-2">
              {[undefined, ...areas].map((a) => (
                <Link
                  key={a ?? "all"}
                  href={a ? `/?area=${encodeURIComponent(a)}#venues` : "/#venues"}
                  scroll={false}
                  className={cn(
                    "rounded-full px-4 py-2 text-sm font-medium ring-1 transition",
                    area === a ? "bg-ink text-brand ring-ink" : "bg-card text-muted-foreground ring-border hover:ring-ink",
                  )}
                >
                  {a ?? "All"}
                </Link>
              ))}
            </div>
          }
        />
        {visible.length === 0 ? (
          <EmptyState icon={Search} title="No venues here yet" />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((venue) => <VenueCard key={venue.id} venue={venue} />)}
          </div>
        )}
      </section>

      {/* Events */}
      {events.length > 0 && (
        <ScrollRail
          className="mt-20"
          label="Upcoming programs and socials"
          heading={<SectionHeading eyebrow="Programs & socials" title="This week on court" />}
        >
          {events.map((e) => (
            <EventCard key={e.id} event={e} venue={e.venue} className="w-[260px] shrink-0 snap-start sm:w-[280px]" />
          ))}
        </ScrollRail>
      )}

      {/* How it works */}
      <section className="container-page mt-20">
        <div className="grid gap-4 md:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, body }, i) => (
            <div key={title} className="relative overflow-hidden rounded-3xl bg-card p-7 ring-1 ring-border">
              <span className="display absolute -right-2 -top-4 text-[7rem] text-ink/5">0{i + 1}</span>
              <span className="grid size-12 place-items-center rounded-2xl bg-ink text-brand">
                <Icon className="size-5" />
              </span>
              <h3 className="display mt-6 text-3xl">{title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Owner CTA */}
      <section className="container-page mt-20">
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-ink px-7 py-12 text-white md:px-14 md:py-16">
          <Photo src={PHOTOS.socialGroup} width={1400} height={600} className="-z-10 opacity-35" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/85 to-ink/30" />
          <p className="eyebrow text-brand">For venue owners</p>
          <h2 className="display mt-3 max-w-xl text-5xl md:text-6xl">Run a club? Fill every court.</h2>
          <p className="mt-4 max-w-md text-white/70">
            Multi-site scheduling, dynamic peak pricing and HitPay payouts straight to your account.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-5">
            <Link href="/for-venues" className="inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3 font-semibold text-ink transition hover:gap-3">
              <Zap className="size-4" /> See how it works <ArrowRight className="size-4" />
            </Link>
            <Link href="/admin" className="text-sm font-medium text-white/70 underline-offset-4 hover:text-white hover:underline">
              Already a partner? Sign in
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
