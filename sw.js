/* My Productivity Hub: halaman dibuka dari simpanan perangkat, lalu diperbarui di latar.
   Data tidak pernah lewat sini; permintaan ke Google dibiarkan langsung. */
const NAMA = 'mph-aplikasi';
const HALAMAN = new URL('./', self.registration ? self.registration.scope : self.location.href).href;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const tanda = r => r && (r.headers.get('etag') || r.headers.get('last-modified') || r.headers.get('content-length') || '');
async function perbarui(c, lama) {
  const r = await fetch(HALAMAN, { cache: 'no-cache' });
  if (!r.ok) return r;
  const beda = lama && tanda(lama) !== tanda(r);
  await c.put(HALAMAN, r.clone());
  if (beda) (await self.clients.matchAll({ type: 'window' })).forEach(k => k.postMessage({ mph: 'baru' }));
  return r;
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin || !u.href.startsWith(HALAMAN)) return;
  const nama = u.pathname.slice(new URL(HALAMAN).pathname.length);
  if (nama === '' || nama === 'index.html') {
    e.respondWith((async () => {
      const c = await caches.open(NAMA), lama = await c.match(HALAMAN), baru = perbarui(c, lama);
      if (lama) { e.waitUntil(baru.catch(() => { })); return lama; }
      return baru;
    })());
  } else if (/\.(png|webmanifest)$/.test(nama)) {
    e.respondWith((async () => { const c = await caches.open(NAMA), a = await c.match(e.request); if (a) return a; const r = await fetch(e.request); if (r.ok) await c.put(e.request, r.clone()); return r; })());
  }
});
