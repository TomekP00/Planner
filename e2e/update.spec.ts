import { expect, test } from '@playwright/test'
import { begin, button, daily, save } from './activities'

test('updates between two production builds only after consent and keeps local history', async ({
  page,
  context,
}, info) => {
  test.setTimeout(90000)
  const { build, preview } = await import('vite')
  const mode = 'e2e'
  const outDir = 'node_modules/.tmp/daily-previous-' + info.project.name
  await build({
    mode,
    logLevel: 'error',
    build: { outDir },
    plugins: [
      {
        name: 'earlier-release',
        transform(code, id) {
          if (id.endsWith('/src/main.tsx'))
            return code + "\ndocument.documentElement.dataset.release = 'previous'"
        },
      },
    ],
  })
  const host = '127.0.0.1'
  let server = await preview({ mode, build: { outDir }, preview: { host, port: 0 } })
  const url = server.resolvedUrls!.local[0]!
  try {
    await page.goto(url)
    const html = page.locator('html')
    await expect(html).toHaveAttribute('data-release', 'previous')
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    await daily(page, 'Woda')
    const water = page.getByRole('checkbox', { name: 'Woda' })
    await water.click()
    await expect(water).toBeChecked()
    await page.getByRole('link', { name: 'Ustawienia' }).click()
    await page.getByRole('switch').check()
    await page.getByRole('link', { name: 'Dzisiaj' }).click()
    const draft = await begin(page, 'daily', 'Bezpieczny szkic')
    const other = await context.newPage()
    await other.goto(url)
    await expect(other.getByRole('checkbox', { name: 'Woda' })).toBeChecked()
    await page.evaluate(async () => {
      const unrelated = await caches.open('separate-app')
      await unrelated.put('/separate', new Response('keep'))
      localStorage.setItem('another-app', 'safe')
    })

    await server.close()
    server = await preview({
      mode,
      build: { outDir: 'node_modules/.tmp/daily-e2e' },
      preview: { host, port: Number(new URL(url).port), strictPort: true },
    })
    await page.evaluate(async () => {
      await (await navigator.serviceWorker.ready).update()
    })
    await expect(draft).toContainText('Aktualizacja poczeka', { timeout: 15000 })
    const update = button(other, 'Aktualizuj teraz')
    await expect(update).toBeVisible()
    await update.click()
    await expect(other.getByText(/Najpierw zakończ/)).toBeVisible()
    await expect(draft.getByLabel('Nazwa', { exact: true })).toHaveValue('Bezpieczny szkic')
    await other.close()
    await page.bringToFront()
    await save(page)
    await expect(page.getByText('Dostępna aktualizacja')).toBeVisible()
    await expect(page.getByText('Nowa wersja Daily. jest gotowa.')).toBeVisible()
    await button(page, 'Później').click()
    await page.reload()
    await expect(html).toHaveAttribute('data-release', 'previous')
    await expect(water).toBeChecked()
    await page.getByRole('link', { name: 'Ustawienia' }).click()
    const apply = button(page, 'Aktualizuj teraz')
    await expect(apply).toBeVisible()
    await expect(page.getByText('Dostępna aktualizacja')).toHaveCount(0)

    // Hold the repository's write lock as a competing import/reset would.
    await page.evaluate(
      () =>
        new Promise<void>((ready) => {
          void navigator.locks.request(
            'DailyTestDB:writes',
            () =>
              new Promise<void>((release) => {
                window.addEventListener('release-writes', () => release(), { once: true })
                ready()
              }),
          )
        }),
    )
    await apply.click()
    await expect(page.getByText(/Najpierw zakończ/)).toBeVisible()
    await page.evaluate(() => window.dispatchEvent(new Event('release-writes')))
    // Drop one activation message to exercise the timeout and explicit retry.
    await page.evaluate(async () => {
      const worker = (await navigator.serviceWorker.ready).waiting!
      worker.postMessage = () => {
        Reflect.deleteProperty(worker, 'postMessage')
      }
    })
    await apply.click()
    await expect(page.getByText('Aktualizowanie…')).toBeVisible()
    await expect(apply).toBeDisabled()
    await expect(page.getByText(/Nie udało się zastosować aktualizacji/)).toBeVisible({
      timeout: 18000,
    })
    await expect(html).toHaveAttribute('data-release', 'previous')
    let navigations = 0
    page.on('framenavigated', (frame) => {
      if (frame === page.mainFrame()) navigations++
    })
    await apply.click()
    await expect(page.getByText('Planer jest gotowy do pracy offline.')).toBeVisible({
      timeout: 15000,
    })
    await expect(html).not.toHaveAttribute('data-release', 'previous', { timeout: 15000 })
    await expect(page.getByRole('switch')).toBeChecked()
    await expect(page.getByText('Dostępna aktualizacja')).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Ustawienia.' })).toBeVisible()
    expect(
      await page.evaluate(async () => ({
        other: localStorage.getItem('another-app'),
        cache: await (await caches.match('/separate'))?.text(),
        waiting: !!(await navigator.serviceWorker.ready).waiting,
      })),
    ).toEqual({ other: 'safe', cache: 'keep', waiting: false })
    expect(navigations).toBe(1)
    await page.getByRole('link', { name: 'Dzisiaj' }).click()
    await expect(water).toBeChecked()
    await expect(page.getByRole('checkbox', { name: 'Bezpieczny szkic' })).toBeVisible()
    await context.setOffline(true)
    await page.reload()
    await expect(water).toBeChecked()
  } finally {
    await server.close()
  }
})
