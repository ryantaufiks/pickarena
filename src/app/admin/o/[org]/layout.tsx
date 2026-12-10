import { listManagedOrgs, requireOrgAccess } from "@/features/admin/access";
import { AdminSidebar } from "@/features/admin/components/admin-sidebar";

export default async function OrgAdminLayout({ children, params }: { children: React.ReactNode; params: Promise<{ org: string }> }) {
  const { org: orgSlug } = await params;
  const { org, role, user } = await requireOrgAccess(orgSlug);
  const orgs = await listManagedOrgs(user);

  return (
    <div className="lg:flex">
      <AdminSidebar
        orgs={orgs.map((o) => ({ slug: o.slug, name: o.name, role: o.role }))}
        current={{ slug: org.slug, name: org.name, role }}
        user={{ name: user.name, email: user.email, isSuperAdmin: user.isSuperAdmin }}
      />
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
