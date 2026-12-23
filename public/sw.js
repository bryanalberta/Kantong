/*
 * Kantong service worker: reminder notifications, plus an offline copy of the app when registered as
 * `/sw.js?offline` (production). Pages are always fetched from the network first, so a new deploy shows
 * up immediately; the copy is only used when there is no connection. User data never passes through here.
 */
const OFFLINE = new URL(self.location.href).searchParams.has("offline");
const CACHE = "kantong-app-v2";
const PAGES = ["/", "/beranda", "/riwayat", "/target", "/laporan", "/wrapped", "/mulai"];

/** Stores each page together with the scripts, styles and fonts it refers to. */
async function precache() {
  const cache = await caches.open(CACHE);
  const assets = new Set();
  await Promise.all(
    PAGES.map(async (path) => {
      const res = await fetch(path, { cache: "reload" });
      if (!res.ok) return;
      const html = await res.clone().text();
      for (const [url] of html.matchAll(/\/_next\/static\/[^"'\\\s)<>]+/g)) assets.add(url);
      await cache.put(path, res);
    }),
  );
  await Promise.allSettled([...assets].map((url) => cache.add(url)));
}

self.addEventListener("install", (event) => {
  self.skipWaiting();
  if (OFFLINE) event.waitUntil(precache().catch(() => {}));
});

self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key.startsWith("kantong-") && (key !== CACHE || !OFFLINE)) await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);

/** Pages: network first, then the stored copy, then home. Query strings are ignored when storing. */
async function page(request, path) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(request);
    if (res.ok && !res.redirected) await cache.put(path, res.clone());
    return res;
  } catch {
    return (await cache.match(path, { ignoreVary: true })) || Response.redirect("/beranda", 302);
  }
}

/** Envelope pages have their own address per envelope, so each is stored once when its link is prefetched. */
async function keepEnvelope(path) {
  const cache = await caches.open(CACHE);
  if (await cache.match(path, { ignoreVary: true })) return;
  const res = await fetch(path);
  if (res.ok) await cache.put(path, res);
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request, { ignoreVary: true });
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) await cache.put(request, res.clone());
  return res;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (!OFFLINE || request.method !== "GET" || url.origin !== self.location.origin) return;
  // Sign-in links carry one-time codes; never store them.
  if (url.pathname === "/masuk") return;
  if (url.pathname.startsWith("/_next/static/")) event.respondWith(cacheFirst(request));
  else if (request.mode === "navigate") event.respondWith(page(request, url.pathname));
  // Offline, Next falls back to a full page load when this request fails, which `page` then answers.
  else if (url.searchParams.has("_rsc") && url.pathname.startsWith("/amplop/")) event.waitUntil(keepEnvelope(url.pathname).catch(() => {}));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/beranda";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ("focus" in client) {
          client.navigate(url);
          return client.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
