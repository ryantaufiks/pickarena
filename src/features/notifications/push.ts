import "server-only";
import * as webpush from "web-push";
import { db } from "@/lib/db";
import { env } from "@/lib/env";

export type PushPayload = {
  title: string;
  body: string;
  /** Opened when the notification is tapped (same-origin path). */
  url?: string;
  /** Same tag replaces an earlier notification instead of stacking. */
  tag?: string;
};

export const pushEnabled = Boolean(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY);

if (pushEnabled) {
  webpush.setVapidDetails(env.VAPID_SUBJECT || env.APP_URL, env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);
}

/**
 * Sends to every device the users opted in on. Never throws — a notification
 * must not break the booking flow. Dead subscriptions (404/410) are removed.
 */
export async function sendPush(userIds: string[], payload: PushPayload): Promise<number> {
  if (!pushEnabled || userIds.length === 0) return 0;
  try {
    const subs = await db.pushSubscription.findMany({ where: { userId: { in: [...new Set(userIds)] } } });
    const body = JSON.stringify(payload);
    const results = await Promise.allSettled(
      subs.map((s) =>
        webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, body, {
          TTL: 60 * 60 * 12,
          urgency: "high",
          timeout: 10_000,
        }),
      ),
    );

    const dead: string[] = [];
    const alive: string[] = [];
    results.forEach((r, i) => {
      if (r.status === "fulfilled") alive.push(subs[i].id);
      else {
        const code = (r.reason as { statusCode?: number })?.statusCode;
        if (code === 404 || code === 410) dead.push(subs[i].id);
        else console.error("[push] send failed", code ?? r.reason);
      }
    });
    await Promise.all([
      dead.length && db.pushSubscription.deleteMany({ where: { id: { in: dead } } }),
      alive.length && db.pushSubscription.updateMany({ where: { id: { in: alive } }, data: { lastUsedAt: new Date() } }),
    ]);
    return alive.length;
  } catch (error) {
    console.error("[push] unexpected error", error);
    return 0;
  }
}
