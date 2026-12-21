// Service worker: rende l'app disponibile offline.
// - La pagina principale: prima la rete (così una nuova versione compare subito alla prima apertura),
//   la copia salvata serve solo quando non c'è connessione.
// - Icone e altri file: "stale-while-revalidate" (risposta immediata dalla copia salvata e aggiornamento in background).
const CACHE = 'video-creator-v10';
const ASSETS = ['./', './index.html', './manifest.webmanifest',
  './vendor/mp4-muxer.js',
  './fonts/montserrat-latin-700-normal.woff2', './fonts/playfair-display-latin-700-normal.woff2', './fonts/oswald-latin-700-normal.woff2', './fonts/pacifico-latin-400-normal.woff2', './fonts/lora-latin-700-normal.woff2',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  const isPage = req.mode === 'navigate' || /\/(index\.html)?$/.test(url.pathname);
  e.respondWith(caches.open(CACHE).then(async cache => {
    if (isPage) {
      try {
        const res = await fetch(req, { cache: 'no-cache' });
        if (res.ok && !res.redirected) { cache.put(req, res.clone()); cache.put('./index.html', res.clone()); }
        return res;
      } catch (err) {
        return (await cache.match(req, { ignoreSearch: true })) || (await cache.match('./index.html')) || Response.error();
      }
    }
    const cached = await cache.match(req, { ignoreSearch: true });
    const net = fetch(req).then(res => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => cached);
    return cached || net;
  }));
});
