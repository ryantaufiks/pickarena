import "server-only";
import { headers } from "next/headers";

/** Best-effort client IP behind Cloudflare / a reverse proxy. */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? "unknown";
}
