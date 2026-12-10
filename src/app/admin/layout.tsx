import { notFound, redirect } from "next/navigation";
import { hasAdminAccess } from "@/features/admin/access";
import { requireUser } from "@/features/auth/session";

export const metadata = { title: { default: "Owner dashboard", template: "%s · PickArena Admin" } };
export const dynamic = "force-dynamic";

export default async function AdminRootLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/admin");
  if (user.mustChangePassword) redirect("/account/security?next=/admin");
  if (!(await hasAdminAccess(user))) notFound();
  return <div className="min-h-dvh bg-background">{children}</div>;
}
