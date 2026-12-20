import { expect, test } from '@playwright/test'

const screens = [
  ['/', 'Dzisiaj', 'Mój dzień'],
  ['/calendar', 'Kalendarz', 'Kalendarz'],
  ['/statistics', 'Statystyki', 'Statystyki'],
  ['/settings', 'Ustawienia', 'Ustawienia'],
] as const

test('supports deep links and bottom navigation', async ({ page }) => {
  await page.goto('/settings/')
  await expect(page.locator('nav [aria-current="page"]')).toHaveText('Ustawienia')
  await expect(page).toHaveTitle('Daily.')
  await expect(page.getByText('Daily.', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Ustawienia' })).toBeVisible()
  const navigation = page.getByRole('navigation', { name: 'Nawigacja główna' })

  for (const [path, name, heading = name] of screens) {
    const link = navigation.getByRole('link', { name })
    await link.click()
    await expect(page).toHaveURL(path)
    await expect(link).toHaveAttribute('aria-current', 'page')
    await expect(page.getByRole('heading', { name: heading, level: 1, exact: true })).toBeVisible()
  }
})

test('loads every screen offline after a single online visit', async ({ page, context }) => {
  await page.goto('/')
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller))
  await context.setOffline(true)

  for (const [path, name, heading = name] of screens) {
    await page.goto(path)
    await expect(page.getByRole('heading', { name: heading, level: 1, exact: true })).toBeVisible()
  }
})
