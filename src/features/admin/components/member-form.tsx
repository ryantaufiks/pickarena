"use client";

import { Field } from "@/components/forms/field";
import { SelectField } from "@/components/forms/select-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { useActionToast } from "@/hooks/use-action-toast";
import type { ActionState } from "@/lib/action-state";

const ROLES = [
  { value: "STAFF", label: "Staff — schedule, walk-ins, bookings" },
  { value: "MANAGER", label: "Manager — venues, pricing, events" },
  { value: "OWNER", label: "Owner — everything incl. payouts" },
];

export function MemberForm({ action }: { action: (s: ActionState, f: FormData) => Promise<ActionState> }) {
  const { formProps, pending, errors } = useActionToast(action, { resetOnSuccess: true });
  return (
    <form {...formProps} className="grid items-start gap-4 sm:grid-cols-[1fr_auto_auto]">
      <Field label="Email" name="email" type="email" placeholder="staff@yourclub.sg" errors={errors.email} hint="They need a PickleHub account first" required />
      <SelectField label="Role" name="role" defaultValue="STAFF" errors={errors.role} options={ROLES} />
      <SubmitButton pending={pending} variant="outline" className="h-12 rounded-xl px-5 sm:mt-[22px]">Add member</SubmitButton>
    </form>
  );
}
