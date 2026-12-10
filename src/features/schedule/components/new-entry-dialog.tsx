"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/forms/field";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useActionToast } from "@/hooks/use-action-toast";
import { formatMoney } from "@/lib/money";
import { formatMinutes } from "@/lib/time";
import { createCourtBlockAction, createWalkInAction } from "../actions";
import { BLOCK_KIND_OPTIONS } from "../kinds";
import type { ScheduleDay } from "../queries";

export type SlotTarget = { courtId: string; courtName: string; start: number; maxSlots: number };

type Props = {
  target: SlotTarget | null;
  onClose: () => void;
  day: ScheduleDay;
  orgSlug: string;
  canManage: boolean;
};

const selectCls = "h-12 w-full rounded-xl border bg-card px-3 text-sm";
const labelCls = "text-xs font-semibold uppercase tracking-wider text-muted-foreground";

export function NewEntryDialog({ target, onClose, day, orgSlug, canManage }: Props) {
  return (
    <Dialog open={!!target} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="rounded-3xl p-6 sm:max-w-md">
        {target && (
          <>
            <DialogHeader>
              <p className="eyebrow text-[10px] text-muted-foreground">{day.venue.name}</p>
              <DialogTitle className="display text-3xl">
                {target.courtName} · {formatMinutes(target.start)}
              </DialogTitle>
              <DialogDescription>What&apos;s happening on this court?</DialogDescription>
            </DialogHeader>
            <Tabs defaultValue="walkin">
              {canManage && (
                <TabsList className="w-full">
                  <TabsTrigger value="walkin">Walk-in booking</TabsTrigger>
                  <TabsTrigger value="block">Block court</TabsTrigger>
                </TabsList>
              )}
              <TabsContent value="walkin" className="pt-3">
                <WalkInForm target={target} day={day} orgSlug={orgSlug} onDone={onClose} />
              </TabsContent>
              {canManage && (
                <TabsContent value="block" className="pt-3">
                  <BlockForm target={target} day={day} orgSlug={orgSlug} onDone={onClose} />
                </TabsContent>
              )}
            </Tabs>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

/**
 * Submits without React's automatic form reset, so a rejected request
 * (e.g. the court was just taken) keeps what the staff member typed.
 */
function Submit({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <Button type="submit" disabled={pending} className="h-12 rounded-full">
      {pending && <Loader2 className="animate-spin" />}
      {children}
    </Button>
  );
}

function Hidden({ day, target }: { day: ScheduleDay; target: SlotTarget }) {
  return (
    <>
      <input type="hidden" name="venueId" value={day.venue.id} />
      <input type="hidden" name="courtId" value={target.courtId} />
      <input type="hidden" name="date" value={day.date} />
      <input type="hidden" name="start" value={target.start} />
    </>
  );
}

function WalkInForm({ target, day, orgSlug, onDone }: { target: SlotTarget; day: ScheduleDay; orgSlug: string; onDone: () => void }) {
  const { formProps, errors, pending } = useActionToast(createWalkInAction.bind(null, orgSlug), { onSuccess: onDone });
  const [slots, setSlots] = useState(1);
  const step = day.venue.slotMinutes;
  const price = day.slots
    .filter((s) => s.start >= target.start && s.start < target.start + slots * step)
    .reduce((sum, s) => sum + s.priceCents, 0);

  return (
    <form {...formProps} className="flex flex-col gap-4">
      <Hidden day={day} target={target} />
      <Field label="Player name" name="guestName" placeholder="e.g. Aisha Tan" errors={errors.guestName} required autoFocus />
      <Field label="Mobile (optional)" name="guestPhone" type="tel" placeholder="+65 9123 4567" errors={errors.guestPhone} />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="slots" className={labelCls}>Duration</Label>
        <select id="slots" name="slots" className={selectCls} value={slots} onChange={(e) => setSlots(Number(e.target.value))}>
          {Array.from({ length: target.maxSlots }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {formatDuration(n * step)} · until {formatMinutes(target.start + n * step)}
            </option>
          ))}
        </select>
      </div>
      <div className="flex items-center justify-between rounded-2xl bg-secondary px-4 py-3">
        <span className="text-sm text-muted-foreground">Collect at counter</span>
        <span className="display text-3xl">{formatMoney(price)}</span>
      </div>
      <Submit pending={pending}>Confirm walk-in</Submit>
    </form>
  );
}

function BlockForm({ target, day, orgSlug, onDone }: { target: SlotTarget; day: ScheduleDay; orgSlug: string; onDone: () => void }) {
  const { formProps, errors, pending } = useActionToast(createCourtBlockAction.bind(null, orgSlug), { onSuccess: onDone });
  const step = day.venue.slotMinutes;
  const ends: number[] = [];
  for (let m = target.start + step; m <= day.venue.closeHour * 60; m += step) ends.push(m);

  return (
    <form {...formProps} className="flex flex-col gap-4">
      <Hidden day={day} target={target} />
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="kind" className={labelCls}>Reason</Label>
          <select id="kind" name="kind" className={selectCls} defaultValue="MAINTENANCE">
            {BLOCK_KIND_OPTIONS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="end" className={labelCls}>Until</Label>
          <select id="end" name="end" className={selectCls} defaultValue={ends[0]}>
            {ends.map((m) => <option key={m} value={m}>{formatMinutes(m)}</option>)}
          </select>
          {errors.end && <p className="text-xs text-destructive">{errors.end[0]}</p>}
        </div>
      </div>
      <Field label="Title" name="title" placeholder="e.g. Resurfacing · Social Night" errors={errors.title} hint="Players see the title only for events." />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="note" className={labelCls}>Internal note</Label>
        <Textarea id="note" name="note" rows={2} placeholder="Only staff can see this" className="rounded-xl bg-card" />
      </div>
      <label className="flex items-center gap-3 rounded-2xl bg-secondary px-4 py-3 text-sm">
        <input type="checkbox" name="allCourts" className="size-4 accent-[var(--court)]" />
        Apply to all {`${day.courts.length}`} courts at {day.venue.name}
      </label>
      <Submit pending={pending}>Block time</Submit>
    </form>
  );
}

function formatDuration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && `${h} h`, m && `${m} min`].filter(Boolean).join(" ");
}
