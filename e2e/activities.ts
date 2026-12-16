import { expect, type Page } from '@playwright/test'

export const types = {
  daily: /Codzienna aktywność/,
  scheduled: /Aktywność w wybrane dni/,
  weeklyGoal: /Cel tygodniowy/,
  abstinence: /Postanowienie/,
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
