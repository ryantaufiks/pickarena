import type { LucideIcon } from "lucide-react";

export function EmptyState({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-3xl border-2 border-dashed border-border bg-card/50 px-6 py-14 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-ink text-brand">
        <Icon className="size-6" />
      </span>
      <p className="display text-2xl">{title}</p>
      {children && <div className="text-sm text-muted-foreground">{children}</div>}
    </div>
  );
}
