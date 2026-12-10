"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { OrgRole, PlatformRole } from "@prisma/client";
import { requireSuperAdmin } from "@/features/admin/access";
import { isUniqueViolation, validationFailed } from "@/features/admin/actions/helpers";
import { audit } from "@/features/audit/log";
import { generatePassword, hashPassword } from "@/features/auth/password";
import { db } from "@/lib/db";
import type { ActionState } from "@/lib/action-state";
import { createUserSchema, membershipSchema, platformRole, resetPasswordSchema, updateUserSchema } from "./schemas";

/*
 * Platform user management. Every action:
 *  - requires a super admin,
 *  - refuses to lock the platform out (no self-demotion/suspension, always one active super admin),
 *  - keeps every organization with at least one owner,
 *  - writes an audit entry, and never logs passwords.
 */

const ROLE_LABEL: Record<OrgRole, string> = { OWNER: "owner", MANAGER: "manager", STAFF: "staff" };

function refresh(userId?: string) {
  revalidatePath("/admin/users");
  if (userId) revalidatePath(`/admin/users/${userId}`);
}

async function findUser(id: string) {
  return db.user.findUnique({
    where: { id },
    select: { id: true, name: true, email: true, platformRole: true, disabledAt: true, _count: { select: { orders: true } } },
  });
}

/** True when `userId` is the only active super admin left. */
async function isLastSuperAdmin(userId: string) {
  const others = await db.user.count({ where: { platformRole: "SUPER_ADMIN", disabledAt: null, id: { not: userId } } });
  return others === 0;
}

/** Org names where `userId` is the only owner. */
async function soleOwnerOf(userId: string, orgId?: string) {
  const owned = await db.orgMember.findMany({
    where: { userId, role: "OWNER", ...(orgId ? { orgId } : {}) },
    select: { orgId: true, org: { select: { name: true } } },
  });
  const sole: string[] = [];
  for (const m of owned) {
    const owners = await db.orgMember.count({ where: { orgId: m.orgId, role: "OWNER" } });
    if (owners <= 1) sole.push(m.org.name);
  }
  return sole;
}

export async function createUserAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireSuperAdmin();
  const parsed = createUserSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationFailed(parsed.error);
  const { name, email, phone, platformRole: role, mustChangePassword, orgId, orgRole } = parsed.data;
  if (orgId && !orgRole) return { fieldErrors: { orgRole: ["Choose a role in the organization"] } };

  const generated = !parsed.data.password;
  const plain = parsed.data.password || generatePassword();

  let userId: string;
  try {
    userId = await db.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name,
          email,
          phone: phone || null,
          platformRole: role,
          passwordHash: await hashPassword(plain),
          mustChangePassword: generated || mustChangePassword,
          passwordChangedAt: new Date(),
        },
      });
      await audit("user.created", { actorId: admin.id, targetUserId: user.id, meta: { via: "admin", platformRole: role } }, tx);
      if (orgId && orgRole) {
        const org = await tx.organization.findUnique({ where: { id: orgId }, select: { name: true } });
        if (org) {
          await tx.orgMember.create({ data: { orgId, userId: user.id, role: orgRole } });
          await audit("membership.added", { actorId: admin.id, targetUserId: user.id, meta: { org: org.name, role: orgRole } }, tx);
        }
      }
      return user.id;
    });
  } catch (error) {
    if (isUniqueViolation(error)) return { fieldErrors: { email: ["An account with this email already exists"] } };
    throw error;
  }

  refresh();
  return { ok: true, message: `${name} can now sign in`, secret: generated ? plain : undefined, data: { userId } };
}

export async function updateUserAction(userId: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireSuperAdmin();
  const target = await findUser(userId);
  if (!target) return { error: "User not found" };
  const parsed = updateUserSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationFailed(parsed.error);
  const { name, email, phone } = parsed.data;

  try {
    await db.$transaction(async (tx) => {
      await tx.user.update({ where: { id: userId }, data: { name, email, phone: phone || null } });
      const changed = [name !== target.name && "name", email !== target.email && "email"].filter(Boolean);
      await audit("user.profile_updated", { actorId: admin.id, targetUserId: userId, meta: { fields: changed.length ? changed : ["phone"] } }, tx);
    });
  } catch (error) {
    if (isUniqueViolation(error)) return { fieldErrors: { email: ["Another account already uses this email"] } };
    throw error;
  }
  refresh(userId);
  return { ok: true, message: "Profile saved" };
}

export async function setPlatformRoleAction(userId: string, role: PlatformRole): Promise<ActionState> {
  const admin = await requireSuperAdmin();
  if (!platformRole.safeParse(role).success) return { error: "Unknown role" };
  const target = await findUser(userId);
  if (!target) return { error: "User not found" };
  if (target.platformRole === role) return { error: `${target.name} already has this role` };
  if (role === "USER") {
    if (userId === admin.id) return { error: "You can't remove your own super admin access" };
    if (await isLastSuperAdmin(userId)) return { error: "The platform needs at least one active super admin" };
  }

  await db.$transaction(async (tx) => {
    // Role changes take effect on the next request; bump sessions so no stale UI lingers.
    await tx.user.update({ where: { id: userId }, data: { platformRole: role, sessionVersion: { increment: 1 } } });
    await audit("user.role_changed", { actorId: admin.id, targetUserId: userId, meta: { from: target.platformRole, to: role } }, tx);
  });
  refresh(userId);
  return { ok: true, message: role === "SUPER_ADMIN" ? `${target.name} is now a super admin` : `${target.name} is now a regular user` };
}

export async function resetPasswordAction(userId: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireSuperAdmin();
  const target = await findUser(userId);
  if (!target) return { error: "User not found" };
  const parsed = resetPasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationFailed(parsed.error);

  const generated = !parsed.data.password;
  const plain = parsed.data.password || generatePassword();
  const self = userId === admin.id;

  await db.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: {
        passwordHash: await hashPassword(plain),
        passwordChangedAt: new Date(),
        mustChangePassword: self ? false : generated || parsed.data.mustChangePassword,
        sessionVersion: { increment: 1 },
      },
    });
    await audit("user.password_reset", { actorId: admin.id, targetUserId: userId, meta: { generated, signedOut: true } }, tx);
  });
  if (self) redirect("/login?next=/admin/users");
  refresh(userId);
  return {
    ok: true,
    message: `Password reset — ${target.name} was signed out everywhere`,
    secret: generated ? plain : undefined,
  };
}

export async function setSuspendedAction(userId: string, suspend: boolean): Promise<ActionState> {
  const admin = await requireSuperAdmin();
  const target = await findUser(userId);
  if (!target) return { error: "User not found" };
  if (suspend) {
    if (userId === admin.id) return { error: "You can't suspend your own account" };
    if (target.disabledAt) return { error: "Already suspended" };
    if (target.platformRole === "SUPER_ADMIN" && (await isLastSuperAdmin(userId))) {
      return { error: "The platform needs at least one active super admin" };
    }
  } else if (!target.disabledAt) {
    return { error: "This account is already active" };
  }

  await db.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: suspend ? { disabledAt: new Date(), sessionVersion: { increment: 1 } } : { disabledAt: null },
    });
    await audit(suspend ? "user.suspended" : "user.reactivated", { actorId: admin.id, targetUserId: userId }, tx);
  });
  refresh(userId);
  return { ok: true, message: suspend ? `${target.name} is suspended and signed out` : `${target.name} can sign in again` };
}

export async function revokeSessionsAction(userId: string): Promise<ActionState> {
  const admin = await requireSuperAdmin();
  const target = await findUser(userId);
  if (!target) return { error: "User not found" };

  await db.$transaction(async (tx) => {
    await tx.user.update({ where: { id: userId }, data: { sessionVersion: { increment: 1 } } });
    await audit("user.sessions_revoked", { actorId: admin.id, targetUserId: userId }, tx);
  });
  if (userId === admin.id) redirect("/login?next=/admin/users");
  refresh(userId);
  return { ok: true, message: `${target.name} was signed out on every device` };
}

/** Only accounts without order history; others should be suspended to keep records intact. */
export async function deleteUserAction(userId: string, confirmEmail: string): Promise<ActionState> {
  const admin = await requireSuperAdmin();
  const target = await findUser(userId);
  if (!target) return { error: "User not found" };
  if (confirmEmail.trim().toLowerCase() !== target.email) return { error: "Type the account's email exactly to confirm" };
  if (userId === admin.id) return { error: "You can't delete your own account" };
  if (target._count.orders > 0) return { error: "This account has bookings on record — suspend it instead" };
  if (target.platformRole === "SUPER_ADMIN" && (await isLastSuperAdmin(userId))) {
    return { error: "The platform needs at least one active super admin" };
  }
  const sole = await soleOwnerOf(userId);
  if (sole.length) return { error: `Make someone else owner of ${sole.join(", ")} first` };

  await db.$transaction(async (tx) => {
    // Logged against the actor only: the target row is about to disappear.
    await audit("user.deleted", { actorId: admin.id, meta: { email: target.email, name: target.name } }, tx);
    await tx.user.delete({ where: { id: userId } });
  });
  revalidatePath("/admin/users");
  redirect(`/admin/users?deleted=${encodeURIComponent(target.name)}`);
}

export async function addMembershipAction(userId: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireSuperAdmin();
  const target = await findUser(userId);
  if (!target) return { error: "User not found" };
  const parsed = membershipSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationFailed(parsed.error);
  const { orgId, role } = parsed.data;

  const org = await db.organization.findUnique({ where: { id: orgId }, select: { name: true, slug: true } });
  if (!org) return { fieldErrors: { orgId: ["Organization not found"] } };
  if (await db.orgMember.findUnique({ where: { orgId_userId: { orgId, userId } } })) {
    return { fieldErrors: { orgId: [`Already a member of ${org.name} — change the role below`] } };
  }

  await db.$transaction(async (tx) => {
    await tx.orgMember.create({ data: { orgId, userId, role } });
    await audit("membership.added", { actorId: admin.id, targetUserId: userId, meta: { org: org.name, role } }, tx);
  });
  refresh(userId);
  revalidatePath(`/admin/o/${org.slug}`, "layout");
  return { ok: true, message: `Added to ${org.name} as ${ROLE_LABEL[role]}` };
}

export async function setMembershipRoleAction(membershipId: string, role: OrgRole): Promise<ActionState> {
  const admin = await requireSuperAdmin();
  const m = await db.orgMember.findUnique({ where: { id: membershipId }, include: { org: { select: { name: true, slug: true } } } });
  if (!m) return { error: "Membership not found" };
  if (m.role === role) return { error: `Already ${ROLE_LABEL[role]}` };
  if (m.role === "OWNER" && (await soleOwnerOf(m.userId, m.orgId)).length) {
    return { error: `${m.org.name} needs at least one owner — make someone else owner first` };
  }

  await db.$transaction(async (tx) => {
    await tx.orgMember.update({ where: { id: membershipId }, data: { role } });
    await audit("membership.role_changed", { actorId: admin.id, targetUserId: m.userId, meta: { org: m.org.name, from: m.role, to: role } }, tx);
  });
  refresh(m.userId);
  revalidatePath(`/admin/o/${m.org.slug}`, "layout");
  return { ok: true, message: `Now ${ROLE_LABEL[role]} of ${m.org.name}` };
}

export async function removeMembershipAction(membershipId: string): Promise<ActionState> {
  const admin = await requireSuperAdmin();
  const m = await db.orgMember.findUnique({ where: { id: membershipId }, include: { org: { select: { name: true, slug: true } } } });
  if (!m) return { error: "Membership not found" };
  if (m.role === "OWNER" && (await soleOwnerOf(m.userId, m.orgId)).length) {
    return { error: `${m.org.name} needs at least one owner — make someone else owner first` };
  }

  await db.$transaction(async (tx) => {
    await tx.orgMember.delete({ where: { id: membershipId } });
    await audit("membership.removed", { actorId: admin.id, targetUserId: m.userId, meta: { org: m.org.name, role: m.role } }, tx);
  });
  refresh(m.userId);
  revalidatePath(`/admin/o/${m.org.slug}`, "layout");
  return { ok: true, message: `Removed from ${m.org.name}` };
}
