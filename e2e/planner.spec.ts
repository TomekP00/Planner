import { expect, test } from '@playwright/test'
import { daily } from './activities'

test('retries a failed database open in place and retains stored activities', async ({ page }) => {
  await page.goto('/')
  await daily(page, 'Gimnastyka')
  await page.addInitScript(() => {
    const open = IDBFactory.prototype.open
    IDBFactory.prototype.open = function (...args) {
      if (args[0] === 'DailyTestDB') {
        IDBFactory.prototype.open = open
        throw new DOMException('Unavailable', 'SecurityError')
      }
      return open.apply(this, args)
    }
  })
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('Nie udało się odczytać planu.')
  await page.getByRole('button', { name: 'Spróbuj ponownie' }).click()
  await expect(page.getByRole('checkbox', { name: 'Gimnastyka' })).toBeVisible()
})

test('switches appearance in place and preserves it across history and reload', async ({
  page,
}) => {
  await page.goto('/')
  const root = page.locator('html')
  await expect(root).toHaveAttribute('data-theme', 'light')
  await page.getByRole('link', { name: 'Ustawienia' }).click()
  const toggle = page.getByRole('switch', { name: 'Tryb ciemny' })
  await toggle.check()
  await expect(root).toHaveAttribute('data-theme', 'dark')
  await expect(page).toHaveURL('/settings')
  await page.goBack()
  await expect(page.getByRole('heading', { name: 'Mój dzień.' })).toBeVisible()
  await expect(root).toHaveAttribute('data-theme', 'dark')
  await page.goForward()
  await expect(toggle).toBeChecked()
  await page.reload()
  await expect(toggle).toBeChecked()
  await toggle.uncheck()
  await expect(root).toHaveAttribute('data-theme', 'light')
})

test('manages focus, Escape, backdrop and scroll locking in the add sheet', async ({ page }) => {
  await page.goto('/')
  const add = page.getByRole('button', { name: 'Dodaj nową aktywność' })
  const sheet = page.getByRole('dialog', { name: 'Dodaj nową aktywność' })
  const close = sheet.getByRole('button', { name: 'Zamknij' })
  const main = page.locator('main')
  await add.focus()
  await page.keyboard.press('Enter')
  await expect(close).toBeFocused()
  await expect(sheet.getByRole('button')).toHaveCount(5)
  await expect(main).toHaveCSS('overflow-y', 'hidden')
  await expect(page.locator('body')).toHaveCSS('overflow-y', 'hidden')
  await page.keyboard.press('Escape')
  await expect(sheet).toHaveCount(0)
  await expect(add).toBeFocused()
  await expect(main).toHaveCSS('overflow-y', 'auto')
  await add.click()
  await close.click()
  await expect(sheet).toHaveCount(0)
  await add.click()
  await sheet.click({ position: { x: 4, y: 4 } })
  await expect(sheet).toHaveCount(0)
  await add.click()
  await sheet.getByRole('button', { name: /Postanowienie/ }).click()
  await expect(page.getByLabel('Data rozpoczęcia')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(add).toBeFocused()
})

test('fits a short viewport with reduced motion and scrollable options', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 390 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const add = page.getByRole('button', { name: 'Dodaj nową aktywność' })
  await expect(add).toHaveCSS('transition-duration', '0s')
  await add.click()
  const sheet = page.getByRole('dialog')
  await expect(sheet).toHaveCSS('opacity', '1')
  await sheet.getByRole('button', { name: /Postanowienie/ }).click()
  await sheet.getByLabel('Nazwa').fill('Nowy cel')
  await sheet.locator('summary').click()
  await sheet.getByLabel('Opis', { exact: true }).fill('Przykładowy opis')
  await sheet.getByRole('button', { name: 'Książka' }).click()
  await expect(sheet.getByRole('button', { name: 'Dodaj aktywność' })).toBeInViewport()
  await sheet.getByRole('button', { name: 'Dodaj aktywność' }).click()
  await expect(page.getByRole('heading', { name: 'Nowy cel' })).toBeVisible()
  await expect(add).toBeFocused()
})
