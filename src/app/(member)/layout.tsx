import { getCurrentUser } from "@/features/auth/session";
import { hasAdminAccess } from "@/features/admin/access";
import { MobileTabBar } from "@/components/layout/mobile-tab-bar";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

export default async function MemberLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  const showAdmin = user ? await hasAdminAccess(user) : false;
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <div className="flex-1 pb-28 md:pb-0">{children}</div>
      <div className="hidden md:block"><SiteFooter /></div>
      <MobileTabBar showAdmin={showAdmin} />
    </div>
  );
}
