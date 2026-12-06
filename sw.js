// Service worker HoshiVan : cache hors-ligne de l'accueil, du niveleur et des icônes.
const CACHE = 'hoshivan-v7';
const ASSETS = [
  './', './index.html', './niveleur.html', './manifest.webmanifest',
  './icon-192.png', './icon-512.png', './apple-touch-icon.png',
  './icon-maskable-192.png', './icon-maskable-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const isHTML = req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html');
  if (isHTML) {
    // réseau d'abord (mises à jour immédiates) ; hors-ligne → la page en cache (chaque page séparément)
    const url = new URL(req.url);
    const key = url.pathname.endsWith('niveleur.html') ? './niveleur.html' : './index.html';
    e.respondWith(
      fetch(req).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(key, c)); return r; })
        .catch(() => caches.match(key))
    );
  } else {
    // statique : cache d'abord
    e.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(r => {
        const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)).catch(() => {}); return r;
      }))
    );
  }
});

// Toucher une notification ouvre (ou ramène au premier plan) l'onglet Alertes
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    for (const w of ws) { if ('focus' in w) { w.navigate('./index.html#alertes'); return w.focus(); } }
    return clients.openWindow('./index.html#alertes');
  }));
});
