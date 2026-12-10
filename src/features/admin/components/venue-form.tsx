"use client";

import { Field } from "@/components/forms/field";
import { SelectField } from "@/components/forms/select-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useActionToast } from "@/hooks/use-action-toast";
import type { ActionState } from "@/lib/action-state";

type Venue = {
  name: string;
  slug: string;
  area: string;
  address: string;
  description: string | null;
  openHour: number;
  closeHour: number;
  slotMinutes: number;
  basePriceCents: number;
  isPublished: boolean;
};

type Props = {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  venue?: Venue;
  submitLabel: string;
};

export function VenueForm({ action, venue, submitLabel }: Props) {
  const { formProps, pending, errors } = useActionToast(action);
  return (
    <form {...formProps} className="grid gap-4 sm:grid-cols-2">
      <Field label="Venue name" name="name" defaultValue={venue?.name} errors={errors.name} required />
      <Field label="URL slug" name="slug" defaultValue={venue?.slug} errors={errors.slug} hint="pickarena.sg/v/<slug>" required />
      <Field label="Area" name="area" defaultValue={venue?.area} placeholder="e.g. Tampines" errors={errors.area} required />
      <Field label="Address" name="address" defaultValue={venue?.address} errors={errors.address} required />
      <div className="flex flex-col gap-1.5 sm:col-span-2">
        <Label htmlFor="description" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Description</Label>
        <Textarea id="description" name="description" defaultValue={venue?.description ?? ""} aria-invalid={!!errors.description} className="rounded-xl bg-card px-4 py-3" rows={3} />
        {errors.description && <p className="text-xs text-destructive">{errors.description[0]}</p>}
      </div>
      <Field label="Opens (hour, 0–23)" name="openHour" type="number" min={0} max={23} defaultValue={venue?.openHour ?? 7} errors={errors.openHour} />
      <Field label="Closes (hour, 1–24)" name="closeHour" type="number" min={1} max={24} defaultValue={venue?.closeHour ?? 23} errors={errors.closeHour} />
      <SelectField
        label="Slot length"
        name="slotMinutes"
        defaultValue={String(venue?.slotMinutes ?? 60)}
        errors={errors.slotMinutes}
        options={[30, 60, 90, 120].map((m) => ({ value: String(m), label: `${m} minutes` }))}
      />
      <Field label="Default rate (S$/hour)" name="basePrice" type="number" step="0.5" min={0} defaultValue={(venue?.basePriceCents ?? 3000) / 100} errors={errors.basePrice} />
      <label className="flex items-center gap-3 text-sm sm:col-span-2">
        <Switch name="isPublished" defaultChecked={venue?.isPublished ?? true} />
        Visible to players and open for booking
      </label>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <SubmitButton pending={pending} className="h-11 rounded-xl px-5">{submitLabel}</SubmitButton>
        {!venue && <p className="text-xs text-muted-foreground">Next you&apos;ll add courts, pricing and photos.</p>}
      </div>
    </form>
  );
}
