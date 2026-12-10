import type { CourtBlockKind } from "@prisma/client";

/** Display metadata for court blocks; shared by the admin schedule and the player grid. */
export const BLOCK_KINDS: Record<CourtBlockKind, { label: string; className: string; dot: string }> = {
  MAINTENANCE: { label: "Maintenance", className: "bg-red-50 text-red-900 ring-red-200", dot: "bg-red-500" },
  COACHING: { label: "Coaching", className: "bg-sky-50 text-sky-900 ring-sky-200", dot: "bg-sky-500" },
  EVENT: { label: "Event", className: "bg-violet-50 text-violet-900 ring-violet-200", dot: "bg-violet-500" },
  PRIVATE: { label: "Reserved", className: "bg-amber-50 text-amber-900 ring-amber-200", dot: "bg-amber-500" },
  CLOSED: { label: "Closed", className: "bg-zinc-100 text-zinc-700 ring-zinc-300", dot: "bg-zinc-500" },
};

export const BLOCK_KIND_OPTIONS = Object.entries(BLOCK_KINDS).map(([value, k]) => ({
  value: value as CourtBlockKind,
  label: k.label,
}));

/** What players see: the kind, or the event's title. Internal notes never leave the admin. */
export function publicBlockLabel(block: { kind: CourtBlockKind; title: string | null }): string {
  return block.kind === "EVENT" && block.title ? block.title : BLOCK_KINDS[block.kind].label;
}
