/// <reference lib="webworker" />
import { clientsClaim } from 'workbox-core'
import { PrecacheController, PrecacheRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'

declare const self: ServiceWorkerGlobalScope

// Cloudflare menyajikan index.html di /. Gunakan URL kanonis tanpa redirect.
const entries = self.__WB_MANIFEST.map((entry) =>
  typeof entry !== 'string' && entry.url === 'index.html' ? { ...entry, url: '/' } : entry,
)
function validAsset(url: string, response: Response) {
  const html = response.headers.get('content-type')?.includes('text/html') === true
  return response.ok && html === (new URL(url).pathname === '/')
}

const shell = new PrecacheController({
  cacheName: 'amilin-offline-shell',
  plugins: [
    {
      // Jangan terima halaman pengganti HTML jika aset build hilang.
      cacheWillUpdate: async ({ request, response }) => {
        return validAsset(request.url, response) ? response : null
      },
    },
  ],
})
shell.precache(entries)
registerRoute(new PrecacheRoute(shell, { cleanURLs: false }))
registerRoute(
  new NavigationRoute(shell.createHandlerBoundToURL('/'), {
    allowlist: [/^\/(?:daftar\/?)?(?:\?.*)?$/],
  }),
)
void self.skipWaiting()
clientsClaim()

// Periksa versi aktif dan seluruh isinya, termasuk sesudah penyimpanan dibersihkan.
async function checkShell(repair: boolean) {
  const cache = await caches.open(shell.strategy.cacheName)
  const keys = [...shell.getURLsToCacheKeys().values()]
  const missing = []
  for (const key of keys) {
    if (!(await cache.match(key))) missing.push(key)
  }
  if (!missing.length) return true
  if (!repair) return false
  for (const key of missing) {
    const response = await fetch(key, { cache: 'reload' })
    if (!validAsset(key, response)) return false
    await cache.put(key, response)
  }
  return true
}

self.addEventListener('message', (event) => {
  const port = event.ports[0]
  if (!port || event.data?.type !== 'CHECK_SHELL') return
  event.waitUntil(
    checkShell(event.data.repair === true).then(
      (ready) => port.postMessage(ready),
      () => port.postMessage(false),
    ),
  )
})
