import { expect, test, type Page } from '@playwright/test'

export const root = 'http://localhost:4174/'
export const formUrl = root + 'daftar'
export const fields = {
  organizationName: 'Masjid Uji Offline',
  address: 'Jalan Contoh 12',
  fullName: 'Panitia Contoh',
  username: 'Amil01',
  password: 'Aa1234',
  confirmation: 'Aa1234',
}

export async function openForm(page: Page) {
  await page.goto(root)
  await expect(page.getByRole('status')).toHaveText('Siap digunakan tanpa internet')
  const start = page.getByRole('link', { name: 'Daftar', exact: true })
  if (test.info().project.use.hasTouch) await start.tap()
  else await start.click()
  await expect(page).toHaveURL(formUrl)
  await expect(page.getByRole('heading', { name: 'Registrasi Offline' })).toBeFocused()
}

export async function fill(page: Page, values: Record<string, string> = fields) {
  for (const [key, value] of Object.entries(values)) await page.locator('#' + key).fill(value)
}

export function submit(page: Page) {
  return page.getByRole('button', { name: 'Daftar sekarang' }).click()
}

export async function readRecords(page: Page) {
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

export async function failNextAudit(page: Page) {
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
}

export const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
export const click = async (p: Page, name: string) => {
  const item = button(p, name)
  if (test.info().project.use.hasTouch) await item.tap()
  else await item.click()
}
export const staff = {
  fullName: 'Petugas Contoh',
  username: 'Panitia.02',
  password: 'Uji#456',
  confirmation: 'Uji#456',
}

export async function signIn(p: Page, account: { username: string; password: string } = fields) {
  await p.locator('#login-username').fill(account.username)
  await p.locator('#login-password').fill(account.password)
  await click(p, 'Masuk')
  await expect(p.getByText('Sesi aktif', { exact: true })).toBeVisible()
}

export async function newAccount(p: Page) {
  await click(p, 'Tambah pengguna')
  for (const [key, value] of Object.entries(staff)) await p.locator('#user-' + key).fill(value)
  await expect(p.getByLabel('Peran', { exact: true })).toHaveValue('Staf/Panitia Amil')
  await click(p, 'Simpan pengguna')
  await expect(p.getByRole('dialog', { name: 'Pengaturan' }).getByRole('status')).toContainText(
    'ditambahkan',
  )
}
