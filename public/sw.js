/* Service worker: hace la app instalable y rápida, sin guardar datos privados.
 * - Archivos estáticos con hash de Next (/_next/static): caché permanente.
 * - Íconos y fuentes: caché con actualización en segundo plano.
 * - Páginas: siempre desde la red; si no hay conexión, se muestra /offline.
 * - Nunca se cachean /api, sesiones ni datos de clientes.
 */
const VERSION = "v1";
const STATIC_CACHE = `static-${VERSION}`;
const OFFLINE_URL = "/offline";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(STATIC_CACHE).then((c) => c.add(new Request(OFFLINE_URL, { cache: "reload" }))));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== STATIC_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(() => caches.match(OFFLINE_URL)));
    return;
  }

  const isImmutable = url.pathname.startsWith("/_next/static/");
  const isAsset = /^\/(pwa-icon|icon|apple-icon|favicon)/.test(url.pathname) || url.pathname.endsWith(".woff2");
  if (!isImmutable && !isAsset) return;

  event.respondWith(
    caches.open(STATIC_CACHE).then(async (cache) => {
      const hit = await cache.match(req);
      if (hit && isImmutable) return hit;
      const network = fetch(req)
        .then((res) => {
          if (res.ok) cache.put(req, res.clone());
          return res;
        })
        .catch(() => hit);
      return hit || network;
    }),
  );
});
