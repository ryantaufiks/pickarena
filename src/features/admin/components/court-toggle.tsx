"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import type { ActionState } from "@/lib/action-state";

export function CourtToggle({ checked, action }: { checked: boolean; action: (isActive: boolean) => Promise<ActionState> }) {
  const [pending, startTransition] = useTransition();
  return (
    <Switch
      checked={checked}
      disabled={pending}
      aria-label="Open for booking"
      onCheckedChange={(value) =>
        startTransition(async () => {
          const res = await action(value);
          if (res.error) toast.error(res.error);
          else if (res.message) toast.success(res.message);
        })
      }
    />
  );
}
