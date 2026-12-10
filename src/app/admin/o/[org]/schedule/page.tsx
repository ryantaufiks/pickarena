import { notFound } from "next/navigation";
import { CalendarCheck, CircleDollarSign, Construction, MapPin, Store } from "lucide-react";
import { requireOrgAccess } from "@/features/admin/access";
import { PageHeader } from "@/features/admin/components/page-header";
import { ScheduleBoard } from "@/features/schedule/components/schedule-board";
import { ScheduleToolbar } from "@/features/schedule/components/schedule-toolbar";
import { getScheduleDay, listScheduleVenues } from "@/features/schedule/queries";
import { formatMoney } from "@/lib/money";
import { formatDate, isValidDateString, todayIn, zonedDateTime } from "@/lib/time";
import { EmptyState } from "@/components/mobile/empty-state";

export const metadata = { title: "Schedule" };
export const dynamic = "force-dynamic";

export default async function SchedulePage({
  params,
  searchParams,
}: {
  params: Promise<{ org: string }>;
  searchParams: Promise<{ venue?: string; date?: string }>;
}) {
  const [{ org: orgSlug }, sp] = await Promise.all([params, searchParams]);
  const { org, can } = await requireOrgAccess(orgSlug);
  const venues = await listScheduleVenues(org.id);
  if (venues.length === 0) {
    return (
      <>
        <PageHeader title="Schedule" />
        <EmptyState icon={MapPin} title="No venues yet">Add a venue and courts to start taking bookings.</EmptyState>
      </>
    );
  }

  const venueId = venues.some((v) => v.id === sp.venue) ? sp.venue! : venues[0].id;
  const today = todayIn();
  const date = isValidDateString(sp.date) ? sp.date : today;
  const day = await getScheduleDay(org.id, venueId, date);
  if (!day) notFound();

  const confirmed = day.bookings.filter((b) => b.status === "CONFIRMED");
  const walkIns = confirmed.filter((b) => b.isWalkIn).length;
  const revenue = confirmed.reduce((s, b) => s + b.priceCents, 0);
  const blockedHours = day.blocks.reduce((s, b) => s + (b.end - b.start), 0) / 60;
  const openMinutes = day.courts.length * (day.venue.closeHour - day.venue.openHour) * 60;
  const bookedMinutes = confirmed.reduce((s, b) => s + (b.end - b.start), 0);

  return (
    <>
      <PageHeader
        title="Schedule"
        description={`${day.venue.name} · ${formatDate(zonedDateTime(date, 12 * 60, day.venue.timezone), day.venue.timezone, "EEEE, d MMMM yyyy")}`}
      />
      <dl className="grid grid-cols-2 overflow-hidden rounded-3xl bg-ink text-white sm:grid-cols-4">
        {[
          { icon: CalendarCheck, label: "Bookings", value: String(confirmed.length), hint: `${openMinutes ? Math.round((bookedMinutes / openMinutes) * 100) : 0}% of court time` },
          { icon: CircleDollarSign, label: "Court revenue", value: formatMoney(revenue), hint: "Confirmed this day" },
          { icon: Store, label: "Walk-ins", value: String(walkIns), hint: "Paid at the counter" },
          { icon: Construction, label: "Blocked", value: `${Number(blockedHours.toFixed(1))} h`, hint: "Maintenance, coaching, events" },
        ].map(({ icon: Icon, label, value, hint }) => (
          <div key={label} className="flex items-center gap-3 border-white/10 px-5 py-4 [&:not(:first-child)]:border-l">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/10 text-brand"><Icon className="size-4" /></span>
            <div className="min-w-0">
              <dt className="eyebrow text-[9px] text-white/50">{label}</dt>
              <dd className="display text-2xl leading-tight">{value}</dd>
              <p className="truncate text-[11px] text-white/40">{hint}</p>
            </div>
          </div>
        ))}
      </dl>
      <ScheduleToolbar venues={venues} venueId={venueId} date={date} today={today} />
      {day.courts.length === 0 ? (
        <EmptyState icon={MapPin} title="No active courts">Turn on a court in Venues &amp; courts to see it here.</EmptyState>
      ) : (
        <ScheduleBoard key={`${venueId}:${date}`} day={day} orgSlug={org.slug} canManage={can("MANAGER")} />
      )}
    </>
  );
}
