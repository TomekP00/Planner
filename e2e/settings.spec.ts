import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { localDates } from '../src/utils/localDate'
import { button, daily } from './activities'

function settings(page: Page) {
  return page.getByRole('link', { name: 'Ustawienia' }).click()
}
async function closeSheet(page: Page) {
  await expect(page.getByRole('dialog')).toHaveCount(1)
  await page.getByRole('dialog').getByRole('button', { name: 'Zamknij' }).click()
  await expect(page.locator('dialog[open]')).toHaveCount(0)
}
async function download(page: Page) {
  await button(page, /^Eksportuj dane /).click()
  const event = page.waitForEvent('download')
  await button(page, 'Pobierz plik JSON').click()
  const file = await event
  const buffer = await readFile(await file.path())
  await expect(page.getByRole('status')).toContainText('Rozpoczęto eksport')
  await closeSheet(page)
  return { name: file.suggestedFilename(), mimeType: 'application/json', buffer }
}
async function choose(page: Page, file: Awaited<ReturnType<typeof download>>) {
  await button(page, /^Importuj dane /).click()
  const picker = page.waitForEvent('filechooser')
  await button(page, 'Wybierz plik JSON').click()
  await (await picker).setFiles(file)
}
const monday = new Date(2026, 0, 5, 12, 30, 45)

test('creates, edits, archives, restores and explicitly deletes only the selected activity', async ({
  page,
}) => {
  await page.clock.setFixedTime(monday)
  await page.goto('/settings')
  await expect(page.getByRole('heading', { name: 'Ustawienia' })).toBeVisible()
  await expect(button(page, /^Moje aktywności \d+$/)).toContainText('0')
  await button(page, /^Moje aktywności \d+$/).click()
  await button(page, 'Dodaj nową aktywność').click()
  await page.getByRole('button', { name: /Codzienna aktywność/ }).click()
  const field = page.getByLabel('Nazwa', { exact: true })
  await field.fill('Książka')
  await button(page, 'Dodaj aktywność').click()
  await button(page, 'Edytuj: Książka').click()
  await field.fill('Czytanie')
  await button(page, 'Zapisz zmiany').click()
  await expect(button(page, 'Edytuj: Czytanie')).toBeVisible()
  await closeSheet(page)
  await page.getByRole('link', { name: 'Dzisiaj' }).click()
  await daily(page, 'Woda')
  const task = page.getByRole('checkbox', { name: 'Czytanie' })
  await task.click()
  await expect(task).toBeChecked()
  await page.clock.setFixedTime(new Date(2026, 0, 6, 12))
  await settings(page)
  await button(page, /^Moje aktywności \d+$/).click()
  await button(page, 'Zarchiwizuj: Czytanie').click()
  await button(page, 'Anuluj').click()
  await button(page, 'Zarchiwizuj: Czytanie').click()
  await button(page, 'Zarchiwizuj').click()
  await expect(button(page, 'Edytuj: Czytanie')).toHaveCount(0)
  await closeSheet(page)
  await expect(button(page, /^Archiwum \d+$/)).toContainText('1')
  await page.getByRole('link', { name: 'Statystyki' }).click()
  await expect(page.getByText('W archiwum').first()).toBeVisible()
  await page.clock.setFixedTime(new Date(2026, 0, 9, 12))
  await settings(page)
  await button(page, /^Archiwum \d+$/).click()
  await expect(page.getByText(/W archiwum od 6 sty/)).toBeVisible()
  await button(page, 'Przywróć: Czytanie').click()
  await expect(page.getByText('Archiwum jest puste.')).toBeVisible()
  await closeSheet(page)
  await page.getByRole('link', { name: 'Statystyki' }).click()
  await button(page, 'Szczegóły: Czytanie').click()
  await expect(page.getByRole('dialog').getByRole('listitem')).toHaveCount(2)
  await expect(page.getByRole('dialog')).toContainText('50%')
  await closeSheet(page)
  await settings(page)
  await button(page, /^Moje aktywności \d+$/).click()
  await button(page, 'Zarchiwizuj: Czytanie').click()
  await button(page, 'Zarchiwizuj').click()
  await expect(button(page, 'Edytuj: Czytanie')).toHaveCount(0)
  await closeSheet(page)
  await button(page, /^Archiwum \d+$/).click()
  await button(page, 'Usuń trwale: Czytanie').click()
  await expect(page.getByRole('alertdialog')).toContainText('Czytanie')
  await button(page, 'Anuluj').click()
  await button(page, 'Usuń trwale: Czytanie').click()
  await button(page, 'Usuń trwale').click()
  await expect(page.getByText('Archiwum jest puste.')).toBeVisible()
  await closeSheet(page)
  await page.getByRole('link', { name: 'Dzisiaj' }).click()
  await expect(page.getByRole('checkbox', { name: 'Woda' })).toBeVisible()
  await expect(task).toHaveCount(0)
})

test('manages category fields, order, detachment and long names at small widths', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/settings')
  await button(page, /^Kategorie \d+$/).click()
  const categoryRows = page.getByRole('dialog', { name: 'Kategorie' }).getByRole('listitem')
  const name = 'DługaNazwaKategorii'.repeat(5)
  for (const label of [name, 'Książki']) {
    await button(page, 'Dodaj kategorię').click()
    await page.getByLabel('Nazwa kategorii').fill(label)
    await page.getByLabel('Kolor').selectOption('blue')
    await button(page, 'Książka').click()
    await page
      .getByRole('dialog', { name: 'Nowa kategoria' })
      .getByRole('button', { name: 'Dodaj kategorię' })
      .click()
    await expect(page.getByRole('dialog', { name: 'Nowa kategoria' })).toHaveCount(0)
    await expect(button(page, 'Edytuj: ' + label)).toBeVisible()
  }
  await button(page, 'Przesuń wyżej: Książki').click()
  await expect(categoryRows.first()).toContainText('Książki')
  await button(page, 'Edytuj: Książki').click()
  await expect(page.getByLabel('Kolor')).toHaveValue('blue')
  await page.getByLabel('Kolor').selectOption('pink')
  await button(page, 'Serce').click()
  await page.getByLabel('Nazwa kategorii').fill('Nauka')
  await button(page, 'Zapisz zmiany').click()
  await expect(categoryRows.first()).toContainText('Nauka')
  await closeSheet(page)
  await button(page, /^Moje aktywności \d+$/).click()
  await button(page, 'Dodaj nową aktywność').click()
  await page.getByRole('button', { name: /Codzienna aktywność/ }).click()
  await page.getByLabel('Nazwa', { exact: true }).fill(name)
  await page.getByLabel('Kategoria').selectOption({ label: 'Nauka' })
  await button(page, 'Dodaj aktywność').click()
  await expect(button(page, 'Edytuj: ' + name)).toBeVisible()
  await closeSheet(page)
  await button(page, /^Kategorie \d+$/).click()
  await expect(categoryRows.first()).toContainText('Aktywności: 1')
  await button(page, 'Usuń kategorię: Nauka').click()
  await button(page, 'Anuluj').click()
  await button(page, 'Usuń kategorię: Nauka').click()
  await button(page, 'Usuń kategorię').click()
  await expect(categoryRows).toHaveCount(1)
  await closeSheet(page)
  await page.getByRole('link', { name: 'Dzisiaj' }).click()
  await expect(page.getByRole('checkbox', { name })).toBeVisible()
})

test('downloads a real backup, rejects bad files, cancels and then replaces data and preferences', async ({
  page,
}) => {
  await page.clock.setFixedTime(monday)
  await page.goto('/')
  await daily(page, 'Woda')
  const task = page.getByRole('checkbox', { name: 'Woda' })
  await task.click()
  await expect(task).toBeChecked()
  await settings(page)
  await page.getByRole('switch').check()
  await expect(page.getByText('Nie wykonano jeszcze kopii zapasowej.')).toBeVisible()
  const file = await download(page)
  expect(file.name).toMatch(/^daily-backup-2026-01-05-\d{6}\.json$/)
  const { version } = JSON.parse(await readFile('package.json', 'utf8'))
  await expect(page.getByText('Wersja ' + version, { exact: true })).toBeVisible()
  const backup = JSON.parse(file.buffer.toString())
  expect(backup).toMatchObject({
    format: 'daily-backup',
    formatVersion: 1,
    appVersion: version,
    databaseSchemaVersion: 1,
    preferences: { theme: 'dark' },
    data: { activities: [{ name: 'Woda' }], completions: [{ date: '2026-01-05' }] },
  })
  await expect(page.getByText(/Ostatni eksport/)).toBeVisible()
  await page.getByRole('switch').uncheck()
  await page.getByRole('link', { name: 'Dzisiaj' }).click()
  await daily(page, 'Spacer')
  await settings(page)
  await choose(page, { ...file, buffer: Buffer.from('{"formatVersion":99}') })
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(button(page, 'Zastąp dane')).toHaveCount(0)
  await closeSheet(page)
  await choose(page, file)
  const preview = page.getByRole('dialog', { name: 'Podgląd kopii' })
  await expect(preview).toContainText('Import zastąpi aktualne dane danymi z kopii zapasowej.')
  await expect(preview.locator('dd')).toHaveText([
    /2026/,
    /\d+\.\d+\.\d+/,
    '1',
    '0',
    '1',
    '0',
    '0',
    'Ciemny',
  ])
  await expect(button(page, 'Zastąp dane')).toBeDisabled()
  await button(page, 'Eksportuj obecne dane').click()
  await expect(button(page, 'Pobierz plik JSON')).toBeVisible()
  await button(page, 'Wstecz').click()
  await button(page, 'Anuluj').click()
  await expect(button(page, /^Moje aktywności \d+$/)).toContainText('2')
  await expect(page.getByRole('switch')).not.toBeChecked()
  await choose(page, file)
  await preview.getByRole('checkbox').check()
  await button(page, 'Zastąp dane').click()
  await expect(page.getByText('Przywrócono dane z kopii.')).toBeVisible()
  await expect(page.getByRole('switch')).toBeChecked()
  await expect(button(page, /^Moje aktywności \d+$/)).toContainText('1')
  await page.getByRole('link', { name: 'Statystyki' }).click()
  await expect(page.getByRole('progressbar', { name: 'Realizacja zadań' })).toHaveAttribute(
    'aria-valuenow',
    '100',
  )
  await page.getByRole('link', { name: 'Kalendarz', exact: true }).click()
  await expect(task).toBeChecked()
  await page.getByRole('link', { name: 'Dzisiaj' }).click()
  await page.reload()
  await expect(task).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Spacer' })).toHaveCount(0)
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})

test('reset needs the exact phrase and final confirmation and leaves theme, unrelated storage and the app intact', async ({
  page,
}) => {
  await page.goto('/')
  await daily(page, 'Spacer')
  await page.evaluate(() => localStorage.setItem('another-app', 'safe'))
  await settings(page)
  await page.getByRole('switch').check()
  await button(page, 'Usuń wszystkie dane').click()
  const phrase = page.getByLabel(/wpisz USUŃ/)
  await phrase.fill('USUN')
  await expect(button(page, 'Dalej')).toBeDisabled()
  await phrase.fill('USUŃ')
  await button(page, 'Dalej').click()
  const confirm = page.getByRole('alertdialog')
  await confirm.getByRole('button', { name: 'Anuluj' }).click()
  await closeSheet(page)
  await expect(button(page, /^Moje aktywności \d+$/)).toContainText('1')
  await button(page, 'Usuń wszystkie dane').click()
  await expect(phrase).toHaveValue('')
  await phrase.fill('USUŃ')
  await button(page, 'Dalej').click()
  await confirm.getByRole('button', { name: 'Usuń wszystkie dane' }).click()
  await expect(button(page, /^Moje aktywności \d+$/)).toContainText('0')
  await expect(page.getByRole('switch')).toBeChecked()
  expect(await page.evaluate(() => localStorage.getItem('another-app'))).toBe('safe')
  await page.getByRole('link', { name: 'Dzisiaj' }).click()
  await page.reload()
  await expect(page.getByText('Zaplanuj swój pierwszy dzień.')).toBeVisible()
  await daily(page, 'Nowy plan')
})

test('shows local limits and uses the storage permission only on request in both themes', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'storage', {
      value: {
        estimate: async () => ({ usage: 1048576, quota: 10000000 }),
        persisted: async () => false,
        persist: async () => {
          sessionStorage.setItem('requested', 'yes')
          return false
        },
      },
    })
  })
  await page.goto('/settings')
  for (const theme of ['light', 'dark']) {
    if (theme === 'dark') await page.getByRole('switch').check()
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
    for (const width of [320, 402, 768]) {
      await page.setViewportSize({ width, height: width === 320 ? 568 : 874 })
      await button(page, 'Pamięć lokalna').click()
      await expect(page.getByText('1 MiB')).toBeVisible()
      await expect(button(page, 'Poproś o trwałą pamięć')).toBeVisible()
      expect(await page.evaluate(() => sessionStorage.getItem('requested'))).toBeNull()
      await button(page, 'Poproś o trwałą pamięć').click()
      await expect(page.getByRole('status')).toContainText('nie przyznała')
      expect(await page.evaluate(() => sessionStorage.getItem('requested'))).toBe('yes')
      await page.evaluate(() => sessionStorage.removeItem('requested'))
      await closeSheet(page)
      expect(
        await page.evaluate(() => {
          const main = document.querySelector('main')!
          main.scrollTop = main.scrollHeight
          const actions = Array.from(main.querySelectorAll('button'))
          return (
            main.scrollWidth <= main.clientWidth &&
            actions.every((item) => item.getBoundingClientRect().height >= 44) &&
            actions.at(-1)!.getBoundingClientRect().bottom <=
              document.querySelector('nav')!.getBoundingClientRect().top
          )
        }),
      ).toBe(true)
    }
  }
})

test('handles a cancelled or rejected file share and keeps a working download fallback', async ({
  page,
}) => {
  await page.addInitScript(() => {
    let attempts = 0
    Object.defineProperties(navigator, {
      canShare: { value: (data: ShareData) => data.files?.[0]?.type === 'application/json' },
      share: {
        value: async (data: ShareData) => {
          if (!data.files?.length) throw new Error('Missing file')
          if (!attempts++) throw new DOMException('Cancelled', 'AbortError')
          throw new DOMException('Unavailable', 'NotAllowedError')
        },
      },
    })
  })
  await page.goto('/settings')
  await button(page, /^Eksportuj dane /).click()
  await button(page, 'Udostępnij plik').click()
  await expect(page.getByRole('status')).toContainText('Anulowano')
  await button(page, 'Udostępnij plik').click()
  await expect(page.getByRole('alert')).toContainText('Spróbuj go pobrać')
  expect(await page.evaluate(() => localStorage.getItem('daily.lastExport'))).toBeNull()
  const file = page.waitForEvent('download')
  await button(page, 'Pobierz plik JSON').click()
  expect((await file).suggestedFilename()).toContain('daily-backup-')
})

test('restores a multi-batch history offline and renders imported names as text', async ({
  page,
  context,
}) => {
  test.setTimeout(60000)
  await page.clock.setFixedTime(monday)
  await page.goto('/settings')
  await page.getByText('Planer jest gotowy do pracy offline.').waitFor()
  await context.setOffline(true)
  const file = await download(page)
  const backup = JSON.parse(file.buffer.toString())
  const id = crypto.randomUUID()
  const name = '<b>Spacer</b>'
  const createdAt = new Date(2024, 0, 1, 12).getTime()
  backup.data.activities = [
    {
      id,
      name,
      type: 'daily',
      startDate: '2024-01-01',
      createdAt,
      updatedAt: createdAt,
      sortOrder: 0,
    },
  ]
  backup.data.completions = [...localDates('2024-01-01', '2026-01-05')].map((date) => ({
    id: crypto.randomUUID(),
    date,
    activityId: id,
    createdAt,
  }))
  await choose(page, { ...file, buffer: Buffer.from(JSON.stringify(backup)) })
  await button(page, 'Zastąp dane').click()
  await expect(page.getByRole('dialog')).toHaveCount(0, { timeout: 45000 })
  await page.goto('/')
  await expect(page.getByRole('checkbox', { name, exact: true })).toBeChecked()
  await expect(page.locator('b')).toHaveCount(0)
  await page.getByRole('link', { name: 'Statystyki' }).click()
  await button(page, 'Wszystko').click()
  await expect(page.getByText('Wykonano 736 z 736')).toBeVisible()
})

test('coordinates a replacement with an open tab and discards stale activity drafts', async ({
  page,
  context,
}) => {
  await page.goto('/settings')
  const empty = await download(page)
  const other = await context.newPage()
  await other.goto('/')
  await daily(other, 'Stary plan')
  await button(other, 'Dodaj nową aktywność').click()
  await expect(other.getByRole('dialog')).toBeVisible()
  await page.bringToFront()
  await expect(button(page, /^Moje aktywności \d+$/)).toContainText('1')
  await choose(page, empty)
  await page.getByRole('dialog').getByRole('checkbox').check()
  await other.evaluate(async () => {
    await new Promise<void>((ready) => {
      void navigator.locks.request(
        'DailyTestDB:writes',
        () =>
          new Promise<void>((release) => {
            window.addEventListener('release-test-lock', () => release(), { once: true })
            ready()
          }),
      )
    })
  })
  await button(page, 'Zastąp dane').click()
  await expect(page.getByRole('alert')).toContainText('Trwa zapis')
  await other.evaluate(() => window.dispatchEvent(new Event('release-test-lock')))
  await button(page, 'Zastąp dane').click()
  await expect(button(page, /^Moje aktywności \d+$/)).toContainText('0')
  await other.bringToFront()
  await expect(other.getByRole('dialog')).toHaveCount(0)
  await expect(other.getByText('Zaplanuj swój pierwszy dzień.')).toBeVisible()
  await other.close()
})
