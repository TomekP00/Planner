import { expect, type Page } from '@playwright/test'

export const types = {
  daily: /Codzienna aktywność/,
  scheduled: /Aktywność w wybrane dni/,
  weeklyGoal: /Cel tygodniowy/,
  abstinence: /Postanowienie/,
}

// After a fixed-clock reload Playwright keeps performance.now() running while
// the browser restarts its animation timeline. Avoid scheduling animations
// seconds in the future in these date tests. Motion tests use the real clock.
export async function reloadWithFixedTime(page: Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
}

export async function begin(page: Page, type: keyof typeof types, name: string) {
  await page.getByRole('button', { name: 'Dodaj nową aktywność' }).click()
  const sheet = page.getByRole('dialog')
  await sheet.getByRole('button', { name: types[type] }).click()
  await sheet.getByLabel('Nazwa', { exact: true }).fill(name)
  return sheet
}

export async function save(page: Page) {
  const sheet = page.getByRole('dialog')
  await sheet.getByRole('button', { name: /^(Dodaj aktywność|Zapisz zmiany)$/ }).click()
  await expect(sheet).toHaveCount(0)
}

export async function daily(page: Page, name: string) {
  await begin(page, 'daily', name)
  await save(page)
  await expect(page.getByRole('checkbox', { name, exact: true })).toBeVisible()
}

export function button(page: Page, name: string | RegExp) {
  return page.getByRole('button', { name, exact: typeof name === 'string' })
}

export function day(page: Page, index: number) {
  return page.getByRole('group', { name: 'Bieżący tydzień' }).getByRole('button').nth(index)
}
