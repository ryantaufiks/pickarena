import { Trash2 } from "lucide-react";
import { requireOrgAccess } from "@/features/admin/access";
import { addMemberAction, removeMemberAction, updateOrgSettingsAction } from "@/features/admin/actions/settings";
import { ActionButton } from "@/features/admin/components/action-button";
import { MemberForm } from "@/features/admin/components/member-form";
import { OrgSettingsForm } from "@/features/admin/components/org-settings-form";
import { Panel } from "@/features/admin/components/panel";
import { RoleBadge } from "@/features/admin/components/role-badge";
import { PageHeader } from "@/features/admin/components/page-header";
import { getOrgSettings } from "@/features/admin/queries";
import { env } from "@/lib/env";

export const metadata = { title: "Settings" };

function mask(key: string | null) {
  return key ? `••••${key.slice(-4)}` : null;
}

export default async function AdminSettingsPage({ params }: { params: Promise<{ org: string }> }) {
  const { org, user } = await requireOrgAccess((await params).org, "OWNER");
  const settings = await getOrgSettings(org.id);

  return (
    <>
      <PageHeader title="Settings" description="Organization profile, payouts and team access." />
      <Panel title="Organization" description="Name shown to players, and where payouts go.">
        <OrgSettingsForm
          action={updateOrgSettingsAction.bind(null, org.slug)}
          name={settings.name}
          maskedKey={mask(settings.hitpayApiKey)}
          hasSalt={!!settings.hitpaySalt}
          usingPlatformKeys={!!env.HITPAY_API_KEY}
        />
      </Panel>
      <Panel title="Team" description="Staff run the schedule, managers run venues, owners run everything.">
        <div className="flex flex-col gap-5">
        <ul className="divide-y rounded-2xl border">
          {settings.members.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate font-medium">{m.user.name}</p>
                <p className="truncate text-xs text-muted-foreground">{m.user.email}</p>
              </div>
              <div className="flex items-center gap-2">
                <RoleBadge role={m.role} />
                {m.userId === user.id && <span className="text-xs text-muted-foreground">You</span>}
                {m.userId !== user.id && (
                  <ActionButton
                    size="icon"
                    variant="ghost"
                    aria-label={`Remove ${m.user.name}`}
                    action={removeMemberAction.bind(null, org.slug, m.id)}
                    confirmTitle="Remove member?"
                    confirm={`${m.user.name} will lose access to ${org.name} admin.`}
                    confirmLabel="Remove"
                  >
                    <Trash2 className="size-4" />
                  </ActionButton>
                )}
              </div>
            </li>
          ))}
        </ul>
        <MemberForm action={addMemberAction.bind(null, org.slug)} />
        </div>
      </Panel>
    </>
  );
}
