import { expect, test, type Locator, type Page } from '@playwright/test'
import { button, daily } from './activities'

test.use({ viewport: { width: 402, height: 874 }, hasTouch: true, isMobile: true })

// WebKit has no Playwright touch-move API. Supply the same touch lists and
// timestamps on both engines, then exercise native panning separately in Chromium.
function swipe(
  target: Locator,
  dx: number,
  { x = 200, dy = 0, duration = 300, cancel = false, scrollFirst = false, pinch = false } = {},
) {
  return target.evaluate(
    (element, { x, dx, dy, duration, cancel, scrollFirst, pinch }) => {
      function send(type: string, clientX: number, clientY: number, time: number) {
        const touch = { identifier: 1, clientX, clientY }
        const event = new Event(type, { bubbles: true, cancelable: true })
        const touches = type === 'touchend' ? [] : [touch]
        if (pinch && type === 'touchmove') touches.push({ ...touch, identifier: 2 })
        Object.defineProperties(event, {
          touches: { value: touches },
          changedTouches: { value: [touch] },
          timeStamp: { value: 100 + time },
        })
        element.dispatchEvent(event)
      }
      send('touchstart', x, 350, 0)
      if (scrollFirst) send('touchmove', x + 2, 380, 20)
      send('touchmove', x + dx / 2, 350 + dy / 2, duration / 2)
      send('touchmove', x + dx, 350 + dy, duration)
      if (cancel) send('touchcancel', x + dx, 350 + dy, duration)
      send('touchend', x + dx, 350 + dy, duration)
      return location.pathname
    },
    { x, dx, dy, duration, cancel, scrollFirst, pinch },
  )
}

async function active(page: Page, path: string) {
  await expect(page).toHaveURL(path)
  await expect(page.locator('nav [aria-current="page"]')).toHaveAttribute('href', path)
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
}

test('swipes through the four routes offline, stops at both ends and preserves history', async ({
  page,
  context,
}) => {
  await page.goto('/')
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await context.setOffline(true)
  const main = page.locator('main')
  await swipe(main, 110)
  await active(page, '/')
  for (const path of ['/calendar', '/statistics', '/settings']) {
    await swipe(main, -130)
    await active(page, path)
  }
  await swipe(main, -110)
  await active(page, '/settings')
  await swipe(main, 50, { duration: 60 })
  await active(page, '/statistics')
  await page.goBack()
  await active(page, '/settings')
  await page.goForward()
  await active(page, '/statistics')
  await page.getByRole('link', { name: 'Dzisiaj' }).tap()
  await active(page, '/')
  await expect(page.locator('h1')).toHaveCount(1)
})

test('ignores edges, brief taps, small, vertical, diagonal, cancelled and multi-touch gestures', async ({
  page,
}) => {
  await page.goto('/calendar')
  const main = page.locator('main')
  await active(page, '/calendar')
  const ignored = async (dx: number, options?: Parameters<typeof swipe>[2]) => {
    expect(await swipe(main, dx, options)).toBe('/calendar')
  }
  await ignored(135, { x: 18 })
  await ignored(-135, { x: 384 })
  await ignored(-24, { duration: 15 })
  await ignored(50)
  await ignored(-90, { dy: 200 })
  await ignored(125, { dy: 110 })
  await ignored(-120, { scrollFirst: true })
  await ignored(-120, { cancel: true })
  await ignored(120, { pinch: true })
  await button(page, 'Tydzień').tap()
  await expect(button(page, 'Tydzień')).toHaveAttribute('aria-pressed', 'true')
  await swipe(main, 125)
  await active(page, '/')
})

test('leaves dialogs, drag handles, active sorting and interactive statistics alone', async ({
  page,
}) => {
  await page.goto('/')
  const main = page.locator('main')
  await daily(page, 'Woda')
  await daily(page, 'Rower')
  const grip = button(page, 'Przenieś: Woda')
  await swipe(grip, -120)
  await grip.focus()
  await page.keyboard.press('Space')
  await expect(page.locator('[data-dnd-dragging]')).toHaveCount(1)
  await swipe(main, -120)
  await page.keyboard.press('Escape')
  await expect(page.locator('[data-dnd-dragging]')).toHaveCount(0)
  await active(page, '/')
  await button(page, 'Opcje: Woda').click()
  await swipe(page.getByRole('dialog'), -120)
  await swipe(main, -120)
  await button(page, 'Zarchiwizuj').click()
  await expect(page.getByRole('alertdialog')).toBeVisible()
  await swipe(main, -120)
  await button(page, 'Anuluj').click()
  await active(page, '/')
  await page.getByRole('checkbox', { name: 'Woda' }).click()
  await expect(page.getByText('50%')).toBeVisible()
  await page.getByRole('link', { name: 'Statystyki' }).click()
  await button(page, 'Pokaż 52 tygodnie').click()
  const map = page.getByRole('group', { name: 'Dni na mapie aktywności' })
  await swipe(map, 120)
  await swipe(page.getByRole('group', { name: 'Wyniki na wykresie' }), -120)
  await active(page, '/statistics')
})

test('native touch scrolls vertically, swipes screens and pans the wide heatmap', async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Native touch moves require CDP.')
  const session = await context.newCDPSession(page)
  async function pan(x: number, y: number, dx: number, dy: number) {
    for (let i = 0; i <= 6; i++) {
      await session.send('Input.dispatchTouchEvent', {
        type: i === 0 ? 'touchStart' : 'touchMove',
        touchPoints: [{ x: x + (dx * i) / 6, y: y + (dy * i) / 6 }],
      })
    }
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  await page.goto('/')
  await daily(page, 'Spacer')
  await pan(265, 340, -150, 8)
  await active(page, '/calendar')
  await page.getByRole('link', { name: 'Ustawienia' }).tap()
  await expect(button(page, 'Pamięć lokalna')).toBeVisible()
  await pan(200, 640, 12, -260)
  await expect.poll(() => page.locator('main').evaluate((el) => el.scrollTop)).toBeGreaterThan(50)
  await active(page, '/settings')
  await page.getByRole('link', { name: 'Statystyki' }).tap()
  await button(page, 'Pokaż 52 tygodnie').tap()
  const scroller = page.locator('[data-weeks="52"]').locator('..')
  await scroller.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  const box = (await scroller.boundingBox())!
  const left = () => scroller.evaluate((el) => el.scrollLeft)
  const before = await left()
  await pan(box.x + 50, box.y + 55, 140, 0)
  await expect.poll(left).toBeLessThan(before)
  await active(page, '/statistics')
})
