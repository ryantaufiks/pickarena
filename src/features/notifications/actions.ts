"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { requireUser } from "@/features/auth/session";
import { db } from "@/lib/db";
import type { ActionState } from "@/lib/action-state";
import { hit } from "@/lib/rate-limit";
import { pushEnabled, sendPush } from "./push";

const MAX_DEVICES = 20;

const subscriptionSchema = z.object({
  endpoint: z.string().url().startsWith("https://").max(1000),
  keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
});

export async function saveSubscriptionAction(input: unknown): Promise<ActionState> {
  const user = await requireUser("/account");
  if (!pushEnabled) return { error: "Notifications aren't set up on this server" };
  const parsed = subscriptionSchema.safeParse(input);
  if (!parsed.success) return { error: "Your browser sent an invalid subscription" };
  const { endpoint, keys } = parsed.data;
  const userAgent = (await headers()).get("user-agent")?.slice(0, 300) ?? null;

  // A device belongs to whoever signed in on it last.
  await db.pushSubscription.upsert({
    where: { endpoint },
    create: { userId: user.id, endpoint, p256dh: keys.p256dh, auth: keys.auth, userAgent },
    update: { userId: user.id, p256dh: keys.p256dh, auth: keys.auth, userAgent, lastUsedAt: new Date() },
  });

  const extra = await db.pushSubscription.findMany({
    where: { userId: user.id },
    orderBy: { lastUsedAt: "desc" },
    skip: MAX_DEVICES,
    select: { id: true },
  });
  if (extra.length) await db.pushSubscription.deleteMany({ where: { id: { in: extra.map((e) => e.id) } } });
  return { ok: true, message: "Notifications on for this device" };
}

export async function removeSubscriptionAction(endpoint: string): Promise<ActionState> {
  const user = await requireUser("/account");
  await db.pushSubscription.deleteMany({ where: { endpoint, userId: user.id } });
  return { ok: true, message: "Notifications off for this device" };
}

export async function sendTestPushAction(): Promise<ActionState> {
  const user = await requireUser("/account");
  if (!hit(`push-test:${user.id}`, 5, 10 * 60_000).allowed) return { error: "Too many test notifications — try again in a few minutes" };
  const sent = await sendPush([user.id], {
    title: "PickArena notifications are on 🎉",
    body: "You'll hear about confirmations, reminders and changes to your bookings here.",
    url: "/bookings",
    tag: "test",
  });
  return sent ? { ok: true, message: `Test sent to ${sent} device${sent === 1 ? "" : "s"}` } : { error: "No active device — turn notifications on first" };
}
