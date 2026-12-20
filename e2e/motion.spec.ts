import { expect, test } from '@playwright/test'
import { button, daily } from './activities'

test.use({ viewport: { width: 402, height: 874 } })

test('moves the two page headings in order while the tab bar stays fixed', async ({ page }) => {
  await page.goto('/')
  const nav = page.locator('nav')
  const baseline = (await nav.boundingBox())!
  for (const [label, step] of [
    ['Ustawienia', 1],
    ['Dzisiaj', -1],
  ] as const) {
    const link = page.getByRole('link', { name: label })
    const frames = await link.evaluate(async (el: HTMLElement) => {
      const x = document.querySelector('h1')!.getBoundingClientRect().left
      const samples = []
      el.click()
      const start = performance.now()
      do {
        await new Promise(requestAnimationFrame)
        const headings = [...document.querySelectorAll('h1')]
        const next = headings.find((h) => !h.closest('[inert]'))
        const old = headings.find((h) => h.closest('[inert]'))
        if (next && old) {
          samples.push({
            entering: next.getBoundingClientRect().left - x,
            leaving: old.getBoundingClientRect().left - x,
            nav: document.querySelector('nav')!.getBoundingClientRect().top,
          })
        } else if (samples.length) break
      } while (performance.now() - start < 2000)
      return samples
    })
    expect(frames.some((frame) => frame.entering * step > 0)).toBe(true)
    expect(frames.some((frame) => frame.leaving * step < 0)).toBe(true)
    expect(frames.every((frame) => frame.nav === baseline.y)).toBe(true)
    await expect(link).toHaveAttribute('aria-current', 'page')
    await expect(page.locator('h1')).toHaveCount(1)
  }
})

test('slides from the bottom, keeps one backdrop through form steps and animates out', async ({
  page,
}) => {
  await page.goto('/')
  const add = button(page, 'Dodaj nową aktywność')
  const dialog = page.getByRole('dialog')
  const frames = await add.evaluate(async (button: HTMLElement) => {
    button.click()
    await Promise.resolve()
    const samples = []
    const start = performance.now()
    do {
      const dialog = document.querySelector('dialog[open]')
      if (dialog) {
        const panel = dialog.querySelector('header')!.parentElement!
        const { top, left, bottom } = panel.getBoundingClientRect()
        const opacity = Number(getComputedStyle(dialog.firstElementChild!).opacity)
        samples.push({ top, left, bottom, scroll: dialog.scrollTop, opacity })
      }
      await new Promise(requestAnimationFrame)
    } while (performance.now() - start < 500)
    return samples
  })
  const end = frames.at(-1)!
  expect(frames[0]!.top).toBeCloseTo(874, 0)
  expect(frames[0]!.opacity).toBeLessThan(0.05)
  expect(frames.some((frame) => frame.top > end.top + 2 && frame.top < 873)).toBe(true)
  expect(
    frames.every(
      (frame) => frame.top >= end.top - 1 && frame.scroll === 0 && frame.left === end.left,
    ),
  ).toBe(true)
  expect(end.bottom).toBeCloseTo(874, 0)
  expect(end.opacity).toBe(1)
  await dialog.evaluate((el) => el.setAttribute('data-original', ''))
  await button(page, /Codzienna aktywność/).click()
  const name = dialog.getByLabel('Nazwa', { exact: true })
  await name.fill('Szkic')
  await button(page, 'Wstecz').click()
  await button(page, /Codzienna aktywność/).click()
  await expect(name).toHaveValue('Szkic')
  await dialog.locator('summary').click()
  const description = dialog.getByRole('textbox', { name: 'Opis', exact: true })
  await description.fill('Dłuższy formularz')
  await expect(description).toBeInViewport()
  await expect(button(page, 'Dodaj aktywność')).toBeInViewport()
  await expect(dialog).toHaveAttribute('data-original', '')
  await expect(dialog.locator(':scope > [aria-hidden=true]')).toHaveCSS('opacity', '1')
  const leaving = await dialog.evaluate(async (el) => {
    const panel = el.querySelector('header')!.parentElement!
    const backdrop = el.firstElementChild!
    const start = panel.getBoundingClientRect().top
    el.querySelector<HTMLButtonElement>('[aria-label="Zamknij"]')!.click()
    const samples = []
    while (el.isConnected && samples.length < 90) {
      samples.push({
        offset: panel.getBoundingClientRect().top - start,
        opacity: Number(getComputedStyle(backdrop).opacity),
      })
      await new Promise(requestAnimationFrame)
    }
    return samples
  })
  expect(leaving.some((frame) => frame.offset > 5 && frame.opacity < 1)).toBe(true)
  await expect(page.locator('dialog')).toHaveCount(0)
  await expect(add).toBeFocused()
})

test('interrupted sheet openings release the background at the original scroll offset', async ({
  page,
}) => {
  await page.goto('/settings')
  const main = page.locator('main')
  const storage = button(page, 'Pamięć lokalna')
  await storage.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  const offset = await main.evaluate((el) => el.scrollTop)
  expect(offset).toBeGreaterThan(0)
  for (let i = 0; i < 3; i++) {
    await storage.click()
    await expect(main).toHaveCSS('overflow-y', 'hidden')
    await page.keyboard.press('Escape')
    await expect(page.locator('dialog')).toHaveCount(0)
    await expect(main).toHaveCSS('overflow-y', 'auto')
    expect(await main.evaluate((el) => el.scrollTop)).toBe(offset)
  }
})

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test(
    'keeps completed rows accessible only while expanded with motion set to ' + reducedMotion,
    async ({ page }) => {
      await page.emulateMedia({ reducedMotion })
      await page.goto('/')
      if (reducedMotion === 'reduce') {
        await button(page, 'Dodaj nową aktywność').click()
        const dialog = page.getByRole('dialog')
        expect(await dialog.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0)
        await button(page, 'Zamknij').click()
        await expect(dialog).toHaveCount(0)
      }
      for (const name of ['Czytanie', 'Spacer']) {
        await daily(page, name)
        await page.getByRole('checkbox', { name }).click()
        await expect(page.getByRole('checkbox', { name })).toBeChecked()
      }
      const completed = page.locator('#completed')
      const toggle = page.locator('[aria-controls="completed"]')
      const collapse = await toggle.evaluate(async (button: HTMLElement) => {
        const list = document.getElementById('completed')!
        const full = list.clientHeight
        button.click()
        const frames = []
        do {
          await new Promise(requestAnimationFrame)
          frames.push(list.clientHeight)
        } while (list.clientHeight > 0 && frames.length < 75)
        list.querySelector('button')!.focus()
        return {
          intermediate: frames.some((height) => height < full && height > 0),
          focused: list.contains(document.activeElement),
        }
      })
      expect(collapse.focused).toBe(false)
      expect(collapse.intermediate).toBe(reducedMotion === 'no-preference')
      await expect(completed).toHaveCSS('height', '0px')
      await expect(completed).toHaveCSS('opacity', '0')
      await expect(completed.getByRole('checkbox')).toHaveCount(0)
      await toggle.evaluate(async (button: HTMLElement) => {
        for (let i = 0; i < 5; i++) {
          button.click()
          await new Promise(requestAnimationFrame)
        }
      })
      await expect(toggle).toHaveAttribute('aria-expanded', 'true')
      await expect(completed).toHaveCSS('opacity', '1')
      await expect(completed).toHaveCSS('overflow', 'visible')
      await expect(completed.getByRole('checkbox', { checked: true })).toHaveCount(2)
      await completed.getByRole('checkbox', { name: 'Spacer' }).click()
      await expect(page.getByRole('checkbox', { name: 'Spacer' })).not.toBeChecked()
      await expect(completed.getByRole('checkbox')).toHaveCount(1)
      await expect(page.getByText('50%')).toBeVisible()
    },
  )
}
