import { expect, test, type Page } from '@playwright/test'
import { root, fields, openForm, fill, submit, readRecords, failNextAudit } from './offlineHelpers'

const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const click = async (p: Page, name: string) => {
  const item = button(p, name)
  if (test.info().project.use.hasTouch) await item.tap()
  else await item.click()
}
const staff = {
  fullName: 'Petugas Contoh',
  username: 'Panitia.02',
  password: 'Uji#456',
  confirmation: 'Uji#456',
}
const dialog = (p: Page) => p.getByRole('dialog', { name: 'Pengaturan' })
const staffReport = (p: Page) =>
  p.getByRole('checkbox', { name: 'Staf/Panitia Amil · Lihat laporan' })
const status = (p: Page) => dialog(p).getByRole('status')

async function signIn(p: Page, account: { username: string; password: string } = fields) {
  await p.locator('#login-username').fill(account.username)
  await p.locator('#login-password').fill(account.password)
  await click(p, 'Masuk')
  await expect(p.getByText('Sesi aktif', { exact: true })).toBeVisible()
}
async function start(p: Page) {
  await openForm(p)
  await fill(p)
  await submit(p)
  await p.context().setOffline(true)
  await signIn(p)
  await click(p, 'Pengaturan')
  await expect(dialog(p)).toBeVisible()
}
async function fit(p: Page) {
  expect(
    await p.evaluate(() =>
      Array.from(
        document.querySelectorAll('html,dialog,.settings-content,fieldset,table,li'),
      ).every((el) => el.scrollWidth <= el.clientWidth + 1),
    ),
  ).toBe(true)
}
async function newAccount(p: Page) {
  await click(p, 'Tambah pengguna')
  for (const [key, value] of Object.entries(staff)) await p.locator('#user-' + key).fill(value)
  await expect(p.getByLabel('Peran', { exact: true })).toHaveValue('Staf/Panitia Amil')
  await click(p, 'Simpan pengguna')
  await expect(status(p)).toContainText('ditambahkan')
}
async function secondTab(p: Page, account: { username: string; password: string } = fields) {
  const tab = await p.context().newPage()
  expect((await tab.goto(root))?.fromServiceWorker()).toBe(true)
  await signIn(tab, account)
  return tab
}

test('tambah pengguna sambil offline, validasi, rollback audit dan akses pribadi setelah buka ulang', async ({
  page,
}) => {
  await start(page)
  const before = await readRecords(page)
  const webStorage = () => page.evaluate(() => [{ ...localStorage }, { ...sessionStorage }])
  const beforeSettings = await webStorage()
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))
  await expect(dialog(page)).not.toContainText(/hapus|reset/i)
  await click(page, 'Edit ' + fields.username)
  await expect(page.getByLabel('Akun aktif')).toBeDisabled()
  await expect(page.locator('#user-role')).toBeDisabled()
  await click(page, 'Batal')
  await click(page, 'Tambah pengguna')
  await click(page, 'Simpan pengguna')
  await expect(page.locator('#user-fullName')).toBeFocused()
  await expect(dialog(page).locator('[aria-invalid="true"]')).toHaveCount(4)
  await fit(page)
  for (const [key, value] of Object.entries({ ...staff, username: ' AMIL01 ' }))
    await page.locator('#user-' + key).fill(value)
  await click(page, 'Simpan pengguna')
  await expect(dialog(page)).toContainText('Username sudah digunakan')
  await page.locator('#user-username').fill(staff.username)
  await failNextAudit(page)
  await click(page, 'Simpan pengguna')
  await expect(page.getByRole('alert')).toContainText('gagal disimpan')
  expect(await readRecords(page)).toEqual(before)
  await click(page, 'Simpan pengguna')
  await expect(status(page)).toContainText('ditambahkan')
  await expect(dialog(page).getByRole('listitem')).toHaveCount(2)
  await fit(page)
  expect(requests).toEqual([])
  expect(await webStorage()).toEqual(beforeSettings)
  const records = await readRecords(page)
  expect(records.users).toHaveLength(2)
  expect(records.local_credentials).toHaveLength(2)
  expect(JSON.stringify(records)).not.toContain(staff.password)
  expect(JSON.stringify(records.audit_logs)).not.toMatch(/password|verifier|salt|Panitia.02/)
  expect((await page.reload())?.fromServiceWorker()).toBe(true)
  await expect(dialog(page)).toHaveCount(0)
  await expect(page.locator('body')).not.toContainText(staff.fullName)
  // Vue Router menyimpan posisi gulir saat muat ulang. Bandingkan dalam satu pemuatan halaman.
  const beforeLogin = await webStorage()
  await signIn(page, staff)
  await expect(button(page, 'Pengaturan')).toHaveCount(0)
  await page.getByText('Izin saya').click()
  await expect(page.getByRole('listitem')).toHaveText(['Catat penerimaan', 'Catat penyaluran'])
  await expect(page.locator('body')).not.toContainText(fields.username)
  await click(page, 'Keluar')
  await expect(page.getByText('Izin saya')).toHaveCount(0)
  expect(await webStorage()).toEqual(beforeLogin)
})

test('izin langsung berlaku di tab lain, perubahan peran dan nonaktif mengakhiri sesi', async ({
  page,
}) => {
  await start(page)
  await newAccount(page)
  const other = await secondTab(page, staff)
  await other.getByText('Izin saya').click()
  await expect(other.getByText('Lihat laporan')).toHaveCount(0)
  await click(page, 'Master izin')
  await expect(dialog(page).getByRole('checkbox')).toHaveCount(10)
  await expect(dialog(page).locator('input:checked')).toHaveCount(7)
  await fit(page)
  await staffReport(page).check()
  await page.getByRole('checkbox', { name: 'Admin · Ekspor data' }).uncheck()
  await click(page, 'Simpan izin')
  await expect(status(page)).toContainText('berlaku')
  await expect(other.getByText('Lihat laporan')).toBeVisible()
  await click(page, 'Pengguna')
  await click(page, 'Edit ' + staff.username)
  await page.locator('#user-role').selectOption('Admin')
  await click(page, 'Simpan pengguna')
  await expect(other.getByRole('alert')).toContainText('Akses akun berubah')
  await signIn(other, staff)
  await expect(other.getByText('Admin', { exact: true })).toBeVisible()
  await other.getByText('Izin saya').click()
  await expect(other.getByText('Batalkan transaksi')).toBeVisible()
  await expect(other.getByText('Ekspor data')).toHaveCount(0)
  await expect(button(other, 'Pengaturan')).toHaveCount(0)
  await click(page, 'Edit ' + staff.username)
  await page.getByLabel('Akun aktif').uncheck()
  await click(page, 'Simpan pengguna')
  await expect(dialog(page).getByText('Nonaktif', { exact: true })).toBeVisible()
  await expect(other.getByRole('alert')).toContainText('Akses akun berubah')
  await other.locator('#login-username').fill(staff.username)
  await other.locator('#login-password').fill(staff.password)
  await click(other, 'Masuk')
  await expect(other.getByRole('alert')).toContainText('Tidak bisa masuk')
  await click(page, 'Edit ' + staff.username)
  await page.getByLabel('Akun aktif').check()
  await click(page, 'Simpan pengguna')
  await expect(status(page)).toContainText('disimpan')
  await signIn(other, staff)
  await other.close()
  await click(page, 'Tutup pengaturan')
  await click(page, 'Keluar')
  await page.reload()
  await signIn(page)
  await click(page, 'Pengaturan')
  await click(page, 'Master izin')
  await expect(staffReport(page)).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Admin · Ekspor data' })).not.toBeChecked()
})

test('dua tab tidak saling menimpa master izin dan tidak membuka pengaturan dari cache navigasi', async ({
  page,
}) => {
  await start(page)
  const tab = await secondTab(page)
  await click(tab, 'Pengaturan')
  await click(tab, 'Master izin')
  await click(page, 'Master izin')
  await staffReport(page).check()
  await click(page, 'Simpan izin')
  await expect(status(page)).toContainText('berlaku')
  await click(tab, 'Simpan izin')
  await expect(tab.getByRole('alert')).toContainText('Data sudah berubah')
  await click(tab, 'Muat data terbaru')
  await expect(staffReport(tab)).toBeChecked()
  await tab.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }))
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
  })
  await expect(tab.getByRole('form', { name: 'Masuk ke akun lokal' })).toBeVisible()
  await expect(dialog(tab)).toHaveCount(0)
  await expect(tab.locator('body')).not.toContainText(fields.fullName)
  expect(
    (await readRecords(page)).audit_logs?.filter((row) => row.action === 'permissions.updated'),
  ).toHaveLength(1)
})

test('validasi identitas organisasi, nama pada sesi, akses keyboard dan lebar 320 piksel', async ({
  page,
}) => {
  await start(page)
  const before = await readRecords(page)
  await page.setViewportSize({ width: 320, height: 620 })
  for (const name of ['Master izin', 'Organisasi']) {
    await click(page, name)
    await fit(page)
  }
  await page.locator('#org-address').fill(' ')
  await page.locator('#org-phone').fill('angka')
  await click(page, 'Simpan identitas')
  await expect(dialog(page).locator('[aria-invalid="true"]')).toHaveCount(2)
  expect(await readRecords(page)).toEqual(before)
  await page.locator('#org-address').fill('Jl. Anggrek')
  await page.locator('#org-phone').fill('0812 345')
  await page.locator('#org-organizationName').fill(' Masjid Melati ')
  await click(page, 'Simpan identitas')
  await expect(status(page)).toContainText('disimpan')
  await expect(page.locator('#org-organizationName')).toHaveValue('Masjid Melati')
  await expect(dialog(page)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(button(page, 'Pengaturan')).toBeFocused()
  await expect(page.getByText('Masjid Melati', { exact: true })).toBeVisible()
  const after = await readRecords(page)
  expect(after.settings).toMatchObject([
    {
      id: before.settings?.[0]?.id,
      created_by: before.users?.[0]?.id,
      name: 'Masjid Melati',
      phone: '0812 345',
      address: 'Jl. Anggrek',
    },
  ])
  expect(after.app_meta).toEqual(before.app_meta)
  expect(after.users).toEqual(before.users)
  await page.reload()
  await signIn(page)
  await expect(page.getByText('Masjid Melati', { exact: true })).toBeVisible()
})

test('menutup pengaturan yang masih terbuka saat Superadmin lain menurunkan peran', async ({
  page,
}) => {
  await start(page)
  await newAccount(page)
  await click(page, 'Edit ' + staff.username)
  await page.locator('#user-fullName').fill('Petugas Pengganti')
  await page.locator('#user-role').selectOption('Superadmin')
  await click(page, 'Simpan pengguna')
  await expect(status(page)).toContainText('disimpan')
  const tab = await secondTab(page, staff)
  await expect(
    tab.getByRole('heading', { name: 'Selamat datang, Petugas Pengganti' }),
  ).toBeVisible()
  await click(tab, 'Pengaturan')
  await click(tab, 'Organisasi')
  await tab.locator('#org-organizationName').fill('Perubahan yang belum disimpan')
  await click(page, 'Edit ' + staff.username)
  await page.locator('#user-role').selectOption('Admin')
  await click(page, 'Simpan pengguna')
  await expect(tab.getByRole('alert')).toContainText('Akses akun berubah')
  await expect(dialog(tab)).toHaveCount(0)
  await expect(tab.locator('body')).not.toContainText(fields.organizationName)
  await signIn(tab, staff)
  await expect(tab.getByText('Izin saya')).toBeVisible()
  await expect(button(tab, 'Pengaturan')).toHaveCount(0)
  await expect(tab.getByText(fields.organizationName, { exact: true })).toBeVisible()
})
