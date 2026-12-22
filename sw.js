// Rete prima, copia salvata se manca il segnale. Il meteo non passa di qui.
const C = 'luce2000d-4', F = ['./', 'index.html', 'motore.js', 'app.js', 'disegni.js', 'guida.js', 'font.woff2', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('luce2000d') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const rete = fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; });
  const lento = new Promise((_, no) => setTimeout(no, 3000));
  e.respondWith(Promise.race([rete, lento]).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || rete)));
});
