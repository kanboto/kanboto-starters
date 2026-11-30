<script setup lang="ts">
const { appName } = useRuntimeConfig().public
// The site's logo, when the project has one (`app/assets/brand/`): the navigation of the block library shows it,
// and its white version on dark grounds. Without it, the navigation writes the name.
const brand = import.meta.glob<string>('./assets/brand/{logo,logo-white,favicon}.{svg,png}', { query: '?url', import: 'default', eager: true })
const touch = import.meta.glob<string>('./assets/brand/apple-touch-icon.png', { query: '?url', import: 'default', eager: true })
const asset = (stem: string) => Object.entries({ ...brand, ...touch }).find(([path]) => path.split('/').pop()?.split('.')[0] === stem)?.[1]
provide('kb:logo', { src: asset('logo') ?? '', inverse: asset('logo-white') ?? '' })
// Its icons, in the same folder: the browser tab and the phone's home screen. Without them, the tab shows the
// icon drawn from the name (`/favicon.svg`).
const favicon = asset('favicon')
const site = useSiteConfig()
const route = useRoute()
// The page's address on the site, without its query string.
const canonical = withSiteUrl(computed(() => route.path))

// Each page sets its own title and description (`useSeoMeta`); the root adds what every page shares.
useHead({
  titleTemplate: title => (title && title !== appName ? `${title} · ${appName}` : appName),
  htmlAttrs: { lang: site.defaultLocale },
  link: [
    favicon?.includes('.png') ? { rel: 'icon', type: 'image/png', href: favicon } : { rel: 'icon', type: 'image/svg+xml', href: favicon ?? '/favicon.svg' },
    ...(asset('apple-touch-icon') ? [{ rel: 'apple-touch-icon' as const, href: asset('apple-touch-icon') }] : []),
    { rel: 'canonical', href: canonical },
  ],
})
useSeoMeta({
  ogSiteName: appName,
  ogType: 'website',
  ogUrl: canonical,
  ogLocale: site.defaultLocale,
  twitterCard: 'summary_large_image',
})
// The share image: the page's title and description, drawn in the design's colours and fonts. Declared on the
// server only: crawlers read it there, and the signed-in area (rendered in the browser) has none.
if (import.meta.server) {
  defineOgImage('Page')
}
</script>

<template>
  <NuxtPage />
</template>

<style>
/* Every value comes from `assets/design/tokens.css`: never a colour, font or size written here. */
html,
body {
  margin: 0;
  color: var(--color-text);
  background: var(--color-bg);
  font-family: var(--font-body);
  line-height: var(--leading-body);
  -webkit-font-smoothing: antialiased;
}

/* Never on `html`: the root keeps the reader's own text size, which every `rem` follows. */
body {
  font-size: var(--text-base);
}
</style>
