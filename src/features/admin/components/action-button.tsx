"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ActionState } from "@/lib/action-state";

type Props = Omit<React.ComponentProps<typeof Button>, "onClick"> & {
  action: () => Promise<ActionState>;
  /** When set, asks first in an in-app dialog. */
  confirm?: string;
  confirmTitle?: string;
  confirmLabel?: string;
};

/** Button that invokes a (pre-bound) server action and toasts the result. */
export function ActionButton({ action, confirm, confirmTitle = "Are you sure?", confirmLabel = "Confirm", children, ...props }: Props) {
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);

  function run() {
    startTransition(async () => {
      const res = await action();
      setOpen(false);
      if (res.error) toast.error(res.error);
      else if (res.message) toast.success(res.message);
    });
  }

  return (
    <>
      <Button {...props} disabled={pending || props.disabled} onClick={() => (confirm ? setOpen(true) : run())}>
        {pending && !confirm && props.size !== "icon" ? <Loader2 className="animate-spin" /> : null}
        {children}
      </Button>
      {confirm && (
        <Dialog open={open} onOpenChange={(v) => !pending && setOpen(v)}>
          <DialogContent className="rounded-3xl p-6 sm:max-w-md" showCloseButton={false}>
            <DialogHeader>
              <DialogTitle className="display text-2xl">{confirmTitle}</DialogTitle>
              <DialogDescription>{confirm}</DialogDescription>
            </DialogHeader>
            <DialogFooter className="-mx-6 -mb-6 rounded-b-3xl px-6">
              <Button variant="outline" className="h-11 rounded-xl px-5" disabled={pending} onClick={() => setOpen(false)}>
                Keep it
              </Button>
              <Button className="h-11 rounded-xl bg-destructive px-5 text-white hover:bg-destructive/90" disabled={pending} onClick={run}>
                {pending && <Loader2 className="animate-spin" />}
                {confirmLabel}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
