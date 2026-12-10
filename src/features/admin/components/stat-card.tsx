import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  highlight,
}: {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
  highlight?: boolean;
}) {
  return (
    <div className={cn("flex flex-col gap-4 rounded-3xl p-6", highlight ? "bg-ink text-white" : "bg-card ring-1 ring-border")}>
      <div className="flex items-center justify-between">
        <span className={cn("eyebrow text-[10px]", highlight ? "text-brand" : "text-muted-foreground")}>{label}</span>
        <span className={cn("grid size-9 place-items-center rounded-xl", highlight ? "bg-brand text-ink" : "bg-secondary text-ink")}>
          <Icon className="size-4" strokeWidth={2} />
        </span>
      </div>
      <p className="display text-5xl">{value}</p>
      {hint && <p className={cn("text-xs", highlight ? "text-white/50" : "text-muted-foreground")}>{hint}</p>}
    </div>
  );
}
