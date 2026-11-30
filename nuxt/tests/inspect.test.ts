/**
 * Kanboto has every page load one script of its own, `kanboto.js`, which decides the rest (page workshop
 * inspector when framed, audience measurement otherwise): the site only carries its tag, when Kanboto's address
 * is set, with the audience settings Kanboto gave.
 */
import { fileURLToPath } from 'node:url'
import { fetch, setup } from '@nuxt/test-utils/e2e'
import { describe, expect, it } from 'vitest'

const WORKSHOP = 'https://workshop.example.com'

await setup({
  rootDir: fileURLToPath(new URL('..', import.meta.url)),
  env: {
    NUXT_PUBLIC_APP_NAME: 'Acme Console',
    NUXT_PUBLIC_KANBOTO_URL: `${WORKSHOP}/some/path`,
    NUXT_PUBLIC_KANBOTO_DEMO: 'true',
    NUXT_PUBLIC_KANBOTO_AUDIENCE_URL: 'https://stats.example.com/',
    NUXT_PUBLIC_KANBOTO_AUDIENCE_SITE: 'b8128f65-a9e6-47fa-a791-964920a61079',
    NUXT_APP_SECRET: 'a-test-secret-of-at-least-32-characters',
    DRAIN_DELAY_S: '0',
  },
})

/** The demo state the server hands to the browser with that page (Nuxt's payload, values by index). */
async function demo(path: string): Promise<unknown> {
  const html = await (await fetch(path)).text()
  const payload = JSON.parse(html.match(/id="__NUXT_DATA__"[^>]*>(.*?)<\/script>/)![1]!) as unknown[]
  const state = payload.find(entry => typeof entry === 'object' && entry !== null && '$skb-demo' in entry) as Record<string, number>
  return payload[state['$skb-demo']!]
}

describe('with the workshop\'s origin', () => {
  it('loads Kanboto\'s one script from that origin, with the audience settings', async () => {
    const tag = `<script src="${WORKSHOP}/kanboto.js" data-audience="https://stats.example.com" data-site="b8128f65-a9e6-47fa-a791-964920a61079" async></script>`
    const html = await (await fetch('/')).text()
    expect(html).toContain(tag)
    expect(html.match(/<script[^>]+kanboto\.js/g)).toHaveLength(1)
  })

  it('turns the demo mode on for an address that asks for it, and for no other', async () => {
    expect(await demo('/?kb_demo=1')).toBe(true)
    expect(await demo('/')).toBe(false)
  })
})
