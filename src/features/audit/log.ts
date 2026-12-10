import "server-only";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

export const AUDIT_ACTIONS = {
  "user.created": "Account created",
  "user.profile_updated": "Profile updated",
  "user.role_changed": "Platform role changed",
  "user.password_reset": "Password reset by admin",
  "user.password_changed": "Password changed",
  "user.suspended": "Account suspended",
  "user.reactivated": "Account reactivated",
  "user.sessions_revoked": "Signed out everywhere",
  "user.deleted": "Account deleted",
  "membership.added": "Added to organization",
  "membership.role_changed": "Organization role changed",
  "membership.removed": "Removed from organization",
  "auth.login": "Signed in",
} as const;

export type AuditAction = keyof typeof AUDIT_ACTIONS;

export function audit(
  action: AuditAction,
  { actorId, targetUserId, meta }: { actorId?: string | null; targetUserId?: string | null; meta?: Prisma.InputJsonValue },
  tx: Prisma.TransactionClient = db,
) {
  return tx.auditLog.create({ data: { action, actorId: actorId ?? null, targetUserId: targetUserId ?? null, meta } });
}
