"use client";

import { useState } from "react";
import Link from "next/link";
import { UserPlus } from "lucide-react";
import { Field } from "@/components/forms/field";
import { SelectField } from "@/components/forms/select-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useActionToast } from "@/hooks/use-action-toast";
import { createUserAction } from "../actions";
import { SecretReveal } from "./secret-reveal";

function CreateUserForm({ orgs, onClose }: { orgs: { id: string; name: string }[]; onClose: () => void }) {
  const { formProps, pending, errors, state } = useActionToast(createUserAction);
  const [orgId, setOrgId] = useState("");

  if (state.ok) {
    return (
      <div className="flex flex-col gap-4">
        {state.secret ? <SecretReveal secret={state.secret} who={state.message?.replace(" can now sign in", "") ?? "the user"} /> : (
          <p className="rounded-2xl bg-secondary p-4 text-sm">Account created with the password you set. Share it privately.</p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button asChild className="h-11 rounded-xl px-5"><Link href={`/admin/users/${state.data?.userId}`} onClick={onClose}>Open profile</Link></Button>
          <Button variant="outline" className="h-11 rounded-xl px-5" onClick={onClose}>Done</Button>
        </div>
      </div>
    );
  }

  return (
    <form {...formProps} className="grid gap-4 sm:grid-cols-2">
      <Field label="Full name" name="name" errors={errors.name} required autoFocus />
      <Field label="Email" name="email" type="email" errors={errors.email} required />
      <Field label="Mobile (optional)" name="phone" type="tel" placeholder="+65 9123 4567" errors={errors.phone} />
      <SelectField
        label="Platform role"
        name="platformRole"
        defaultValue="USER"
        errors={errors.platformRole}
        options={[{ value: "USER", label: "User" }, { value: "SUPER_ADMIN", label: "Super admin" }]}
      />
      <div className="sm:col-span-2">
        <Field label="Password (optional)" name="password" type="password" autoComplete="new-password" errors={errors.password} hint="Leave blank to generate a strong temporary password" />
      </div>
      <SelectField
        label="Organization (optional)"
        name="orgId"
        value={orgId}
        onChange={(e) => setOrgId(e.target.value)}
        errors={errors.orgId}
        options={[{ value: "", label: "— None —" }, ...orgs.map((o) => ({ value: o.id, label: o.name }))]}
      />
      <SelectField
        label="Role in organization"
        name="orgRole"
        defaultValue="OWNER"
        disabled={!orgId}
        errors={errors.orgRole}
        options={[{ value: "OWNER", label: "Owner" }, { value: "MANAGER", label: "Manager" }, { value: "STAFF", label: "Staff" }]}
      />
      <label className="flex items-center gap-2 text-sm text-muted-foreground sm:col-span-2">
        <input type="checkbox" name="mustChangePassword" defaultChecked className="size-4 accent-ink" />
        Ask them to choose a new password on first sign-in
      </label>
      <div className="sm:col-span-2"><SubmitButton pending={pending} className="h-11 rounded-xl px-5">Create account</SubmitButton></div>
    </form>
  );
}

export function CreateUserDialog({ orgs }: { orgs: { id: string; name: string }[] }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="h-11 rounded-xl px-5"><UserPlus /> New user</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl p-6 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="display text-3xl">New user</DialogTitle>
          <DialogDescription>Create an account for a venue owner, staff member or player.</DialogDescription>
        </DialogHeader>
        {open && <CreateUserForm orgs={orgs} onClose={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}
