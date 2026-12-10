/* PickArena service worker.
 * - Static assets: cache-first, but ONLY for content-hashed files (production builds).
 *   Un-hashed files (next dev) always go to the network, so code is never stale.
 * - Navigations: network-first with an offline fallback.
 * - Booking/API data is never cached.
 * - Web Push: shows notifications and opens/focuses the app on tap. */
const VERSION = "v5";
const STATIC_CACHE = `pa-static-${VERSION}`;
const PAGE_CACHE = `pa-pages-${VERSION}`;
const OFFLINE_URL = "/offline";
const HASHED = /[./-][0-9a-f]{8,}\.(?:js|css|woff2?)$/i;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(PAGE_CACHE).then((c) => c.addAll([OFFLINE_URL, "/icons/icon-192.png"])));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => ![STATIC_CACHE, PAGE_CACHE].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  if (url.pathname.startsWith("/_next/static/") && HASHED.test(url.pathname)) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const hit = await cache.match(request);
        if (hit) return hit;
        const res = await fetch(request);
        if (res.ok) cache.put(request, res.clone());
        return res;
      }),
    );
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE_URL)));
  }
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "PickArena", body: event.data ? event.data.text() : "" };
  }
  event.waitUntil(
    self.registration.showNotification(data.title || "PickArena", {
      body: data.body || "",
      icon: "/icons/icon-192.png",
      badge: "/icons/badge-96.png",
      tag: data.tag,
      renotify: Boolean(data.tag),
      data: { url: data.url || "/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/", self.location.origin);
  if (target.origin !== self.location.origin) return;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((wins) => {
      const win = wins.find((w) => new URL(w.url).origin === target.origin);
      if (win) return win.focus().then((w) => (w || win).navigate(target.href));
      return self.clients.openWindow(target.href);
    }),
  );
});

// Browser rotated the subscription: drop the old one; the app re-subscribes on next visit.
self.addEventListener("pushsubscriptionchange", () => {});
