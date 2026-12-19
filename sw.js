// PingJet service worker: lets the site install as an app and open fast.
// Pages come from the network first (so a deploy shows up right away) and fall back to the last copy when offline.
// Built files in /assets/ have unique names, so they are served from the cache once fetched.
const CACHE = 'pj-v1'
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k)
  await self.clients.claim()
})()))
self.addEventListener('fetch', e => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== location.origin || url.pathname.startsWith('/api/')) return
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const res = await fetch(req)
        if (res.ok && url.pathname === '/') { const c = await caches.open(CACHE); await c.put('/', res.clone()) }
        return res
      } catch { return (await caches.match('/')) || Response.error() }
    })())
    return
  }
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/')) {
    e.respondWith((async () => {
      const hit = await caches.match(req)
      if (hit) return hit
      const res = await fetch(req)
      if (res.ok) { const c = await caches.open(CACHE); await c.put(req, res.clone()) }
      return res
    })())
  }
})
