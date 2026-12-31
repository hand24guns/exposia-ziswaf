import { expect, test, type Locator, type Page } from '@playwright/test'

const home = 'http://localhost:4173/'
const login = home + 'login'
const offline = 'http://localhost:4174/'
const register = 'http://localhost:4175/register'
const whatsapp = 'https://wa.me/6281998109662'

async function activate(link: Locator) {
  if (test.info().project.use.hasTouch) await link.tap()
  else await link.click()
}

async function fitsWidth(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
}

test.beforeEach(async ({ context }) => {
  // Jangan pernah mengikuti tautan produksi jika konfigurasi lokal keliru.
  await context.route(/^https?:/, (route) => {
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
  await expect(page.locator('.wa-contact')).toHaveCount(0)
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

test('draf WhatsApp tetap lokal sampai pengunjung memilih lanjut', async ({ page, context }) => {
  // Cegat juga tab baru. Uji tidak boleh menghubungi nomor asli.
  const external: string[] = []
  await context.route(/^https:/, (route) => {
    external.push(route.request().url())
    return route.fulfill({ contentType: 'text/html', body: '<title>Simulasi</title>' })
  })
  await page.goto(home)
  const trigger = page.getByRole('button', { name: /lewat WhatsApp/ })
  const panel = page.getByRole('dialog', { name: 'Tim EXPOSIA ZISWAF' })
  const message = panel.getByRole('textbox')
  const next = panel.getByRole('link', { name: 'Lanjut ke WhatsApp' })
  await expect(trigger).toBeInViewport()
  await expect(panel).toBeHidden()
  const storage = () => page.evaluate(() => [{ ...localStorage }, { ...sessionStorage }])
  const before = await storage()
  await activate(trigger)
  await expect(panel).toBeInViewport({ ratio: 1 })
  await expect(next).toHaveAttribute('href', whatsapp)
  await expect(next).toHaveAttribute('rel', /noreferrer/)
  await message.fill('   ')
  await expect(next).toHaveAttribute('href', whatsapp)
  const text = 'Assalamu’alaikum!\nOffline & Online + tablet #1? 🌙'
  await message.fill(text)
  const url = new URL((await next.getAttribute('href'))!)
  expect(url.origin + url.pathname).toBe(whatsapp)
  expect([...url.searchParams]).toEqual([['text', text]])
  expect(await storage()).toEqual(before)
  expect(external).toEqual([])
  await fitsWidth(page)
  const popup = page.waitForEvent('popup')
  await activate(next)
  const tab = await popup
  expect(external).toEqual([url.href])
  await expect(tab).toHaveURL(url.href)
  await expect(page).toHaveURL(home)
})

test('panel bisa ditutup dengan Escape, tombol tutup dan klik di luar', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(home)
  const trigger = page.getByRole('button', { name: /lewat WhatsApp/ })
  const panel = page.getByRole('dialog')
  await trigger.press('Enter')
  await expect(panel).toBeVisible()
  expect(await panel.evaluate((el) => el.getAnimations().length)).toBe(0)
  await page.keyboard.press('Tab')
  await expect(panel.getByRole('textbox')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(panel).toBeHidden()
  await expect(trigger).toBeFocused()
  await activate(trigger)
  await activate(panel.getByRole('button', { name: 'Tutup panel WhatsApp' }))
  await expect(panel).toBeHidden()
  await activate(trigger)
  await activate(page.getByRole('heading', { level: 1 }))
  await expect(panel).toBeHidden()
})

test('browser tanpa popover mendapat tautan langsung ke nomor WhatsApp', async ({ page }) => {
  await page.addInitScript(() => Reflect.deleteProperty(HTMLElement.prototype, 'showPopover'))
  await page.goto(home)
  const link = page.getByRole('link', { name: /Buka WhatsApp/ })
  await expect(link).toHaveAttribute('href', whatsapp)
  await expect(link).toBeInViewport()
  await expect(page.locator('#wa-panel')).toHaveCount(0)
})

test('kontak memberi ruang untuk panduan dan menyesuaikan layar pendek', async ({ page }) => {
  await page.goto(home)
  const trigger = page.locator('.wa-trigger')
  const guide = page.locator('summary').first()
  await expect(trigger).toBeVisible()
  await guide.evaluate((el) => {
    const y = el.getBoundingClientRect().top + window.scrollY - window.innerHeight + 50
    window.scrollTo({ top: y, behavior: 'instant' })
  })
  await expect(guide).toBeInViewport()
  const crossesCorner = await guide.evaluate((el) => {
    const button = document.querySelector('.wa-trigger')!
    return el.getBoundingClientRect().right > button.getBoundingClientRect().left
  })
  await expect(trigger).toBeVisible({ visible: !crossesCorner })
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await activate(trigger)
  await page.setViewportSize({ width: 568, height: 320 })
  await expect(page.getByRole('link', { name: 'Lanjut ke WhatsApp' })).toBeInViewport({ ratio: 1 })
  await fitsWidth(page)
})
