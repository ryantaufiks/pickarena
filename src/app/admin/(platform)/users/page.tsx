import Link from "next/link";
import { ChevronLeft, ChevronRight, ShieldCheck, UserCheck, UserX, Users } from "lucide-react";
import { formatDistanceToNowStrict } from "date-fns";
import { FlashToast } from "@/components/flash-toast";
import { Button } from "@/components/ui/button";
import { requireSuperAdmin } from "@/features/admin/access";
import { PageHeader } from "@/features/admin/components/page-header";
import { MembershipChip, PlatformRoleBadge, StatusBadge } from "@/features/users/components/badges";
import { CreateUserDialog } from "@/features/users/components/create-user-dialog";
import { UserFilters } from "@/features/users/components/user-filters";
import { listUsers } from "@/features/users/queries";
import { userFiltersSchema } from "@/features/users/schemas";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/time";
import { initials } from "@/lib/utils";

export const metadata = { title: "Users" };

type SP = Record<string, string | undefined>;

function pageHref(sp: SP, page: number) {
  const next = new URLSearchParams(Object.entries(sp).filter(([k, v]) => v && k !== "deleted") as [string, string][]);
  if (page > 1) next.set("page", String(page));
  else next.delete("page");
  const qs = next.toString();
  return qs ? `/admin/users?${qs}` : "/admin/users";
}

export default async function UsersPage({ searchParams }: { searchParams: Promise<SP> }) {
  const me = await requireSuperAdmin("/admin/users");
  const sp = await searchParams;
  const filters = userFiltersSchema.parse(sp);
  const [{ users, total, page, pages, stats }, orgs] = await Promise.all([
    listUsers(filters),
    db.organization.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  const tiles = [
    { icon: UserCheck, label: "Active accounts", value: stats.active },
    { icon: ShieldCheck, label: "Super admins", value: stats.superAdmins },
    { icon: Users, label: "Venue owners", value: stats.owners },
    { icon: UserX, label: "Suspended", value: stats.suspended },
  ];

  return (
    <>
      <FlashToast message={sp.deleted ? `${sp.deleted.slice(0, 80)} deleted` : undefined} />
      <PageHeader
        title="Users"
        description="Every account on PickArena — players, venue teams and platform admins."
        actions={<CreateUserDialog orgs={orgs} />}
      />

      <dl className="grid grid-cols-2 overflow-hidden rounded-3xl bg-ink text-white sm:grid-cols-4">
        {tiles.map(({ icon: Icon, label, value }) => (
          <div key={label} className="flex items-center gap-3 border-white/10 px-5 py-4 [&:not(:first-child)]:border-l">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/10 text-brand"><Icon className="size-4" /></span>
            <div>
              <dt className="eyebrow text-[9px] text-white/50">{label}</dt>
              <dd className="display text-2xl leading-tight">{value}</dd>
            </div>
          </div>
        ))}
      </dl>

      <UserFilters />

      <div className="overflow-hidden rounded-3xl bg-card ring-1 ring-border">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-sm">
            <thead>
              <tr className="bg-ink text-left text-[10px] font-semibold uppercase tracking-[0.15em] text-white/60">
                <th className="px-5 py-3">User</th>
                <th className="px-3 py-3">Platform role</th>
                <th className="px-3 py-3">Organizations</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Last sign-in</th>
                <th className="px-5 py-3 text-right">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {users.length === 0 && (
                <tr><td colSpan={6} className="px-5 py-12 text-center text-muted-foreground">No users match these filters</td></tr>
              )}
              {users.map((u) => (
                <tr key={u.id} className="group relative transition hover:bg-secondary/50">
                  <td className="px-5 py-3">
                    <Link href={`/admin/users/${u.id}`} className="flex items-center gap-3 after:absolute after:inset-0">
                      <span className="display grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-base not-italic text-ink">{initials(u.name)}</span>
                      <span className="min-w-0">
                        <span className="block truncate font-medium group-hover:underline">
                          {u.name}
                          {u.id === me.id && <span className="ml-1.5 text-xs font-normal text-muted-foreground">(you)</span>}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">{u.email}</span>
                      </span>
                    </Link>
                  </td>
                  <td className="px-3 py-3"><PlatformRoleBadge role={u.platformRole} /></td>
                  <td className="max-w-64 px-3 py-3">
                    {u.memberships.length === 0 ? (
                      <span className="text-xs text-muted-foreground">—</span>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {u.memberships.slice(0, 2).map((m) => <MembershipChip key={m.org.slug} org={m.org.name} role={m.role} />)}
                        {u.memberships.length > 2 && <span className="text-xs text-muted-foreground">+{u.memberships.length - 2}</span>}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-3"><StatusBadge disabledAt={u.disabledAt} mustChangePassword={u.mustChangePassword} /></td>
                  <td className="px-3 py-3 text-xs text-muted-foreground">
                    {u.lastLoginAt ? `${formatDistanceToNowStrict(u.lastLoginAt)} ago` : "Never"}
                  </td>
                  <td className="px-5 py-3 text-right text-xs text-muted-foreground">{formatDate(u.createdAt, undefined, "d MMM yyyy")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between gap-3 border-t px-5 py-3 text-xs text-muted-foreground">
          <span>
            {total === 0 ? "0 users" : `${(page - 1) * 25 + 1}–${Math.min(page * 25, total)} of ${total} user${total === 1 ? "" : "s"}`}
          </span>
          {pages > 1 && (
            <div className="flex items-center gap-1">
              <Button asChild={page > 1} variant="ghost" size="icon" disabled={page <= 1} aria-label="Previous page">
                {page > 1 ? <Link href={pageHref(sp, page - 1)}><ChevronLeft /></Link> : <ChevronLeft />}
              </Button>
              <span className="px-2">Page {page} of {pages}</span>
              <Button asChild={page < pages} variant="ghost" size="icon" disabled={page >= pages} aria-label="Next page">
                {page < pages ? <Link href={pageHref(sp, page + 1)}><ChevronRight /></Link> : <ChevronRight />}
              </Button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
