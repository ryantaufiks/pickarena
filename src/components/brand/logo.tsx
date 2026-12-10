import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-8 shrink-0", className)}>
      <rect width="32" height="32" rx="9" className="fill-ink" />
      <circle cx="16" cy="16" r="9.5" className="fill-brand" />
      {[
        [12.8, 12.6],
        [19.2, 12.6],
        [16, 16],
        [12.8, 19.4],
        [19.2, 19.4],
      ].map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1.35" className="fill-ink" />
      ))}
    </svg>
  );
}

export function Logo({ className, tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark className={tone === "light" ? "[&_rect]:fill-white/10" : undefined} />
      <span className="display text-[1.6rem] leading-none">
        Pickle<span className={tone === "light" ? "text-brand" : "text-court"}>Hub</span>
      </span>
    </span>
  );
}
