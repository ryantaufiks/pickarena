import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import type { OrgRole } from "@prisma/client";
import { getCurrentUser, type SessionUser } from "@/features/auth/session";
import { db } from "@/lib/db";

const RANK: Record<OrgRole, number> = { STAFF: 1, MANAGER: 2, OWNER: 3 };

export async function hasAdminAccess(user: SessionUser): Promise<boolean> {
  if (user.isSuperAdmin) return true;
  return (await db.orgMember.count({ where: { userId: user.id } })) > 0;
}

/** Organizations the user can manage, with their effective role. */
export const listManagedOrgs = cache(async (user: SessionUser) => {
  if (user.isSuperAdmin) {
    const orgs = await db.organization.findMany({ orderBy: { name: "asc" } });
    return orgs.map((org) => ({ ...org, role: "OWNER" as OrgRole }));
  }
  const memberships = await db.orgMember.findMany({
    where: { userId: user.id },
    include: { org: true },
    orderBy: { org: { name: "asc" } },
  });
  return memberships.map((m) => ({ ...m.org, role: m.role }));
});

export type OrgContext = {
  user: SessionUser;
  org: { id: string; name: string; slug: string };
  role: OrgRole;
  can: (min: OrgRole) => boolean;
};

/**
 * Resolves the org from its slug and checks the caller's role.
 * Super admins act as OWNER everywhere. Used by every admin page and action.
 */
export async function requireOrgAccess(orgSlug: string, minRole: OrgRole = "STAFF"): Promise<OrgContext> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/admin/o/${orgSlug}`);

  const org = await db.organization.findUnique({
    where: { slug: orgSlug },
    select: { id: true, name: true, slug: true, members: { where: { userId: user.id }, select: { role: true } } },
  });
  if (!org) notFound();

  const role: OrgRole | undefined = user.isSuperAdmin ? "OWNER" : org.members[0]?.role;
  if (!role || RANK[role] < RANK[minRole]) notFound();

  return {
    user,
    org: { id: org.id, name: org.name, slug: org.slug },
    role,
    can: (min) => RANK[role] >= RANK[min],
  };
}

/** Throws (for server actions) when the venue does not belong to the org. */
export async function assertVenueInOrg(venueId: string, orgId: string) {
  const venue = await db.venue.findFirst({ where: { id: venueId, orgId }, select: { id: true } });
  if (!venue) throw new Error("Venue not found in this organization");
  return venue;
}

/** Platform-level pages and actions: super admins only. */
export async function requireSuperAdmin(next = "/admin"): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (!user.isSuperAdmin) notFound();
  return user;
}
