/**
 * Runtime contract, against the production build served by Node.js as in the image: server-side rendering,
 * probes, metrics, JSON logs and graceful shutdown. No network: the server listens on 127.0.0.1.
 */
import { fileURLToPath } from 'node:url'
import { $fetch, fetch, getServerLogs, setup, useTestContext } from '@nuxt/test-utils/e2e'
import { describe, expect, it } from 'vitest'

await setup({
  rootDir: fileURLToPath(new URL('..', import.meta.url)),
  env: {
    NUXT_PUBLIC_APP_NAME: 'Acme Console',
    NUXT_APP_SECRET: 'a-test-secret-of-at-least-32-characters',
    LOG_LEVEL: 'info',
    DRAIN_DELAY_S: '1',
    SHUTDOWN_TIMEOUT_S: '5',
  },
})

function logs(): Record<string, unknown>[] {
  return getServerLogs()
    .flatMap(chunk => String(chunk).split('\n'))
    .filter(line => line.trim())
    .map(line => JSON.parse(line))
}

describe('home page', () => {
  it('is rendered on the server from its page document, block by block', async () => {
    const html = await $fetch<string>('/')
    expect(html).toMatch(/<h1[^>]*>\s*Keep every item on track\s*<\/h1>/)
    expect(html).toContain('<title>Keep every item on track · Acme Console</title>')
    expect(html).toContain('<link rel="icon" type="image/svg+xml" href="/favicon.svg">')
    expect(html).toMatch(/<div class="kb-root @container" data-kb-page="home"/)
    expect(html).toMatch(/<a href="#steps-1"[^>]* data-kb-field="primary"/)
    expect(html).toMatch(/<li data-kb-field="items" data-kb-item="0"/)
    const blocks = [...html.matchAll(/data-kb-block="([^"]+)" data-kb-type="([^"]+)"/g)].map(([, id, type]) => [id, type])
    expect(blocks).toEqual([
      ['nav', 'nav'],
      ['hero-1', 'hero'],
      ['features-1', 'features'],
      ['steps-1', 'steps'],
      ['faq-1', 'faq'],
      ['cta-1', 'cta'],
      ['footer', 'footer'],
    ])
  })

  it('has an icon drawn from the name, served as a route of its own', async () => {
    const icon = await fetch('/favicon.svg')
    expect(icon.headers.get('content-type')).toBe('image/svg+xml')
    expect(await icon.text()).toMatch(/>A<\/text><\/svg>$/)
    const legacy = await fetch('/favicon.ico', { redirect: 'manual' })
    expect([legacy.status, legacy.headers.get('location')]).toEqual([301, '/favicon.svg'])
    expect(await $fetch<string>('/metrics')).toMatch(/^http_requests_total\{method="GET",route="\/favicon\.svg",status="200"\} \d+$/m)
  })
})

describe('search engines, outside production', () => {
  it('keep every page out of the index unless the environment says otherwise', async () => {
    expect(await $fetch<string>('/robots.txt')).toMatch(/^Disallow: \/$/m)
    const home = await fetch('/')
    expect(home.headers.get('x-robots-tag')).toBe('noindex, nofollow')
    expect(await home.text()).toContain('<meta name="robots" content="noindex, nofollow">')
  })
})

describe('without Kanboto\'s address', () => {
  it('loads no script of Kanboto, and measures nothing', async () => {
    const html = await $fetch<string>('/')
    expect(html).not.toContain('kanboto.js')
    expect(html).not.toContain('data-website-id')
  })
})

describe('probes', () => {
  it('answers liveness and readiness', async () => {
    expect(await $fetch('/healthz')).toEqual({ status: 'ok' })
    expect(await $fetch('/readyz')).toEqual({ status: 'ok' })
  })
})

describe('metrics', () => {
  it('exposes runtime and request metrics, labelled by route pattern', async () => {
    const html = await (await fetch('/')).text()
    await fetch(html.match(/\/_nuxt\/[\w.-]+\.js/)![0]) // a file of the build
    await fetch('/_nuxt/gone-since-last-build.js') // a client still on a previous build
    await fetch('/no/such/page/42?token=abc')
    await fetch('/healthz')
    const response = await fetch('/metrics')
    expect(response.headers.get('content-type')).toMatch(/^text\/plain/)
    const text = await response.text()
    expect(text).toMatch(/^http_requests_total\{method="GET",route="\/",status="200"\} \d+$/m)
    expect(text).toMatch(/^http_requests_total\{method="GET",route="unmatched",status="404"\} \d+$/m)
    expect(text).toMatch(/^http_requests_total\{method="GET",route="\/_nuxt\/\*\*",status="200"\} \d+$/m)
    expect(text).toMatch(/^http_requests_total\{method="GET",route="\/_nuxt\/\*\*",status="404"\} \d+$/m)
    expect(text).not.toContain('route="static"')
    expect(text).toContain('# TYPE http_request_duration_seconds histogram')
    expect(text).toContain('# TYPE nodejs_eventloop_lag_seconds gauge')
    expect(text).not.toMatch(/^# TYPE \w+_total gauge$/m) // Prometheus's linter rejects it
    expect(text).not.toContain('/no/such/page')
    expect(text).not.toContain('route="/healthz"')
  })
})

describe('logs', () => {
  it('are JSON, with no line per request (the proxy writes it) and no query string', async () => {
    const response = await fetch('/?email=someone@example.com', { headers: { 'x-request-id': 'req-123' } })
    expect(response.headers.get('x-request-id')).toBe('req-123')

    const lines = logs()
    expect(lines.some(line => String(line.message).startsWith('Listening on'))).toBe(true)
    expect(lines.some(line => line.request_id === 'req-123')).toBe(false)
    expect(JSON.stringify(lines)).not.toContain('someone@example.com')
  })

  it('generate a request id when the caller sends none or an invalid one', async () => {
    const response = await fetch('/', { headers: { 'x-request-id': 'not valid!' } })
    expect(response.headers.get('x-request-id')).toMatch(/^[0-9a-f]{32}$/)
  })
})

describe('robots', () => {
  it('get one line and a count per page visited, with the path but never the query string', async () => {
    const googlebot = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'
    const html = await (await fetch('/?utm=campaign', { headers: { 'user-agent': googlebot, 'x-request-id': 'bot-1' } })).text()
    await fetch(html.match(/\/_nuxt\/[\w.-]+\.js/)![0], { headers: { 'user-agent': googlebot } }) // a file of the build
    await fetch('/no/such/page', { headers: { 'user-agent': 'GPTBot/1.2 (+https://openai.com/gptbot)' } })
    await fetch('/', { headers: { 'user-agent': 'Mozilla/5.0 (Macintosh) Safari/605.1.15' } })

    const visits = logs().filter(line => line.message === 'crawler visit')
    expect(visits).toEqual([
      expect.objectContaining({ logger: 'crawler', declared_bot: 'googlebot', path: '/', route: '/', status: 200, request_id: 'bot-1' }),
      expect.objectContaining({ declared_bot: 'gptbot', path: '/no/such/page', route: 'unmatched', status: 404 }),
    ])
    expect(JSON.stringify(visits)).not.toContain('utm')

    const text = await (await fetch('/metrics')).text()
    expect(text).toMatch(/^crawler_requests_total\{bot="googlebot",status="200"\} 1$/m)
    expect(text).toMatch(/^crawler_requests_total\{bot="gptbot",status="404"\} 1$/m)
  })
})

describe('shutdown', () => {
  it('fails readiness first, keeps serving while draining, then exits with code 0', async () => {
    const server = useTestContext().serverProcess!
    const exited = new Promise<number | null>(resolve => server.process!.once('exit', code => resolve(code)))
    server.process!.kill('SIGTERM')
    await expect.poll(async () => (await fetch('/readyz')).status).toBe(503)
    expect(await $fetch('/readyz', { ignoreResponseError: true })).toEqual({ status: 'stopping' })
    expect((await fetch('/')).status).toBe(200)

    expect(await exited).toBe(0)
    const messages = logs().map(line => line.message)
    expect(messages).toEqual(expect.arrayContaining(['draining', 'stopping', 'stopped']))
  })
})
