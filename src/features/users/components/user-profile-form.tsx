"use client";

import { Field } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import { useActionToast } from "@/hooks/use-action-toast";
import type { ActionState } from "@/lib/action-state";

type Props = {
  action: (s: ActionState, f: FormData) => Promise<ActionState>;
  user: { name: string; email: string; phone: string | null };
};

export function UserProfileForm({ action, user }: Props) {
  const { formProps, pending, errors } = useActionToast(action);
  return (
    <form {...formProps} className="grid gap-4 sm:grid-cols-2">
      <Field label="Full name" name="name" defaultValue={user.name} errors={errors.name} required />
      <Field label="Email" name="email" type="email" defaultValue={user.email} errors={errors.email} hint="They sign in with this" required />
      <Field label="Mobile" name="phone" type="tel" defaultValue={user.phone ?? ""} placeholder="+65 9123 4567" errors={errors.phone} />
      <div className="flex items-end"><SubmitButton pending={pending} className="h-12 rounded-xl px-5">Save profile</SubmitButton></div>
    </form>
  );
}
