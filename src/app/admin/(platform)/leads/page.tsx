import { Mail, Phone, Trash2 } from "lucide-react";
import { formatDistanceToNowStrict } from "date-fns";
import { requireSuperAdmin } from "@/features/admin/access";
import { ActionButton } from "@/features/admin/components/action-button";
import { PageHeader } from "@/features/admin/components/page-header";
import { RoleSelect } from "@/features/users/components/role-select";
import { deleteLeadAction, setLeadStatusAction } from "@/features/leads/actions";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/time";
import { cn } from "@/lib/utils";

export const metadata = { title: "Leads" };

const STATUSES = [
  { value: "NEW" as const, label: "New" },
  { value: "CONTACTED" as const, label: "Contacted" },
  { value: "CLOSED" as const, label: "Closed" },
];

export default async function LeadsPage() {
  await requireSuperAdmin("/admin/leads");
  const leads = await db.lead.findMany({ orderBy: [{ status: "asc" }, { createdAt: "desc" }], take: 200 });
  const fresh = leads.filter((l) => l.status === "NEW").length;

  return (
    <>
      <PageHeader
        title="Leads"
        description={`Demo requests from the For venues page${fresh ? ` · ${fresh} new` : ""}. Delete requests you no longer need — PDPA asks us not to keep personal data longer than necessary.`}
      />
      {leads.length === 0 ? (
        <p className="rounded-3xl border border-dashed px-6 py-14 text-center text-muted-foreground">
          No demo requests yet. Share <span className="font-medium text-ink">/for-venues</span> with prospective venues.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {leads.map((l) => (
            <li key={l.id} className={cn("flex flex-col gap-4 rounded-3xl bg-card p-5 ring-1 ring-border sm:flex-row sm:items-start", l.status === "NEW" && "ring-2 ring-ink")}>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h2 className="text-lg font-semibold">{l.company}</h2>
                  {l.courts && <span className="text-sm text-muted-foreground">{l.courts} court{l.courts === 1 ? "" : "s"}</span>}
                  <time className="text-xs text-muted-foreground" title={formatDate(l.createdAt, undefined, "d MMM yyyy, h:mm a")}>
                    {formatDistanceToNowStrict(l.createdAt)} ago
                  </time>
                </div>
                <p className="mt-1 text-sm">{l.name}</p>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  <a href={`mailto:${l.email}`} className="flex items-center gap-1.5 text-court hover:underline"><Mail className="size-4" />{l.email}</a>
                  {l.phone && <a href={`tel:${l.phone.replace(/\s/g, "")}`} className="flex items-center gap-1.5 text-court hover:underline"><Phone className="size-4" />{l.phone}</a>}
                </div>
                {l.message && <p className="mt-3 whitespace-pre-line rounded-2xl bg-secondary/60 p-3 text-sm">{l.message}</p>}
              </div>
              <div className="flex items-center gap-1">
                <RoleSelect label={`Status for ${l.company}`} value={l.status} options={STATUSES} action={setLeadStatusAction.bind(null, l.id)} />
                <ActionButton
                  size="icon"
                  variant="ghost"
                  aria-label={`Delete request from ${l.company}`}
                  action={deleteLeadAction.bind(null, l.id)}
                  confirmTitle="Delete this request?"
                  confirm={`${l.name}'s contact details are removed permanently.`}
                  confirmLabel="Delete"
                >
                  <Trash2 className="size-4" />
                </ActionButton>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
