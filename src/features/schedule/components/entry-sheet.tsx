"use client";

import Link from "next/link";
import { CalendarClock, Hash, Phone, Store, UserRound } from "lucide-react";
import { ActionButton } from "@/features/admin/components/action-button";
import { adminCancelOrderAction } from "@/features/admin/actions/bookings";
import { OrderStatusBadge } from "@/features/booking/components/order-status-badge";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { formatMoney } from "@/lib/money";
import { formatMinutes } from "@/lib/time";
import { cn } from "@/lib/utils";
import { deleteCourtBlockAction } from "../actions";
import { BLOCK_KINDS } from "../kinds";
import type { ScheduleBlock, ScheduleBooking } from "../queries";

export type Entry =
  | { type: "booking"; booking: ScheduleBooking; courtName: string }
  | { type: "block"; block: ScheduleBlock; courtName: string };

type Props = { entry: Entry | null; onClose: () => void; orgSlug: string; canManage: boolean };

export function EntrySheet({ entry, onClose, orgSlug, canManage }: Props) {
  return (
    <Sheet open={!!entry} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full gap-0 sm:max-w-md">
        {entry?.type === "booking" && <BookingDetails {...entry} orgSlug={orgSlug} canManage={canManage} onDone={onClose} />}
        {entry?.type === "block" && <BlockDetails {...entry} orgSlug={orgSlug} canManage={canManage} onDone={onClose} />}
      </SheetContent>
    </Sheet>
  );
}

function Row({ icon: Icon, children }: { icon: typeof Hash; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3 py-3 text-sm">
      <Icon className="size-4 shrink-0 text-muted-foreground" />
      <span className="min-w-0 flex-1">{children}</span>
    </li>
  );
}

function BookingDetails({
  booking: b,
  courtName,
  orgSlug,
  canManage,
  onDone,
}: { booking: ScheduleBooking; courtName: string; orgSlug: string; canManage: boolean; onDone: () => void }) {
  return (
    <>
      <SheetHeader className="bg-ink p-6 text-white">
        <p className="eyebrow text-[10px] text-brand">{b.isWalkIn ? "Walk-in" : "Online booking"}</p>
        <SheetTitle className="display text-4xl text-white">{b.customer}</SheetTitle>
        <SheetDescription className="text-white/60">{courtName} · {formatMinutes(b.start)} – {formatMinutes(b.end)}</SheetDescription>
      </SheetHeader>
      <div className="flex flex-col gap-4 p-6">
        <OrderStatusBadge status={b.orderStatus} />
        <ul className="divide-y">
          <Row icon={UserRound}>{b.customer}</Row>
          {b.contact && <Row icon={Phone}>{b.contact}</Row>}
          <Row icon={Hash}><span className="font-mono text-xs">{b.reference}</span></Row>
          <Row icon={CalendarClock}>{courtName} · {formatMinutes(b.start)} – {formatMinutes(b.end)}</Row>
          <Row icon={Store}>
            {formatMoney(b.priceCents)} · {b.provider === "COUNTER" ? "paid at counter" : b.provider === "HITPAY" ? "HitPay" : "test payment"}
          </Row>
        </ul>
        <div className="flex flex-wrap gap-2">
          <Link href={`/admin/o/${orgSlug}/bookings`} className="inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold ring-1 ring-border hover:bg-secondary">
            All bookings
          </Link>
          {canManage && (
            <ActionButton
              variant="destructive"
              className="h-10 rounded-full px-4"
              action={async () => {
                const res = await adminCancelOrderAction(orgSlug, b.orderId);
                if (res.ok) onDone();
                return res;
              }}
              confirmTitle={`Cancel ${b.reference}?`}
              confirm="Every court in this order is released straight away."
              confirmLabel="Cancel booking"
            >
              Cancel booking
            </ActionButton>
          )}
        </div>
      </div>
    </>
  );
}

function BlockDetails({
  block: b,
  courtName,
  orgSlug,
  canManage,
  onDone,
}: { block: ScheduleBlock; courtName: string; orgSlug: string; canManage: boolean; onDone: () => void }) {
  const kind = BLOCK_KINDS[b.kind];
  return (
    <>
      <SheetHeader className={cn("bg-hatch p-6 ring-1", kind.className)}>
        <p className="eyebrow flex items-center gap-2 text-[10px]"><span className={cn("size-2 rounded-full", kind.dot)} />{kind.label}</p>
        <SheetTitle className="display text-4xl">{b.title || kind.label}</SheetTitle>
        <SheetDescription>{courtName} · {formatMinutes(b.start)} – {formatMinutes(b.end)}</SheetDescription>
      </SheetHeader>
      <div className="flex flex-col gap-4 p-6">
        <p className="text-sm text-muted-foreground">
          Players see this as <b className="text-foreground">{b.kind === "EVENT" && b.title ? b.title : kind.label}</b>. No one can book it.
        </p>
        {b.note && <p className="rounded-2xl bg-secondary p-4 text-sm">{b.note}</p>}
        {b.createdBy && <p className="text-xs text-muted-foreground">Added by {b.createdBy}</p>}
        {canManage && (
          <ActionButton
            variant="outline"
            className="h-10 w-fit rounded-full px-4"
            action={async () => {
              const res = await deleteCourtBlockAction(orgSlug, b.id);
              if (res.ok) onDone();
              return res;
            }}
            confirmTitle="Remove block?"
            confirm="The court reopens for booking straight away."
            confirmLabel="Remove"
          >
            Remove block
          </ActionButton>
        )}
      </div>
    </>
  );
}
