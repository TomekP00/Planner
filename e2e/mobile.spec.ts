import { test, expect } from '@playwright/test'
import { begin, button, save } from './activities'

test('keeps content clear of safe areas in portrait and landscape with standalone presentation', async ({
  page,
}) => {
  await page.setViewportSize({ width: 402, height: 681 })
  await page.addInitScript(() => {
    const match = window.matchMedia.bind(window)
    window.matchMedia = (query) => match(query === '(display-mode: standalone)' ? 'all' : query)
  })
  await page.goto('/settings')
  await expect(button(page, /^Moje aktywności \d+$/)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Instalacja' })).toHaveCount(0)
  await page.getByRole('link', { name: 'Dzisiaj' }).click()
  await expect(button(page, 'Dodaj nową aktywność')).toBeVisible()
  for (const [width, height, top, side, bottom] of [
    [402, 874, 52, 0, 33],
    [874, 402, 0, 52, 20],
    [740, 360, 0, 36, 16],
  ] as const) {
    await page.setViewportSize({ width, height })
    const clear = await page.evaluate(
      ({ top, side, bottom }) => {
        const root = document.documentElement
        for (const [key, value] of Object.entries({ top, left: side, right: side, bottom }))
          root.style.setProperty('--safe-' + key, value + 'px')
        const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect()
        const fab = box('[data-floating-action]')
        return (
          box('main').top >= top &&
          box('h1').left >= side &&
          fab.bottom <= box('nav').top &&
          fab.right <= innerWidth - side &&
          box('nav a').bottom <= innerHeight - bottom &&
          root.scrollWidth <= innerWidth
        )
      },
      { top, side, bottom },
    )
    expect(clear).toBe(true)
    const sheet = await begin(page, 'daily', 'Przypomnienie')
    await expect(sheet).toBeVisible()
    await expect(sheet.getByLabel('Nazwa', { exact: true })).toHaveCSS('font-size', '16px')
    const submit = sheet.getByRole('button', { name: 'Dodaj aktywność' })
    await expect(submit).toBeInViewport()
    await expect
      .poll(async () => {
        const box = (await submit.boundingBox())!
        return box.y + box.height
      })
      .toBeLessThanOrEqual(height - bottom)
    await button(page, 'Zamknij').click()
    await expect(sheet).toHaveCount(0)
  }
})

test('preserves the form and focus across a reduced visual viewport and dismissal', async ({
  page,
}) => {
  await page.setViewportSize({ width: 402, height: 874 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const sheet = await begin(page, 'daily', 'Notatka')
  await sheet.locator('summary').click()
  const description = sheet.getByRole('textbox', { name: 'Opis', exact: true })
  await description.fill('Długi opis')
  await page.evaluate(() => {
    const viewport = window.visualViewport!
    Object.defineProperty(viewport, 'offsetTop', { value: 42, configurable: true })
    Object.defineProperty(viewport, 'height', { value: 364, configurable: true })
    viewport.dispatchEvent(new Event('resize'))
  })
  await expect(description).toBeFocused()
  await expect(sheet).toHaveCSS('height', '364px')
  const field = (await description.boundingBox())!
  const submit = (await button(page, 'Dodaj aktywność').boundingBox())!
  await expect(sheet).toHaveCSS('top', '42px')
  expect(field.y).toBeGreaterThan(42)
  expect(field.y + field.height).toBeLessThanOrEqual(submit.y)
  expect(submit.y + submit.height).toBeLessThanOrEqual(42 + 364)
  await page.evaluate(() => {
    const viewport = window.visualViewport!
    Reflect.deleteProperty(viewport, 'offsetTop')
    Reflect.deleteProperty(viewport, 'height')
    viewport.dispatchEvent(new Event('resize'))
  })
  await expect(sheet).toHaveCSS('height', '874px')
  await expect(sheet).toHaveCSS('top', '0px')
  await expect(description).toHaveValue('Długi opis')
  await save(page)
  await expect(page.getByText('Długi opis')).toBeVisible()
})
