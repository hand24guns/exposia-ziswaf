import { expect, test, type Page } from '@playwright/test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  button,
  click,
  fields,
  fill,
  formUrl,
  newAccount,
  openForm,
  readRecords,
  root,
  signIn,
  staff,
  submit,
} from './offlineHelpers'

const dashboard = (page: Page) => page.getByRole('heading', { level: 1, name: 'Dashboard Offline' })
const summary = (page: Page) => page.getByRole('region', { name: 'Ringkasan ZISWAF' })
const cards = (page: Page) => summary(page).getByRole('heading', { level: 3 })
const ready = 'Siap digunakan tanpa internet'

async function locked(page: Page) {
  await expect(page.getByRole('form', { name: 'Masuk ke akun lokal' })).toBeVisible()
  await expect(dashboard(page)).toHaveCount(0)
  await expect(summary(page)).toHaveCount(0)
  for (const value of [fields.fullName, fields.organizationName, staff.fullName]) {
    await expect(page.locator('body')).not.toContainText(value)
  }
}

async function registerOffline(page: Page) {
  await openForm(page)
  await page.context().setOffline(true)
  await fill(page)
  await submit(page)
  await locked(page)
  await signIn(page)
  await expect(dashboard(page)).toBeVisible()
}

test('dari landing ke pendaftaran, pengaturan dan pergantian petugas setelah browser ditutup tanpa jaringan', async ({
  playwright,
  launchOptions,
  viewport,
  hasTouch,
  isMobile,
}) => {
  const dir = await mkdtemp(join(tmpdir(), 'ziswaf-test-'))
  const failures: string[] = []
  // Setiap pembukaan memakai proses baru dengan profil yang sama, termasuk cache dan IndexedDB.
  async function launch(offline: boolean, run: (page: Page) => Promise<void>) {
    const context = await playwright.chromium.launchPersistentContext(dir, {
      ...launchOptions,
      viewport,
      hasTouch,
      isMobile,
      offline,
    })
    try {
      const page = context.pages()[0] ?? (await context.newPage())
      page.on('pageerror', (error) => failures.push(error.message))
      if (offline) {
        page.on('request', (req) => {
          if (
            !req.url().startsWith(root) ||
            req.method() !== 'GET' ||
            ['xhr', 'fetch'].includes(req.resourceType())
          )
            failures.push(req.url())
        })
      }
      await run(page)
    } finally {
      await context.close()
    }
  }
  try {
    await launch(false, async (page) => {
      await page.goto('http://localhost:4173/')
      const link = page.getByRole('link', { name: 'Gunakan Offline' })
      await expect(link).toHaveAttribute('href', root)
      await link.click()
      await expect(page.getByRole('status')).toHaveText(ready)
    })

    let saved: Awaited<ReturnType<typeof readRecords>>
    await launch(true, async (page) => {
      expect((await page.goto(root))?.fromServiceWorker()).toBe(true)
      await page.getByRole('link', { name: 'Daftar', exact: true }).click()
      await expect(page).toHaveURL(formUrl)
      expect((await page.reload())?.fromServiceWorker()).toBe(true)
      await fill(page)
      await submit(page)
      await locked(page)
      await signIn(page)
      await expect(dashboard(page)).toBeVisible()
      await expect(page.getByRole('status')).toHaveText(ready)
      await expect(cards(page)).toHaveText(['Penerimaan', 'Penyaluran'])
      await expect(summary(page)).toContainText('Pencatatan belum tersedia')
      await expect(summary(page).locator('button, a, input')).toHaveCount(0)
      await expect(summary(page)).not.toContainText(/Rp|[0-9]/)
      await click(page, 'Pengaturan')
      await newAccount(page)
      await click(page, 'Master izin')
      await page.getByRole('checkbox', { name: 'Staf/Panitia Amil · Catat penerimaan' }).uncheck()
      await click(page, 'Simpan izin')
      await expect(page.getByRole('dialog').getByRole('status')).toContainText('berlaku')
      saved = await readRecords(page)
      await expect(page).toHaveURL(root)
    })

    await launch(true, async (page) => {
      expect((await page.goto(formUrl))?.fromServiceWorker()).toBe(true)
      await expect(page).toHaveURL(root)
      await locked(page)
      expect(await readRecords(page)).toEqual(saved)
      await signIn(page, staff)
      await expect(dashboard(page)).toBeVisible()
      await expect(cards(page)).toHaveText(['Penyaluran'])
      await expect(button(page, 'Pengaturan')).toHaveCount(0)
      await click(page, 'Izin saya')
      await expect(page.getByRole('listitem')).toHaveText(['Catat penyaluran'])
      await click(page, 'Keluar')
      await expect(page.getByText('Anda sudah keluar.')).toBeVisible()
      await locked(page)
      const after = await readRecords(page)
      expect({ ...after, audit_logs: saved.audit_logs }).toEqual(saved)
      expect(after.audit_logs?.map((row) => row.action).sort()).toEqual([
        'installation.registered',
        'permissions.updated',
        'session.login',
        'session.login',
        'session.logout',
        'user.created',
      ])
    })
    expect(failures).toEqual([])
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('perubahan izin di tab lain memperbarui ringkasan termasuk saat semua izin dicabut', async ({
  page,
  context,
}) => {
  await registerOffline(page)
  await click(page, 'Pengaturan')
  await newAccount(page)
  await click(page, 'Master izin')
  const other = await context.newPage()
  await other.goto(root)
  await signIn(other, staff)
  await click(other, 'Izin saya')
  const grants = other.getByRole('list', { name: 'Izin saya' })
  await expect(cards(other)).toHaveText(['Penerimaan', 'Penyaluran'])
  await expect(button(other, 'Izin saya')).toHaveAttribute('aria-expanded', 'true')
  const receipt = page.getByRole('checkbox', { name: 'Staf/Panitia Amil · Catat penerimaan' })
  const distribution = page.getByRole('checkbox', { name: 'Staf/Panitia Amil · Catat penyaluran' })
  await distribution.uncheck()
  await click(page, 'Simpan izin')
  await expect(cards(other)).toHaveText(['Penerimaan'])
  await expect(grants.getByRole('listitem')).toHaveText(['Catat penerimaan'])
  await receipt.uncheck()
  await click(page, 'Simpan izin')
  await expect(summary(other)).toContainText('belum memiliki izin pencatatan')
  await expect(cards(other)).toHaveCount(0)
  await expect(other.getByText('Belum ada izin operasional.')).toBeVisible()
  await expect(button(other, 'Pengaturan')).toHaveCount(0)
  await click(other, 'Keluar')
  await locked(other)
  await signIn(other, staff)
  await expect(button(other, 'Izin saya')).toHaveAttribute('aria-expanded', 'false')
  await expect(cards(other)).toHaveCount(0)
  await distribution.check()
  await click(page, 'Simpan izin')
  await expect(cards(other)).toHaveText(['Penyaluran'])
  await expect(cards(page)).toHaveText(['Penerimaan', 'Penyaluran'])
})

test('perubahan jaringan, fokus keyboard dan muat ulang menjaga batas sesi serta isi database', async ({
  page,
  context,
}) => {
  await registerOffline(page)
  const before = await readRecords(page)
  const requests: string[] = []
  page.on('request', (req) => requests.push(req.url()))
  await expect(summary(page)).toContainText('Tanpa jaringan')
  await context.setOffline(false)
  await expect(summary(page)).toContainText('Jaringan tersedia')
  await expect(page.getByRole('status')).toHaveText(ready)
  await context.setOffline(true)
  await expect(summary(page)).toContainText('Tanpa jaringan')
  await page.keyboard.press('Tab')
  await expect(button(page, 'Pengaturan')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Pengguna lokal' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(button(page, 'Pengaturan')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(button(page, 'Keluar')).toBeFocused()
  expect(requests).toEqual([])
  const reload = button(page, 'Muat ulang')
  await expect(reload).toHaveAccessibleDescription(/Sesi berakhir/)
  const [response] = await Promise.all([
    page.waitForEvent('response', (r) => r.request().isNavigationRequest()),
    reload.click(),
  ])
  expect(response.fromServiceWorker()).toBe(true)
  await locked(page)
  expect(await readRecords(page)).toEqual(before)
})

test('profil panjang tetap terbaca di layar sempit dan diperbarui saat fokus tanpa BroadcastChannel', async ({
  page,
  context,
}) => {
  await context.addInitScript(() => {
    Object.defineProperty(window, 'BroadcastChannel', { value: undefined })
  })
  await registerOffline(page)
  const other = await context.newPage()
  await other.goto(root)
  await signIn(other)
  await click(page, 'Pengaturan')
  const fullName = 'Petugas' + 'Panjang'.repeat(12)
  const org = 'Masjid' + 'Contoh'.repeat(15)
  await click(page, 'Edit ' + fields.username)
  await page.locator('#user-fullName').fill(fullName)
  await click(page, 'Simpan pengguna')
  const feedback = page.getByRole('dialog').getByRole('status')
  await expect(feedback).toContainText('disimpan')
  await click(page, 'Organisasi')
  await page.locator('#org-organizationName').fill(org)
  await click(page, 'Simpan identitas')
  await expect(feedback).toContainText('Identitas organisasi disimpan')
  await other.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(other.getByRole('heading', { name: 'Selamat datang, ' + fullName })).toBeVisible()
  await expect(other.getByText(org, { exact: true })).toBeVisible()
  await other.setViewportSize({ width: 320, height: 620 })
  expect(
    await other.evaluate(() =>
      Array.from(document.querySelectorAll('html,main,header,h2,p,article,button')).every(
        (el) => el.scrollWidth <= el.clientWidth + 1,
      ),
    ),
  ).toBe(true)
  await click(other, 'Keluar')
  await locked(other)
  await expect(other.locator('body')).not.toContainText(fullName)
  await expect(other.locator('body')).not.toContainText(org)
})

test('kesalahan membaca izin tidak menampilkan dashboard atau identitas sesaat', async ({
  page,
  context,
}) => {
  await openForm(page)
  await context.setOffline(true)
  await fill(page)
  await submit(page)
  await locked(page)
  // Simulasi pengaturan lama yang rusak pada profil uji tersendiri.
  await page.evaluate(async () => {
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open('exposia-ziswaf-offline')
      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        const db = request.result
        const tx = db.transaction('settings', 'readwrite')
        tx.oncomplete = () => resolve()
        tx.onabort = () => reject(tx.error)
        tx.objectStore('settings').add({
          id: crypto.randomUUID(),
          key: 'role_permissions',
          revision: crypto.randomUUID(),
          matrix: {},
        })
        db.close()
      }
    })
  })
  const before = await readRecords(page)
  const seen = page.evaluate(
    ({ fullName, organizationName }) =>
      new Promise<boolean>((resolve) => {
        let revealed = false
        const observer = new MutationObserver(() => {
          const text = document.body.textContent ?? ''
          if (
            [fullName, organizationName, 'Dashboard Offline', 'Sesi aktif'].some((label) =>
              text.includes(label),
            )
          )
            revealed = true
          if (document.querySelector('[role=alert]')) {
            observer.disconnect()
            resolve(revealed)
          }
        })
        observer.observe(document.body, { childList: true, subtree: true, characterData: true })
      }),
    { fullName: fields.fullName, organizationName: fields.organizationName },
  )
  await page.locator('#login-username').fill(fields.username)
  await page.locator('#login-password').fill(fields.password)
  await click(page, 'Masuk')
  await expect(page.getByRole('alert')).toContainText('Gagal memeriksa hak akses')
  expect(await seen).toBe(false)
  await locked(page)
  expect((await readRecords(page)).settings).toEqual(before.settings)
})
