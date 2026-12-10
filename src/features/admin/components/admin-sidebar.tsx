"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, ExternalLink, LogOut, Menu } from "lucide-react";
import type { OrgRole } from "@prisma/client";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { logoutAction } from "@/features/auth/actions";
import { AdminNav } from "./admin-nav";
import { OrgSwitcher } from "./org-switcher";

type Props = {
  orgs: { slug: string; name: string; role: string }[];
  current: { slug: string; name: string; role: OrgRole };
  user: { name: string; email: string; isSuperAdmin: boolean };
};

function SidebarBody({ orgs, current, user, onNavigate }: Props & { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col gap-6 bg-sidebar p-4 text-sidebar-foreground">
      <Link href="/" className="px-2 pt-1"><Logo tone="light" /></Link>
      <OrgSwitcher orgs={orgs} current={current} isSuperAdmin={user.isSuperAdmin} />
      <AdminNav orgSlug={current.slug} role={current.role} onNavigate={onNavigate} />
      <div className="mt-auto flex flex-col gap-1 border-t border-white/10 pt-4">
        <Link href="/" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-white/55 hover:bg-white/5 hover:text-white">
          <ExternalLink className="size-4" /> Member app
        </Link>
        <Link href="/account" onClick={onNavigate} className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-white/55 hover:bg-white/5 hover:text-white">
          <Bell className="size-4" /> Notifications &amp; account
        </Link>
        <form action={logoutAction}>
          <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-white/55 hover:bg-white/5 hover:text-white">
            <LogOut className="size-4" /> Sign out
          </button>
        </form>
        <div className="px-3 pt-2">
          <p className="truncate text-sm font-medium text-white">{user.name}</p>
          <p className="truncate text-xs text-white/50">{user.email}</p>
        </div>
      </div>
    </div>
  );
}

export function AdminSidebar(props: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 bg-sidebar lg:block">
        <SidebarBody {...props} />
      </aside>
      <div className="sticky top-0 z-30 flex h-14 items-center gap-2 bg-ink px-3 text-white lg:hidden">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Open navigation" className="text-white hover:bg-white/10 hover:text-white"><Menu className="size-5" /></Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 border-0 bg-sidebar p-0">
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            <SidebarBody {...props} onNavigate={() => setOpen(false)} />
          </SheetContent>
        </Sheet>
        <span className="display truncate text-xl">{props.current.name}</span>
      </div>
    </>
  );
}
