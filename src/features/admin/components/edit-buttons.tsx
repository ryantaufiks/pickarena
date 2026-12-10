"use client";

import { useState } from "react";
import type { CourtSurface } from "@prisma/client";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { ActionState } from "@/lib/action-state";
import { CourtForm } from "./court-form";
import { PriceRuleForm } from "./price-rule-form";

type FormAction = (s: ActionState, f: FormData) => Promise<ActionState>;

function EditDialog({
  label,
  title,
  description,
  children,
}: {
  label: string;
  title: string;
  description?: string;
  children: (close: () => void) => React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="icon" variant="ghost" aria-label={label}><Pencil className="size-4" /></Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="display text-3xl">{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {/* Remount on each open so the form starts from the saved values. */}
        {open && children(() => setOpen(false))}
      </DialogContent>
    </Dialog>
  );
}

export function EditCourtButton({ action, court }: { action: FormAction; court: { name: string; surface: CourtSurface } }) {
  return (
    <EditDialog label={`Edit ${court.name}`} title="Edit court" description="Players see the new name straight away, including on existing bookings.">
      {(close) => <CourtForm action={action} court={court} onSuccess={close} />}
    </EditDialog>
  );
}

export function EditPriceRuleButton({
  action,
  rule,
}: {
  action: FormAction;
  rule: { label: string; daysOfWeek: number[]; startHour: number; endHour: number; priceCents: number; priority: number };
}) {
  return (
    <EditDialog label={`Edit ${rule.label}`} title="Edit price rule" description="Applies to new bookings. Existing bookings keep the price they paid.">
      {(close) => <PriceRuleForm action={action} rule={rule} onSuccess={close} />}
    </EditDialog>
  );
}
