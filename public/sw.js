/* Service worker: hace la app instalable y rápida, sin guardar datos privados.
 * - Archivos estáticos con hash de Next (/_next/static): caché permanente.
 * - Íconos y fuentes: caché con actualización en segundo plano.
 * - Páginas: siempre desde la red; si no hay conexión, se muestra /offline.
 * - Nunca se cachean /api, sesiones ni datos de clientes.
 * - Muestra los avisos push (sellos, premios y recordatorios del negocio).
 * - Registrado como /sw.js?dev=1 (desarrollo) no guarda nada en caché.
 */
const VERSION = "v2";
const DEV = new URL(self.location.href).searchParams.has("dev");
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

// ---------------------------------------------------------------------------
// Avisos push
// ---------------------------------------------------------------------------

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }
  event.waitUntil(
    self.registration.showNotification(data.title || "MIMO", {
      body: data.body || "",
      icon: "/icons/icon-192.png",
      tag: data.tag,
      renotify: !!data.tag,
      data: { url: data.url || "/billetera" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL((event.notification.data && event.notification.data.url) || "/billetera", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if (new URL(c.url).origin === self.location.origin && "focus" in c) {
          c.navigate(url);
          return c.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});

self.addEventListener("fetch", (event) => {
  if (DEV) return;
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
