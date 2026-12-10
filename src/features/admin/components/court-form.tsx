"use client";

import type { CourtSurface } from "@prisma/client";
import { Field } from "@/components/forms/field";
import { SelectField } from "@/components/forms/select-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { useActionToast } from "@/hooks/use-action-toast";
import type { ActionState } from "@/lib/action-state";
import { cn } from "@/lib/utils";

const SURFACES = [
  { value: "INDOOR", label: "Indoor" },
  { value: "OUTDOOR", label: "Outdoor" },
];

type Props = {
  action: (s: ActionState, f: FormData) => Promise<ActionState>;
  /** Edit mode when given. */
  court?: { name: string; surface: CourtSurface };
  nextNumber?: number;
  onSuccess?: () => void;
};

export function CourtForm({ action, court, nextNumber = 1, onSuccess }: Props) {
  const { formProps, pending, errors } = useActionToast(action, { resetOnSuccess: !court, onSuccess });
  return (
    <form {...formProps} className={cn("grid items-start gap-4", court ? "grid-cols-1" : "sm:grid-cols-[1fr_12rem_auto]")}>
      <Field
        label={court ? "Court name" : "New court name"}
        name="name"
        defaultValue={court?.name ?? `Court ${nextNumber}`}
        errors={errors.name}
        required
        autoFocus={!!court}
      />
      <SelectField label="Surface" name="surface" defaultValue={court?.surface ?? "INDOOR"} errors={errors.surface} options={SURFACES} />
      <SubmitButton
        pending={pending}
        variant={court ? "default" : "outline"}
        className={cn("h-12 rounded-xl px-5", !court && "sm:mt-[22px]")}
      >
        {court ? "Save court" : "Add court"}
      </SubmitButton>
    </form>
  );
}
