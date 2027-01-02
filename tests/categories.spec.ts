import { expect, test, type Page } from '@playwright/test'
import {
  button,
  click,
  failNextAudit,
  fill,
  newAccount,
  openForm,
  readRecords,
  root,
  signIn,
  staff,
  submit,
} from './offlineHelpers'

const dialog = (page: Page) => page.getByRole('dialog', { name: 'Pengaturan' })
const summary = (page: Page) => page.getByRole('region', { name: 'Ringkasan ZISWAF' })
const toggle = (page: Page, name: string) => page.getByRole('switch', { name, exact: true })
const save = async (page: Page) => {
  await click(page, 'Simpan kategori')
  await expect(dialog(page).getByRole('status')).toHaveText('Status kategori disimpan.')
}
const names = ['Zakat fitrah', 'Zakat mal', 'Infak', 'Sedekah', 'Wakaf', 'Fidyah']

async function start(page: Page) {
  await openForm(page)
  await page.context().setOffline(true)
  await fill(page)
  await submit(page)
  await signIn(page)
  await click(page, 'Pengaturan')
}

test('enam kategori bawaan, audit atomik dan aktivasi kembali setelah muat ulang tanpa jaringan', async ({
  page,
}) => {
  await start(page)
  const before = await readRecords(page)
  expect(before.categories).toEqual([])
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))
  await click(page, 'Kategori')
  const panel = dialog(page)
  await expect(panel.getByRole('heading', { name: 'Kategori ZISWAF' })).toBeFocused()
  await expect(panel.getByRole('switch')).toHaveCount(6)
  await expect(panel).toContainText('6 dari 6 aktif')
  await expect(button(page, 'Simpan kategori')).toBeDisabled()
  for (const name of names) await expect(toggle(page, name)).toBeChecked()
  await expect(toggle(page, 'Zakat fitrah')).toHaveAccessibleDescription('Beras atau uang')
  await expect(toggle(page, 'Fidyah')).toHaveAccessibleDescription('Uang atau paket makanan')
  await expect(toggle(page, 'Wakaf')).toHaveAccessibleDescription('Barang')
  await page.keyboard.press('Tab')
  await expect(toggle(page, 'Zakat fitrah')).toBeFocused()
  await page.keyboard.press('Space')
  await toggle(page, 'Fidyah').uncheck()
  await expect(panel).toContainText('4 dari 6 aktif')
  expect(await readRecords(page)).toEqual(before)
  await failNextAudit(page)
  await click(page, 'Simpan kategori')
  await expect(panel.getByRole('alert')).toContainText('gagal disimpan')
  expect(await readRecords(page)).toEqual(before)
  await save(page)
  const after = await readRecords(page)
  const logs = after.audit_logs!.filter((row) => row.action === 'categories.updated')
  expect(logs).toHaveLength(1)
  expect(after.categories).toHaveLength(6)
  expect(after.categories!.every((row) => row.revision === logs[0]!.id)).toBe(true)
  const inactive = after.categories!.filter((row) => row.is_active === false)
  expect(inactive).toHaveLength(2)
  expect(logs[0]!.changes).toEqual(
    expect.arrayContaining(
      inactive.map((row) => ({
        target_id: row.id,
        before: { is_active: true },
        after: { is_active: false },
      })),
    ),
  )
  expect({ ...after, categories: before.categories, audit_logs: before.audit_logs }).toEqual(before)
  await click(page, 'Tutup pengaturan')
  await expect(summary(page)).not.toContainText(/Zakat fitrah|Fidyah/)
  await expect(summary(page)).toContainText('Infak')
  expect(requests).toEqual([])
  expect((await page.reload())?.fromServiceWorker()).toBe(true)
  await signIn(page)
  await click(page, 'Pengaturan')
  await click(page, 'Kategori')
  await expect(toggle(page, 'Fidyah')).not.toBeChecked()
  await toggle(page, 'Fidyah').check()
  await save(page)
  await click(page, 'Tutup pengaturan')
  await expect(summary(page)).toContainText('Fidyah')
  await expect(summary(page)).not.toContainText('Zakat fitrah')
  const restored = await readRecords(page)
  expect(restored.categories!.map((row) => row.id)).toEqual(after.categories!.map((row) => row.id))
  expect(restored.audit_logs).toEqual(expect.arrayContaining(after.audit_logs!))
})

test('dashboard Staf mengikuti kategori aktif di tab lain, termasuk saat semua dinonaktifkan', async ({
  page,
  context,
}) => {
  await start(page)
  await newAccount(page)
  const other = await context.newPage()
  await other.goto(root)
  await signIn(other, staff)
  await expect(button(other, 'Pengaturan')).toHaveCount(0)
  for (const name of names) await expect(summary(other)).toContainText(name)
  await click(page, 'Kategori')
  for (const name of names) await toggle(page, name).uncheck()
  await expect(dialog(page).getByRole('alert')).toContainText('tidak ada kategori')
  await expect(summary(other)).toContainText('Sedekah')
  await save(page)
  await expect(summary(other)).toContainText('Belum ada kategori aktif.')
  for (const name of names) await expect(summary(other)).not.toContainText(name)
  await toggle(page, 'Sedekah').check()
  await expect(dialog(page).getByRole('status')).toHaveCount(0)
  await save(page)
  await expect(summary(other)).toContainText('Sedekah')
  await expect(summary(other)).not.toContainText('Fidyah')
  await click(page, 'Master izin')
  for (const action of ['Catat penerimaan', 'Catat penyaluran'])
    await page.getByRole('checkbox', { name: 'Staf/Panitia Amil · ' + action }).uncheck()
  await click(page, 'Simpan izin')
  await expect(summary(other)).toContainText('belum memiliki izin')
  await expect(summary(other)).not.toContainText(/Kategori aktif|Sedekah/)
})

test('Superadmin harus memuat revisi terbaru setelah benturan dan dapat mengedit pada lebar 320 piksel', async ({
  page,
  context,
}) => {
  await start(page)
  await click(page, 'Kategori')
  const other = await context.newPage()
  await other.goto(root)
  await signIn(other)
  await click(other, 'Pengaturan')
  await click(other, 'Kategori')
  await toggle(other, 'Infak').uncheck()
  await toggle(page, 'Fidyah').uncheck()
  await save(page)
  await click(other, 'Simpan kategori')
  await expect(other.getByRole('alert')).toContainText('Data sudah berubah')
  await click(other, 'Muat data terbaru')
  await expect(toggle(other, 'Infak')).toBeChecked()
  await expect(toggle(other, 'Fidyah')).not.toBeChecked()
  await other.setViewportSize({ width: 320, height: 620 })
  expect(
    await other.evaluate(() =>
      Array.from(
        document.querySelectorAll('html, dialog, nav, nav button, .category-row, .state'),
      ).every((el) => el.scrollWidth <= el.clientWidth + 1),
    ),
  ).toBe(true)
  await toggle(other, 'Infak').uncheck()
  await save(other)
  await click(other, 'Tutup pengaturan')
  await expect(summary(other)).not.toContainText(/Infak|Fidyah/)
  expect(
    (await readRecords(page)).audit_logs!.filter((row) => row.action === 'categories.updated'),
  ).toHaveLength(2)
})

test('data kategori yang tidak lengkap memberi peringatan tanpa menghalangi pengaturan lain', async ({
  page,
}) => {
  await start(page)
  await click(page, 'Kategori')
  await toggle(page, 'Infak').uncheck()
  await save(page)
  // Simulasi kerusakan penyimpanan pada profil uji terisolasi.
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open('exposia-ziswaf-offline')
        request.onerror = () => reject(request.error)
        request.onsuccess = () => {
          const db = request.result
          const tx = db.transaction('categories', 'readwrite')
          const store = tx.objectStore('categories')
          const cursor = store.openCursor()
          cursor.onsuccess = () => cursor.result?.delete()
          tx.oncomplete = () => resolve()
          tx.onabort = () => reject(tx.error)
          db.close()
        }
      }),
  )
  const corrupted = (await readRecords(page)).categories
  expect(corrupted).toHaveLength(5)
  await page.reload()
  await signIn(page)
  await expect(summary(page)).toContainText('Data kategori tidak bisa dibaca')
  await expect(summary(page)).not.toContainText(/Zakat fitrah|Infak/)
  await click(page, 'Pengaturan')
  await click(page, 'Kategori')
  await expect(dialog(page).getByRole('alert')).toContainText('tidak lengkap')
  await expect(dialog(page).getByRole('switch')).toHaveCount(0)
  await click(page, 'Organisasi')
  await expect(page.getByRole('heading', { name: 'Identitas organisasi' })).toBeVisible()
  expect((await readRecords(page)).categories).toEqual(corrupted)
})
