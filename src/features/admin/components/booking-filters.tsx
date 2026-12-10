"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ORDER_STATUS_LABELS } from "@/features/booking/components/order-status-badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const STATUSES = ["PAID", "PENDING", "REFUND_REQUIRED", "CANCELLED", "EXPIRED", "FAILED"] as const;
const ALL = "all";

export function BookingFilters({ venues }: { venues: { id: string; name: string }[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (!value || value === ALL) next.delete(key);
    else next.set(key, value);
    router.replace(`${pathname}?${next}`);
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Input
        type="date"
        aria-label="Date"
        className="h-10 w-auto rounded-xl bg-card"
        value={params.get("date") ?? ""}
        onChange={(e) => update("date", e.target.value)}
      />
      <Select value={params.get("venue") ?? ALL} onValueChange={(v) => update("venue", v)}>
        <SelectTrigger aria-label="Venue" className="h-10! min-w-44 rounded-xl bg-card"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All venues</SelectItem>
          {venues.map((v) => <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>)}
        </SelectContent>
      </Select>
      <Select value={params.get("status") ?? ALL} onValueChange={(v) => update("status", v)}>
        <SelectTrigger aria-label="Status" className="h-10! min-w-40 rounded-xl bg-card"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All statuses</SelectItem>
          {STATUSES.map((s) => <SelectItem key={s} value={s}>{ORDER_STATUS_LABELS[s]}</SelectItem>)}
        </SelectContent>
      </Select>
      {params.size > 0 && (
        <Button variant="ghost" className="h-10 rounded-xl" onClick={() => router.replace(pathname)}>
          <X /> Clear
        </Button>
      )}
    </div>
  );
}
