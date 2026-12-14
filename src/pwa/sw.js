// Vite injects the hashed ASSETS so the first visit also works offline.
const scope = self.registration.scope
const prefix = scope + 'shell:'
const shell = prefix + ASSETS.join(',')
const data = scope + 'data'
const files = [
  './', 'manifest.webmanifest', 'favicon.svg', 'icons/apple-touch-icon.png',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', ...ASSETS,
]

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(shell).then((cache) => cache.addAll(files)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== shell) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})

async function networkFirst(request, name, key = request) {
  let response
  try {
    response = await fetch(request)
  } catch (error) {
    const cached = await caches.match(key, { cacheName: name })
    if (cached) return cached
    throw error
  }
  if (response.ok) {
    const copy = response.clone()
    await caches.open(name).then((cache) => cache.put(key, copy)).catch(() => {
      // Storage may be full. The network response is still usable.
    })
  }
  return response
}

// Weather and ISS data have their own offline storage.
const dataHosts = ['fonts.googleapis.com', 'fonts.gstatic.com']

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (request.mode === 'navigate' && [scope, scope + 'index.html'].includes(url.origin + url.pathname)) {
    event.respondWith(networkFirst(request, shell, scope))
  } else if (request.url.startsWith(scope)) {
    // Match the precached URL without module-specific Origin headers (Vary: Origin).
    event.respondWith(caches.match(request.url, { cacheName: shell }).then((hit) => hit ?? fetch(request)))
  } else if (dataHosts.includes(url.hostname)) {
    event.respondWith(networkFirst(request, data))
  }
})
