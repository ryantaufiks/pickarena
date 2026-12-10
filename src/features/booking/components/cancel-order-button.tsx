"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { cancelOrderAction } from "../actions";

export function CancelOrderButton({ orderId }: { orderId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      className="h-12 rounded-full text-sm font-medium text-muted-foreground transition hover:bg-secondary hover:text-ink disabled:opacity-50"
      onClick={() =>
        startTransition(async () => {
          const res = await cancelOrderAction(orderId);
          if (res.error) toast.error(res.error);
          else toast.success(res.message);
        })
      }
    >
      Cancel and release slots
    </button>
  );
}
