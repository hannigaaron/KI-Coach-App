/**
 * Service Worker des Familienbuchs. Er macht nur eines: die App startet auch
 * im Supermarkt ohne Netz, und die Einkaufsliste bleibt lesbar. Gecacht wird,
 * was die Seite anfragt. `CACHE` hochzählen, wenn sich etwas ändert, sonst
 * bleibt die alte Fassung stehen.
 */
const CACHE = "familienbuch-v3";
const KERN = ["./", "./index.html", "./app.js", "./config.js", "./buch.css", "./familienbuch.css", "./js/familienbuch.js", "./lib/core/index.js", "./manifest.webmanifest", "./brand/logo-mark.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(KERN)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Erst das Netz, damit eine neue Fassung ankommt, sonst der Speicher.
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then((r) => {
      if (r.ok) { const kopie = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, kopie)); }
      return r;
    }).catch(() => caches.match(e.request).then((r) => r || caches.match("./index.html"))),
  );
});
