// Réseau d'abord, copie locale si le téléphone est hors connexion.
const C = 'sizelle-5';
self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'style.css', 'config.js', 'tailles.js', 'moteur.js', 'appli.js', 'avatar.js', 'three.module.min.js', 'jost.woff2', 'icone-192.png', 'confidentialite.html'])));
  self.skipWaiting();
});
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(L => Promise.all(L.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, k))); }
    return r;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || Response.error()));
});
