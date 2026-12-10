/* PickleHub service worker.
 * - Static assets: cache-first, but ONLY for content-hashed files (production builds).
 *   Un-hashed files (next dev) always go to the network, so code is never stale.
 * - Navigations: network-first with an offline fallback.
 * - Booking/API data is never cached. */
const VERSION = "v3";
const STATIC_CACHE = `ph-static-${VERSION}`;
const PAGE_CACHE = `ph-pages-${VERSION}`;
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
