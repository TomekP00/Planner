import { expect, test, type Page } from '@playwright/test'
import { begin, button, reloadWithFixedTime, daily, save } from './activities'

function january(day: number) {
  return new Date(2026, 0, day, 12)
}
async function statistics(page: Page) {
  await page.getByRole('link', { name: 'Statystyki' }).click()
  await expect(page.getByRole('heading', { name: 'Statystyki', level: 1 })).toBeVisible()
}
function rate(page: Page) {
  return page.getByRole('progressbar', { name: 'Realizacja zadań' })
}
function map(page: Page) {
  return page.getByRole('group', { name: 'Dni na mapie aktywności' })
}
function plot(page: Page) {
  return page.getByRole('group', { name: 'Wyniki na wykresie' })
}

test('starts empty, separates unfinished work from missed days, and loads the trend offline', async ({
  page,
  context,
}) => {
  await page.clock.setFixedTime(january(5))
  await page.goto('/statistics')
  await expect(page.getByText('Nie masz jeszcze aktywności.')).toBeVisible()
  await expect(rate(page)).toHaveCount(0)
  await expect(plot(page)).toHaveCount(0)
  await page.getByRole('link', { name: 'Dzisiaj' }).click()
  await daily(page, 'Czytanie')
  await statistics(page)
  await expect(page.getByText('Dziś do wykonania: 1')).toBeVisible()
  await expect(map(page).locator('[aria-current="date"]')).toHaveAttribute('data-state', 'neutral')
  await expect(plot(page)).toHaveCount(0)
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller))
  await context.setOffline(true)
  await page.clock.setFixedTime(january(6))
  await reloadWithFixedTime(page)
  await expect(rate(page)).toHaveAttribute('aria-valuenow', '0')
  await expect(
    page.getByRole('heading', { name: 'Niewykonane zadania' }).locator('..'),
  ).toContainText('1')
  await expect(page.locator('.recharts-surface').first()).toBeVisible()
  await expect(plot(page).getByRole('button')).toHaveCount(2)
  await expect(page.getByText('0 z 2 · 0%', { exact: true })).toBeVisible()
  await expect(map(page).getByRole('button', { name: /poniedziałek, 5 stycznia/ })).toHaveAttribute(
    'data-state',
    'missed',
  )
  await button(page, 'Poprzedni okres').click()
  await expect(page.getByText('Brak zaplanowanych zadań w tym okresie.')).toBeVisible()
  await expect(rate(page)).toHaveCount(0)
  await expect(plot(page)).toHaveCount(0)
})

test('weights 1/1, 0/2 and 1/2 as 40%, opens task details, and corrects a heatmap date in Calendar', async ({
  page,
}) => {
  await page.clock.setFixedTime(january(5))
  await page.goto('/')
  const sheet = await begin(page, 'daily', 'Woda')
  await sheet.getByRole('switch').check()
  await save(page)
  await page.getByRole('checkbox', { name: 'Woda' }).click()
  await expect(page.getByText('100%')).toBeVisible()
  await page.clock.setFixedTime(january(6))
  await reloadWithFixedTime(page)
  await daily(page, 'Spacer')
  await page.clock.setFixedTime(january(7))
  await reloadWithFixedTime(page)
  await page.getByRole('checkbox', { name: 'Spacer' }).click()
  await expect(page.getByText('50%')).toBeVisible()
  await statistics(page)
  await expect(button(page, 'Miesiąc')).toHaveAttribute('aria-pressed', 'true')
  await expect(button(page, 'Następny okres')).toBeDisabled()
  await expect(rate(page)).toHaveAttribute('aria-valuenow', '40')
  await expect(page.getByText('Wykonano 2 z 5')).toBeVisible()
  await expect(page.getByText('Dziś do wykonania: 1')).toBeVisible()
  await expect(plot(page).getByRole('button')).toHaveCount(2)
  await plot(page).getByRole('button').first().click()
  await expect(page.getByText('Brak zadań', { exact: true })).toBeVisible()
  await button(page, 'Tydzień').click()
  await expect(plot(page).getByRole('button')).toHaveCount(3)
  const first = plot(page).getByRole('button').first()
  if (test.info().project.name === 'iphone') await first.tap()
  else await first.click()
  await expect(page.getByText('1 z 1 · 100%', { exact: true })).toBeVisible()
  await button(page, 'Następny wynik na wykresie').click()
  await expect(page.getByText('0 z 2 · 0%', { exact: true })).toBeVisible()
  await button(page, 'Poprzedni okres').click()
  await expect(page.getByText('Brak zaplanowanych zadań w tym okresie.')).toBeVisible()
  await button(page, 'Następny okres').click()
  await expect(button(page, 'Następny okres')).toBeDisabled()
  await button(page, 'Rok').click()
  await button(page, 'Poprzedni okres').click()
  await expect(page.getByRole('heading', { name: /2025/ })).toBeVisible()
  await button(page, 'Dzisiaj').click()
  await expect(rate(page)).toHaveAttribute('aria-valuenow', '40')
  await button(page, 'Wszystko').click()
  await expect(button(page, 'Następny okres')).toHaveCount(0)
  await button(page, 'Szczegóły: Woda').click()
  await expect(sheet).toContainText('33%')
  await expect(sheet).toContainText('1 dzień')
  await expect(sheet.getByRole('listitem')).toHaveCount(3)
  await button(page, 'Zamknij').click()
  await expect(sheet).toHaveCount(0)
  await expect(map(page).getByRole('button')).toHaveCount(140)
  const today = map(page).locator('[aria-current="date"]')
  await expect(today).toHaveAttribute('data-state', 'medium')
  await today.focus()
  await page.keyboard.press('ArrowUp')
  const yesterday = map(page).getByRole('button', { name: /wtorek, 6 stycznia/ })
  await expect(yesterday).toBeFocused()
  await expect(yesterday).toHaveAttribute('aria-pressed', 'true')
  await expect(yesterday).toHaveAttribute('data-state', 'missed')
  await expect(page.locator('time')).toHaveAttribute('datetime', '2026-01-06')
  await expect(page.getByText('Wykonano 0 z 2 · 0%')).toBeVisible()
  await page.getByRole('link', { name: 'Otwórz w kalendarzu' }).click()
  await expect(page).toHaveURL('/calendar?date=2026-01-06')
  await expect(page.locator('time')).toHaveAttribute('datetime', '2026-01-06')
  await page.getByRole('checkbox', { name: 'Woda' }).click()
  await expect(page.getByText('Wykonano 1 z 2')).toBeVisible()
  await statistics(page)
  await expect(rate(page)).toHaveAttribute('aria-valuenow', '60')
  await expect(yesterday).toHaveAttribute('data-state', 'medium')
  await expect(page.getByRole('heading', { name: 'Najdłuższa seria' }).locator('..')).toContainText(
    '2 dni',
  )
})

test('keeps optional goals and resets independent from mandatory performance and lifetime records', async ({
  page,
}) => {
  await page.clock.setFixedTime(january(5))
  await page.goto('/')
  const sheet = await begin(page, 'weeklyGoal', 'Siłownia')
  await sheet.getByRole('switch').check()
  await button(page, 'Zmniejsz cel').click()
  await save(page)
  await button(page, 'Wykonano w wybranym dniu: Siłownia').click()
  await expect(page.getByText('1/2')).toBeVisible()
  await begin(page, 'abstinence', 'Bez kawy')
  await sheet.getByLabel('Data rozpoczęcia').fill('2025-12-30')
  await save(page)
  await button(page, 'Zresetuj serię: Bez kawy').click()
  await button(page, 'Zresetuj').click()
  await expect(sheet).toHaveCount(0)
  await statistics(page)
  await expect(rate(page)).toHaveCount(0)
  await expect(map(page)).toHaveCount(0)
  await expect(page.getByText('Brak tygodni do oceny.')).toBeVisible()
  await page.clock.setFixedTime(january(6))
  await page.getByRole('link', { name: 'Dzisiaj' }).click()
  await button(page, 'Wykonano w wybranym dniu: Siłownia').click()
  await expect(page.getByText('2/2')).toBeVisible()
  await statistics(page)
  await expect(page.getByText('Tygodnie z osiągniętym celem: 1 z 1')).toBeVisible()
  await expect(page.getByText('1 tydzień').first()).toBeVisible()
  const resets = page.getByText(/Resety w wybranym okresie/)
  await expect(resets).toHaveText(/1$/)
  await button(page, 'Poprzedni okres').click()
  await expect(resets).toHaveText(/0$/)
  await expect(page.getByText('6 dni').first()).toBeVisible()
  await expect(page.getByText('1 tydzień').first()).toBeVisible()
})

test('contains year scrolling and long names in both themes and keeps the last card above navigation', async ({
  page,
}) => {
  await page.clock.setFixedTime(january(5))
  await page.goto('/')
  const name = 'PlanCzytaniaNaNajbliższyTydzień'.repeat(3)
  await daily(page, name)
  await page.getByRole('checkbox', { name }).click()
  await expect(page.getByText('100%')).toBeVisible()
  await page.clock.setFixedTime(new Date(2026, 11, 13, 12))
  for (const theme of ['light', 'dark']) {
    if (theme === 'dark') {
      await page.getByRole('link', { name: 'Ustawienia' }).click()
      await page.getByRole('switch').check()
    }
    await statistics(page)
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
    await button(page, 'Rok').click()
    await expect(plot(page).getByRole('button')).toHaveCount(12)
    await button(page, 'Pokaż 52 tygodnie').click()
    await expect(map(page).getByRole('button')).toHaveCount(364)
    for (const width of [320, 402, 768]) {
      await page.setViewportSize({ width, height: width === 320 ? 568 : 874 })
      await expect
        .poll(() =>
          page
            .locator('.recharts-surface')
            .first()
            .evaluate((svg) => {
              const { width } = svg.getBoundingClientRect()
              return width > 200 && width < window.innerWidth
            }),
        )
        .toBe(true)
      const scroll = map(page).locator('..')
      expect(await scroll.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true)
      await scroll.evaluate((el) => {
        el.scrollLeft = 0
      })
      await map(page).getByRole('button').first().click()
      await expect(map(page).getByRole('button').first()).toHaveAttribute('aria-pressed', 'true')
      await button(page, 'Szczegóły: ' + name).click()
      await expect(page.getByRole('dialog')).toBeVisible()
      await button(page, 'Zamknij').click()
      await expect(page.getByRole('dialog')).toHaveCount(0)
      expect(
        await page.evaluate(() => {
          const main = document.querySelector('main')!
          main.scrollTop = main.scrollHeight
          return (
            main.scrollWidth <= main.clientWidth &&
            document.documentElement.scrollWidth <= innerWidth &&
            main.querySelector('section:last-of-type')!.getBoundingClientRect().bottom <=
              document.querySelector('nav')!.getBoundingClientRect().top
          )
        }),
      ).toBe(true)
    }
  }
})
