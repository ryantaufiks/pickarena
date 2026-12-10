import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { UPLOAD_ROOT } from "@/lib/uploads";

const SEGMENT = /^[a-z0-9_-]+(\.webp)?$/i;

/** Serves uploaded images. File names are random and never reused, so they cache forever. */
export async function GET(_: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const parts = (await params).path;
  if (!parts.length || !parts.every((p) => SEGMENT.test(p)) || !parts.at(-1)!.endsWith(".webp")) {
    return new Response("Not found", { status: 404 });
  }
  const file = path.resolve(UPLOAD_ROOT, ...parts);
  if (!file.startsWith(UPLOAD_ROOT + path.sep)) return new Response("Not found", { status: 404 });
  try {
    const [info, body] = await Promise.all([stat(file), readFile(file)]);
    return new Response(new Uint8Array(body), {
      headers: {
        "Content-Type": "image/webp",
        "Content-Length": String(info.size),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
