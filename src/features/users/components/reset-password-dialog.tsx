"use client";

import { useState } from "react";
import { KeyRound } from "lucide-react";
import { Field } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useActionToast } from "@/hooks/use-action-toast";
import type { ActionState } from "@/lib/action-state";
import { SecretReveal } from "./secret-reveal";

type Action = (s: ActionState, f: FormData) => Promise<ActionState>;

function ResetForm({ action, name, isSelf, onClose }: { action: Action; name: string; isSelf: boolean; onClose: () => void }) {
  const { formProps, pending, errors, state } = useActionToast(action);
  if (state.ok) {
    return (
      <div className="flex flex-col gap-4">
        {state.secret ? <SecretReveal secret={state.secret} who={name} /> : <p className="rounded-2xl bg-secondary p-4 text-sm">The new password you set is active.</p>}
        <Button variant="outline" className="h-11 w-fit rounded-xl px-5" onClick={onClose}>Done</Button>
      </div>
    );
  }
  return (
    <form {...formProps} className="flex flex-col gap-4">
      <Field
        label="New password (optional)"
        name="password"
        type="password"
        autoComplete="new-password"
        errors={errors.password}
        hint="Leave blank to generate a strong temporary password"
      />
      {!isSelf && (
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <input type="checkbox" name="mustChangePassword" defaultChecked className="size-4 accent-ink" />
          Ask them to choose a new password on next sign-in
        </label>
      )}
      <p className="rounded-xl bg-amber-100 px-3 py-2 text-xs text-amber-900">
        {isSelf ? "You'll be signed out and need to sign in with the new password." : `${name} will be signed out on every device.`}
      </p>
      <SubmitButton pending={pending} className="h-11 w-fit rounded-xl px-5">Reset password</SubmitButton>
    </form>
  );
}

export function ResetPasswordDialog({ action, name, isSelf }: { action: Action; name: string; isSelf: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="h-11 justify-start rounded-xl px-4"><KeyRound /> Reset password</Button>
      </DialogTrigger>
      <DialogContent className="rounded-3xl p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="display text-3xl">Reset password</DialogTitle>
          <DialogDescription>Set a new password for {name}.</DialogDescription>
        </DialogHeader>
        {open && <ResetForm action={action} name={name} isSelf={isSelf} onClose={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}
