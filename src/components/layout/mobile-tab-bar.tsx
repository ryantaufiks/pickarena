"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarCheck, Compass, LayoutDashboard, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

/** Routes with their own sticky action bar (checkout, auth) hide the tab bar. */
const HIDDEN = [/^\/v\/[^/]+\/book/, /^\/pay\//, /^\/login/, /^\/register/];

export function MobileTabBar({ showAdmin }: { showAdmin: boolean }) {
  const pathname = usePathname();
  if (HIDDEN.some((re) => re.test(pathname))) return null;

  const items = [
    { href: "/", label: "Explore", icon: Compass, active: pathname === "/" || pathname.startsWith("/v/") },
    { href: "/bookings", label: "Bookings", icon: CalendarCheck, active: pathname.startsWith("/bookings") },
    ...(showAdmin ? [{ href: "/admin", label: "Dashboard", icon: LayoutDashboard, active: false }] : []),
    { href: "/account", label: "Account", icon: UserRound, active: pathname.startsWith("/account") },
  ];

  return (
    <nav className="pb-safe fixed inset-x-3 bottom-3 z-40 rounded-2xl bg-ink/95 px-2 pt-2 text-white shadow-2xl backdrop-blur md:hidden">
      <ul className="flex justify-around">
        {items.map(({ href, label, icon: Icon, active }) => (
          <li key={href}>
            <Link href={href} className="flex flex-col items-center gap-1 px-3 pb-1 text-[10px] font-medium tracking-wide">
              <span className={cn("grid h-8 w-12 place-items-center rounded-full transition", active ? "bg-brand text-ink" : "text-white/60")}>
                <Icon className="size-[18px]" strokeWidth={2} />
              </span>
              <span className={active ? "text-white" : "text-white/55"}>{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
