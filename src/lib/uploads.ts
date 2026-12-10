import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp, { type Sharp } from "sharp";
import { env } from "@/lib/env";

export const UPLOAD_ROOT = path.resolve(env.UPLOAD_DIR);
export const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;
const FULL_WIDTH = 2000;
const SMALL_WIDTH = 720;

export class UploadError extends Error {}

export type StoredImage = { url: string; width: number; height: number };

/**
 * Validates and normalises an uploaded image: decodes it (rejecting anything that
 * isn't a real image), applies EXIF rotation, strips metadata (incl. GPS), and writes
 * a full-size and a small WebP. Returns the public URL of the full-size file.
 */
export async function storeImage(file: File, folder: string): Promise<StoredImage> {
  if (!(file instanceof File) || file.size === 0) throw new UploadError("Choose an image to upload");
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadError("Images must be under 12 MB");

  const input = Buffer.from(await file.arrayBuffer());
  let base: Sharp;
  try {
    base = sharp(input, { limitInputPixels: 60_000_000, failOn: "error" }).rotate();
    const meta = await base.metadata();
    if (!meta.width || !meta.height || !["jpeg", "png", "webp", "avif", "gif", "tiff"].includes(meta.format ?? "")) {
      throw new Error("unsupported");
    }
  } catch {
    throw new UploadError("That file isn't a supported image (JPG, PNG, WebP or AVIF)");
  }

  const safeFolder = folder.replace(/[^a-z0-9/_-]/gi, "");
  const dir = path.join(UPLOAD_ROOT, safeFolder);
  await mkdir(dir, { recursive: true });
  const id = randomUUID();

  const full = await base.clone().resize({ width: FULL_WIDTH, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
  const small = await base.clone().resize({ width: SMALL_WIDTH, withoutEnlargement: true }).webp({ quality: 75 }).toBuffer();
  await Promise.all([writeFile(path.join(dir, `${id}.webp`), full.data), writeFile(path.join(dir, `${id}-sm.webp`), small)]);

  return { url: `/media/${safeFolder}/${id}.webp`, width: full.info.width, height: full.info.height };
}

/** Removes an uploaded image (both sizes). External URLs are ignored. */
export async function deleteImage(url: string | null | undefined) {
  if (!url?.startsWith("/media/")) return;
  const rel = url.slice("/media/".length);
  const file = path.resolve(UPLOAD_ROOT, rel);
  if (!file.startsWith(UPLOAD_ROOT + path.sep)) return;
  await Promise.all([rm(file, { force: true }), rm(file.replace(/\.webp$/, "-sm.webp"), { force: true })]).catch(() => {});
}

/** Reads the uploaded files of a form field. */
export function filesFrom(formData: FormData, field: string) {
  return formData.getAll(field).filter((f): f is File => f instanceof File && f.size > 0);
}

/** Removes a whole upload folder, e.g. everything for a deleted venue. */
export async function deleteFolder(folder: string) {
  const dir = path.resolve(UPLOAD_ROOT, folder.replace(/[^a-z0-9/_-]/gi, ""));
  if (!dir.startsWith(UPLOAD_ROOT + path.sep)) return;
  await rm(dir, { recursive: true, force: true }).catch(() => {});
}
