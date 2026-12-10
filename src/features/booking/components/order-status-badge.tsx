import type { OrderStatus } from "@prisma/client";
import { cn } from "@/lib/utils";

const STYLES: Record<OrderStatus, { label: string; className: string }> = {
  PENDING: { label: "Awaiting payment", className: "bg-amber-300 text-amber-950" },
  PAID: { label: "Confirmed", className: "bg-brand text-ink" },
  FAILED: { label: "Payment failed", className: "bg-red-500 text-white" },
  EXPIRED: { label: "Expired", className: "bg-muted text-muted-foreground" },
  CANCELLED: { label: "Cancelled", className: "bg-muted text-muted-foreground" },
  REFUND_REQUIRED: { label: "Refund pending", className: "bg-orange-400 text-orange-950" },
};

export const ORDER_STATUS_LABELS = Object.fromEntries(
  Object.entries(STYLES).map(([k, v]) => [k, v.label]),
) as Record<OrderStatus, string>;

export function OrderStatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  const style = STYLES[status];
  return (
    <span className={cn("eyebrow inline-flex w-fit items-center rounded-full px-2.5 py-1 text-[10px] tracking-[0.12em]", style.className, className)}>
      {style.label}
    </span>
  );
}
