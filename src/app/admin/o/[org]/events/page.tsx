import Link from "next/link";
import { CalendarPlus, MapPin, Trash2 } from "lucide-react";
import { EmptyState } from "@/components/mobile/empty-state";
import { requireOrgAccess } from "@/features/admin/access";
import { createEventAction, deleteEventAction } from "@/features/admin/actions/events";
import { ActionButton } from "@/features/admin/components/action-button";
import { EventForm } from "@/features/admin/components/event-form";
import { PageHeader } from "@/features/admin/components/page-header";
import { Panel } from "@/features/admin/components/panel";
import { listOrgEvents, listOrgVenues } from "@/features/admin/queries";
import { cn } from "@/lib/utils";
import { Photo } from "@/components/brand/photo";
import { formatDate, formatTime, todayIn } from "@/lib/time";

export const metadata = { title: "Events" };

type EventRow = Awaited<ReturnType<typeof listOrgEvents>>["upcoming"][number];

export default async function AdminEventsPage({ params }: { params: Promise<{ org: string }> }) {
  const { org } = await requireOrgAccess((await params).org, "MANAGER");
  const [{ upcoming, past }, venues] = await Promise.all([listOrgEvents(org.id), listOrgVenues(org.id)]);

  if (venues.length === 0) {
    return (
      <>
        <PageHeader title="Programs & events" description="Featured on each venue's home screen carousel." />
        <EmptyState icon={MapPin} title="Add a venue first">
          Events belong to a venue. <Link href={`/admin/o/${org.slug}/venues`} className="font-semibold text-ink underline underline-offset-4">Go to Venues &amp; courts</Link>
        </EmptyState>
      </>
    );
  }

  const row = (event: EventRow, isPast = false) => (
    <li key={event.id} className={cn("flex items-center gap-4 px-5 py-4", isPast && "opacity-60")}>
      <div className={cn("flex w-14 shrink-0 flex-col items-center rounded-xl py-1.5", isPast ? "bg-secondary text-ink" : "bg-ink text-brand")}>
        <span className="eyebrow text-[9px]">{formatDate(event.startsAt, event.venue.timezone, "MMM")}</span>
        <span className="display text-2xl leading-none">{formatDate(event.startsAt, event.venue.timezone, "d")}</span>
      </div>
      {event.imageUrl && (
        <div className="relative hidden h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-secondary sm:block">
          <Photo src={event.imageUrl} width={88} height={112} />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="font-medium">{event.title}</p>
        <p className="truncate text-sm text-muted-foreground">
          {event.venue.name} · {formatDate(event.startsAt, event.venue.timezone, "EEE")} {formatTime(event.startsAt, event.venue.timezone)}
          {event.subtitle && ` · ${event.subtitle}`}
        </p>
      </div>
      <ActionButton
        size="icon"
        variant="ghost"
        aria-label={`Delete ${event.title}`}
        action={deleteEventAction.bind(null, org.slug, event.id)}
        confirmTitle="Delete event?"
        confirm={`"${event.title}" will disappear from the venue's home screen.`}
        confirmLabel="Delete"
      >
        <Trash2 className="size-4" />
      </ActionButton>
    </li>
  );

  return (
    <>
      <PageHeader title="Programs & events" description="Featured on each venue's home screen carousel." />
      <Panel title="New event">
        <EventForm action={createEventAction.bind(null, org.slug)} venues={venues} today={todayIn()} />
      </Panel>
      <Panel title="Upcoming" description={`${upcoming.length} scheduled`} flush>
        {upcoming.length === 0 ? (
          <div className="p-5"><EmptyState icon={CalendarPlus} title="Nothing scheduled">Publish an event above to feature it for players.</EmptyState></div>
        ) : (
          <ul className="divide-y border-t">{upcoming.map((e) => row(e))}</ul>
        )}
      </Panel>
      {past.length > 0 && (
        <Panel title="Past" description="Most recent 20" flush>
          <ul className="divide-y border-t">{past.map((e) => row(e, true))}</ul>
        </Panel>
      )}
    </>
  );
}
