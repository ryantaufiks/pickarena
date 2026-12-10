"use client";

import Link from "next/link";
import { Check, ChevronsUpDown, LayoutGrid, Users } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type Org = { slug: string; name: string; role: string };

export function OrgSwitcher({ orgs, current, isSuperAdmin }: { orgs: Org[]; current: Org; isSuperAdmin: boolean }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex w-full items-center gap-3 rounded-2xl bg-white/5 px-3 py-2.5 text-left text-white outline-none ring-1 ring-white/10 hover:bg-white/10">
        <span className="display grid size-9 shrink-0 place-items-center rounded-xl bg-brand text-lg not-italic text-ink">
          {current.name.slice(0, 1)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{current.name}</span>
          <span className="block text-xs capitalize text-white/50">{current.role.toLowerCase()}</span>
        </span>
        <ChevronsUpDown className="size-4 text-white/40" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuLabel>Organizations</DropdownMenuLabel>
        {orgs.map((org) => (
          <DropdownMenuItem key={org.slug} asChild>
            <Link href={`/admin/o/${org.slug}`} className="flex items-center justify-between">
              <span className="truncate">{org.name}</span>
              {org.slug === current.slug && <Check className="size-4 text-brand" />}
            </Link>
          </DropdownMenuItem>
        ))}
        {isSuperAdmin && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Platform</DropdownMenuLabel>
            <DropdownMenuItem asChild>
              <Link href="/admin"><LayoutGrid className="size-4" /> All organizations</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/admin/users"><Users className="size-4" /> User management</Link>
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
