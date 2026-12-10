"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { memberNav } from "./nav-config";

export function DesktopNav({ showAdmin }: { showAdmin: boolean }) {
  const pathname = usePathname();
  return (
    <nav className="hidden items-center gap-1 md:flex">
      {memberNav(showAdmin).map((item) => {
        const active = item.match(pathname);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "relative rounded-full px-4 py-2 text-sm font-medium transition",
              active ? "text-white" : "text-white/60 hover:text-white",
            )}
          >
            {item.label}
            {active && <span className="absolute inset-x-4 -bottom-[13px] h-[3px] rounded-full bg-brand" />}
          </Link>
        );
      })}
    </nav>
  );
}
