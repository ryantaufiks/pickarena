"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Field } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { useActionToast } from "@/hooks/use-action-toast";
import { submitLeadAction } from "../actions";

export function DemoRequestForm() {
  const [done, setDone] = useState(false);
  const { formProps, pending, errors } = useActionToast(submitLeadAction, { onSuccess: () => setDone(true), resetOnSuccess: true });

  if (done) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-3xl bg-white p-8 text-ink">
        <CheckCircle2 className="size-10 text-court" />
        <h3 className="display text-4xl">Request received</h3>
        <p className="max-w-md text-muted-foreground">
          Thanks! We&apos;ll reach out soon to walk you through PickArena with your own venue, courts and pricing.
        </p>
        <button type="button" onClick={() => setDone(false)} className="text-sm font-semibold underline underline-offset-4">Send another request</button>
      </div>
    );
  }

  return (
    <form {...formProps} className="relative grid gap-4 rounded-3xl bg-white p-6 text-ink sm:grid-cols-2 sm:p-8">
      <Field label="Your name" name="name" autoComplete="name" errors={errors.name} required />
      <Field label="Work email" name="email" type="email" autoComplete="email" errors={errors.email} required />
      <Field label="Venue / company" name="company" autoComplete="organization" errors={errors.company} required />
      <div className="grid grid-cols-[1fr_7rem] gap-3">
        <Field label="Mobile (optional)" name="phone" type="tel" autoComplete="tel" placeholder="+65 9123 4567" errors={errors.phone} />
        <Field label="Courts" name="courts" type="number" min={1} max={500} placeholder="4" errors={errors.courts} />
      </div>
      <div className="flex flex-col gap-1.5 sm:col-span-2">
        <label htmlFor="message" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Anything we should know? (optional)</label>
        <Textarea id="message" name="message" rows={3} maxLength={1000} placeholder="Number of venues, how you take bookings today, when you'd like to go live…" className="rounded-xl bg-card px-4 py-3" />
      </div>
      {/* Honeypot: hidden from people, irresistible to bots. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <label className="flex items-start gap-3 text-sm text-muted-foreground sm:col-span-2">
        <input type="checkbox" name="consent" required className="mt-0.5 size-4 shrink-0 accent-ink" />
        <span>
          I agree that PickArena may use these details to contact me about this request. We won&apos;t use them for anything else or share them,
          and you can ask us to delete them at any time.
          {errors.consent && <span className="mt-1 block text-destructive">{errors.consent[0]}</span>}
        </span>
      </label>
      <div className="sm:col-span-2">
        <SubmitButton pending={pending} className="h-12 rounded-xl px-6">Request a demo</SubmitButton>
      </div>
    </form>
  );
}
