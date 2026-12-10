import { cn } from "@/lib/utils";

/** Standard admin card: title row, optional description/actions, body. `flush` drops body padding for lists. */
export function Panel({
  title,
  description,
  actions,
  flush,
  className,
  children,
}: {
  title?: string;
  description?: string;
  actions?: React.ReactNode;
  flush?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("flex flex-col overflow-hidden rounded-3xl bg-card ring-1 ring-border", className)}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 pb-4 pt-5">
          <div>
            {title && <h2 className="font-semibold">{title}</h2>}
            {description && <p className="text-sm text-muted-foreground">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      <div className={cn(!flush && "px-6 pb-6", !title && !actions && !flush && "pt-6")}>{children}</div>
    </section>
  );
}
