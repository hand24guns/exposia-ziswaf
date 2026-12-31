import { expect, test, type Locator, type Page } from '@playwright/test'

const home = 'http://localhost:4173/'
const login = home + 'login'
const offline = 'http://localhost:4174/'
const register = 'http://localhost:4175/register'

async function activate(link: Locator) {
  if (test.info().project.use.hasTouch) await link.tap()
  else await link.click()
}

async function fitsWidth(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
}

test.beforeEach(async ({ page }) => {
  // Jangan pernah mengikuti tautan produksi jika konfigurasi lokal keliru.
  await page.route(/^https?:/, (route) => {
    const origin = new URL(route.request().url()).origin
    return [home, offline, register].some((url) => new URL(url).origin === origin)
      ? route.continue()
      : route.abort()
  })
})

test('tombol Offline membuka aplikasi di origin tersendiri', async ({ page }) => {
  await page.goto(home)
  const button = page.getByRole('link', { name: 'Gunakan Offline' })
  await expect(button).toHaveAttribute('href', offline)
  await expect(button).toBeInViewport()
  await activate(button)
  await expect(page).toHaveURL(offline)
  await expect(page.getByRole('heading', { name: 'Edisi Offline' })).toBeVisible()
})

test('Online menuju login dan hanya Daftar yang menuju registrasi', async ({ page }) => {
  await page.goto(home)
  await expect(page.getByRole('link', { name: 'Daftar' })).toHaveCount(0)
  const online = page.getByRole('link', { name: 'Gunakan Online' })
  await expect(online).toBeInViewport()
  await activate(online)
  await expect(page).toHaveURL(login)
  const form = page.getByRole('form')
  const link = form.getByRole('link', { name: 'Daftar' })
  await expect(link).toHaveAttribute('href', register)
  await page.reload()
  await expect(page).toHaveTitle('Masuk · EXPOSIA ZISWAF')
  await expect(link).toBeVisible()
  await fitsWidth(page)
  await activate(link)
  await expect(page).toHaveURL(register)
  await expect(page.getByRole('heading', { name: 'Pendaftaran organisasi' })).toBeVisible()
  await expect(page.getByRole('form')).toHaveCount(0)
  await fitsWidth(page)
})

test('akses langsung ke login, validasi dan pratinjau tanpa pengiriman data', async ({ page }) => {
  await page.goto(login)
  const account = page.getByLabel('ID pengguna', { exact: true })
  const password = page.getByLabel('Kata sandi', { exact: true })
  const submit = page.getByRole('button', { name: 'Masuk' })
  await expect(account).toBeVisible()
  await expect(password).toHaveAttribute('type', 'password')
  // Vue Router menyimpan posisi gulir. Bandingkan isi persis sebelum dan setelah input.
  const storage = () =>
    page.evaluate(() => ({
      local: { ...localStorage },
      session: { ...sessionStorage },
    }))
  const before = await storage()
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.method()))
  await account.fill('   ')
  await submit.click()
  await expect(account).toBeFocused()
  await expect(account).toHaveAccessibleDescription('Isi ID pengguna.')
  await expect(password).toHaveAccessibleDescription('Isi kata sandi.')
  await fitsWidth(page)
  await account.fill('contoh')
  await account.press('Tab')
  await expect(password).toBeFocused()
  await password.fill('contoh')
  await page.getByRole('button', { name: 'Tampilkan kata sandi' }).click()
  await expect(password).toHaveAttribute('type', 'text')
  await password.press('Enter')
  await expect(page.getByRole('status')).toContainText('Login belum aktif')
  await expect(password).toHaveValue('')
  await expect(password).toHaveAttribute('type', 'password')
  await expect(page).toHaveURL(login)
  expect(requests).toEqual([])
  expect(await storage()).toEqual(before)
  await page.getByRole('link', { name: 'Beranda', exact: true }).click()
  await expect(page).toHaveURL(home)
  await activate(page.getByRole('link', { name: 'Masuk', exact: true }))
  await expect(page).toHaveURL(login)
  await expect(account).toHaveValue('')
})

test('navigasi bagian dan panduan dapat digunakan dengan keyboard dan sentuhan', async ({
  page,
}) => {
  await page.goto(home)
  const nav = page.getByRole('navigation')
  const menu = page.getByRole('button', { name: 'Buka menu' })
  if (await menu.isVisible()) {
    await activate(menu)
    await page.keyboard.press('Escape')
    await expect(menu).toBeFocused()
    await expect(nav).toBeHidden()
  }
  for (const [name, id] of [
    ['Fitur', 'fitur'],
    ['Pilihan edisi', 'edisi'],
    ['Panduan instalasi', 'panduan'],
  ] as const) {
    if (await menu.isVisible()) await activate(menu)
    await activate(nav.getByRole('link', { name }))
    await expect(page).toHaveURL(home + '#' + id)
    await expect(page.locator('#' + id)).toBeInViewport()
    await fitsWidth(page)
  }
  for (const device of ['Komputer', 'Android', 'iPhone dan iPad']) {
    const guide = page.locator('details').filter({ hasText: device })
    await activate(guide.locator('summary'))
    await expect(guide.getByRole('list')).toBeVisible()
    await fitsWidth(page)
  }
  await page.getByRole('link', { name: 'Kembali ke atas' }).click()
  await expect(page.getByRole('link', { name: 'Gunakan Offline' })).toBeInViewport()
})
