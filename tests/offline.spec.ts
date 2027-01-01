import { expect, test, type Page } from '@playwright/test'

const root = 'http://localhost:4174/'
const ready = 'Siap digunakan tanpa internet'
const databaseName = 'exposia-ziswaf-offline'

async function installation(page: Page) {
  return page.evaluate(async (name) => {
    return new Promise<{ installation_id: string; schema_version: number }[]>((resolve, reject) => {
      const request = indexedDB.open(name)
      request.onupgradeneeded = () => request.transaction?.abort()
      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        const db = request.result
        const query = db.transaction('app_meta').objectStore('app_meta').getAll()
        query.onsuccess = () => resolve(query.result)
        query.onerror = () => reject(query.error)
        db.close()
      }
    })
  }, databaseName)
}

async function openOffline(page: Page) {
  await page.goto(root)
  await expect(page.getByRole('status')).toHaveText(ready)
}

test('manifest, ikon dan scope instalasi hanya untuk Offline', async ({ page, request }) => {
  await openOffline(page)
  const manifest = await page
    .locator('link[rel=manifest]')
    .evaluate((e) => (e as HTMLLinkElement).href)
  expect(manifest).toBe(root + 'manifest.webmanifest')
  const response = await request.get(manifest)
  expect(response.ok()).toBeTruthy()
  expect(await response.json()).toMatchObject({
    start_url: '/',
    scope: '/',
    id: '/',
    display: 'standalone',
    short_name: 'ZISWAF',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', purpose: 'any' },
      { src: '/maskable-512.png', sizes: '512x512', purpose: 'maskable' },
    ],
  })
  for (const [file, size] of [
    ['icon-192', 192],
    ['icon-512', 512],
    ['maskable-512', 512],
    ['apple-touch-icon', 180],
  ] as const) {
    const png = await request.get(root + file + '.png')
    expect(png.headers()['content-type']).toContain('image/png')
    const bytes = await png.body()
    expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([size, size])
  }
  expect(await page.evaluate(async () => (await navigator.serviceWorker.ready).scope)).toBe(root)
  const cdp = await page.context().newCDPSession(page)
  expect((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors).toEqual([])
  for (const port of [4173, 4175]) {
    await page.goto('http://localhost:' + port + '/')
    await expect(page.locator('link[rel=manifest]')).toHaveCount(0)
    expect(await page.evaluate(() => indexedDB.databases())).toEqual([])
    expect(
      await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length),
    ).toBe(0)
  }
})

test('buka di tab baru dan muat ulang sesudah jaringan diputus', async ({ page, context }) => {
  const unexpected: string[] = []
  context.on('request', (req) => {
    if (!req.url().startsWith(root) || req.method() !== 'GET') unexpected.push(req.url())
  })
  await openOffline(page)
  const before = await installation(page)
  expect(before).toEqual([
    { installation_id: expect.stringMatching(/^[a-f0-9-]{36}$/), schema_version: 3 },
  ])
  await page.close()
  await context.setOffline(true)
  const fresh = await context.newPage()
  const response = await fresh.goto(root)
  expect(response?.fromServiceWorker()).toBe(true)
  await expect(fresh.getByRole('status')).toHaveText(ready)
  await expect(fresh.getByText('Tanpa jaringan', { exact: true })).toBeVisible()
  const [reloaded] = await Promise.all([
    fresh.waitForEvent('response', (r) => r.request().isNavigationRequest()),
    fresh.getByRole('button', { name: 'Muat ulang' }).click(),
  ])
  expect(reloaded.fromServiceWorker()).toBe(true)
  await expect(fresh.getByRole('status')).toHaveText(ready)
  const info = await fresh.evaluate(async () => ({
    images: [...document.images].every((img) => img.complete && img.naturalWidth > 0),
    db: await indexedDB.databases(),
    fits: document.documentElement.scrollWidth <= innerWidth,
    localRequests: await Promise.all(
      ['/icon-192.png', '/manifest.webmanifest', '/maskable-512.png'].map(
        async (path) => (await fetch(path)).ok,
      ),
    ),
  }))
  expect(info).toEqual({
    images: true,
    db: [{ name: databaseName, version: 30 }],
    fits: true,
    localRequests: [true, true, true],
  })
  expect(await installation(fresh)).toEqual(before)
  expect(unexpected).toEqual([])
})

test('cache parsial tidak diberi status siap dan dapat diperbaiki', async ({ page }) => {
  await openOffline(page)
  const before = await installation(page)
  await page.evaluate(async () => {
    const cache = await caches.open('amilin-offline-shell')
    await cache.delete('/maskable-512.png', { ignoreSearch: true })
  })
  await page.reload()
  await expect(page.getByRole('status')).toContainText('Persiapan belum selesai')
  await expect(page.getByRole('link', { name: 'Daftar' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Coba lagi' }).click()
  await expect(page.getByRole('status')).toHaveText(ready)
  expect(await installation(page)).toEqual(before)
  expect(
    await page.evaluate(
      async () => !!(await caches.match('/maskable-512.png', { ignoreSearch: true })),
    ),
  ).toBe(true)
})

test('panduan manual, pembatalan dialog pemasangan dan konfirmasi browser', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'install', { value: undefined })
    window.addEventListener('beforeinstallprompt', (event) => {
      if (event.isTrusted) event.stopImmediatePropagation()
    })
  })
  await openOffline(page)
  await page.getByRole('button', { name: 'Cara memasang' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  for (const name of ['Android', 'iPhone dan iPad', 'Komputer']) {
    const guide = dialog.locator('details').filter({ hasText: name })
    if (!(await guide.getByRole('list').isVisible())) await guide.locator('summary').click()
    await expect(guide.getByRole('list')).toBeVisible()
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  }
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await page.evaluate(() => {
    const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt: async () => ({ outcome: 'dismissed' }),
    })
    window.dispatchEvent(event)
  })
  await page.getByRole('button', { name: 'Pasang aplikasi' }).click()
  await expect(page.getByRole('button', { name: 'Cara memasang' })).toBeVisible()
  await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')))
  await expect(page.getByRole('button', { name: 'Muat ulang' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Pasang aplikasi' })).toHaveCount(0)
})

test('jika penyimpanan tidak didukung, jangan menawarkan pemasangan', async ({ page }) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(Navigator.prototype, 'serviceWorker')
  })
  await page.goto(root)
  await expect(page.getByRole('status')).toContainText('izinkan penyimpanan situs')
  await expect(page.getByRole('button', { name: 'Pasang aplikasi' })).toHaveCount(0)
})

test('penolakan penyimpanan persisten tidak menghalangi akses ke database', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.storage.persisted = async () => false
    navigator.storage.persist = async () => false
  })
  await openOffline(page)
  await expect(page.getByText(/Browser juga bisa menghapus data/)).toBeVisible()
  expect(await installation(page)).toHaveLength(1)
})

test('jika IndexedDB diblokir, jangan tampilkan status siap meski cache lengkap', async ({
  page,
}) => {
  await openOffline(page)
  const before = await installation(page)
  const blockDatabase = await page.addInitScript(() => {
    Object.defineProperty(window, 'indexedDB', {
      get() {
        throw new DOMException('Diblokir', 'SecurityError')
      },
      configurable: true,
    })
  })
  await page.reload()
  await expect(page.getByRole('status')).toContainText('Penyimpanan lokal tidak bisa dibuka')
  await expect(page.getByRole('link', { name: 'Daftar' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Pasang aplikasi' })).toHaveCount(0)
  await blockDatabase.dispose()
  await page.getByRole('button', { name: 'Muat ulang' }).click()
  await expect(page.getByRole('status')).toHaveText(ready)
  expect(await installation(page)).toEqual(before)
})

test('menunggu tab lama ditutup lalu memigrasikan data secara otomatis', async ({
  page,
  context,
}) => {
  const old = await context.newPage()
  await old.route(root + 'fixture', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<title>Test</title>' }),
  )
  await old.goto(root + 'fixture')
  const id = crypto.randomUUID()
  const connection = await old.evaluateHandle(
    ({ name, id }) =>
      new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open(name, 10)
        request.onerror = () => reject(request.error)
        request.onupgradeneeded = () => {
          const db = request.result
          for (const store of [
            'users',
            'parties',
            'categories',
            'transactions',
            'transaction_items',
            'recipient_groups',
            'settings',
            'audit_logs',
          ]) {
            db.createObjectStore(store, { keyPath: 'id' })
          }
          db.createObjectStore('app_meta', { keyPath: 'installation_id' }).add({
            installation_id: id,
            schema_version: 1,
          })
        }
        request.onsuccess = () => resolve(request.result)
      }),
    { name: databaseName, id },
  )
  await page.goto(root)
  await expect(page.getByRole('status')).toContainText('Tutup tab')
  await expect(page.getByRole('link', { name: 'Daftar' })).toHaveCount(0)
  await connection.evaluate((db) => db.close())
  await old.close()
  await expect(page.getByRole('status')).toHaveText(ready)
  expect(await installation(page)).toEqual([{ installation_id: id, schema_version: 3 }])
})

test('aplikasi lama tidak membuka atau mengubah versi database yang lebih baru', async ({
  page,
}) => {
  await openOffline(page)
  const before = await installation(page)
  await page.evaluate(
    (name) =>
      new Promise<void>((resolve, reject) => {
        const upgrade = indexedDB.open(name, 40)
        upgrade.onupgradeneeded = () => upgrade.result.createObjectStore('future')
        upgrade.onsuccess = () => {
          upgrade.result.close()
          resolve()
        }
        upgrade.onerror = () => reject(upgrade.error)
      }),
    databaseName,
  )
  await page.reload()
  await expect(page.getByRole('status')).toContainText('Data lokal tidak cocok')
  await expect(page.getByRole('link', { name: 'Daftar' })).toHaveCount(0)
  expect(await page.evaluate(() => indexedDB.databases())).toEqual([
    { name: databaseName, version: 40 },
  ])
  expect(await installation(page)).toEqual(before)
})
