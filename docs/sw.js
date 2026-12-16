// Macht die App offline nutzbar. Bei Änderungen an der App VERSION hochzählen.
const VERSION = "kompass-5";
const DATEIEN = ["./", "index.html", "style.css", "app.js", "hilfe.js", "config.js", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(DATEIEN)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// Erst aus dem Netz holen (immer aktuell), ohne Netz aus dem Speicher.
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok && new URL(e.request.url).origin === location.origin) {
        const kopie = r.clone();
        caches.open(VERSION).then(c => c.put(e.request, kopie));
      }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
