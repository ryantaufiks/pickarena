"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { initialActionState, type ActionState } from "@/lib/action-state";

type Action = (state: ActionState, formData: FormData) => Promise<ActionState>;

/**
 * useActionState + toast feedback.
 *
 * Spread `formProps` on the <form>: it submits through onSubmit instead of the
 * `action` prop, so React does not reset the inputs when the server rejects
 * them. The form is reset only on success, and only when `resetOnSuccess`.
 */
export function useActionToast(
  action: Action,
  { onSuccess, resetOnSuccess = false }: { onSuccess?: () => void; resetOnSuccess?: boolean } = {},
) {
  const [state, formAction, pending] = useActionState(action, initialActionState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) {
      if (state.message) toast.success(state.message);
      if (resetOnSuccess) formRef.current?.reset();
      onSuccess?.();
    } else if (state.error) {
      toast.error(state.error);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => formAction(data));
  };

  return { state, pending, errors: state.fieldErrors ?? {}, formProps: { ref: formRef, onSubmit } };
}
