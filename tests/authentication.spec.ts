import { expect, test, type Page } from '@playwright/test'
import { root, fields, openForm, fill, submit, readRecords, failNextAudit } from './offlineHelpers'

const login = (page: Page) => page.getByRole('form', { name: 'Masuk ke akun lokal' })
const userField = (page: Page) => page.getByLabel('Username', { exact: true })
const passwordField = (page: Page) => page.getByLabel('Kata sandi', { exact: true })
const enter = (page: Page) => page.getByRole('button', { name: 'Masuk', exact: true })
const exit = (page: Page) => page.getByRole('button', { name: 'Keluar', exact: true })
const webStorage = (page: Page) => page.evaluate(() => [{ ...localStorage }, { ...sessionStorage }])

async function register(page: Page) {
  await openForm(page)
  await fill(page)
  await submit(page)
  await expect(login(page)).toBeVisible()
  await expect(page).toHaveURL(root)
  await expect(exit(page)).toHaveCount(0)
}

async function signIn(page: Page) {
  await userField(page).fill('  AMIL01  ')
  await passwordField(page).fill(fields.password)
  if (test.info().project.use.hasTouch) await enter(page).tap()
  else await passwordField(page).press('Enter')
  await expect(page.getByText('Sesi aktif')).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'Selamat datang, ' + fields.fullName }),
  ).toBeFocused()
  await expect(page.getByText(fields.organizationName, { exact: true })).toBeVisible()
  await expect(page.getByText('Superadmin', { exact: true })).toBeVisible()
  await expect(login(page)).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
}

async function expectLocked(page: Page) {
  await expect(login(page)).toBeVisible()
  await expect(userField(page)).toHaveValue('')
  await expect(passwordField(page)).toHaveValue('')
  await expect(passwordField(page)).toHaveAttribute('type', 'password')
  await expect(exit(page)).toHaveCount(0)
  for (const text of [fields.fullName, fields.username, fields.organizationName, 'Superadmin']) {
    await expect(page.locator('body')).not.toContainText(text)
  }
}

test('registrasi, validasi, login dan keluar tanpa jaringan atau data sesi tersimpan', async ({
  page,
  context,
}) => {
  await register(page)
  await context.setOffline(true)
  const before = await readRecords(page)
  const storage = await webStorage(page)
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))
  await enter(page).click()
  await expect(userField(page)).toBeFocused()
  await expect(login(page).locator('[aria-invalid="true"]')).toHaveCount(2)
  await userField(page).fill('akun-tidak-dikenal')
  await page.keyboard.press('Tab')
  await expect(passwordField(page)).toBeFocused()
  await passwordField(page).fill(fields.password)
  await page.getByRole('button', { name: 'Tampilkan kata sandi' }).click()
  await expect(passwordField(page)).toHaveAttribute('type', 'text')
  await enter(page).click()
  const error = page.getByRole('alert')
  await expect(error).toContainText('Periksa username dan kata sandi')
  const message = await error.innerText()
  await expect(passwordField(page)).toHaveValue('')
  await expect(passwordField(page)).toHaveAttribute('type', 'password')
  await expect(passwordField(page)).toBeFocused()
  await userField(page).fill(fields.username)
  await passwordField(page).fill(fields.password + ' ')
  await enter(page).click()
  await expect(error).toHaveText(message)
  await expect(exit(page)).toHaveCount(0)
  await signIn(page)
  expect(await webStorage(page)).toEqual(storage)
  await exit(page).click()
  await expect(page.getByText('Anda sudah keluar.', { exact: true })).toBeVisible()
  await expectLocked(page)
  expect(await webStorage(page)).toEqual(storage)
  const records = await readRecords(page)
  expect({ ...records, audit_logs: before.audit_logs }).toEqual(before)
  expect(records.audit_logs?.map((row) => row.action).sort()).toEqual([
    'installation.registered',
    'session.login',
    'session.login_failed',
    'session.login_failed',
    'session.logout',
  ])
  expect(JSON.stringify(records)).not.toContain(fields.password)
  expect(JSON.stringify(records.audit_logs)).not.toMatch(
    /username|password|verifier|salt|akun-tidak-dikenal/i,
  )
  expect(requests).toEqual([])
})

test('tidak kedaluwarsa saat tidak aktif dan tidak diwariskan ke tab lain, muat ulang atau buka ulang', async ({
  page,
  context,
}) => {
  await register(page)
  await context.setOffline(true)
  await signIn(page)
  await page.clock.install()
  await page.clock.fastForward(2 * 60 * 60 * 1000)
  const second = await context.newPage()
  expect((await second.goto(root))?.fromServiceWorker()).toBe(true)
  await expectLocked(second)
  await second.close()
  await page.bringToFront()
  await expect(exit(page)).toBeVisible()
  expect((await page.reload())?.fromServiceWorker()).toBe(true)
  await expectLocked(page)
  await signIn(page)
  await page.close()
  const opened = await context.newPage()
  expect((await opened.goto(root + 'daftar'))?.fromServiceWorker()).toBe(true)
  await expect(opened).toHaveURL(root)
  await expectLocked(opened)
  await signIn(opened)
  // Saat browser mengembalikan halaman dari cache navigasi, objek JS lama bisa hidup lagi.
  await opened.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }))
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
  })
  await expectLocked(opened)
})

test('audit gagal memblokir login tetapi tidak mencegah keluar', async ({ page }) => {
  await register(page)
  await failNextAudit(page)
  await userField(page).fill(fields.username)
  await passwordField(page).fill(fields.password)
  await enter(page).click()
  await expect(page.getByRole('alert')).toContainText('Gagal memeriksa akun')
  await expect(exit(page)).toHaveCount(0)
  expect((await readRecords(page)).audit_logs).toHaveLength(1)
  await signIn(page)
  await failNextAudit(page)
  await exit(page).click()
  await expect(page.getByRole('alert')).toContainText('Anda sudah keluar')
  await expectLocked(page)
  expect((await readRecords(page)).audit_logs).toHaveLength(2)
})

test('mencegah pengiriman ganda dan mengabaikan login yang tertunda saat halaman ditutup', async ({
  page,
}) => {
  await register(page)
  await userField(page).fill(fields.username)
  await passwordField(page).fill(fields.password)
  await page.evaluate(() => {
    const form = document.querySelector('form')!
    form.requestSubmit()
    form.requestSubmit()
  })
  await expect(exit(page)).toBeVisible()
  expect((await readRecords(page)).audit_logs).toHaveLength(2)
  await exit(page).click()
  await expectLocked(page)
  await userField(page).fill(fields.username)
  await passwordField(page).fill(fields.password)
  await page.evaluate(() => {
    document.querySelector('form')!.requestSubmit()
    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }))
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
  })
  await expectLocked(page)
  await signIn(page)
  const entries = (await readRecords(page)).audit_logs
  expect(entries?.filter((row) => row.action === 'session.login')).toHaveLength(2)
})
