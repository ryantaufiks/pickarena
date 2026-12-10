/**
 * Client-side downscale before upload: phone photos (often 4–12 MB, sometimes HEIC)
 * become a ~0.5–1.5 MB JPEG. The server still validates and re-encodes everything.
 * Falls back to the original file if the browser can't decode it.
 */
export async function compressImage(file: File, maxSide = 2400, quality = 0.86): Promise<File> {
  const small = file.size < 1.5 * 1024 * 1024 && /^image\/(jpeg|webp|png)$/.test(file.type);
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    if (small && scale === 1) {
      bitmap.close();
      return file;
    }
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (!blob) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}

export const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif";
