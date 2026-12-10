"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const ROLES = [
  { value: "all", label: "All roles" },
  { value: "SUPER_ADMIN", label: "Super admins" },
  { value: "OWNER", label: "Owners" },
  { value: "MANAGER", label: "Managers" },
  { value: "STAFF", label: "Staff" },
  { value: "USER", label: "Players only" },
];
const STATUSES = [
  { value: "all", label: "Any status" },
  { value: "active", label: "Active" },
  { value: "suspended", label: "Suspended" },
];

export function UserFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");

  function update(changes: Record<string, string>) {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) {
      if (!v || v === "all") next.delete(k);
      else next.set(k, v);
    }
    next.delete("page");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  // Debounced search-as-you-type.
  useEffect(() => {
    if (q === (params.get("q") ?? "")) return;
    const t = setTimeout(() => update({ q: q.trim() }), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const filtered = ["q", "role", "status"].some((k) => params.get(k));

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative min-w-60 flex-1">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          aria-label="Search users"
          placeholder="Search name, email or phone"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="h-10 rounded-xl bg-card pl-10"
        />
      </div>
      <Select value={params.get("role") ?? "all"} onValueChange={(v) => update({ role: v })}>
        <SelectTrigger aria-label="Role" className="h-10! min-w-40 rounded-xl bg-card"><SelectValue /></SelectTrigger>
        <SelectContent>{ROLES.map((r) => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}</SelectContent>
      </Select>
      <Select value={params.get("status") ?? "all"} onValueChange={(v) => update({ status: v })}>
        <SelectTrigger aria-label="Status" className="h-10! min-w-36 rounded-xl bg-card"><SelectValue /></SelectTrigger>
        <SelectContent>{STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
      </Select>
      {filtered && (
        <Button variant="ghost" className="h-10 rounded-xl" onClick={() => { setQ(""); router.replace(pathname, { scroll: false }); }}>
          <X /> Clear
        </Button>
      )}
    </div>
  );
}
