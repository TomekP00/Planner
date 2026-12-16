import { build, preview } from 'vite'

export default async function setup() {
  const config = { mode: 'e2e', build: { outDir: 'node_modules/.tmp/daily-e2e' } }
  await build(config)
  const server = await preview({ ...config, preview: { host: '127.0.0.1' } })
  process.env.PLAYWRIGHT_TEST_BASE_URL = server.resolvedUrls?.local[0]
  return () => server.close()
}
