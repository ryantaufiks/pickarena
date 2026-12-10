"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Field } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import { initialActionState } from "@/lib/action-state";
import { loginAction, registerAction } from "../actions";

export function AuthForm({ mode, next }: { mode: "login" | "register"; next: string }) {
  const [state, action] = useActionState(mode === "login" ? loginAction : registerAction, initialActionState);
  const fe = state.fieldErrors ?? {};
  const switchHref = `${mode === "login" ? "/register" : "/login"}?next=${encodeURIComponent(next)}`;

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      {mode === "register" && <Field label="Full name" name="name" autoComplete="name" required errors={fe.name} />}
      <Field label="Email" name="email" type="email" autoComplete="email" required errors={fe.email} />
      {mode === "register" && (
        <Field label="Mobile (optional)" name="phone" type="tel" placeholder="+65 9123 4567" autoComplete="tel" errors={fe.phone} />
      )}
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete={mode === "login" ? "current-password" : "new-password"}
        required
        errors={fe.password}
      />
      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      <SubmitButton size="lg" className="mt-2 h-12 rounded-full bg-ink text-base font-semibold text-brand hover:bg-ink/90">
        {mode === "login" ? "Sign in" : "Create account"}
      </SubmitButton>
      <p className="text-center text-sm text-muted-foreground">
        {mode === "login" ? "New to PickleHub? " : "Already have an account? "}
        <Link href={switchHref} className="font-semibold text-ink underline underline-offset-4">
          {mode === "login" ? "Create an account" : "Sign in"}
        </Link>
      </p>
    </form>
  );
}
