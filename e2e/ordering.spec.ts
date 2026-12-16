import { expect, test, type Page } from '@playwright/test'
import { begin, button, daily, save } from './activities'

const handle = (page: Page, name: string) => button(page, 'Przenieś: ' + name)

async function checkOrder(page: Page, expected: string[]) {
  await expect
    .poll(() =>
      page
        .getByRole('checkbox')
        .evaluateAll((inputs) => inputs.map((input) => input.getAttribute('aria-label'))),
    )
    .toEqual(expected)
}

test('reorders only visible slots with the keyboard, allows cancellation and remembers the result', async ({
  page,
}) => {
  await page.goto('/')
  await daily(page, 'Woda')
  await daily(page, 'Spacer')
  await daily(page, 'Projekt')
  await page.getByRole('checkbox', { name: 'Spacer' }).click()
  await checkOrder(page, ['Woda', 'Projekt', 'Spacer'])

  const first = handle(page, 'Woda')
  for (const key of ['Escape', 'Space']) {
    await first.focus()
    await page.keyboard.press('Space')
    await expect(page.locator('[data-dnd-dragging]')).toHaveCount(1)
    await page.keyboard.press('ArrowDown')
    await expect(page.locator('li[data-dnd-placeholder]')).toHaveCount(1)
    await expect(page.locator('li').first().getByRole('checkbox', { name: 'Projekt' })).toHaveCount(
      1,
    )
    await page.keyboard.press(key)
    await expect(page.locator('[data-dnd-placeholder]')).toHaveCount(0)
    await checkOrder(
      page,
      key === 'Escape' ? ['Woda', 'Projekt', 'Spacer'] : ['Projekt', 'Woda', 'Spacer'],
    )
  }
  await page.reload()
  await checkOrder(page, ['Projekt', 'Woda', 'Spacer'])
  await page.getByRole('checkbox', { name: 'Spacer' }).click()
  await checkOrder(page, ['Projekt', 'Spacer', 'Woda'])
  await expect(page.getByText('0%', { exact: true })).toBeVisible()
})

test('keeps completed tasks, goals and habits in separate sortable sections', async ({ page }) => {
  await page.setViewportSize({ width: 402, height: 874 })
  await page.goto('/')
  for (const name of ['Woda', 'Spacer']) {
    await daily(page, name)
    await page.getByRole('checkbox', { name }).click()
    await expect(page.getByRole('checkbox', { name })).toBeChecked()
  }
  for (const name of ['Bieg', 'Rower']) {
    await begin(page, 'weeklyGoal', name)
    await save(page)
  }
  for (const name of ['Bez kawy', 'Bez cukru']) {
    await begin(page, 'abstinence', name)
    await save(page)
  }
  const pairs = [
    ['Bieg', 'Rower'],
    ['Bez kawy', 'Bez cukru'],
    ['Woda', 'Spacer'],
  ] as const
  for (const [first, last] of pairs) {
    const grip = handle(page, first)
    const list = page.getByRole('list').filter({ has: grip })
    await grip.scrollIntoViewIfNeeded()
    await grip.focus()
    await page.keyboard.press('Space')
    await expect(page.locator('[data-dnd-dragging]')).toHaveCount(1)
    await page.keyboard.press('ArrowDown')
    await expect(
      list
        .locator('li')
        .first()
        .getByRole('button', { name: 'Przenieś: ' + last }),
    ).toHaveCount(1)
    await page.keyboard.press('Space')
    await expect(page.locator('[data-dnd-placeholder]')).toHaveCount(0)
  }
  await page.reload()
  await expect(page.getByText('100%')).toBeVisible()
  await checkOrder(page, ['Spacer', 'Woda'])
  await expect(page.getByRole('heading', { level: 3 })).toHaveText([
    'Rower',
    'Bieg',
    'Bez cukru',
    'Bez kawy',
  ])
})

test('dragging a handle with the mouse sorts without checking the task', async ({ page }) => {
  await page.goto('/')
  await daily(page, 'Woda')
  await daily(page, 'Spacer')
  const first = (await handle(page, 'Woda').boundingBox())!
  const last = (await handle(page, 'Spacer').boundingBox())!
  await page.mouse.move(first.x + 22, first.y + 22)
  await page.mouse.down()
  await page.mouse.move(first.x + 22, first.y + 30)
  await expect(page.locator('[data-dnd-dragging]')).toHaveCount(1)
  await page.mouse.move(last.x + 22, last.y + 30, { steps: 10 })
  await expect(page.locator('li').first().getByRole('checkbox', { name: 'Spacer' })).toHaveCount(1)
  await page.mouse.up()
  await expect(page.locator('[data-dnd-placeholder]')).toHaveCount(0)
  await checkOrder(page, ['Spacer', 'Woda'])
  await page.reload()
  await checkOrder(page, ['Spacer', 'Woda'])
  await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(0)
})

test('rolls back the visible order after an IndexedDB write fails', async ({ page }) => {
  await page.goto('/')
  await daily(page, 'Woda')
  await daily(page, 'Spacer')
  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (...args) {
      if (this.name === 'activities') {
        IDBObjectStore.prototype.put = original
        throw new DOMException('Storage full', 'QuotaExceededError')
      }
      return original.apply(this, args)
    }
  })
  await handle(page, 'Woda').focus()
  await page.keyboard.press('Space')
  await expect(page.locator('[data-dnd-dragging]')).toHaveCount(1)
  await page.keyboard.press('ArrowDown')
  await expect(page.locator('li').first().getByRole('checkbox', { name: 'Spacer' })).toHaveCount(1)
  await page.keyboard.press('Space')
  await expect(page.getByRole('alert')).toContainText('Nie udało się')
  await checkOrder(page, ['Woda', 'Spacer'])
  await page.reload()
  await checkOrder(page, ['Woda', 'Spacer'])
})

test.describe('touch handling', () => {
  test.use({
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 3,
    viewport: { width: 402, height: 874 },
  })
  test.skip(
    ({ browserName }) => browserName !== 'chromium',
    'Native touch move events require the Chromium DevTools protocol.',
  )

  test('sorts immediately when dragging the grip with a mouse in phone emulation', async ({
    page,
    context,
  }) => {
    await page.goto('/')
    await daily(page, 'Woda')
    await daily(page, 'Spacer')
    const session = await context.newCDPSession(page)
    const first = (await handle(page, 'Woda').boundingBox())!
    const last = (await handle(page, 'Spacer').boundingBox())!
    const drag = (type: 'mousePressed' | 'mouseMoved' | 'mouseReleased', y: number) =>
      session.send('Input.emulateTouchFromMouseEvent', {
        type,
        button: 'left',
        x: Math.round(first.x + first.width / 2),
        y: Math.round(y),
      })
    const start = first.y + first.height / 2
    const end = last.y + last.height / 2
    await drag('mousePressed', start)
    await drag('mouseMoved', start + 12)
    await drag('mouseMoved', end)
    await expect(page.locator('li').first().getByRole('checkbox', { name: 'Spacer' })).toHaveCount(
      1,
    )
    await drag('mouseReleased', end)
    await expect(page.locator('[data-dnd-placeholder]')).toHaveCount(0)
    await checkOrder(page, ['Spacer', 'Woda'])
    await page.reload()
    await checkOrder(page, ['Spacer', 'Woda'])
    await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(0)
  })

  test('sorts by a long press on the grip and leaves task checkboxes unchecked', async ({
    page,
    context,
  }) => {
    await page.goto('/')
    await daily(page, 'Woda')
    await daily(page, 'Spacer')
    const session = await context.newCDPSession(page)
    const first = (await handle(page, 'Woda').boundingBox())!
    const last = (await handle(page, 'Spacer').boundingBox())!
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: first.x + 22, y: first.y + 22 }],
    })
    await expect(page.locator('[data-dnd-dragging]')).toHaveCount(1)
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: last.x + 22, y: last.y + 30 }],
    })
    await expect(page.locator('li').first().getByRole('checkbox', { name: 'Spacer' })).toHaveCount(
      1,
    )
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect(page.locator('[data-dnd-placeholder]')).toHaveCount(0)
    await checkOrder(page, ['Spacer', 'Woda'])
    await page.reload()
    await checkOrder(page, ['Spacer', 'Woda'])
    await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(0)
  })
})
