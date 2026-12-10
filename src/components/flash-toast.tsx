"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";

/** Shows a one-off success toast after a redirect, then drops the query param. */
export function FlashToast({ message }: { message?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => {
    if (!message) return;
    // Fixed id: StrictMode runs effects twice in dev; sonner dedupes by id.
    toast.success(message, { id: `flash:${message}` });
    router.replace(pathname, { scroll: false });
  }, [message, pathname, router]);
  return null;
}
