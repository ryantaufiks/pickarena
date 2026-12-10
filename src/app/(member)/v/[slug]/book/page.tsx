import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCurrentUser } from "@/features/auth/session";
import { getAvailability } from "@/features/booking/availability";
import { BookingPlanner } from "@/features/booking/components/booking-planner";
import { DateStrip } from "@/features/booking/components/date-strip";
import { getVenueBySlug } from "@/features/venues/queries";
import { env } from "@/lib/env";
import { upcomingDates } from "@/lib/time";

export const dynamic = "force-dynamic";
export const metadata = { title: "Book a court" };
const DAYS_SHOWN = 14;

export default async function BookCourtPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ date?: string }>;
}) {
  const [{ slug }, { date: requested }] = await Promise.all([params, searchParams]);
  const venue = await getVenueBySlug(slug);
  if (!venue) notFound();

  const dates = upcomingDates(DAYS_SHOWN, venue.timezone);
  let date = requested && dates.includes(requested) ? requested : dates[0];
  let availability = await getAvailability(venue, date);
  // Late in the day with nothing left: open tomorrow instead of an empty grid.
  if (!requested && availability.courts.every((c) => Object.values(c.states).every((s) => s === "past"))) {
    date = dates[1];
    availability = await getAvailability(venue, date);
  }
  const user = await getCurrentUser();
  const path = `/v/${venue.slug}/book?date=${date}`;

  return (
    <>
      <section className="bg-ink pb-6 text-white">
        <div className="container-page flex flex-col gap-6 pt-6">
          <div className="flex items-center gap-4">
            <Link href={`/v/${venue.slug}`} aria-label="Back to venue" className="grid size-10 shrink-0 place-items-center rounded-full bg-white/10 hover:bg-white/20">
              <ArrowLeft className="size-4" />
            </Link>
            <div className="min-w-0">
              <p className="eyebrow text-brand">Book a court</p>
              <h1 className="display truncate text-4xl sm:text-5xl">{venue.name}</h1>
            </div>
          </div>
          <DateStrip dates={dates} selected={date} hrefFor={(d) => `/v/${venue.slug}/book?date=${d}`} />
        </div>
      </section>
      <div className="container-page pb-36 pt-8 lg:pb-0">
        <BookingPlanner
          key={date}
          venueId={venue.id}
          availability={availability}
          isSignedIn={!!user}
          loginHref={`/login?next=${encodeURIComponent(path)}`}
          holdMinutes={env.BOOKING_HOLD_MINUTES}
        />
      </div>
    </>
  );
}
