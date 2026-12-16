import { URL } from 'node:url'
import { Buffer } from 'node:buffer'
import { readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const dir = new URL('../public/', import.meta.url)
const source = await readFile(new URL('icon.svg', dir), 'utf8')
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  for (const [file, size, maskable] of [
    ['favicon-16', 16],
    ['favicon-32', 32],
    ['apple-touch-icon', 180],
    ['icon-192', 192],
    ['icon-512', 512],
    ['maskable-192', 192, true],
    ['maskable-512', 512, true],
  ]) {
    const png = await page.evaluate(
      async ({ source, size, maskable }) => {
        const image = new globalThis.Image()
        image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(source)
        await image.decode()
        const canvas = globalThis.document.createElement('canvas')
        canvas.width = canvas.height = size
        const context = canvas.getContext('2d', { alpha: false })
        // Sample the SVG's solid background and keep the maskable glyph inside radius 40%.
        context.drawImage(image, 0, 0, size, size)
        if (maskable) {
          const [r, g, b] = context.getImageData(0, 0, 1, 1).data
          context.fillStyle = 'rgb(' + [r, g, b].join(',') + ')'
          context.fillRect(0, 0, size, size)
          const inset = Math.round(size / 10)
          const side = size - 2 * inset
          context.drawImage(image, inset, inset, side, side)
        }
        return canvas.toDataURL('image/png').split(',')[1]
      },
      { source, size, maskable },
    )
    await writeFile(new URL(file + '.png', dir), Buffer.from(png, 'base64'))
  }
} finally {
  await browser.close()
}
