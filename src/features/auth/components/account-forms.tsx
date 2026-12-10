"use client";

import { Field } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import { useActionToast } from "@/hooks/use-action-toast";
import { changePasswordAction, updateProfileAction } from "../actions";

export function ChangePasswordForm({ next }: { next?: string }) {
  const { formProps, pending, errors } = useActionToast(changePasswordAction, { resetOnSuccess: true });
  return (
    <form {...formProps} className="flex flex-col gap-4">
      {next && <input type="hidden" name="next" value={next} />}
      <Field label="Current password" name="currentPassword" type="password" autoComplete="current-password" errors={errors.currentPassword} required />
      <Field label="New password" name="newPassword" type="password" autoComplete="new-password" errors={errors.newPassword} hint="At least 8 characters" required />
      <Field label="Confirm new password" name="confirmPassword" type="password" autoComplete="new-password" errors={errors.confirmPassword} required />
      <SubmitButton pending={pending} className="h-12 w-fit rounded-xl px-6">Update password</SubmitButton>
    </form>
  );
}

export function ProfileForm({ user }: { user: { name: string; phone: string | null } }) {
  const { formProps, pending, errors } = useActionToast(updateProfileAction);
  return (
    <form {...formProps} className="flex flex-col gap-4">
      <Field label="Full name" name="name" autoComplete="name" defaultValue={user.name} errors={errors.name} required />
      <Field label="Mobile" name="phone" type="tel" autoComplete="tel" defaultValue={user.phone ?? ""} placeholder="+65 9123 4567" errors={errors.phone} />
      <SubmitButton pending={pending} variant="outline" className="h-12 w-fit rounded-xl px-6">Save profile</SubmitButton>
    </form>
  );
}
