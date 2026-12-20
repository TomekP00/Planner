import { expect, test, type Page } from '@playwright/test'
import { begin, button, daily, day, save } from './activities'

function dates(page: Page) {
  return page.getByRole('group', { name: 'Dni kalendarza' })
}
function cell(page: Page, label: string) {
  return dates(page).getByRole('button', { name: new RegExp(label) })
}
function calendar(page: Page) {
  return page.getByRole('link', { name: 'Kalendarz', exact: true }).click()
}
async function selected(page: Page, date: string) {
  await expect(page.locator('h2 time')).toHaveAttribute('datetime', date)
  await expect(dates(page)).toHaveAttribute('aria-busy', 'false')
}
function january(day: number) {
  return new Date(2026, 0, day, 12)
}

test('navigates months, adjacent days and cross-year weeks by touch targets and keys', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date(2026, 11, 31, 12))
  await page.goto('/calendar')
  await selected(page, '2026-12-31')
  await expect(page.getByRole('heading', { name: 'Kalendarz' })).toBeVisible()
  await expect(page.locator('[data-floating-action]')).toHaveCount(0)
  await expect(page.getByText('Dodaj pierwszą aktywność', { exact: false })).toBeVisible()
  await expect(button(page, 'Miesiąc')).toHaveAttribute('aria-pressed', 'true')
  await expect(dates(page).getByRole('button')).toHaveCount(35)
  await expect(cell(page, '1 stycznia 2027')).toHaveAttribute('data-outside', 'true')
  await cell(page, '1 stycznia 2027').click()
  await selected(page, '2027-01-01')
  await expect(page.getByRole('heading', { name: /styczeń 2027/i })).toBeVisible()
  await expect(cell(page, '31 grudnia')).toHaveAttribute('aria-current', 'date')
  await expect(cell(page, '31 grudnia')).toHaveAttribute('aria-pressed', 'false')
  await button(page, 'Tydzień').click()
  await selected(page, '2027-01-01')
  await expect(dates(page).getByRole('button')).toHaveCount(7)
  await expect(page.getByRole('heading', { name: /28 .*2026-3 .*2027/ })).toBeVisible()
  await button(page, 'Następny tydzień').click()
  await selected(page, '2027-01-08')
  await button(page, 'Poprzedni tydzień').click()
  await selected(page, '2027-01-01')
  await cell(page, '1 stycznia').focus()
  await page.keyboard.press('ArrowLeft')
  await expect(cell(page, '31 grudnia')).toBeFocused()
  await page.keyboard.press('Home')
  await selected(page, '2026-12-28')
  await page.keyboard.press('ArrowLeft')
  await selected(page, '2026-12-27')
  await expect(cell(page, '27 grudnia')).toBeFocused()
  await button(page, 'Miesiąc').click()
  await selected(page, '2026-12-27')
  await button(page, 'Poprzedni miesiąc').click()
  await selected(page, '2026-11-27')
  await expect(dates(page).getByRole('button')).toHaveCount(42)
  await button(page, 'Następny miesiąc').click()
  await selected(page, '2026-12-27')
  await button(page, 'Dzisiaj').click()
  await expect(page).toHaveURL('/')
  await expect(page.locator('header time')).toHaveAttribute('datetime', '2026-12-31')
})

test('returns from Calendar to the actual local day after viewing an earlier plan', async ({
  page,
}) => {
  await page.clock.setFixedTime(january(7))
  await page.goto('/')
  await daily(page, 'Tylko od dzisiaj')
  await day(page, 0).click()
  await expect(page.locator('h1')).toHaveText('Miniony dzień')
  await expect(page.getByRole('checkbox')).toHaveCount(0)
  await calendar(page)
  await cell(page, ' 6 stycznia').click()
  await selected(page, '2026-01-06')
  await button(page, 'Dzisiaj').click()
  await expect(page).toHaveURL('/')
  await expect(page.locator('nav [aria-current="page"]')).toHaveText('Dzisiaj')
  await expect(page.locator('header time')).toHaveAttribute('datetime', '2026-01-07')
  await expect(day(page, 2)).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('checkbox', { name: 'Tylko od dzisiaj' })).toBeVisible()
})

test('edits history in place, skips and restores a day, and keeps Today and Calendar consistent', async ({
  page,
}) => {
  await page.clock.setFixedTime(january(5))
  await page.goto('/')
  const sheet = await begin(page, 'daily', 'Woda')
  await sheet.getByRole('switch').check()
  await save(page)
  await daily(page, 'Spacer')
  await page.getByRole('checkbox', { name: 'Woda' }).click()
  await expect(page.getByText('50%')).toBeVisible()
  await page.clock.setFixedTime(january(7))
  await calendar(page)
  await selected(page, '2026-01-07')
  const fifth = cell(page, ' 5 stycznia')
  const sixth = cell(page, ' 6 stycznia')
  const seventh = cell(page, ' 7 stycznia')
  const eighth = cell(page, ' 8 stycznia')
  await expect(fifth).toHaveAttribute('data-status', 'half')
  await expect(sixth).toHaveAttribute('data-status', 'missed')
  await expect(seventh).toHaveAttribute('data-status', 'neutral')
  await expect(eighth).toHaveAttribute('data-status', 'neutral')
  await cell(page, ' 4 stycznia').click()
  await expect(page.getByText('Ten dzień poprzedza pierwszą aktywność.')).toBeVisible()
  await sixth.click()
  await expect(page.getByRole('heading', { name: 'Niewykonane' })).toBeVisible()
  const water = page.getByRole('checkbox', { name: 'Woda' })
  await water.click()
  await expect(sixth).toHaveAttribute('data-status', 'half')
  await expect(sixth).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('Wykonano 1 z 2')).toBeVisible()
  await button(page, 'Pomiń tylko ten dzień: Spacer').click()
  await expect(sixth).toHaveAttribute('data-status', 'complete')
  await expect(page.getByText('Wykonano 1 z 1')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Pominięte' })).toBeVisible()
  await button(page, 'Przywróć: Spacer').click()
  await expect(sixth).toHaveAttribute('data-status', 'half')
  await water.click()
  await expect(sixth).toHaveAttribute('data-status', 'missed')
  await water.click()
  await expect(sixth).toHaveAttribute('data-status', 'half')
  await eighth.click()
  await expect(page.getByRole('heading', { name: 'Zaplanowane' })).toBeVisible()
  await expect(page.getByText('Zaplanowane zadania: 2')).toBeVisible()
  await expect(page.getByRole('progressbar', { name: 'Postęp dnia' })).toHaveCount(0)
  await expect(water).toBeDisabled()
  await seventh.click()
  await water.click()
  await expect(seventh).toHaveAttribute('data-status', 'half')
  await page.getByRole('link', { name: 'Dzisiaj' }).click()
  await expect(water).toBeChecked()
  await expect(page.getByRole('img', { name: 'Seria: 3 dni' })).toBeVisible()
  await button(page, 'Opcje: Woda').click()
  await button(page, 'Edytuj aktywność').click()
  await sheet.getByLabel('Nazwa', { exact: true }).fill('Szklanka wody')
  await save(page)
  await calendar(page)
  await sixth.click()
  await expect(page.getByRole('checkbox', { name: 'Szklanka wody' })).toBeChecked()
  await page.reload()
  await selected(page, '2026-01-07')
  await expect(sixth).toHaveAttribute('data-status', 'half')
  await expect(seventh).toHaveAttribute('data-status', 'half')
  await expect(page.getByRole('button', { name: /Przenieś:/ })).toHaveCount(0)
})

test('corrects individual dates in the selected week using its historical target', async ({
  page,
}) => {
  await page.clock.setFixedTime(january(6))
  await page.goto('/')
  await begin(page, 'weeklyGoal', 'Siłownia')
  await button(page, 'Zmniejsz cel').click()
  await save(page)
  await button(page, 'Opcje: Siłownia').click()
  await button(page, 'Edytuj aktywność').click()
  await button(page, 'Zwiększ cel').click()
  await save(page)
  await page.clock.setFixedTime(january(14))
  await calendar(page)
  const strip = page.getByRole('group', { name: 'Wykonania w tygodniu: Siłownia' })
  const tick = (index: number) => strip.getByRole('button').nth(index)
  await expect(page.getByText('0/3')).toBeVisible()
  await expect(page.getByText('W trakcie')).toBeVisible()
  await expect(tick(3)).toBeDisabled()
  await tick(2).click()
  await expect(page.getByText('1/3')).toBeVisible()
  await cell(page, ' 6 stycznia').click()
  await expect(page.getByText('Zakończony tydzień')).toBeVisible()
  await expect(page.getByText('Cel nieosiągnięty')).toBeVisible()
  await expect(tick(0)).toBeDisabled()
  await expect(page.getByText('0/2')).toBeVisible()
  for (const index of [1, 2, 3]) {
    await tick(index).click()
    await expect(tick(index)).toHaveAttribute('aria-pressed', 'true')
  }
  await expect(page.getByText('3/2')).toBeVisible()
  await expect(page.getByText('Cel osiągnięty')).toBeVisible()
  await expect(page.getByText('6 stycznia · wykonano')).toBeVisible()
  await tick(1).click()
  await expect(page.getByText('6 stycznia · bez wykonania')).toBeVisible()
  await expect(page.getByText('2/2')).toBeVisible()
  await expect(cell(page, ' 6 stycznia')).toHaveAttribute('data-status', 'neutral')
  await cell(page, ' 14 stycznia').click()
  await expect(page.getByText('1/3')).toBeVisible()
  await page.getByRole('link', { name: 'Dzisiaj' }).click()
  await expect(page.getByText('1/3')).toBeVisible()
})

test('shows only historical streaks through the date and confirms corrections to one relapse', async ({
  page,
}) => {
  await page.clock.setFixedTime(january(7))
  await page.goto('/')
  const sheet = await begin(page, 'abstinence', 'Bez kawy')
  await sheet.getByLabel('Data rozpoczęcia').fill('2025-12-30')
  await save(page)
  await button(page, 'Zresetuj serię: Bez kawy').click()
  await button(page, 'Zresetuj').click()
  await expect(page.getByText('0 dni', { exact: true })).toBeVisible()
  await calendar(page)
  await expect(page.getByText('0 dni · Reset serii')).toBeVisible()
  await cell(page, ' 5 stycznia').click()
  await expect(page.getByText('6 dni · Bez resetu')).toBeVisible()
  await button(page, 'Zresetuj serię: Bez kawy').click()
  await button(page, 'Zresetuj').click()
  await expect(page.getByText('0 dni · Reset serii')).toBeVisible()
  await cell(page, ' 6 stycznia').click()
  await expect(page.getByText('1 dzień · Bez resetu')).toBeVisible()
  await cell(page, ' 5 stycznia').click()
  await button(page, 'Cofnij reset serii: Bez kawy').click()
  await button(page, 'Anuluj').click()
  await expect(page.getByText('0 dni · Reset serii')).toBeVisible()
  await button(page, 'Cofnij reset serii: Bez kawy').click()
  await button(page, 'Cofnij reset').click()
  await expect(page.getByText('6 dni · Bez resetu')).toBeVisible()
  await cell(page, ' 8 stycznia').click()
  await expect(page.getByText('Zaplanowane', { exact: true })).toBeVisible()
  await expect(page.getByText(/dni ·/)).toHaveCount(0)
  await expect(page.getByRole('button', { name: /reset.*Bez kawy/i })).toHaveCount(0)
  await cell(page, ' 7 stycznia').click()
  await expect(page.getByText('0 dni · Reset serii')).toBeVisible()
})

test('keeps long activity names, all calendar days and controls reachable in both themes', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date(2026, 2, 18, 12))
  await page.goto('/')
  const name = 'PlanCzytaniaNaNajbliższyTydzień'.repeat(3)
  await daily(page, name)
  await begin(page, 'weeklyGoal', name + 'Gym')
  await save(page)
  await begin(page, 'abstinence', name + 'Habit')
  await save(page)
  for (const theme of ['light', 'dark']) {
    if (theme === 'dark') {
      await page.getByRole('link', { name: 'Ustawienia' }).click()
      await page.getByRole('switch').check()
    }
    await calendar(page)
    await selected(page, '2026-03-18')
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
    for (const width of [320, 402, 768]) {
      await page.setViewportSize({ width, height: width === 320 ? 568 : 874 })
      for (const view of ['Miesiąc', 'Tydzień']) {
        await button(page, view).click()
        await selected(page, '2026-03-18')
        await expect(dates(page).getByRole('button')).toHaveCount(view === 'Miesiąc' ? 42 : 7)
        const issues = await page.evaluate(() => {
          const errors: string[] = []
          const main = document.querySelector('main')!
          const nav = document.querySelector('nav')!
          if (
            main.scrollWidth > main.clientWidth ||
            document.documentElement.scrollWidth > innerWidth
          )
            errors.push('horizontal overflow')
          const top = nav.getBoundingClientRect().top
          for (const el of main.querySelectorAll('button,input')) {
            el.scrollIntoView({ block: 'center' })
            const box = el.getBoundingClientRect()
            if (box.width < (innerWidth >= 402 ? 44 : 36) || box.height < 44)
              errors.push('small target ' + el.textContent)
            const center = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
            if (!el.contains(center)) errors.push('obscured target ' + el.textContent)
          }
          main.scrollTop = main.scrollHeight
          if (main.querySelector('section:last-of-type')!.getBoundingClientRect().bottom > top)
            errors.push('bottom navigation overlap')
          if (nav.getBoundingClientRect().top !== top) errors.push('navigation moved')
          return errors
        })
        expect(issues).toEqual([])
      }
    }
  }
})
