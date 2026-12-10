import Link from "next/link";
import { getCurrentUser } from "@/features/auth/session";
import { hasAdminAccess } from "@/features/admin/access";
import { Logo } from "@/components/brand/logo";
import { DesktopNav } from "./desktop-nav";
import { UserMenu } from "./user-menu";

export async function SiteHeader() {
  const user = await getCurrentUser();
  const showAdmin = user ? await hasAdminAccess(user) : false;

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-ink/95 text-white backdrop-blur supports-[backdrop-filter]:bg-ink/85">
      <div className="container-page flex h-16 items-center justify-between gap-6">
        <div className="flex items-center gap-8">
          <Link href="/" aria-label="PickArena home">
            <Logo tone="light" />
          </Link>
          <DesktopNav showAdmin={showAdmin} />
        </div>
        <div className="flex items-center gap-2">
          {user ? (
            <UserMenu user={{ name: user.name, email: user.email }} showAdmin={showAdmin} />
          ) : (
            <>
              <Link href="/login" className="hidden rounded-full px-4 py-2 text-sm font-medium text-white/70 hover:text-white sm:block">
                Sign in
              </Link>
              <Link href="/register" className="rounded-full bg-brand px-4 py-2 text-sm font-semibold text-ink transition hover:brightness-95">
                Join free
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
