import { build, preview } from 'vite'

export default async function setup() {
  await build()
  const server = await preview({ preview: { host: '127.0.0.1' } })
  process.env.PLAYWRIGHT_TEST_BASE_URL = server.resolvedUrls?.local[0]
  return () => server.close()
}
