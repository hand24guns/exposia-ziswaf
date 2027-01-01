import { expect, test, type Page } from '@playwright/test'

const root = 'http://localhost:4174/'
const formUrl = root + 'daftar'
const fields = {
  organizationName: 'Masjid Uji Offline',
  address: 'Jalan Contoh 12',
  fullName: 'Panitia Contoh',
  username: 'Amil01',
  password: 'Aa1234',
  confirmation: 'Aa1234',
}

async function openForm(page: Page) {
  await page.goto(root)
  await expect(page.getByRole('status')).toHaveText('Siap digunakan tanpa internet')
  const start = page.getByRole('link', { name: 'Daftar', exact: true })
  if (test.info().project.use.hasTouch) await start.tap()
  else await start.click()
  await expect(page).toHaveURL(formUrl)
  await expect(page.getByRole('heading', { name: 'Registrasi Offline' })).toBeFocused()
}

async function fill(page: Page, values: Record<string, string> = fields) {
  for (const [key, value] of Object.entries(values)) await page.locator('#' + key).fill(value)
}

function submit(page: Page) {
  return page.getByRole('button', { name: 'Daftar sekarang' }).click()
}

async function readRecords(page: Page) {
  return page.evaluate(async () => {
    return new Promise<Record<string, Record<string, unknown>[]>>((resolve, reject) => {
      const request = indexedDB.open('exposia-ziswaf-offline')
      request.onerror = () => reject(request.error)
      request.onupgradeneeded = () => request.transaction?.abort()
      request.onsuccess = () => {
        const db = request.result
        const result: Record<string, Record<string, unknown>[]> = {}
        const tx = db.transaction([...db.objectStoreNames])
        for (const name of db.objectStoreNames) {
          const q = tx.objectStore(name).getAll()
          q.onsuccess = () => {
            result[name] = q.result
          }
        }
        tx.oncomplete = () => resolve(result)
        tx.onabort = () => reject(tx.error)
        db.close()
      }
    })
  })
}

test('validasi, urutan fokus, visibilitas kata sandi dan kembali tanpa menyimpan', async ({
  page,
}) => {
  await openForm(page)
  const before = await readRecords(page)
  await submit(page)
  await expect(page.getByLabel('Nama masjid atau lembaga')).toBeFocused()
  await expect(page.getByText('Isi alamat masjid atau lembaga.')).toBeVisible()
  await expect(page.locator('[aria-invalid="true"]')).toHaveCount(6)
  await page.keyboard.press('Tab')
  await expect(page.getByLabel('Alamat', { exact: true })).toBeFocused()
  await fill(page, { ...fields, password: 'abcde1', confirmation: 'abcde2' })
  await submit(page)
  await expect(page.locator('#password')).toBeFocused()
  await expect(page.locator('#password-error')).toContainText('Minimal 6 karakter')
  await expect(page.getByText('Konfirmasi kata sandi belum cocok.')).toBeVisible()
  await page.getByRole('button', { name: 'Tampilkan kata sandi', exact: true }).click()
  await expect(page.locator('#password')).toHaveAttribute('type', 'text')
  await expect(page.locator('#confirmation')).toHaveAttribute('type', 'password')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.getByRole('button', { name: 'Kembali' }).click()
  await expect(page).toHaveURL(root)
  await expect(page.getByRole('link', { name: 'Daftar' })).toBeVisible()
  expect(await readRecords(page)).toEqual(before)
})

test('registrasi tanpa jaringan, akses langsung dan buka ulang tidak menawarkan pendaftaran lagi', async ({
  page,
  context,
}) => {
  const unexpected: string[] = []
  context.on('request', (req) => {
    if (
      req.method() !== 'GET' ||
      !req.url().startsWith(root) ||
      (['fetch', 'xhr'].includes(req.resourceType()) && !req.serviceWorker())
    )
      unexpected.push(req.url())
  })
  await openForm(page)
  await context.setOffline(true)
  expect((await page.reload())?.fromServiceWorker()).toBe(true)
  await expect(page.getByRole('heading', { name: 'Registrasi Offline' })).toBeVisible()
  const before = await readRecords(page)
  // Vue Router sudah menyimpan posisi gulir saat halaman dibuka.
  const webStorage = () => page.evaluate(() => [{ ...localStorage }, { ...sessionStorage }])
  const initialStorage = await webStorage()
  await fill(page)
  await submit(page)
  await expect(page).toHaveURL(root)
  await expect(page.getByText('Pendaftaran berhasil.', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Edisi Offline' })).toBeFocused()
  const records = await readRecords(page)
  expect(records.app_meta).toEqual(before.app_meta)
  expect(records.settings).toMatchObject([
    { name: fields.organizationName, address: fields.address, phone: null },
  ])
  expect(records.users).toMatchObject([
    { full_name: fields.fullName, username: fields.username, role: 'Superadmin' },
  ])
  expect(records.local_credentials).toMatchObject([
    { user_id: records.users?.[0]?.id, iterations: 600000 },
  ])
  expect(records.audit_logs).toMatchObject([
    { action: 'installation.registered', actor_id: records.users?.[0]?.id },
  ])
  expect(JSON.stringify(records)).not.toContain(fields.password)
  expect(await webStorage()).toEqual(initialStorage)
  await page.close()
  const reopened = await context.newPage()
  expect((await reopened.goto(formUrl))?.fromServiceWorker()).toBe(true)
  await expect(reopened).toHaveURL(root)
  await expect(reopened.getByText('Akun lokal sudah terdaftar.', { exact: true })).toBeVisible()
  await expect(reopened.locator('form, a[href="/daftar"]')).toHaveCount(0)
  await expect(reopened.locator('body')).not.toContainText(fields.username)
  expect(await readRecords(reopened)).toEqual(records)
  expect(unexpected).toEqual([])
})

test('dua tab yang sudah membuka formulir tidak dapat mendaftarkan dua organisasi', async ({
  page,
  context,
}) => {
  const second = await context.newPage()
  await openForm(page)
  await openForm(second)
  const phone = '+62 812 0000 1234'
  await Promise.all([
    fill(page, { ...fields, phone }),
    fill(second, { ...fields, phone, organizationName: 'Lembaga B', username: 'Admin02' }),
  ])
  await Promise.all([submit(page), submit(second)])
  await expect(page).toHaveURL(root)
  await expect(second).toHaveURL(root)
  const messages = await Promise.all(
    [page, second].map((p) => p.locator('.hero strong').innerText()),
  )
  expect(messages.sort()).toEqual(['Akun lokal sudah terdaftar.', 'Pendaftaran berhasil.'])
  const records = await readRecords(page)
  for (const name of ['users', 'settings', 'audit_logs', 'local_credentials'])
    expect(records[name]).toHaveLength(1)
  expect(records.settings?.[0]?.phone).toBe(phone)
  expect(records.settings?.[0]?.name).toBe(
    records.users?.[0]?.username === fields.username ? fields.organizationName : 'Lembaga B',
  )
})

test('gagal menulis di IndexedDB bisa dicoba lagi tanpa menyisakan akun', async ({ page }) => {
  await openForm(page)
  const before = await readRecords(page)
  await fill(page, { ...fields, password: 'Ab#1!2', confirmation: 'Ab#1!2' })
  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.add
    IDBObjectStore.prototype.add = function (value, key) {
      if (this.name === 'audit_logs') {
        IDBObjectStore.prototype.add = original
        throw new DOMException('Simulasi kapasitas', 'QuotaExceededError')
      }
      return original.call(this, value, key)
    }
  })
  await submit(page)
  await expect(page.getByRole('alert')).toBeFocused()
  expect(await readRecords(page)).toEqual(before)
  await submit(page)
  await expect(page.getByText('Pendaftaran berhasil.', { exact: true })).toBeVisible()
})
