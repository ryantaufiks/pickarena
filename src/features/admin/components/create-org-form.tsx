"use client";

import { Field } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import { useActionToast } from "@/hooks/use-action-toast";
import { createOrganizationAction } from "../actions/settings";

export function CreateOrgForm() {
  const { formProps, pending, errors } = useActionToast(createOrganizationAction);
  return (
    <form {...formProps} className="grid gap-4 sm:grid-cols-3">
      <Field label="Organization name" name="name" placeholder="Bukit Timah Pickle Club" errors={errors.name} required />
      <Field label="Slug" name="slug" placeholder="bukit-timah-pickle" errors={errors.slug} hint="Lowercase letters, numbers and dashes" required />
      <Field label="Owner's account email" name="ownerEmail" type="email" placeholder="owner@club.sg" errors={errors.ownerEmail} required />
      <div className="sm:col-span-3"><SubmitButton pending={pending} className="h-11 rounded-xl px-5">Create organization</SubmitButton></div>
    </form>
  );
}
