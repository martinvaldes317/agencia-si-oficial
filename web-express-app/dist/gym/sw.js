// Al cambiar cualquier archivo de /gym, sube VERSION aquí y los ?v= de
// index.html y app.js (y este ARCHIVOS), para que los celulares y el CDN lo reciban.
const VERSION = 'gym-19'
const ARCHIVOS = ['./', 'style.css?v=14', 'app.js?v=19', 'logic.js?v=10', 'oxanium.woff2', 'manifest.webmanifest', 'icono-180.png?v=2', 'icono-192.png?v=2', 'icono-512.png?v=2']

self.addEventListener('install', e => e.waitUntil(
  caches.open(VERSION)
    .then(c => c.addAll(ARCHIVOS.map(a => new Request(a, { cache: 'reload' }))))
    .then(() => self.skipWaiting())))

self.addEventListener('activate', e => e.waitUntil(
  caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('gym-') && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim())))

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope) || e.request.url.startsWith(self.registration.scope + 'api/')) return
  // Fotos: se guardan aparte la primera vez y sobreviven a las actualizaciones
  if (e.request.url.startsWith(self.registration.scope + 'fotos/')) {
    e.respondWith(caches.open('fotosgym-1').then(async c => {
      const ya = await c.match(e.request)
      if (ya) return ya
      const r = await fetch(e.request)
      if (r.ok) await c.put(e.request, r.clone())
      return r
    }))
    return
  }
  const req = e.request.mode === 'navigate' ? './' : e.request
  e.respondWith(caches.open(VERSION).then(c => c.match(req, { ignoreSearch: true })).then(r => r || fetch(e.request)))
})
