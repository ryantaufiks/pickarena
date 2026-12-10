"use client";

import { Field } from "@/components/forms/field";
import { ImageInput } from "@/components/forms/image-input";
import { SelectField } from "@/components/forms/select-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { useActionToast } from "@/hooks/use-action-toast";
import type { ActionState } from "@/lib/action-state";

type Props = {
  action: (s: ActionState, f: FormData) => Promise<ActionState>;
  venues: { id: string; name: string }[];
  today: string;
};

export function EventForm({ action, venues, today }: Props) {
  const { formProps, pending, errors } = useActionToast(action, { resetOnSuccess: true });
  return (
    <form {...formProps} className="grid gap-4 sm:grid-cols-2">
      <SelectField label="Venue" name="venueId" errors={errors.venueId} options={venues.map((v) => ({ value: v.id, label: v.name }))} />
      <Field label="Title" name="title" placeholder="Junior Program" errors={errors.title} required />
      <Field label="Subtitle" name="subtitle" placeholder="Ages 8–15 · Saturdays" errors={errors.subtitle} />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Date" name="date" type="date" min={today} errors={errors.date} required />
        <Field label="Time" name="time" type="time" defaultValue="09:00" errors={errors.time} required />
      </div>
      <div className="sm:col-span-2">
        <ImageInput name="image" label="Image (optional)" errors={errors.image} hint="Shown on the program card · portrait works best" />
      </div>
      <div className="sm:col-span-2">
        <SubmitButton pending={pending} className="h-11 rounded-xl px-5">Publish event</SubmitButton>
      </div>
    </form>
  );
}
