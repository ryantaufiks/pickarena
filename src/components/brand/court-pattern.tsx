import { cn } from "@/lib/utils";

/** Decorative top-down pickleball court used behind hero sections. */
export function CourtPattern({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 400 260"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
      className={cn("pointer-events-none absolute inset-0 size-full", className)}
    >
      <defs>
        <radialGradient id="court-glow" cx="80%" cy="10%" r="90%">
          <stop offset="0" stopColor="oklch(0.72 0.14 152)" stopOpacity="0.55" />
          <stop offset="1" stopColor="oklch(0.36 0.07 170)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="260" fill="url(#court-glow)" />
      <g fill="none" stroke="white" strokeOpacity="0.14" strokeWidth="2">
        <rect x="40" y="30" width="320" height="200" rx="2" />
        <line x1="200" y1="22" x2="200" y2="238" strokeWidth="3" strokeOpacity="0.22" />
        <line x1="150" y1="30" x2="150" y2="230" />
        <line x1="250" y1="30" x2="250" y2="230" />
        <line x1="40" y1="130" x2="150" y2="130" />
        <line x1="250" y1="130" x2="360" y2="130" />
      </g>
      <g fill="white" fillOpacity="0.1">
        <circle cx="318" cy="70" r="16" />
        <circle cx="86" cy="196" r="9" />
      </g>
    </svg>
  );
}
