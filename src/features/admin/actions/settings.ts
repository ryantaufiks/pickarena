"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/features/auth/session";
import { db } from "@/lib/db";
import type { ActionState } from "@/lib/action-state";
import { requireOrgAccess } from "../access";
import { createOrgSchema, memberSchema, orgSettingsSchema } from "../schemas";
import { isUniqueViolation, validationFailed } from "./helpers";

export async function updateOrgSettingsAction(orgSlug: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const { org } = await requireOrgAccess(orgSlug, "OWNER");
  const parsed = orgSettingsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationFailed(parsed.error);
  const { name, hitpayApiKey, hitpaySalt, clearHitpay } = parsed.data;

  await db.organization.update({
    where: { id: org.id },
    data: {
      name,
      // Blank inputs keep the stored secret; the checkbox clears it.
      ...(clearHitpay
        ? { hitpayApiKey: null, hitpaySalt: null }
        : {
            ...(hitpayApiKey ? { hitpayApiKey } : {}),
            ...(hitpaySalt ? { hitpaySalt } : {}),
          }),
    },
  });
  revalidatePath(`/admin/o/${orgSlug}`, "layout");
  return { ok: true, message: "Settings saved" };
}

export async function addMemberAction(orgSlug: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const { org } = await requireOrgAccess(orgSlug, "OWNER");
  const parsed = memberSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationFailed(parsed.error);

  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  if (!user) return { fieldErrors: { email: ["No PickArena account uses this email yet — ask them to sign up first"] } };

  const existing = await db.orgMember.findUnique({ where: { orgId_userId: { orgId: org.id, userId: user.id } } });
  if (existing?.role === parsed.data.role) return { error: `${user.name} is already ${parsed.data.role.toLowerCase()}` };
  if (existing?.role === "OWNER") {
    const owners = await db.orgMember.count({ where: { orgId: org.id, role: "OWNER" } });
    if (owners <= 1) return { error: "An organization needs at least one owner — add another owner first" };
  }

  await db.orgMember.upsert({
    where: { orgId_userId: { orgId: org.id, userId: user.id } },
    create: { orgId: org.id, userId: user.id, role: parsed.data.role },
    update: { role: parsed.data.role },
  });
  revalidatePath(`/admin/o/${orgSlug}/settings`);
  return { ok: true, message: `${user.name} ${existing ? "is now" : "added as"} ${parsed.data.role.toLowerCase()}` };
}

export async function removeMemberAction(orgSlug: string, memberId: string): Promise<ActionState> {
  const { org, user } = await requireOrgAccess(orgSlug, "OWNER");
  const member = await db.orgMember.findFirst({ where: { id: memberId, orgId: org.id } });
  if (!member) return { error: "Member not found" };
  if (member.userId === user.id) return { error: "You can't remove yourself" };
  if (member.role === "OWNER" && (await db.orgMember.count({ where: { orgId: org.id, role: "OWNER" } })) <= 1) {
    return { error: "An organization needs at least one owner" };
  }
  await db.orgMember.delete({ where: { id: memberId } });
  revalidatePath(`/admin/o/${orgSlug}/settings`);
  return { ok: true, message: "Member removed" };
}

/** Platform super admin: onboard a new venue owner organization. */
export async function createOrganizationAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user?.isSuperAdmin) return { error: "Only platform admins can create organizations" };
  const parsed = createOrgSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationFailed(parsed.error);

  const owner = await db.user.findUnique({ where: { email: parsed.data.ownerEmail } });
  if (!owner) return { fieldErrors: { ownerEmail: ["The owner must sign up for an account first"] } };

  try {
    await db.organization.create({
      data: {
        name: parsed.data.name,
        slug: parsed.data.slug,
        members: { create: { userId: owner.id, role: "OWNER" } },
      },
    });
  } catch (error) {
    if (isUniqueViolation(error)) return { fieldErrors: { slug: ["This slug is already taken"] } };
    throw error;
  }
  redirect(`/admin/o/${parsed.data.slug}`);
}
