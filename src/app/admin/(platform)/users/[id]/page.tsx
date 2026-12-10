import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, Ban, LogOut, RotateCcw, Trash2 } from "lucide-react";
import { formatDistanceToNowStrict } from "date-fns";
import { requireSuperAdmin } from "@/features/admin/access";
import { ActionButton } from "@/features/admin/components/action-button";
import { PageHeader } from "@/features/admin/components/page-header";
import { Panel } from "@/features/admin/components/panel";
import { AUDIT_ACTIONS, type AuditAction } from "@/features/audit/log";
import {
  addMembershipAction,
  deleteUserAction,
  removeMembershipAction,
  resetPasswordAction,
  revokeSessionsAction,
  setMembershipRoleAction,
  setPlatformRoleAction,
  setSuspendedAction,
  updateUserAction,
} from "@/features/users/actions";
import { AddMembershipForm } from "@/features/users/components/add-membership-form";
import { PlatformRoleBadge, StatusBadge } from "@/features/users/components/badges";
import { DeleteUserButton } from "@/features/users/components/delete-user-button";
import { ResetPasswordDialog } from "@/features/users/components/reset-password-dialog";
import { RoleSelect } from "@/features/users/components/role-select";
import { UserProfileForm } from "@/features/users/components/user-profile-form";
import { getUserDetail } from "@/features/users/queries";
import { formatDate } from "@/lib/time";
import { initials } from "@/lib/utils";

const ORG_ROLES = [
  { value: "OWNER" as const, label: "Owner" },
  { value: "MANAGER" as const, label: "Manager" },
  { value: "STAFF" as const, label: "Staff" },
];
const PLATFORM_ROLES = [
  { value: "USER" as const, label: "User" },
  { value: "SUPER_ADMIN" as const, label: "Super admin" },
];

function when(d: Date | null, empty = "Never") {
  return d ? `${formatDate(d, undefined, "d MMM yyyy, h:mm a")} · ${formatDistanceToNowStrict(d)} ago` : empty;
}

/** Human summary of an audit entry's meta, without exposing anything sensitive. */
function describe(action: string, meta: unknown) {
  const m = (meta ?? {}) as Record<string, unknown>;
  const role = (r: unknown) => (typeof r === "string" ? r.replace("_", " ").toLowerCase() : "");
  switch (action) {
    case "user.role_changed":
    case "membership.role_changed":
      return `${m.org ? `${m.org}: ` : ""}${role(m.from)} → ${role(m.to)}`;
    case "membership.added":
    case "membership.removed":
      return `${m.org} · ${role(m.role)}`;
    case "user.password_reset":
      return m.generated ? "Temporary password generated" : "Password set by admin";
    case "user.created":
      return m.via === "signup" ? "Signed up" : "Created by admin";
    case "user.profile_updated":
      return Array.isArray(m.fields) ? `Changed ${m.fields.join(", ")}` : "";
    case "auth.login":
      return typeof m.ip === "string" ? `From ${m.ip}` : "";
    default:
      return "";
  }
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  await requireSuperAdmin();
  const detail = await getUserDetail((await params).id);
  return { title: detail?.user.name ?? "User" };
}

export default async function UserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireSuperAdmin(`/admin/users/${id}`);
  const detail = await getUserDetail(id);
  if (!detail) notFound();
  const { user, activity, orgs } = detail;
  const isSelf = user.id === me.id;
  const suspended = !!user.disabledAt;
  const memberOf = new Set(user.memberships.map((m) => m.org.id));

  return (
    <>
      <PageHeader
        title={user.name}
        description={user.email}
        back={{ href: "/admin/users", label: "Users" }}
        actions={
          <div className="flex items-center gap-2">
            <PlatformRoleBadge role={user.platformRole} />
            <StatusBadge disabledAt={user.disabledAt} mustChangePassword={user.mustChangePassword} />
          </div>
        }
      />

      {suspended && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-300 bg-red-50 px-5 py-4 text-sm text-red-900">
          <p><strong>Suspended</strong> since {when(user.disabledAt)}. They can&apos;t sign in.</p>
          <ActionButton variant="outline" className="h-10 rounded-xl bg-white" action={setSuspendedAction.bind(null, user.id, false)}>
            <RotateCcw className="size-4" /> Reactivate
          </ActionButton>
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="flex flex-col gap-6">
          <Panel title="Profile">
            <div className="flex flex-col gap-5">
              <div className="flex items-center gap-4">
                <span className="display grid size-14 place-items-center rounded-2xl bg-brand text-2xl not-italic text-ink">{initials(user.name)}</span>
                <dl className="grid flex-1 grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted-foreground sm:grid-cols-3">
                  <div><dt>Joined</dt><dd className="font-medium text-ink">{formatDate(user.createdAt, undefined, "d MMM yyyy")}</dd></div>
                  <div><dt>Bookings</dt><dd className="font-medium text-ink">{user._count.orders}</dd></div>
                  <div><dt>Organizations</dt><dd className="font-medium text-ink">{user.memberships.length}</dd></div>
                </dl>
              </div>
              <UserProfileForm action={updateUserAction.bind(null, user.id)} user={user} />
            </div>
          </Panel>

          <Panel title="Organizations" description="Owners run everything in an organization; managers run venues; staff run the schedule.">
            <div className="flex flex-col gap-5">
              {user.memberships.length > 0 ? (
                <ul className="divide-y rounded-2xl border">
                  {user.memberships.map((m) => (
                    <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                      <Link href={`/admin/o/${m.org.slug}`} className="group flex min-w-0 items-center gap-1.5 font-medium">
                        <span className="truncate group-hover:underline">{m.org.name}</span>
                        <ArrowUpRight className="size-3.5 text-muted-foreground" />
                      </Link>
                      <div className="flex items-center gap-1">
                        <RoleSelect label={`Role in ${m.org.name}`} value={m.role} options={ORG_ROLES} action={setMembershipRoleAction.bind(null, m.id)} />
                        <ActionButton
                          size="icon"
                          variant="ghost"
                          aria-label={`Remove from ${m.org.name}`}
                          action={removeMembershipAction.bind(null, m.id)}
                          confirmTitle={`Remove from ${m.org.name}?`}
                          confirm={`${user.name} loses access to ${m.org.name} admin. Their bookings are not affected.`}
                          confirmLabel="Remove"
                        >
                          <Trash2 className="size-4" />
                        </ActionButton>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-2xl border border-dashed px-4 py-5 text-center text-sm text-muted-foreground">Not part of any organization — a player account.</p>
              )}
              <AddMembershipForm action={addMembershipAction.bind(null, user.id)} orgs={orgs.filter((o) => !memberOf.has(o.id))} />
            </div>
          </Panel>

          <Panel title="Activity" description="Security and account changes, newest first." flush>
            {activity.length === 0 ? (
              <p className="px-6 pb-6 text-sm text-muted-foreground">No recorded activity yet.</p>
            ) : (
              <ol className="divide-y border-t">
                {activity.map((a) => (
                  <li key={a.id} className="flex items-start justify-between gap-4 px-6 py-3 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium">{AUDIT_ACTIONS[a.action as AuditAction] ?? a.action}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {[describe(a.action, a.meta), a.actor && a.actor.id !== user.id ? `by ${a.actor.name}` : null].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <time className="shrink-0 text-xs text-muted-foreground" dateTime={a.createdAt.toISOString()} title={formatDate(a.createdAt, undefined, "d MMM yyyy, h:mm:ss a")}>
                      {formatDistanceToNowStrict(a.createdAt)} ago
                    </time>
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        </div>

        <div className="flex flex-col gap-6 lg:sticky lg:top-24">
          <Panel title="Access">
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">Platform role</p>
                  <p className="text-xs text-muted-foreground">Super admins manage every organization and user.</p>
                </div>
                <RoleSelect
                  label="Platform role"
                  value={user.platformRole}
                  options={PLATFORM_ROLES}
                  action={setPlatformRoleAction.bind(null, user.id)}
                  disabled={isSelf}
                />
              </div>
              <dl className="grid gap-2 rounded-2xl bg-secondary/60 p-4 text-xs">
                <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Last sign-in</dt><dd className="text-right font-medium">{when(user.lastLoginAt)}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Password changed</dt><dd className="text-right font-medium">{when(user.passwordChangedAt, "Not since sign-up")}</dd></div>
              </dl>
              {isSelf && <p className="text-xs text-muted-foreground">This is your account — you can&apos;t change your own role or suspend yourself.</p>}
            </div>
          </Panel>

          <Panel title="Security">
            <div className="flex flex-col gap-2">
              <ResetPasswordDialog action={resetPasswordAction.bind(null, user.id)} name={user.name} isSelf={isSelf} />
              <ActionButton
                variant="outline"
                className="h-11 justify-start rounded-xl px-4"
                action={revokeSessionsAction.bind(null, user.id)}
                confirmTitle="Sign out everywhere?"
                confirm={isSelf ? "You'll be signed out on every device, including this one." : `${user.name} will need to sign in again on every device.`}
                confirmLabel="Sign out"
              >
                <LogOut className="size-4" /> Sign out everywhere
              </ActionButton>
              {!suspended && !isSelf && (
                <ActionButton
                  variant="outline"
                  className="h-11 justify-start rounded-xl border-red-300 px-4 text-red-700 hover:bg-red-50 hover:text-red-800"
                  action={setSuspendedAction.bind(null, user.id, true)}
                  confirmTitle={`Suspend ${user.name}?`}
                  confirm="They're signed out immediately and can't sign in until reactivated. Bookings and history are kept."
                  confirmLabel="Suspend"
                >
                  <Ban className="size-4" /> Suspend account
                </ActionButton>
              )}
            </div>
          </Panel>

          {!isSelf && (
            <Panel title="Danger zone">
              <div className="flex flex-col gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
                <p className="text-sm text-muted-foreground">
                  {user._count.orders > 0
                    ? `Has ${user._count.orders} booking${user._count.orders === 1 ? "" : "s"} on record, so it can't be deleted — suspend it instead.`
                    : "Permanently delete this account. Only possible while it has no bookings."}
                </p>
                {user._count.orders === 0 && <DeleteUserButton email={user.email} name={user.name} action={deleteUserAction.bind(null, user.id)} />}
              </div>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}
