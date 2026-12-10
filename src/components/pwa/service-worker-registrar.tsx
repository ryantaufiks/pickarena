"use client";

import { useEffect } from "react";

/**
 * Registers the PWA service worker in production only. In development, Next.js
 * chunk URLs are not content-hashed, so a cache-first worker would serve stale code —
 * we actively unregister any worker left over from a production run.
 */
export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") {
      navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister()));
      caches?.keys().then((keys) => keys.filter((k) => (k.startsWith("pa-") || k.startsWith("ph-"))).forEach((k) => caches.delete(k)));
      return;
    }
    navigator.serviceWorker.register("/sw.js").catch((error) => console.warn("SW registration failed", error));
  }, []);
  return null;
}
