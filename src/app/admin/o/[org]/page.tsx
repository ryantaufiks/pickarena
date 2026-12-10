import Link from "next/link";
import { CalendarCheck, CircleDollarSign, Gauge, Hourglass } from "lucide-react";
import { requireOrgAccess } from "@/features/admin/access";
import { PageHeader } from "@/features/admin/components/page-header";
import { RevenueBars } from "@/features/admin/components/revenue-bars";
import { StatCard } from "@/features/admin/components/stat-card";
import { TodayTimeline } from "@/features/admin/components/today-timeline";
import { getDashboard } from "@/features/admin/queries";
import { customerOf } from "@/features/booking/customer";
import { formatMoney } from "@/lib/money";
import { formatDate, formatTime } from "@/lib/time";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage({ params }: { params: Promise<{ org: string }> }) {
  const { org } = await requireOrgAccess((await params).org);
  const data = await getDashboard(org.id);

  return (
    <>
      <PageHeader title="Dashboard" description={formatDate(new Date(), undefined, "EEEE, d MMMM yyyy")} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Bookings today" value={String(data.stats.bookingsToday)} icon={CalendarCheck} hint={`across ${data.venues.length} venue${data.venues.length === 1 ? "" : "s"}`} />
        <StatCard highlight label="Revenue this month" value={formatMoney(data.stats.revenueMonthCents)} icon={CircleDollarSign} hint={`${data.stats.paidOrdersMonth} paid orders`} />
        <StatCard label="Court utilisation" value={`${data.stats.utilization}%`} icon={Gauge} hint="Booked hours vs. open hours today" />
        <StatCard label="Awaiting payment" value={String(data.stats.pendingCount)} icon={Hourglass} hint="Held slots, auto-release on expiry" />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <RevenueBars data={data.revenueByDay} />
        <div className="rounded-3xl bg-card p-6 ring-1 ring-border">
          <div className="mb-3 flex items-center justify-between">
            <p className="eyebrow text-[10px] text-muted-foreground">Next up</p>
            <Link href={`/admin/o/${org.slug}/bookings`} className="text-xs font-semibold underline underline-offset-4">View all</Link>
          </div>
          {data.upcoming.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">No upcoming bookings</p>}
          <ul className="flex flex-col divide-y">
            {data.upcoming.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium">{customerOf(b.order).name}</p>
                  <p className="truncate text-xs text-muted-foreground">{b.court.venue.name} · {b.court.name}</p>
                </div>
                <div className="shrink-0 text-right text-xs">
                  <p>{formatDate(b.startAt, undefined, "d MMM")}</p>
                  <p className="text-muted-foreground">{formatTime(b.startAt)}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {data.venues.map((venue) => (
        <TodayTimeline
          key={venue.id}
          venue={venue}
          bookings={data.todayBookings.filter((b) => b.court.venueId === venue.id)}
          scheduleHref={`/admin/o/${org.slug}/schedule?venue=${venue.id}`}
        />
      ))}
    </>
  );
}
