"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import type { ActionState } from "@/lib/action-state";
import { deleteImage, filesFrom, storeImage, UploadError } from "@/lib/uploads";
import { requireOrgAccess } from "../access";
import { MAX_VENUE_PHOTOS } from "../media-limits";

function refresh(orgSlug: string, venueSlug?: string) {
  revalidatePath(`/admin/o/${orgSlug}`, "layout");
  revalidatePath("/");
  if (venueSlug) revalidatePath(`/v/${venueSlug}`, "layout");
}

function uploadFailed(error: unknown): ActionState {
  if (error instanceof UploadError) return { error: error.message };
  console.error("[upload]", error);
  return { error: "Upload failed — please try again" };
}

async function orgVenue(orgId: string, venueId: string) {
  return db.venue.findFirst({
    where: { id: venueId, orgId },
    select: { id: true, slug: true, imageUrl: true, _count: { select: { photos: true } } },
  });
}

export async function uploadVenuePhotosAction(orgSlug: string, venueId: string, formData: FormData): Promise<ActionState> {
  const { org } = await requireOrgAccess(orgSlug, "MANAGER");
  const venue = await orgVenue(org.id, venueId);
  if (!venue) return { error: "Venue not found" };
  const files = filesFrom(formData, "photos");
  if (!files.length) return { error: "Choose at least one photo" };
  const room = MAX_VENUE_PHOTOS - venue._count.photos;
  if (room <= 0) return { error: `A venue can have up to ${MAX_VENUE_PHOTOS} photos — remove one first` };

  const stored = [];
  try {
    for (const file of files.slice(0, room)) stored.push(await storeImage(file, `venues/${venue.id}`));
  } catch (error) {
    await Promise.all(stored.map((s) => deleteImage(s.url)));
    return uploadFailed(error);
  }

  const last = await db.venuePhoto.aggregate({ where: { venueId }, _max: { sortOrder: true } });
  let order = (last._max.sortOrder ?? -1) + 1;
  await db.$transaction([
    db.venuePhoto.createMany({ data: stored.map((s) => ({ venueId, url: s.url, width: s.width, height: s.height, sortOrder: order++ })) }),
    // First upload replaces a missing or stock cover.
    ...(!venue.imageUrl?.startsWith("/media/") ? [db.venue.update({ where: { id: venueId }, data: { imageUrl: stored[0].url } })] : []),
  ]);
  refresh(orgSlug, venue.slug);
  const skipped = files.length - stored.length;
  return {
    ok: true,
    message: `${stored.length} photo${stored.length === 1 ? "" : "s"} added${skipped ? ` · ${skipped} skipped (limit ${MAX_VENUE_PHOTOS})` : ""}`,
  };
}

export async function setVenueCoverAction(orgSlug: string, photoId: string): Promise<ActionState> {
  const { org } = await requireOrgAccess(orgSlug, "MANAGER");
  const photo = await db.venuePhoto.findFirst({ where: { id: photoId, venue: { orgId: org.id } }, include: { venue: { select: { slug: true } } } });
  if (!photo) return { error: "Photo not found" };
  await db.venue.update({ where: { id: photo.venueId }, data: { imageUrl: photo.url } });
  refresh(orgSlug, photo.venue.slug);
  return { ok: true, message: "Cover photo updated" };
}

export async function deleteVenuePhotoAction(orgSlug: string, photoId: string): Promise<ActionState> {
  const { org } = await requireOrgAccess(orgSlug, "MANAGER");
  const photo = await db.venuePhoto.findFirst({
    where: { id: photoId, venue: { orgId: org.id } },
    include: { venue: { select: { slug: true, imageUrl: true } } },
  });
  if (!photo) return { error: "Photo not found" };

  await db.$transaction(async (tx) => {
    await tx.venuePhoto.delete({ where: { id: photo.id } });
    if (photo.venue.imageUrl === photo.url) {
      const next = await tx.venuePhoto.findFirst({ where: { venueId: photo.venueId }, orderBy: { sortOrder: "asc" } });
      await tx.venue.update({ where: { id: photo.venueId }, data: { imageUrl: next?.url ?? null } });
    }
  });
  await deleteImage(photo.url);
  refresh(orgSlug, photo.venue.slug);
  return { ok: true, message: "Photo removed" };
}

/** Moves a photo one place earlier or later in the gallery. */
export async function moveVenuePhotoAction(orgSlug: string, photoId: string, direction: -1 | 1): Promise<ActionState> {
  const { org } = await requireOrgAccess(orgSlug, "MANAGER");
  const photo = await db.venuePhoto.findFirst({ where: { id: photoId, venue: { orgId: org.id } }, include: { venue: { select: { slug: true } } } });
  if (!photo) return { error: "Photo not found" };
  const all = await db.venuePhoto.findMany({ where: { venueId: photo.venueId }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { id: true } });
  const i = all.findIndex((p) => p.id === photoId);
  const j = i + direction;
  if (j < 0 || j >= all.length) return { ok: true };
  [all[i], all[j]] = [all[j], all[i]];
  await db.$transaction(all.map((p, idx) => db.venuePhoto.update({ where: { id: p.id }, data: { sortOrder: idx } })));
  refresh(orgSlug, photo.venue.slug);
  return { ok: true };
}

/** Clears an external (stock) cover so the venue shows its pattern until a photo is uploaded. */
export async function removeVenueCoverAction(orgSlug: string, venueId: string): Promise<ActionState> {
  const { org } = await requireOrgAccess(orgSlug, "MANAGER");
  const venue = await orgVenue(org.id, venueId);
  if (!venue) return { error: "Venue not found" };
  await db.venue.update({ where: { id: venueId }, data: { imageUrl: null } });
  refresh(orgSlug, venue.slug);
  return { ok: true, message: "Cover removed" };
}

export async function uploadCourtPhotoAction(orgSlug: string, courtId: string, formData: FormData): Promise<ActionState> {
  const { org } = await requireOrgAccess(orgSlug, "MANAGER");
  const court = await db.court.findFirst({ where: { id: courtId, venue: { orgId: org.id } }, include: { venue: { select: { slug: true } } } });
  if (!court) return { error: "Court not found" };
  const [file] = filesFrom(formData, "photo");
  if (!file) return { error: "Choose a photo" };
  try {
    const stored = await storeImage(file, `courts/${court.id}`);
    await db.court.update({ where: { id: court.id }, data: { imageUrl: stored.url } });
    await deleteImage(court.imageUrl);
  } catch (error) {
    return uploadFailed(error);
  }
  refresh(orgSlug, court.venue.slug);
  return { ok: true, message: `Photo saved for ${court.name}` };
}

export async function removeCourtPhotoAction(orgSlug: string, courtId: string): Promise<ActionState> {
  const { org } = await requireOrgAccess(orgSlug, "MANAGER");
  const court = await db.court.findFirst({ where: { id: courtId, venue: { orgId: org.id } }, include: { venue: { select: { slug: true } } } });
  if (!court?.imageUrl) return { error: "No photo to remove" };
  await db.court.update({ where: { id: court.id }, data: { imageUrl: null } });
  await deleteImage(court.imageUrl);
  refresh(orgSlug, court.venue.slug);
  return { ok: true, message: "Photo removed" };
}
