"use client";

import { SelectField } from "@/components/forms/select-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { useActionToast } from "@/hooks/use-action-toast";
import type { ActionState } from "@/lib/action-state";

export function AddMembershipForm({
  action,
  orgs,
}: {
  action: (s: ActionState, f: FormData) => Promise<ActionState>;
  orgs: { id: string; name: string }[];
}) {
  const { formProps, pending, errors } = useActionToast(action, { resetOnSuccess: true });
  if (orgs.length === 0) return <p className="text-sm text-muted-foreground">Already a member of every organization.</p>;
  return (
    <form {...formProps} className="grid items-start gap-4 sm:grid-cols-[1fr_11rem_auto]">
      <SelectField label="Add to organization" name="orgId" errors={errors.orgId} options={orgs.map((o) => ({ value: o.id, label: o.name }))} />
      <SelectField
        label="Role"
        name="role"
        defaultValue="STAFF"
        errors={errors.role}
        options={[{ value: "OWNER", label: "Owner" }, { value: "MANAGER", label: "Manager" }, { value: "STAFF", label: "Staff" }]}
      />
      <SubmitButton pending={pending} variant="outline" className="h-12 rounded-xl px-5 sm:mt-[22px]">Add</SubmitButton>
    </form>
  );
}
