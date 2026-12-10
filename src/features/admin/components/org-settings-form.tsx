"use client";

import { Field } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import { useActionToast } from "@/hooks/use-action-toast";
import type { ActionState } from "@/lib/action-state";

type Props = {
  action: (s: ActionState, f: FormData) => Promise<ActionState>;
  name: string;
  maskedKey: string | null;
  hasSalt: boolean;
  usingPlatformKeys: boolean;
};

export function OrgSettingsForm({ action, name, maskedKey, hasSalt, usingPlatformKeys }: Props) {
  const { formProps, pending, errors } = useActionToast(action);
  return (
    <form {...formProps} className="flex flex-col gap-6">
      <Field label="Organization name" name="name" defaultValue={name} errors={errors.name} required />
      <div className="flex flex-col gap-4 rounded-xl border bg-secondary/40 p-4">
        <div>
          <p className="font-medium">HitPay payouts</p>
          <p className="text-sm text-muted-foreground">
            {maskedKey
              ? `Payments for your venues go to your HitPay account (key ${maskedKey}).`
              : usingPlatformKeys
                ? "Using the platform's HitPay account. Add your own keys to receive payouts directly."
                : "No HitPay keys configured — checkout runs in test mode."}
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="API key" name="hitpayApiKey" type="password" autoComplete="off" placeholder={maskedKey ? "•••••• (unchanged)" : ""} errors={errors.hitpayApiKey} />
          <Field label="Salt (webhook secret)" name="hitpaySalt" type="password" autoComplete="off" placeholder={hasSalt ? "•••••• (unchanged)" : ""} errors={errors.hitpaySalt} />
        </div>
        {maskedKey && (
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <input type="checkbox" name="clearHitpay" className="size-4 accent-ink" /> Remove my keys and use the platform account
          </label>
        )}
      </div>
      <div><SubmitButton pending={pending} className="h-11 rounded-xl px-5">Save settings</SubmitButton></div>
    </form>
  );
}
