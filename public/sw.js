// Cache only same-origin presentation assets. Never store API responses or third-party media.
const prefix = 'ccloud-shell-'
const version = prefix + '2.2.9-3'
const local = /^\/(?:_next\/static\/|fonts\/|images\/|icon-\d+\.png$|manifest\.webmanifest$)/
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(version)
      const page = await fetch('/', { cache: 'reload' })
      if (!page.ok) return
      const html = await page.clone().text()
      const assets = new Set([
        '/manifest.webmanifest',
        '/icon-180.png',
        '/icon-192.png',
        '/icon-512.png',
        '/fonts/Regular.woff2',
        '/fonts/Bold.woff2',
        '/images/23981-small.webp',
        '/images/23981-wide.webp',
      ])
      for (const entry of html.matchAll(/(?:src|href)="(\/[^"]+)"/g)) {
        const path = entry[1]
        if (local.test(path)) assets.add(path)
      }
      await Promise.all(
        [...assets].map(async (path) => {
          try {
            const response = await fetch(path, { cache: 'reload' })
            if (response.ok) await cache.put(path, response)
          } catch {}
        }),
      )
      await cache.put('/', page)
    })(),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith(prefix) && name !== version) await caches.delete(name)
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const req = event.request,
    u = new URL(req.url)
  if (req.method !== 'GET' || u.origin !== self.location.origin) return
  if (req.mode === 'navigate' && u.pathname === '/') {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(req)
          if (response.ok || (response.status < 500 && response.status > 0)) return response
        } catch {}
        return (await (await caches.open(version)).match('/')) || Response.error()
      })(),
    )
  } else if (local.test(u.pathname)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(version)
        const hit = await cache.match(req)
        if (hit) return hit
        const response = await fetch(req)
        if (response.ok && response.status === 200)
          try {
            await cache.put(req, response.clone())
          } catch {}
        return response
      })(),
    )
  }
})
