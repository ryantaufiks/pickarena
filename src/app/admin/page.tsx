import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { listManagedOrgs } from "@/features/admin/access";
import { CreateOrgForm } from "@/features/admin/components/create-org-form";
import { Panel } from "@/features/admin/components/panel";
import { PageHeader } from "@/features/admin/components/page-header";
import { listAllOrgsWithCounts } from "@/features/admin/queries";
import { requireUser } from "@/features/auth/session";

export const metadata = { title: { absolute: "Admin · PickleHub" } };

/** Entry point: venue owners jump straight to their org; super admins get the platform overview. */
export default async function AdminIndexPage() {
  const user = await requireUser("/admin");
  const orgs = await listManagedOrgs(user);
  if (!user.isSuperAdmin && orgs.length === 1) redirect(`/admin/o/${orgs[0].slug}`);

  const detailed = user.isSuperAdmin ? await listAllOrgsWithCounts() : null;

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-6 p-6 lg:p-10">
      <Link href="/"><Logo /></Link>
      <PageHeader
        title={user.isSuperAdmin ? "Platform overview" : "Your organizations"}
        description={user.isSuperAdmin ? "All venue owners on PickleHub." : undefined}
      />
      <div className="grid gap-4 md:grid-cols-2">
        {orgs.map((org) => {
          const info = detailed?.find((d) => d.id === org.id);
          return (
            <Link key={org.id} href={`/admin/o/${org.slug}`} className="group flex items-start justify-between rounded-3xl bg-card p-6 ring-1 ring-border transition hover:-translate-y-0.5 hover:shadow-xl hover:ring-ink">
              <div>
                <h2 className="display text-2xl">{org.name}</h2>
                {info ? (
                  <p className="text-sm text-muted-foreground">
                    {info._count.venues} venue{info._count.venues === 1 ? "" : "s"} · {info._count.members} team · owner {info.members[0]?.user.name ?? "—"}
                  </p>
                ) : (
                  <p className="text-sm capitalize text-muted-foreground">{org.role.toLowerCase()}</p>
                )}
              </div>
              <ArrowUpRight className="size-5 text-muted-foreground transition group-hover:text-ink" />
            </Link>
          );
        })}
      </div>
      {user.isSuperAdmin && (
        <Panel title="Onboard a venue owner" description="The owner signs up first, then you create their organization here.">
          <CreateOrgForm />
        </Panel>
      )}
    </main>
  );
}
