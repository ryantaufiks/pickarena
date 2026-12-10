"use server";

import { revalidatePath } from "next/cache";
import { requireOrgAccess } from "@/features/admin/access";
import { validationFailed } from "@/features/admin/actions/helpers";
import { BookingError } from "@/features/booking/errors";
import type { ActionState } from "@/lib/action-state";
import { courtBlockSchema, walkInSchema } from "./schemas";
import { createCourtBlocks, createWalkIn, deleteCourtBlock } from "./service";

async function run(orgSlug: string, task: () => Promise<string>): Promise<ActionState> {
  try {
    const message = await task();
    revalidatePath(`/admin/o/${orgSlug}`, "layout");
    return { ok: true, message };
  } catch (error) {
    if (error instanceof BookingError) return { error: error.message };
    throw error;
  }
}

export async function createWalkInAction(orgSlug: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const { org, user } = await requireOrgAccess(orgSlug, "STAFF");
  const parsed = walkInSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationFailed(parsed.error);
  return run(orgSlug, async () => {
    const order = await createWalkIn(org.id, user.id, parsed.data);
    return `Walk-in booked · ${order.reference}`;
  });
}

export async function createCourtBlockAction(orgSlug: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const { org, user } = await requireOrgAccess(orgSlug, "MANAGER");
  const parsed = courtBlockSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationFailed(parsed.error);
  return run(orgSlug, async () => {
    const count = await createCourtBlocks(org.id, user.id, parsed.data);
    return count > 1 ? `${count} courts blocked` : "Court blocked";
  });
}

export async function deleteCourtBlockAction(orgSlug: string, blockId: string): Promise<ActionState> {
  const { org } = await requireOrgAccess(orgSlug, "MANAGER");
  return run(orgSlug, async () => {
    await deleteCourtBlock(org.id, blockId);
    return "Block removed — the court is bookable again";
  });
}
