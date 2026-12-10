"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Submit button with a spinner. Pass `pending` for forms submitted via onSubmit. */
export function SubmitButton({ children, pending, ...props }: React.ComponentProps<typeof Button> & { pending?: boolean }) {
  const status = useFormStatus();
  const busy = pending ?? status.pending;
  return (
    <Button type="submit" {...props} disabled={busy || props.disabled}>
      {busy && <Loader2 className="animate-spin" />}
      {children}
    </Button>
  );
}
