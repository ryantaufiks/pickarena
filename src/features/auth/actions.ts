"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { audit } from "@/features/audit/log";
import { db } from "@/lib/db";
import type { ActionState } from "@/lib/action-state";
import { hit, isLimited, reset } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";
import { DUMMY_HASH, hashPassword, verifyPassword } from "./password";
import { changePasswordSchema, loginSchema, profileSchema, registerSchema, safeNext } from "./schemas";
import { createSession, destroySession, requireUser } from "./session";

const LOGIN_LIMIT = 5; // failed attempts per email+IP…
const LOGIN_IP_LIMIT = 30; // …and per IP, across emails
const LOGIN_WINDOW_MS = 15 * 60_000;

function minutes(ms: number) {
  return Math.max(1, Math.ceil(ms / 60_000));
}

export async function loginAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };
  const { email, password } = parsed.data;

  const ip = await clientIp();
  const keyEmail = `login:${ip}:${email}`;
  const keyIp = `login-ip:${ip}`;
  for (const [key, limit] of [[keyEmail, LOGIN_LIMIT], [keyIp, LOGIN_IP_LIMIT]] as const) {
    const { limited, retryAfterMs } = isLimited(key, limit);
    if (limited) return { error: `Too many attempts. Try again in ${minutes(retryAfterMs)} min.` };
  }

  const user = await db.user.findUnique({ where: { email } });
  // Always run bcrypt so response time doesn't reveal whether the email exists.
  const valid = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !valid) {
    hit(keyEmail, LOGIN_LIMIT, LOGIN_WINDOW_MS);
    hit(keyIp, LOGIN_IP_LIMIT, LOGIN_WINDOW_MS);
    return { error: "Invalid email or password" };
  }
  if (user.disabledAt) return { error: "This account is suspended. Contact the venue or platform admin." };

  reset(keyEmail);
  await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await audit("auth.login", { actorId: user.id, targetUserId: user.id, meta: { ip } });
  await createSession(user.id, user.sessionVersion);

  const next = safeNext(formData.get("next"));
  redirect(user.mustChangePassword ? `/account/security?next=${encodeURIComponent(next)}` : next);
}

export async function registerAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };

  const ip = await clientIp();
  if (!hit(`register:${ip}`, 10, 60 * 60_000).allowed) return { error: "Too many sign-ups from this network. Try again later." };

  const { name, email, phone, password } = parsed.data;
  if (await db.user.findUnique({ where: { email } })) {
    return { fieldErrors: { email: ["An account with this email already exists"] } };
  }
  const user = await db.user.create({
    data: { name, email, phone: phone || null, passwordHash: await hashPassword(password), lastLoginAt: new Date() },
  });
  await audit("user.created", { actorId: user.id, targetUserId: user.id, meta: { via: "signup" } });
  await createSession(user.id, user.sessionVersion);
  redirect(safeNext(formData.get("next")));
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}

/** Self-service password change. Signs out every other device. */
export async function changePasswordAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const me = await requireUser("/account/security");
  const parsed = changePasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };

  const key = `pwchange:${me.id}`;
  if (isLimited(key, 5).limited) return { error: "Too many attempts. Try again in a few minutes." };
  const user = await db.user.findUniqueOrThrow({ where: { id: me.id } });
  if (!(await verifyPassword(parsed.data.currentPassword, user.passwordHash))) {
    hit(key, 5, LOGIN_WINDOW_MS);
    return { fieldErrors: { currentPassword: ["That's not your current password"] } };
  }

  const updated = await db.user.update({
    where: { id: me.id },
    data: {
      passwordHash: await hashPassword(parsed.data.newPassword),
      passwordChangedAt: new Date(),
      mustChangePassword: false,
      sessionVersion: { increment: 1 },
    },
  });
  await audit("user.password_changed", { actorId: me.id, targetUserId: me.id });
  await createSession(me.id, updated.sessionVersion); // keep this device signed in

  const next = safeNext(formData.get("next"));
  if (user.mustChangePassword && next !== "/account/security") redirect(next);
  revalidatePath("/account", "layout");
  return { ok: true, message: "Password updated — other devices were signed out" };
}

export async function updateProfileAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const me = await requireUser("/account");
  const parsed = profileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };

  await db.user.update({ where: { id: me.id }, data: { name: parsed.data.name, phone: parsed.data.phone || null } });
  await audit("user.profile_updated", { actorId: me.id, targetUserId: me.id, meta: { fields: ["name", "phone"] } });
  revalidatePath("/", "layout");
  return { ok: true, message: "Profile saved" };
}
