import { expect, test } from '@playwright/test'

const viewports = [
  { width: 320, height: 568 },
  { width: 375, height: 812 },
  { width: 402, height: 874 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
]

test('keeps content and controls reachable at each target width in both themes', async ({
  page,
}) => {
  await page.goto('/')

  for (const theme of ['light', 'dark']) {
    if (theme === 'dark') {
      await page.getByRole('link', { name: 'Ustawienia' }).click()
      await page.getByRole('switch').check()
      await page.getByRole('link', { name: 'Dzisiaj' }).click()
    }

    await expect(page.getByRole('heading', { name: 'Mój dzień.' })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
    for (const viewport of viewports) {
      await page.setViewportSize(viewport)
      await test.step(`${theme}, ${viewport.width}px`, async () => {
        const issues = await page.evaluate(() => {
          const errors: string[] = []
          const main = document.querySelector('main')!
          const nav = document.querySelector('nav')!
          const fab = document.querySelector('[data-floating-action]')!
          const navTop = nav.getBoundingClientRect().top
          if (
            main.scrollWidth > main.clientWidth ||
            document.documentElement.scrollWidth > innerWidth
          ) {
            errors.push('horizontal overflow')
          }
          if (
            fab.getBoundingClientRect().bottom > navTop ||
            main.getBoundingClientRect().bottom > navTop
          ) {
            errors.push('navigation overlaps the add button or scroll area')
          }
          for (const el of document.querySelectorAll('button, a, input')) {
            el.scrollIntoView({ block: 'center' })
            const box = el.getBoundingClientRect()
            const label = el.getAttribute('aria-label') ?? el.textContent
            if (box.width < 44 || box.height < 44) errors.push(`small target: ${label}`)
            const center = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
            if (!el.contains(center)) errors.push(`unreachable: ${label}`)
          }
          main.scrollTop = main.scrollHeight
          if (
            document.getElementById('completed')!.getBoundingClientRect().bottom >
            main.getBoundingClientRect().bottom
          ) {
            errors.push('last task is clipped')
          }
          if (nav.getBoundingClientRect().top !== navTop) errors.push('navigation moved')
          return errors
        })
        expect(issues).toEqual([])
      })
    }
  }
})
