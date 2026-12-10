"use server";

import { revalidatePath } from "next/cache";
import type { LeadStatus } from "@prisma/client";
import { requireSuperAdmin } from "@/features/admin/access";
import { defer } from "@/features/notifications/defer";
import { sendPush } from "@/features/notifications/push";
import { db } from "@/lib/db";
import type { ActionState } from "@/lib/action-state";
import { validationFailed } from "@/features/admin/actions/helpers";
import { hit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";
import { leadSchema } from "./schemas";

export async function submitLeadAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = leadSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    // Honeypot tripped: pretend it worked so bots learn nothing.
    if (formData.get("website")) return { ok: true, message: "Thanks — we'll be in touch soon" };
    return validationFailed(parsed.error);
  }
  if (!hit(`lead:${await clientIp()}`, 5, 60 * 60_000).allowed) {
    return { error: "Too many requests from this network — please try again later" };
  }
  const { name, email, phone, company, courts, message } = parsed.data;
  const lead = await db.lead.create({
    data: { name, email, phone: phone || null, company, courts: courts ?? null, message: message || null, consentAt: new Date() },
  });

  defer(async () => {
    const admins = await db.user.findMany({ where: { platformRole: "SUPER_ADMIN", disabledAt: null }, select: { id: true } });
    await sendPush(admins.map((a) => a.id), {
      title: "New demo request",
      body: `${company} — ${name}${courts ? ` · ${courts} courts` : ""}`,
      url: "/admin/leads",
      tag: `lead-${lead.id}`,
    });
  });
  revalidatePath("/admin/leads");
  return { ok: true, message: "Thanks — we'll be in touch soon" };
}

export async function setLeadStatusAction(leadId: string, status: LeadStatus): Promise<ActionState> {
  await requireSuperAdmin("/admin/leads");
  await db.lead.update({ where: { id: leadId }, data: { status } });
  revalidatePath("/admin/leads");
  return { ok: true, message: `Marked as ${status.toLowerCase()}` };
}

/** Permanently removes a lead (PDPA: don't keep personal data longer than needed). */
export async function deleteLeadAction(leadId: string): Promise<ActionState> {
  await requireSuperAdmin("/admin/leads");
  await db.lead.deleteMany({ where: { id: leadId } });
  revalidatePath("/admin/leads");
  return { ok: true, message: "Request deleted" };
}
