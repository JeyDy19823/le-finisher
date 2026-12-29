// Cache de l'interface pour un lancement instantané ; les données passent toujours par le réseau.
const CACHE = "finisher-v7";
const ASSETS = ["/", "/index.html", "/styles.css", "/app.js", "/charts.js", "/game.js", "/ravito.js", "/coureur.js", "/course.js", "/nutrition.js", "/aliments.js", "/fonts/barlow-latin-500-normal.woff2", "/fonts/barlow-latin-600-normal.woff2", "/fonts/barlow-condensed-latin-600-normal.woff2", "/fonts/barlow-condensed-latin-700-normal.woff2", "/manifest.webmanifest", "/icons/icon.svg", "/icons/icon-192.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS))); self.skipWaiting(); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.pathname.startsWith("/api/") || url.origin !== location.origin) return;
  // Les ouvertures de page sont rangées sous « / » : l'adresse peut porter une invitation ou un jeton.
  const key = e.request.mode === "navigate" ? "/" : e.request;
  e.respondWith(fetch(e.request).then((r) => { const copy = r.clone(); if (r.ok) caches.open(CACHE).then((c) => c.put(key, copy)); return r; }).catch(() => caches.match(e.request).then((r) => r || caches.match("/index.html"))));
});
