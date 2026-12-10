import "server-only";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import type { UserFilters } from "./schemas";

export const PAGE_SIZE = 25;

export async function listUsers(filters: UserFilters) {
  const where: Prisma.UserWhereInput = {};
  if (filters.q) {
    where.OR = [
      { name: { contains: filters.q, mode: "insensitive" } },
      { email: { contains: filters.q, mode: "insensitive" } },
      { phone: { contains: filters.q } },
    ];
  }
  if (filters.role === "SUPER_ADMIN" || filters.role === "USER") where.platformRole = filters.role;
  if (filters.role === "OWNER" || filters.role === "MANAGER" || filters.role === "STAFF") {
    where.memberships = { some: { role: filters.role } };
  }
  if (filters.status === "active") where.disabledAt = null;
  if (filters.status === "suspended") where.disabledAt = { not: null };

  const page = filters.page ?? 1;
  const [total, users, stats] = await Promise.all([
    db.user.count({ where }),
    db.user.findMany({
      where,
      orderBy: [{ createdAt: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        platformRole: true,
        disabledAt: true,
        mustChangePassword: true,
        lastLoginAt: true,
        createdAt: true,
        memberships: { select: { role: true, org: { select: { name: true, slug: true } } }, orderBy: { org: { name: "asc" } } },
      },
    }),
    db.user.groupBy({ by: ["platformRole"], _count: true, where: { disabledAt: null } }),
  ]);
  const [suspended, owners] = await Promise.all([
    db.user.count({ where: { disabledAt: { not: null } } }),
    db.user.count({ where: { memberships: { some: { role: "OWNER" } } } }),
  ]);

  return {
    users,
    total,
    page,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    stats: {
      active: stats.reduce((s, r) => s + r._count, 0),
      superAdmins: stats.find((r) => r.platformRole === "SUPER_ADMIN")?._count ?? 0,
      owners,
      suspended,
    },
  };
}

export type UserRow = Awaited<ReturnType<typeof listUsers>>["users"][number];

export async function getUserDetail(id: string) {
  const user = await db.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      platformRole: true,
      disabledAt: true,
      mustChangePassword: true,
      passwordChangedAt: true,
      lastLoginAt: true,
      createdAt: true,
      memberships: {
        select: { id: true, role: true, org: { select: { id: true, name: true, slug: true } } },
        orderBy: { org: { name: "asc" } },
      },
      _count: { select: { orders: true } },
    },
  });
  if (!user) return null;
  const [activity, orgs] = await Promise.all([
    db.auditLog.findMany({
      where: { targetUserId: id },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: { id: true, action: true, meta: true, createdAt: true, actor: { select: { id: true, name: true } } },
    }),
    db.organization.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  return { user, activity, orgs };
}

export type UserDetail = NonNullable<Awaited<ReturnType<typeof getUserDetail>>>;
