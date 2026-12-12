self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (
    e.request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    !url.pathname.startsWith('/assets/')
  )
    return
  e.respondWith(
    caches.open('nexus-assets-v1').then(async (cache) => {
      const saved = await cache.match(e.request)
      if (saved) return saved
      const res = await fetch(e.request)
      if (res.ok) await cache.put(e.request, res.clone())
      return res
    })
  )
})
