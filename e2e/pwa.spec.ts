import { readdir, readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { button, daily } from './activities'

const buildDir = 'node_modules/.tmp/daily-e2e'

test('recovers from a missing offline chunk without resetting the planner', async ({
  page,
  context,
}) => {
  await page.goto('/')
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await daily(page, 'Zachowaj')
  // Simulate partial eviction in this fresh test context only.
  const removed = await page.evaluate(async () => {
    for (const key of await caches.keys()) {
      const cache = await caches.open(key)
      const calendar = (await cache.keys()).find((entry) =>
        /\/CalendarPage-[^/]+\.js$/.test(entry.url),
      )
      if (calendar) return cache.delete(calendar)
    }
    return false
  })
  expect(removed).toBe(true)
  await context.setOffline(true)
  await page.getByRole('link', { name: 'Kalendarz', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Nie można wczytać części aplikacji')
  await context.setOffline(false)
  await button(page, 'Odśwież aplikację').click()
  await expect(page.getByRole('checkbox', { name: 'Zachowaj' })).toBeVisible()
})

test('ships the stable manifest, masked and standard icons and a complete application precache', async ({
  page,
  request,
}) => {
  await page.goto('/')
  const link = page.locator('link[rel="manifest"]')
  await expect(link).toHaveAttribute('href', '/manifest.webmanifest')
  await expect(page.locator('meta[name=viewport]')).toHaveAttribute(
    'content',
    'width=device-width, initial-scale=1, viewport-fit=cover',
  )
  const manifest = await (await request.get('/manifest.webmanifest')).json()
  expect(manifest).toMatchObject({
    id: '/',
    start_url: '/',
    scope: '/',
    name: 'Daily.',
    short_name: 'Daily.',
    display: 'standalone',
    orientation: 'portrait',
    lang: 'pl-PL',
    background_color: '#F7F8F3',
    theme_color: '#F7F8F3',
  })
  const icons = [
    ['apple-touch-icon.png', 180],
    ['favicon-16.png', 16],
    ['favicon-32.png', 32],
  ] as const
  expect(manifest.icons).toHaveLength(4)
  for (const size of [192, 512]) {
    for (const purpose of ['maskable', 'any']) {
      const src = '/' + (purpose === 'any' ? 'icon' : 'maskable') + '-' + size + '.png'
      expect(manifest.icons).toContainEqual({
        src,
        sizes: size + 'x' + size,
        type: 'image/png',
        purpose,
      })
      const png = await (await request.get(src)).body()
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([size, size])
    }
  }
  for (const [name, size] of icons) {
    await expect(page.locator('link[href="/' + name + '"]')).toHaveCount(1)
    const png = await readFile(buildDir + '/' + name)
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([size, size])
  }
  const worker = await readFile(buildDir + '/sw.js', 'utf8')
  expect(worker).toContain('SKIP_WAITING')
  expect(worker).not.toContain('indexedDB')
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  const cached = await page.evaluate(async () => {
    const entries = await Promise.all(
      (await caches.keys()).map(async (key) => (await caches.open(key)).keys()),
    )
    return entries
      .flat()
      .map((entry) => new URL(entry.url).pathname)
      .sort()
  })
  const files = (await readdir(buildDir, { recursive: true })).map((file) =>
    file.replaceAll('\\', '/'),
  )
  const assets = files.filter(
    (file) =>
      !file.startsWith('workbox-') &&
      !['sw.js', 'assets', '404.html', '_headers', '_redirects'].includes(file),
  )
  expect(cached).toEqual(assets.map((file) => '/' + file).sort())
  expect(cached.some((file) => file.includes('CompletionTrend'))).toBe(true)
  expect(cached.some((file) => file.includes('SettingsPage'))).toBe(true)
})

test('keeps the Apple icon opaque and the maskable calendar inside the safe circle', async ({
  page,
}) => {
  await page.goto('/')
  for (const file of ['apple-touch-icon.png', 'maskable-192.png', 'maskable-512.png']) {
    const { opaque, radius } = await page.evaluate(async (file) => {
      const icon = new Image()
      icon.src = '/' + file
      await icon.decode()
      const canvas = document.createElement('canvas')
      const size = icon.naturalWidth
      canvas.width = canvas.height = size
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Canvas unavailable')
      context.drawImage(icon, 0, 0)
      const pixels = context.getImageData(0, 0, size, size).data
      let radius = 0
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i + 3] !== 255) return { opaque: false, radius }
        if (pixels[i] === pixels[0] && pixels[i + 1] === pixels[1] && pixels[i + 2] === pixels[2])
          continue
        const x = ((i / 4) % size) + 0.5 - size / 2
        const y = Math.floor(i / 4 / size) + 0.5 - size / 2
        radius = Math.max(radius, Math.hypot(x, y) / size)
      }
      return { opaque: true, radius }
    }, file)
    expect(opaque, file).toBe(true)
    expect(radius, file).toBeGreaterThan(0)
    if (file.startsWith('maskable')) expect(radius, file).toBeLessThanOrEqual(0.4)
  }
})

test('starts offline, edits, exports, restores and reconnects with history and theme intact', async ({
  page,
  context,
}) => {
  await page.goto('/settings')
  await expect(page.getByText('Planer jest gotowy do pracy offline.')).toBeVisible()
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('switch').check()
  await page.goto('/')
  await daily(page, 'Dziennik')
  const task = page.getByRole('checkbox', { name: 'Dziennik' })
  await task.click()
  await expect(task).toBeChecked()
  await page.goto('/statistics')
  await expect(page.getByRole('progressbar', { name: 'Realizacja zadań' })).toHaveAttribute(
    'aria-valuenow',
    '100',
  )
  await page.goto('/settings')
  await button(page, /^Eksportuj dane /).click()
  const download = page.waitForEvent('download')
  await button(page, 'Pobierz plik JSON').click()
  const backup = await download
  const buffer = await readFile(await backup.path())
  expect(JSON.parse(buffer.toString()).data.completions).toHaveLength(1)
  await button(page, 'Zamknij').click()
  await page.goto('/calendar')
  await expect(task).toBeChecked()
  await task.click()
  await expect(task).not.toBeChecked()
  await page.goto('/settings')
  await button(page, /^Importuj dane /).click()
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: backup.suggestedFilename(), mimeType: 'application/json', buffer })
  await page.getByRole('dialog').getByRole('checkbox').check()
  await button(page, 'Zastąp dane').click()
  await expect(page.getByText('Przywrócono dane z kopii.')).toBeVisible()
  await context.setOffline(false)
  await page.goto('/')
  await expect(task).toBeChecked()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', /^#141c18$/i)
})

test('offers a browser install only for a captured prompt and hides guidance in standalone mode', async ({
  page,
  browserName,
}) => {
  await page.goto('/settings')
  const title = page.getByRole('heading', { name: 'Instalacja' })
  await expect(button(page, /^Moje aktywności \d+$/)).toBeVisible()
  if (browserName === 'webkit') {
    await expect(title).toBeVisible()
    await expect(page.getByText(/Wybierz „Dodaj do ekranu/)).toBeVisible()
  } else {
    await page.evaluate(() => {
      const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
        prompt: async () => sessionStorage.setItem('install', 'requested'),
      })
      window.dispatchEvent(event)
    })
    await button(page, 'Zainstaluj Daily.').click()
    expect(await page.evaluate(() => sessionStorage.getItem('install'))).toBe('requested')
    await expect(button(page, 'Zainstaluj Daily.')).toHaveCount(0)
  }
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
  await page.reload()
  await expect(button(page, /^Moje aktywności \d+$/)).toBeVisible()
  await expect(title).toHaveCount(0)
})

test('crosses Sunday midnight after suspension and refreshes the week without losing a draft', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date(2026, 0, 11, 23, 59))
  await page.goto('/')
  await daily(page, 'Wieczór')
  const task = page.getByRole('checkbox', { name: 'Wieczór' })
  await task.click()
  await expect(task).toBeChecked()
  await button(page, 'Dodaj nową aktywność').click()
  await page.getByRole('button', { name: /Codzienna aktywność/ }).click()
  const name = page.getByLabel('Nazwa', { exact: true })
  await name.fill('Poranek')
  await page.clock.setFixedTime(new Date(2026, 0, 12, 8))
  await page.evaluate(() => window.dispatchEvent(new Event('pageshow')))
  await expect(name).toHaveValue('Poranek')
  await button(page, 'Dodaj aktywność').click()
  const today = page.locator('button[aria-current="date"]')
  await expect(today).toHaveAccessibleName('Pon 12')
  await expect(today).toHaveAccessibleDescription('poniedziałek, 12 stycznia')
  await expect(task).not.toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Poranek' })).toBeVisible()
  await page.goto('/calendar?date=2026-01-11')
  await expect(task).toBeChecked()
})
