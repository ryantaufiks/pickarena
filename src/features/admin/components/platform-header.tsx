"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Building2, Inbox, LogOut, Users } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { logoutAction } from "@/features/auth/actions";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/admin", label: "Organizations", icon: Building2, exact: true },
  { href: "/admin/users", label: "Users", icon: Users, exact: false },
  { href: "/admin/leads", label: "Leads", icon: Inbox, exact: false },
];

/** Top bar for platform-level (super admin) pages. */
export function PlatformHeader({ user }: { user: { name: string; email: string; isSuperAdmin: boolean } }) {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-30 bg-ink text-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="shrink-0"><Logo tone="light" /></Link>
        <span className="eyebrow hidden rounded-full bg-white/10 px-2.5 py-1 text-[9px] text-brand sm:inline">Platform</span>
        <nav className="ml-2 flex items-center gap-1">
          {user.isSuperAdmin && TABS.map(({ href, label, icon: Icon, exact }) => {
            const active = exact ? pathname === href : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-2 rounded-xl px-3 py-2 text-sm transition",
                  active ? "bg-white/10 font-semibold text-white" : "text-white/55 hover:bg-white/5 hover:text-white",
                )}
              >
                <Icon className={cn("size-4", active && "text-brand")} />
                <span className="hidden sm:inline">{label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <div className="hidden text-right md:block">
            <p className="text-sm font-medium leading-tight">{user.name}</p>
            <p className="text-xs text-white/50">{user.email}</p>
          </div>
          <Link href="/account" aria-label="Notifications & account" className="grid size-9 place-items-center rounded-xl text-white/60 hover:bg-white/10 hover:text-white">
            <Bell className="size-4" />
          </Link>
          <form action={logoutAction}>
            <button aria-label="Sign out" className="grid size-9 place-items-center rounded-xl text-white/60 hover:bg-white/10 hover:text-white">
              <LogOut className="size-4" />
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
