import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarCheck, Clock, MapPin, Navigation, Sun, Tag, Trophy, Warehouse } from "lucide-react";
import { CourtPattern } from "@/components/brand/court-pattern";
import { Photo } from "@/components/brand/photo";
import { SectionHeading } from "@/components/layout/section-heading";
import { getAvailability } from "@/features/booking/availability";
import { EventCard } from "@/features/venues/components/event-card";
import { VenueGallery } from "@/features/venues/components/venue-gallery";
import { NextSlotsCard } from "@/features/venues/components/next-slots-card";
import { PriceTable } from "@/features/venues/components/price-table";
import { getVenueBySlug } from "@/features/venues/queries";
import { formatMinutes, upcomingDates } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const venue = await getVenueBySlug((await params).slug);
  return { title: venue?.name ?? "Venue" };
}

export default async function VenuePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const venue = await getVenueBySlug(slug);
  if (!venue) notFound();

  const [today, tomorrow] = upcomingDates(2, venue.timezone);
  let availability = await getAvailability(venue, today);
  let dayLabel = "today";
  if (!availability.courts.some((c) => Object.values(c.states).includes("available"))) {
    availability = await getAvailability(venue, tomorrow);
    dayLabel = "tomorrow";
  }

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue.address)}`;
  const indoor = venue.courts.filter((c) => c.surface === "INDOOR").length;
  const quick = [
    { href: `/v/${venue.slug}/book`, label: "Book a court", icon: CalendarCheck, primary: true },
    { href: "#events", label: "Programs", icon: Trophy },
    { href: "#pricing", label: "Pricing", icon: Tag },
    { href: mapsUrl, label: "Directions", icon: Navigation, external: true },
  ];

  return (
    <>
      <section className="relative isolate overflow-hidden bg-ink text-white">
        {venue.imageUrl ? (
          <Photo src={venue.imageUrl} width={1920} height={800} priority className="-z-10 opacity-60" />
        ) : (
          <CourtPattern className="-z-10" />
        )}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/50 to-ink/20" />
        <div className="container-page flex min-h-[380px] flex-col justify-between gap-10 py-6 md:min-h-[460px] md:py-8">
          <Link href="/" className="flex w-fit items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-sm backdrop-blur hover:bg-white/20">
            <ArrowLeft className="size-4" /> All venues
          </Link>
          <div>
            <p className="eyebrow text-brand">{venue.area} · {venue.org.name}</p>
            <h1 className="display mt-3 text-[3.5rem] sm:text-7xl lg:text-8xl">{venue.name}</h1>
            <div className="mt-5 flex flex-wrap gap-2 text-sm">
              {[
                { icon: MapPin, text: venue.address },
                { icon: Clock, text: `${formatMinutes(venue.openHour * 60)} – ${formatMinutes(venue.closeHour * 60)} daily` },
                { icon: indoor ? Warehouse : Sun, text: `${venue.courts.length} ${indoor ? "indoor" : "outdoor"} courts` },
              ].map(({ icon: Icon, text }) => (
                <span key={text} className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 backdrop-blur">
                  <Icon className="size-4 text-brand" /> {text}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="container-page grid gap-10 pt-8 lg:grid-cols-[1fr_380px] lg:gap-12 lg:pt-12">
        <div className="flex min-w-0 flex-col gap-14">
          <nav className="grid grid-cols-4 gap-2 sm:gap-3">
            {quick.map(({ href, label, icon: Icon, primary, external }) => (
              <Link
                key={label}
                href={href}
                target={external ? "_blank" : undefined}
                rel={external ? "noreferrer" : undefined}
                className={
                  primary
                    ? "flex flex-col items-center gap-2 rounded-2xl bg-brand px-2 py-4 text-center text-ink ring-1 ring-ink transition hover:-translate-y-0.5"
                    : "flex flex-col items-center gap-2 rounded-2xl bg-card px-2 py-4 text-center ring-1 ring-border transition hover:-translate-y-0.5 hover:ring-ink"
                }
              >
                <Icon className="size-6" strokeWidth={1.8} />
                <span className="text-xs font-semibold sm:text-sm">{label}</span>
              </Link>
            ))}
          </nav>

          {venue.photos.length > 0 && (
            <section className="flex flex-col gap-4" aria-label="Photos">
              <VenueGallery photos={venue.photos} venueName={venue.name} />
            </section>
          )}

          {venue.description && (
            <section className="flex flex-col gap-4">
              <p className="eyebrow text-court">The venue</p>
              <p className="max-w-2xl text-xl leading-relaxed text-foreground/85 sm:text-2xl">{venue.description}</p>
            </section>
          )}

          <section id="pricing" className="flex scroll-mt-24 flex-col gap-6">
            <SectionHeading eyebrow="Court rates" title="Pricing" />
            <PriceTable rules={venue.priceRules} basePriceCents={venue.basePriceCents} />
          </section>

          <section id="events" className="flex scroll-mt-24 flex-col gap-6">
            <SectionHeading eyebrow="Clinics · socials · tournaments" title="Programs" />
            {venue.events.length === 0 ? (
              <p className="text-muted-foreground">No upcoming programs — check back soon.</p>
            ) : (
              <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
                {venue.events.map((e) => (
                  <div key={e.id} id={`event-${e.id}`} className="scroll-mt-24">
                    <EventCard event={e} venue={venue} showVenue={false} />
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="flex flex-col gap-6">
            <SectionHeading eyebrow="Facilities" title="Courts" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {venue.courts.map((court, i) => (
                <div key={court.id} className="relative overflow-hidden rounded-2xl bg-card ring-1 ring-border">
                  {court.imageUrl && (
                    <div className="relative aspect-[4/3] bg-secondary">
                      <Photo src={court.imageUrl} alt={court.name} width={480} />
                    </div>
                  )}
                  <div className="relative p-5">
                    {!court.imageUrl && <span className="display absolute -right-1 -top-3 text-7xl text-ink/5">{i + 1}</span>}
                    {court.surface === "INDOOR" ? <Warehouse className="size-5 text-court" /> : <Sun className="size-5 text-court" />}
                    <p className="mt-4 font-semibold">{court.name}</p>
                    <p className="text-sm capitalize text-muted-foreground">{court.surface.toLowerCase()} · cushioned acrylic</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <NextSlotsCard slug={venue.slug} availability={availability} dayLabel={dayLabel} />
        </aside>
      </div>
    </>
  );
}
