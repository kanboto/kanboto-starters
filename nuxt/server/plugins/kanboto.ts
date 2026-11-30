/**
 * The one script Kanboto has every page load: `kanboto.js`, served by Kanboto, which decides the rest on its
 * own. Shown in a frame by Kanboto's page workshop (outside production: nothing else may frame the site), it
 * loads the inspector that tells the workshop what is on the page. On an ordinary visit it loads the audience
 * measurement, when Kanboto gave the collection address and the site (`NUXT_PUBLIC_KANBOTO_AUDIENCE_URL`,
 * `_SITE`): page views and clicks, without cookies. One tag, when `NUXT_PUBLIC_KANBOTO_URL` is set; nothing to
 * write in the pages, and what the site loads can change without touching it.
 */
function address(value: unknown): string | undefined {
  try {
    return typeof value === 'string' && value ? new URL(value).href.replace(/\/$/, '') : undefined
  }
  catch {
    return undefined // not an address
  }
}

export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('render:html', (html, { event }) => {
    const config = useRuntimeConfig(event).public
    const kanboto = address(config.kanbotoUrl)
    if (!kanboto) return
    const collect = address(config.kanbotoAudienceUrl)
    const site = String(config.kanbotoAudienceSite ?? '')
    const audience = collect && /^[\w-]+$/.test(site) ? ` data-audience="${collect}" data-site="${site}"` : ''
    html.head.push(`<script src="${new URL('/kanboto.js', kanboto).href}"${audience} async></script>`)
  })
})
