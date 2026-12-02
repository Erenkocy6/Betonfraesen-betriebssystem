/* Offline-Fähigkeit: Die App startet auch ohne Netz (z. B. in der Tiefgarage).
   Daten liegen ohnehin im Browser und werden nachgeladen, sobald wieder Netz da ist.
   API-Anfragen werden NIE zwischengespeichert. */
const V = 'bf-v1'
const START = ['/', '/manifest.webmanifest', '/vendor/fonts/fonts.css', '/favicon.png', '/icon-192.png', '/apple-touch-icon.png']
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(START)).catch(() => {})); self.skipWaiting() })
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())) })
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url)
  if (r.method !== 'GET' || u.origin !== location.origin) return
  if (/^\/(api|impressum|datenschutz|einladung|setup)/.test(u.pathname)) return
  // Seiten: erst Netz (immer aktuell), ohne Netz die letzte Fassung
  if (r.mode === 'navigate' || /\.html$/.test(u.pathname) || u.pathname === '/') {
    e.respondWith(fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(V).then(x => x.put(u.pathname === '/index.html' ? '/' : u.pathname, c)) } return res })
      .catch(() => caches.match(u.pathname === '/index.html' ? '/' : u.pathname, { ignoreSearch: true }).then(m => m || caches.match('/'))))
    return
  }
  // Programmdateien, Schriften, Bilder: tragen Prüfwerte im Namen oder ändern sich selten
  if (/^\/(assets|vendor)\//.test(u.pathname) || /\.(png|webmanifest|woff2?)$/.test(u.pathname)) {
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(V).then(x => x.put(r, c)) } return res })))
  }
})
