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
};

export async function createSession(userId: string) {
  const token = await signSessionToken({ sub: userId });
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

/** Current user (or null), memoised per request. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const session = await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const user = await db.user.findUnique({
    where: { id: session.sub },
    select: { id: true, email: true, name: true, phone: true, platformRole: true },
  });
  if (!user) return null;
  const { platformRole, ...rest } = user;
  return { ...rest, isSuperAdmin: platformRole === "SUPER_ADMIN" };
});

export async function requireUser(next?: string): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  return user;
}
