import type { OrgRole, PlatformRole } from "@prisma/client";
import { cn } from "@/lib/utils";

const pill = "eyebrow inline-flex w-fit items-center whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] tracking-[0.12em]";

export function PlatformRoleBadge({ role }: { role: PlatformRole }) {
  return role === "SUPER_ADMIN" ? <span className={cn(pill, "bg-ink text-brand")}>Super admin</span> : <span className={cn(pill, "bg-secondary text-ink")}>User</span>;
}

export function StatusBadge({ disabledAt, mustChangePassword }: { disabledAt: Date | null; mustChangePassword?: boolean }) {
  if (disabledAt) return <span className={cn(pill, "bg-red-500 text-white")}>Suspended</span>;
  if (mustChangePassword) return <span className={cn(pill, "bg-amber-300 text-amber-950")}>Password reset</span>;
  return <span className={cn(pill, "bg-brand text-ink")}>Active</span>;
}

const ORG_ROLE: Record<OrgRole, string> = { OWNER: "Owner", MANAGER: "Manager", STAFF: "Staff" };

export function MembershipChip({ org, role }: { org: string; role: OrgRole }) {
  return (
    <span className="inline-flex max-w-full items-center gap-1 truncate rounded-lg border bg-card px-2 py-0.5 text-xs">
      <span className="truncate">{org}</span>
      <span className={cn("font-semibold", role === "OWNER" ? "text-ink" : "text-muted-foreground")}>· {ORG_ROLE[role]}</span>
    </span>
  );
}
