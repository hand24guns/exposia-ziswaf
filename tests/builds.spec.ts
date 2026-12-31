import { expect, test } from '@playwright/test'

const targets = [
  { port: 4173, title: 'Kelola ZISWAF lebih tertata.' },
  { port: 4174, title: 'Edisi Offline' },
  { port: 4175, title: 'Edisi Online' },
]

for (const { port, title } of targets) {
  test(`${title} tampil mandiri di port ${port}`, async ({ page }) => {
    const origin = `http://localhost:${port}`
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('response', (response) => {
      if (response.status() >= 400) errors.push(response.url())
    })
    await page.route('**/*', async (route) => {
      if (new URL(route.request().url()).origin === origin) return route.continue()
      errors.push(route.request().url())
      await route.abort()
    })
    await page.goto(origin)
    if (port === 4173) {
      await expect(page).toHaveTitle('EXPOSIA ZISWAF · Pencatatan untuk panitia amil')
    } else {
      await expect(page).toHaveTitle(`${title} · EXPOSIA ZISWAF`)
      await expect(page.getByText(origin, { exact: true })).toBeVisible()
    }
    const heading = page.getByRole('heading', { name: title, level: 1 })
    await expect(heading).toBeInViewport()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('link', { name: 'Langsung ke konten' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('main')).toBeFocused()
    await page.reload()
    await expect(heading).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    expect(errors).toEqual([])
  })
}
