"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarClock, CalendarRange, LayoutDashboard, MapPin, Settings, Trophy } from "lucide-react";
import type { OrgRole } from "@prisma/client";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "", label: "Dashboard", icon: LayoutDashboard, minRole: "STAFF" },
  { href: "/schedule", label: "Schedule", icon: CalendarClock, minRole: "STAFF" },
  { href: "/bookings", label: "Bookings", icon: CalendarRange, minRole: "STAFF" },
  { href: "/venues", label: "Venues & courts", icon: MapPin, minRole: "MANAGER" },
  { href: "/events", label: "Programs & events", icon: Trophy, minRole: "MANAGER" },
  { href: "/settings", label: "Settings", icon: Settings, minRole: "OWNER" },
] as const;

const RANK: Record<OrgRole, number> = { STAFF: 1, MANAGER: 2, OWNER: 3 };

export function AdminNav({ orgSlug, role, onNavigate }: { orgSlug: string; role: OrgRole; onNavigate?: () => void }) {
  const pathname = usePathname();
  const base = `/admin/o/${orgSlug}`;
  return (
    <nav className="flex flex-col gap-1">
      {ITEMS.filter((i) => RANK[role] >= RANK[i.minRole]).map(({ href, label, icon: Icon }) => {
        const full = base + href;
        const active = href === "" ? pathname === base : pathname.startsWith(full);
        return (
          <Link
            key={label}
            href={full}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition",
              active ? "bg-sidebar-accent font-semibold text-white" : "text-white/55 hover:bg-white/5 hover:text-white",
            )}
          >
            <Icon className={cn("size-[18px]", active && "text-brand")} strokeWidth={1.8} />
            {label}
            {active && <span className="ml-auto size-1.5 rounded-full bg-brand" />}
          </Link>
        );
      })}
    </nav>
  );
}
