import type { OrderStatus } from "@prisma/client";
import { requireOrgAccess } from "@/features/admin/access";
import { adminCancelOrderAction, markRefundedAction } from "@/features/admin/actions/bookings";
import { ActionButton } from "@/features/admin/components/action-button";
import { BookingFilters } from "@/features/admin/components/booking-filters";
import { PageHeader } from "@/features/admin/components/page-header";
import { listOrgOrders, listOrgVenues } from "@/features/admin/queries";
import { OrderStatusBadge } from "@/features/booking/components/order-status-badge";
import { customerOf } from "@/features/booking/customer";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatMoney } from "@/lib/money";
import { formatDate, formatTime, isValidDateString } from "@/lib/time";

export const metadata = { title: "Bookings" };

const STATUSES = new Set<OrderStatus>(["PENDING", "PAID", "FAILED", "EXPIRED", "CANCELLED", "REFUND_REQUIRED"]);

export default async function AdminBookingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ org: string }>;
  searchParams: Promise<{ venue?: string; date?: string; status?: string }>;
}) {
  const [{ org: orgSlug }, sp] = await Promise.all([params, searchParams]);
  const { org, can } = await requireOrgAccess(orgSlug);
  const status = STATUSES.has(sp.status as OrderStatus) ? (sp.status as OrderStatus) : undefined;
  const [orders, venues] = await Promise.all([
    listOrgOrders(org.id, { venueId: sp.venue, date: isValidDateString(sp.date) ? sp.date : undefined, status }),
    listOrgVenues(org.id),
  ]);
  const canManage = can("MANAGER");

  return (
    <>
      <PageHeader title="Bookings" description={orders.length === 200 ? "Showing the latest 200 orders — filter to narrow down" : `${orders.length} order${orders.length === 1 ? "" : "s"}`} actions={<BookingFilters venues={venues} />} />
      <div className="overflow-x-auto rounded-3xl bg-card ring-1 ring-border">
        <Table className="min-w-[860px]">
          <TableHeader>
            <TableRow className="bg-ink hover:bg-ink [&>th]:text-[10px] [&>th]:font-semibold [&>th]:uppercase [&>th]:tracking-[0.15em] [&>th]:text-white/60">
              <TableHead>Reference</TableHead>
              <TableHead>Player</TableHead>
              <TableHead>Court & time</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Status</TableHead>
              {canManage && <TableHead />}
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">No bookings match these filters</TableCell>
              </TableRow>
            )}
            {orders.map((order) => {
              const tz = order.venue.timezone;
              const customer = customerOf(order);
              return (
                <TableRow key={order.id}>
                  <TableCell className="font-mono text-xs">{order.reference}</TableCell>
                  <TableCell>
                    <p className="font-medium">{customer.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {customer.isWalkIn ? `Walk-in${customer.contact ? ` · ${customer.contact}` : ""}` : customer.contact}
                    </p>
                  </TableCell>
                  <TableCell>
                    <p className="text-xs text-muted-foreground">{order.venue.name}</p>
                    {order.bookings.map((b) => (
                      <p key={b.id} className="text-sm">
                        {b.court.name} · {formatDate(b.startAt, tz, "EEE d MMM")} {formatTime(b.startAt, tz)}–{formatTime(b.endAt, tz)}
                      </p>
                    ))}
                  </TableCell>
                  <TableCell className="text-right">{formatMoney(order.totalCents)}</TableCell>
                  <TableCell><OrderStatusBadge status={order.status} /></TableCell>
                  {canManage && (
                    <TableCell className="text-right">
                      {["PENDING", "PAID"].includes(order.status) && (
                        <ActionButton
                          size="sm"
                          variant="ghost"
                          action={adminCancelOrderAction.bind(null, org.slug, order.id)}
                          confirmTitle={`Cancel ${order.reference}?`}
                          confirm={
                            order.status === "PAID"
                              ? "The courts are released straight away. The order moves to Refund pending until you mark it refunded."
                              : "The held courts are released straight away."
                          }
                          confirmLabel="Cancel booking"
                        >
                          Cancel
                        </ActionButton>
                      )}
                      {order.status === "REFUND_REQUIRED" && (
                        <ActionButton size="sm" variant="outline" className="rounded-lg" action={markRefundedAction.bind(null, org.slug, order.id)}>
                          Mark refunded
                        </ActionButton>
                      )}
                    </TableCell>
                  )}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
