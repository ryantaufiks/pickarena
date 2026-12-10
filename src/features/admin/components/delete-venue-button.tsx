"use client";

import { useState, useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { ActionState } from "@/lib/action-state";

type Props = {
  venueName: string;
  counts: { courts: number; events: number; priceRules: number };
  action: (confirmName: string) => Promise<ActionState>;
};

/** Typed-name confirmation: the venue and everything under it goes for good. */
export function DeleteVenueButton({ venueName, counts, action }: Props) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [pending, startTransition] = useTransition();
  const matches = typed.trim() === venueName;

  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (pending) return;
        setOpen(v);
        if (!v) setTyped("");
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" className="h-11 rounded-xl border-destructive/40 px-5 text-destructive hover:bg-destructive/10 hover:text-destructive">
          <Trash2 /> Delete venue
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-3xl p-6 sm:max-w-md" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle className="display text-2xl">Delete {venueName}?</DialogTitle>
          <DialogDescription>
            This permanently removes the venue with its {plural(counts.courts, "court")}, {plural(counts.priceRules, "price rule")},{" "}
            {plural(counts.events, "event")} and court blocks. Its player page stops working. This can&apos;t be undone.
          </DialogDescription>
        </DialogHeader>
        <form
          id="delete-venue"
          className="flex flex-col gap-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!matches) return;
            startTransition(async () => {
              const res = await action(typed);
              // On success the action redirects; we only get here on refusal.
              if (res?.error) toast.error(res.error);
            });
          }}
        >
          <label htmlFor="confirm-venue" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Type <span className="normal-case text-ink">{venueName}</span> to confirm
          </label>
          <Input
            id="confirm-venue"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            autoComplete="off"
            autoFocus
            className="h-12 rounded-xl bg-card px-4 text-base md:text-sm"
          />
        </form>
        <DialogFooter className="-mx-6 -mb-6 rounded-b-3xl px-6">
          <Button variant="outline" className="h-11 rounded-xl px-5" disabled={pending} onClick={() => setOpen(false)}>
            Keep it
          </Button>
          <Button
            type="submit"
            form="delete-venue"
            disabled={!matches || pending}
            className="h-11 rounded-xl bg-destructive px-5 text-white hover:bg-destructive/90"
          >
            {pending && <Loader2 className="animate-spin" />}
            Delete forever
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
