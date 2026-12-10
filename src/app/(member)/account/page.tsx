import Link from "next/link";
import { CalendarCheck, ChevronRight, LayoutDashboard, LogOut, Mail, Phone, ShieldCheck } from "lucide-react";
import { PageBanner } from "@/components/layout/page-banner";
import { hasAdminAccess } from "@/features/admin/access";
import { logoutAction } from "@/features/auth/actions";
import { requireUser } from "@/features/auth/session";
import { NotificationSettings } from "@/features/notifications/components/notification-settings";
import { env } from "@/lib/env";
import { initials } from "@/lib/utils";

export const metadata = { title: "Account" };

export default async function AccountPage() {
  const user = await requireUser("/account");
  const showAdmin = await hasAdminAccess(user);
  const row = "flex items-center gap-4 px-5 py-4 transition hover:bg-secondary/60";

  return (
    <>
      <PageBanner eyebrow="Account" title={user.name}>
        <span className="display grid size-16 place-items-center rounded-2xl bg-brand text-3xl not-italic text-ink">{initials(user.name)}</span>
      </PageBanner>
      <div className="container-page pt-8">
      <div className="mx-auto flex max-w-2xl flex-col gap-4">
        <div className="divide-y overflow-hidden rounded-3xl bg-card ring-1 ring-border">
          <p className={row}><Mail className="size-5 text-court" />{user.email}</p>
          {user.phone && <p className={row}><Phone className="size-5 text-court" />{user.phone}</p>}
        </div>
        <NotificationSettings publicKey={env.VAPID_PUBLIC_KEY} />
        <div className="divide-y overflow-hidden rounded-3xl bg-card ring-1 ring-border">
          <Link href="/account/security" className={row}>
            <ShieldCheck className="size-5 text-court" /><span className="flex-1">Profile &amp; security</span><ChevronRight className="size-4 text-muted-foreground" />
          </Link>
          <Link href="/bookings" className={row}>
            <CalendarCheck className="size-5 text-court" /><span className="flex-1">My bookings</span><ChevronRight className="size-4 text-muted-foreground" />
          </Link>
          {showAdmin && (
            <Link href="/admin" className={row}>
              <LayoutDashboard className="size-5 text-court" /><span className="flex-1">Owner dashboard</span><ChevronRight className="size-4 text-muted-foreground" />
            </Link>
          )}
          <form action={logoutAction}>
            <button className={`${row} w-full text-left`}><LogOut className="size-5 text-court" />Sign out</button>
          </form>
        </div>
      </div>
      </div>
    </>
  );
}
