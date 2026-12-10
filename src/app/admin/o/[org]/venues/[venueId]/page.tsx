import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { requireOrgAccess } from "@/features/admin/access";
import {
  addCourtAction,
  addPriceRuleAction,
  deleteCourtAction,
  deleteVenueAction,
  deletePriceRuleAction,
  toggleCourtAction,
  updateCourtAction,
  updatePriceRuleAction,
  updateVenueAction,
} from "@/features/admin/actions/venues";
import {
  deleteVenuePhotoAction,
  moveVenuePhotoAction,
  removeCourtPhotoAction,
  removeVenueCoverAction,
  setVenueCoverAction,
  uploadCourtPhotoAction,
  uploadVenuePhotosAction,
} from "@/features/admin/actions/media";
import { ActionButton } from "@/features/admin/components/action-button";
import { CourtPhoto } from "@/features/admin/components/court-photo";
import { CourtForm } from "@/features/admin/components/court-form";
import { DeleteVenueButton } from "@/features/admin/components/delete-venue-button";
import { EditCourtButton, EditPriceRuleButton } from "@/features/admin/components/edit-buttons";
import { CourtToggle } from "@/features/admin/components/court-toggle";
import { Panel } from "@/features/admin/components/panel";
import { PageHeader } from "@/features/admin/components/page-header";
import { PriceRuleForm } from "@/features/admin/components/price-rule-form";
import { VenueForm } from "@/features/admin/components/venue-form";
import { VenuePhotos } from "@/features/admin/components/venue-photos";
import { getOrgVenue } from "@/features/admin/queries";
import { formatMoney } from "@/lib/money";
import { formatMinutes } from "@/lib/time";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export async function generateMetadata({ params }: { params: Promise<{ org: string; venueId: string }> }) {
  const { org: orgSlug, venueId } = await params;
  const { org } = await requireOrgAccess(orgSlug, "MANAGER");
  const venue = await getOrgVenue(org.id, venueId);
  return { title: venue?.name ?? "Venue" };
}

export default async function AdminVenueDetailPage({ params }: { params: Promise<{ org: string; venueId: string }> }) {
  const { org: orgSlug, venueId } = await params;
  const { org, can } = await requireOrgAccess(orgSlug, "MANAGER");
  const venue = await getOrgVenue(org.id, venueId);
  if (!venue) notFound();

  return (
    <>
      <PageHeader
        title={venue.name}
        description={venue.address}
        back={{ href: `/admin/o/${org.slug}/venues`, label: "Venues & courts" }}
        actions={
          <Button asChild variant="outline" className="h-11 rounded-xl px-5">
            <Link href={`/v/${venue.slug}`} target="_blank"><ExternalLink /> View as player</Link>
          </Button>
        }
      />

      <Panel title="Photos" description="Players see the cover on venue cards and the full gallery on your venue page.">
        <VenuePhotos
          photos={venue.photos}
          coverUrl={venue.imageUrl}
          upload={uploadVenuePhotosAction.bind(null, org.slug, venue.id)}
          setCover={setVenueCoverAction.bind(null, org.slug)}
          remove={deleteVenuePhotoAction.bind(null, org.slug)}
          move={moveVenuePhotoAction.bind(null, org.slug)}
          removeCover={removeVenueCoverAction.bind(null, org.slug, venue.id)}
        />
      </Panel>

      <Panel title="Details">
        <VenueForm action={updateVenueAction.bind(null, org.slug, venue.id)} venue={venue} submitLabel="Save changes" />
      </Panel>

      <Panel title="Courts" description="Tap the thumbnail to add a court photo. Switch a court off to stop new bookings — its history stays. Only never-booked courts can be deleted.">
        <div className="flex flex-col gap-5">
        <ul className="divide-y rounded-2xl border">
          {venue.courts.map((court) => (
            <li key={court.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <CourtPhoto
                  courtName={court.name}
                  imageUrl={court.imageUrl}
                  upload={uploadCourtPhotoAction.bind(null, org.slug, court.id)}
                  remove={removeCourtPhotoAction.bind(null, org.slug, court.id)}
                />
                <div className="min-w-0">
                <p className="font-medium">{court.name}</p>
                <p className="text-xs text-muted-foreground">
                  {court.surface === "INDOOR" ? "Indoor" : "Outdoor"} · {court.isActive ? "Open for booking" : "Closed"}
                </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <CourtToggle checked={court.isActive} action={toggleCourtAction.bind(null, org.slug, court.id)} />
                <span className="ml-2" />
                <EditCourtButton action={updateCourtAction.bind(null, org.slug, court.id)} court={court} />
                {court._count.bookings === 0 && venue.courts.length > 1 ? (
                  <ActionButton
                    size="icon"
                    variant="ghost"
                    aria-label={`Delete ${court.name}`}
                    action={deleteCourtAction.bind(null, org.slug, court.id)}
                    confirmTitle={`Delete ${court.name}?`}
                    confirm="It has never been booked, so nothing else is affected. This can't be undone."
                    confirmLabel="Delete"
                  >
                    <Trash2 className="size-4" />
                  </ActionButton>
                ) : (
                  <span className="size-9" aria-hidden title="Courts with booking history can only be switched off" />
                )}
              </div>
            </li>
          ))}
        </ul>
        <CourtForm key={venue.courts.length} action={addCourtAction.bind(null, org.slug, venue.id)} nextNumber={venue.courts.length + 1} />
        </div>
      </Panel>

      <Panel title="Pricing rules" description={`Hourly rates by day & time. Anything unmatched uses ${formatMoney(venue.basePriceCents)}/h.`}>
        <div className="flex flex-col gap-5">
        <ul className="divide-y rounded-2xl border">
          {venue.priceRules.length === 0 && <li className="px-4 py-3 text-sm text-muted-foreground">No rules yet</li>}
          {venue.priceRules.map((rule) => (
            <li key={rule.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div>
                <p className="font-medium">{rule.label} · {formatMoney(rule.priceCents)}/h</p>
                <p className="text-xs text-muted-foreground">
                  {rule.daysOfWeek.map((d) => DAYS[d]).join(", ")} · {formatMinutes(rule.startHour * 60)}–{formatMinutes(rule.endHour * 60)} · priority {rule.priority}
                </p>
              </div>
              <div className="flex items-center gap-1">
              <EditPriceRuleButton action={updatePriceRuleAction.bind(null, org.slug, rule.id)} rule={rule} />
              <ActionButton
                size="icon"
                variant="ghost"
                aria-label={`Delete ${rule.label}`}
                action={deletePriceRuleAction.bind(null, org.slug, rule.id)}
                confirmTitle="Delete price rule?"
                confirm={`"${rule.label}" stops applying to new bookings. Existing bookings keep their price.`}
                confirmLabel="Delete"
              >
                <Trash2 className="size-4" />
              </ActionButton>
              </div>
            </li>
          ))}
        </ul>
        <PriceRuleForm action={addPriceRuleAction.bind(null, org.slug, venue.id)} />
        </div>
      </Panel>
      {can("OWNER") && (
        <Panel title="Danger zone">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
            <div className="min-w-0 max-w-xl">
              <p className="font-medium">Delete this venue</p>
              <p className="text-sm text-muted-foreground">
                {venue._count.orders > 0
                  ? `It has ${venue._count.orders} order${venue._count.orders === 1 ? "" : "s"} on record, so it can't be deleted — switch off "Visible to players" above to hide it instead.`
                  : "Removes the venue with its courts, pricing and events. Only possible while it has no orders."}
              </p>
            </div>
            {venue._count.orders === 0 && (
              <DeleteVenueButton
                venueName={venue.name}
                counts={{ courts: venue.courts.length, events: venue._count.events, priceRules: venue.priceRules.length }}
                action={deleteVenueAction.bind(null, org.slug, venue.id)}
              />
            )}
          </div>
        </Panel>
      )}
    </>
  );
}
