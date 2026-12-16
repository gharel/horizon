// Service worker d'Horizon : tout fonctionne hors ligne, les notifications renvoient leur réponse à l'application.
// Les deux valeurs ci-dessous sont remplies à la construction (vite.config.ts).
const VERSION = "__VERSION__";
const FICHIERS = __FICHIERS__;
const CACHE = `horizon-${VERSION}`;

self.addEventListener("install", (e) => {
  // « no-cache » : une copie gardée par le navigateur (10 min sur GitHub Pages) ne doit pas entrer dans la nouvelle version.
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS.map((f) => new Request(f, { cache: "no-cache" })))));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      for (const cle of await caches.keys()) if (cle.startsWith("horizon-") && cle !== CACHE) await caches.delete(cle);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (e) => {
  if (e.data === "activer" || e.data?.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (e) => {
  const requete = e.request;
  if (requete.method !== "GET" || new URL(requete.url).origin !== self.location.origin) return;
  e.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      if (requete.mode === "navigate") return (await cache.match("./")) || fetch(requete);
      return (await cache.match(requete, { ignoreSearch: true })) || fetch(requete);
    })(),
  );
});

// Réponse à une notification : « C'est fait », « Dans 5 min » ou un clic sur le corps (ouvrir Horizon).
self.addEventListener("notificationclick", (e) => {
  const action = e.action || "ouvrir";
  const { rythme } = e.notification.data || {};
  e.notification.close();
  e.waitUntil(
    (async () => {
      const fenetres = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const f of fenetres) f.postMessage({ type: "notification", action, rythme });
      if (action !== "ouvrir") return;
      if (fenetres.length) await fenetres[0].focus();
      else await self.clients.openWindow("./");
    })(),
  );
});
