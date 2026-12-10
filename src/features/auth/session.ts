import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { SESSION_COOKIE, SESSION_TTL_SECONDS, signSessionToken, verifySessionToken } from "./token";

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  isSuperAdmin: boolean;
  mustChangePassword: boolean;
};

export async function createSession(userId: string, sessionVersion: number) {
  const token = await signSessionToken({ sub: userId, v: sessionVersion });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function destroySession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/**
 * Current user (or null), memoised per request. A session is only valid while the
 * account is active and its sessionVersion still matches the one in the token.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const session = await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const user = await db.user.findUnique({
    where: { id: session.sub },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      platformRole: true,
      disabledAt: true,
      sessionVersion: true,
      mustChangePassword: true,
    },
  });
  if (!user || user.disabledAt || user.sessionVersion !== session.v) return null;
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    mustChangePassword: user.mustChangePassword,
    isSuperAdmin: user.platformRole === "SUPER_ADMIN",
  };
});

export async function requireUser(next?: string): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  return user;
}
