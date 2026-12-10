"use client";

import { useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { ActionState } from "@/lib/action-state";
import { cn } from "@/lib/utils";

/** Select that saves immediately through a pre-bound server action. */
export function RoleSelect<T extends string>({
  value,
  options,
  action,
  label,
  className,
  disabled,
}: {
  value: T;
  options: { value: T; label: string }[];
  action: (next: T) => Promise<ActionState>;
  label: string;
  className?: string;
  disabled?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex items-center gap-2">
      {pending && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
      <Select
        value={value}
        disabled={pending || disabled}
        onValueChange={(v) =>
          startTransition(async () => {
            const res = await action(v as T);
            if (res.error) toast.error(res.error);
            else if (res.message) toast.success(res.message);
          })
        }
      >
        <SelectTrigger aria-label={label} className={cn("h-10! min-w-32 rounded-xl bg-card", className)}><SelectValue /></SelectTrigger>
        <SelectContent>{options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
      </Select>
    </div>
  );
}
