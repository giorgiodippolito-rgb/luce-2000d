// L'app sta tutta in index.html, quindi non può mescolare versioni. Rete prima, copia salvata se manca il segnale.
const C = 'luce2000d-6', F = ['./', 'font.woff2', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('luce2000d') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const q = e.request;
  if (q.method !== 'GET' || new URL(q.url).origin !== location.origin) return;
  if (q.mode !== 'navigate') { e.respondWith(caches.match(q, { ignoreSearch: true }).then(r => r || fetch(q))); return; }
  const rete = fetch(q.url, { cache: 'no-store' }).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(C).then(c => c.put('./', k))); } return r; });
  const lento = new Promise((_, no) => setTimeout(no, 4000));
  e.respondWith(Promise.race([rete, lento]).catch(() => caches.match('./').then(r => r || rete)));
});
