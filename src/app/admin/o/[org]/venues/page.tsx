import Link from "next/link";
import { ArrowUpRight, MapPin, Plus } from "lucide-react";
import { EmptyState } from "@/components/mobile/empty-state";
import { FlashToast } from "@/components/flash-toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Photo } from "@/components/brand/photo";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { requireOrgAccess } from "@/features/admin/access";
import { createVenueAction } from "@/features/admin/actions/venues";
import { PageHeader } from "@/features/admin/components/page-header";
import { VenueForm } from "@/features/admin/components/venue-form";
import { listOrgVenues } from "@/features/admin/queries";
import { formatMoney } from "@/lib/money";
import { formatMinutes } from "@/lib/time";

export const metadata = { title: "Venues" };

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export default async function AdminVenuesPage({
  params,
  searchParams,
}: {
  params: Promise<{ org: string }>;
  searchParams: Promise<{ deleted?: string }>;
}) {
  const [{ org: orgSlug }, { deleted }] = await Promise.all([params, searchParams]);
  const { org, can } = await requireOrgAccess(orgSlug, "MANAGER");
  const venues = await listOrgVenues(org.id);

  return (
    <>
      <FlashToast message={deleted ? `${deleted.slice(0, 80)} deleted` : undefined} />
      <PageHeader
        title="Venues & courts"
        description="Each venue is a bookable site with its own courts, hours and pricing."
        actions={
          can("OWNER") && (
            <Dialog>
              <DialogTrigger asChild>
                <Button className="h-11 rounded-xl px-5"><Plus /> New venue</Button>
              </DialogTrigger>
              <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl p-6 sm:max-w-2xl">
                <DialogHeader><DialogTitle className="display text-3xl">New venue</DialogTitle></DialogHeader>
                <VenueForm action={createVenueAction.bind(null, org.slug)} submitLabel="Create venue" />
              </DialogContent>
            </Dialog>
          )
        }
      />
      {venues.length === 0 && (
        <EmptyState icon={MapPin} title="No venues yet">
          {can("OWNER") ? "Create your first venue — it starts with one court you can rename and add to." : "Ask an owner to add a venue."}
        </EmptyState>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {venues.map((venue) => (
          <Link
            key={venue.id}
            href={`/admin/o/${org.slug}/venues/${venue.id}`}
            className="group overflow-hidden rounded-3xl bg-card ring-1 ring-border transition hover:-translate-y-0.5 hover:shadow-xl"
          >
            <div className="relative h-40 bg-ink">
              {venue.imageUrl && <Photo src={venue.imageUrl} width={800} height={320} className="opacity-70" />}
              <div className="absolute inset-0 bg-gradient-to-t from-ink to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-5 text-white">
                <div>
                  <p className="eyebrow text-[10px] text-brand">{venue.area}</p>
                  <h2 className="display text-3xl">{venue.name}</h2>
                </div>
                <ArrowUpRight className="size-5 text-white/60 transition group-hover:text-brand" />
              </div>
              {!venue.isPublished && <Badge className="eyebrow absolute right-4 top-4 bg-white text-[10px] text-ink">Hidden</Badge>}
            </div>
            <div className="flex flex-col gap-3 p-5">
              <p className="text-sm text-muted-foreground">{venue.address}</p>
              <div className="flex flex-wrap gap-2 text-xs">
                <Badge variant="secondary">{plural(venue._count.courts, "court")}</Badge>
                <Badge variant="secondary">{formatMinutes(venue.openHour * 60)}–{formatMinutes(venue.closeHour * 60)}</Badge>
                <Badge variant="secondary">base {formatMoney(venue.basePriceCents)}/h</Badge>
                <Badge variant="secondary">{plural(venue._count.events, "event")}</Badge>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
