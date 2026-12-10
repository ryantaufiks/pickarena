"use client";

import { Field } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import { useActionToast } from "@/hooks/use-action-toast";
import type { ActionState } from "@/lib/action-state";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

type Rule = { label: string; daysOfWeek: number[]; startHour: number; endHour: number; priceCents: number; priority: number };

type Props = {
  action: (s: ActionState, f: FormData) => Promise<ActionState>;
  /** Edit mode when given. */
  rule?: Rule;
  onSuccess?: () => void;
};

export function PriceRuleForm({ action, rule, onSuccess }: Props) {
  const { formProps, pending, errors } = useActionToast(action, { resetOnSuccess: !rule, onSuccess });
  const isDay = (i: number) => (rule ? rule.daysOfWeek.includes(i) : i >= 1 && i <= 5);
  return (
    <form {...formProps} className="flex flex-col gap-4">
      <div className={rule ? "grid grid-cols-2 gap-4" : "grid gap-4 sm:grid-cols-5"}>
        <Field label="Label" name="label" placeholder="Peak" defaultValue={rule?.label} errors={errors.label} required />
        <Field label="Rate (S$/h)" name="price" type="number" step="0.5" min={0} defaultValue={rule ? rule.priceCents / 100 : undefined} errors={errors.price} required />
        <Field label="From hour" name="startHour" type="number" min={0} max={23} defaultValue={rule?.startHour ?? 17} errors={errors.startHour} />
        <Field label="To hour" name="endHour" type="number" min={1} max={24} defaultValue={rule?.endHour ?? 23} errors={errors.endHour} />
        <Field label="Priority" name="priority" type="number" min={0} max={100} defaultValue={rule?.priority ?? 1} errors={errors.priority} hint="Higher wins on overlap" />
      </div>
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Days</legend>
        <div className="flex flex-wrap items-center gap-2">
          {DAYS.map((d, i) => (
            <label key={d} className="flex cursor-pointer items-center gap-1.5 rounded-xl border bg-card px-3 py-2 text-sm has-checked:border-ink has-checked:bg-brand has-checked:font-semibold">
              <input type="checkbox" name="daysOfWeek" value={i} defaultChecked={isDay(i)} className="sr-only" />
              {d}
            </label>
          ))}
        </div>
        {errors.daysOfWeek && <p className="text-xs text-destructive">{errors.daysOfWeek[0]}</p>}
      </fieldset>
      <div>
        <SubmitButton pending={pending} variant={rule ? "default" : "outline"} className="h-11 rounded-xl px-5">
          {rule ? "Save rule" : "Add rule"}
        </SubmitButton>
      </div>
    </form>
  );
}
