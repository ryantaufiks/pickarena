import type { OrgRole } from "@prisma/client";
import { cn } from "@/lib/utils";

const STYLES: Record<OrgRole, string> = {
  OWNER: "bg-ink text-brand",
  MANAGER: "bg-brand text-ink",
  STAFF: "bg-secondary text-ink",
};

export function RoleBadge({ role }: { role: OrgRole }) {
  return (
    <span className={cn("eyebrow inline-flex items-center rounded-full px-2.5 py-1 text-[10px] tracking-[0.12em]", STYLES[role])}>
      {role.toLowerCase()}
    </span>
  );
}
