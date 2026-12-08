# AGENTS.md

<!-- kanboto:start -->
## Kanboto rules (Nuxt stack)

This section is maintained by Kanboto: do not edit it by hand, Kanboto updates it through pull requests. The
CI (`kanboto-ci-*`) enforces these rules; a pull request that breaks them does not pass.

### Runtime

- Configuration through environment variables only, each one listed in `.env.example`; no hard-coded value, no
  configuration file in the image. Each service the application calls has its own variable
  (`BILLING_API_URL`).
- Every variable of `.env.example` has, just above it, a comment that tells the person who sets it what it is
  for, then a comment line of keywords: `group:<name>` (`group:tech` for technical settings: pools, timeouts,
  log level), `kind:` among `str`, `int`, `num`, `bool`, `url`, `email`, `enum` (with `enum:a|b|c`), and
  `min:` / `max:` when the value has bounds (length of a `str`). Keywords never go at the end of the
  variable's line, where they would become its value. Kanboto builds the configuration form from them, and
  refuses a delivery whose new or changed variable lacks them.
- Values in `.env.example` are development values. A variable that has no valid default outside development
  gets `secret` on its keyword line for a credential, whose example value is never reused, `required` for any
  other value set per environment (an external service's URL, an account identifier).
- Stateless: nothing is written outside `/tmp` (the image runs on a read-only filesystem); sessions, files and
  caches live in an external service. Several instances run side by side.
- Non-blocking: async drivers (database, HTTP), no blocking call inside an `async` function, a timeout on
  every outbound call; long CPU-bound work goes to a worker through a queue. Other services are called through
  `useApi()` of `app/composables/useApi.ts`, never a client created per request.
- `GET /healthz` (alive), `GET /readyz` (dependencies reachable, `503` during shutdown) and `GET /metrics`
  (Prometheus) stay at the root path, on `PORT`, outside `/api` and `/internal`.
- Graceful shutdown on `SIGTERM` within `SHUTDOWN_TIMEOUT_S`: in-flight work completes.
- JSON logs on stdout, one line per event. Each business event gets an `info` line that says what happened in
  a few words, its identifiers as fields (`order created` with `order_id`, `invoice sent` with `invoice_id`
  and `recipient`). A failure is logged through the logger with its stack trace, never printed. No line per
  HTTP request: the platform's proxy already logs each one.
- Multi-stage image, non-root user, base images pinned by digest.

### Code

Rules in priority order: when two conflict, the first one wins.

1. **Correct first.** The code does what the ticket asks, and its tests prove it.
2. **Simplest that works (KISS, YAGNI).** No abstraction, option, layer or setting for a need that does not
   exist yet. Three plain lines beat a clever helper.
3. **Search before you write (DRY).** Reuse the repository's existing functions, models and helpers. Extract a
   shared function when the same rule appears a third time, not before: duplication is cheaper than the wrong
   abstraction. A business rule is written once.
4. **One reason to change (single responsibility).** A function does one thing and is named after it; a module
   holds one concern. Split a function when it needs a comment to separate its steps.
5. **Abstractions earn their place (SOLID, pragmatically).** An interface, base class or factory only when two
   implementations exist, or a test must substitute one. Prefer plain functions and composition to
   inheritance. Pass dependencies in (arguments, framework dependency injection) rather than reaching for
   globals from business code.
6. **The repository's conventions first.** Structure, naming, error handling and test style follow what is
   already there. A new convention is a decision: say so in the pull request description.
7. **Nothing dead.** No commented-out code, no unused function or parameter, no TODO without a ticket.
   Comments explain why, never what the code already says.

### Search engines

- Every public page is rendered on the server and sets its own `title`, `description`, `ogTitle` and
  `ogDescription` through `useSeoMeta()`, with exactly one `h1`; `app/app.vue` adds what every page shares
  (site name, canonical address, language).
- The signed-in area lives under `/app/`: rendered in the browser, never indexed, left out of the sitemap. A
  public page renders without a session.
- Only production is indexable, decided by `NUXT_PUBLIC_SITE_INDEXABLE`; never force indexing in code. Public
  pages built from data (one per record) are added to the sitemap through a sitemap source.
- Links between pages are `<NuxtLink>` with descriptive text; every image has an `alt`, a `width` and a
  `height`.
- `tests/seo.test.ts` checks every page of the sitemap: extend it, never skip a page to make it pass.

### Design

- Every style value (colour, font, size, spacing, radius, shadow, duration) comes from
  `app/assets/design/tokens.css` through `var(--…)`; never a literal value outside that file. The variable
  names are fixed by Kanboto: a value that is missing is added to `tokens.css` and `tokens.json` together.
- `tokens.css` and `tokens.json` hold the same values: `tokens.json` feeds the fonts (fetched at build time
  from Google Fonts, never at runtime) and the share image. When `.kanboto/design/` holds the project's visual
  direction, its `DESIGN.md` (tokens first, then how to use them), `tokens.css` and `tokens.json` prevail over
  them.
- Every public page has a share image (`og:image`, 1200×630) drawn by `app/components/OgImage/` from its title
  and description; a page changes them with `defineOgImage()`. The template uses token values only.

### Pages

- In a Kanboto run, `.kanboto/PRODUCT.md` says who the product is for, what it does and why, and what it
  refuses to be; `.kanboto/design/<frontend>/MARKETING.md` gives the pages, the journeys and the copy of each
  page, to be used as written; `.kanboto/design/<frontend>/DESIGN.md` gives the visual direction. They prevail
  over any generic taste.
- The note of a page's ticket (`.kanboto/pages/<slug>.md`) gives its goal, its written content and, once it is
  online, the remarks to address.
- `app/components/ui/` holds the shadcn-vue primitives (button, input, dialog…) in the colours of the design
  tokens: use them for controls.
- An image of a page is committed as received, at its original definition, under `public/`, and shown with
  `NuxtImg` (`@nuxt/image`), which serves it as WebP at the width of each screen. Never convert, resize or
  compress an image by hand, and never show one with a plain `img`.
- In a Kanboto run that offers the `generate_image` tool, an image the page needs (opening, atmosphere,
  illustration of a benefit) is asked for with it: describe what it shows and where it goes, it arrives under
  `public/` in the project's visual direction. Never a logo or an image of text.
- The site's logo lives in `app/assets/brand/`, copied as received: `logo.svg` (or `logo.png`),
  `logo-white.svg` for dark grounds, and the icons `favicon.svg` (or `favicon.png`) and
  `apple-touch-icon.png`. The SVG files come from `.kanboto/design/<frontend>/brand/`, the PNG files from the
  ticket's files. The navigation imports the logo from there and `app.vue` declares the icons. Never redraw,
  convert or inline them.
- Every link or button you write carries a `data-kb-track`, unique in its page: a short kebab-case name that
  says what the visitor is after, not what the label reads (`contact`, not `ecrire-a-nous`). Kanboto counts
  clicks by it, so never rename one that has shipped.
- Kanboto loads one script on every page, `kanboto.js`, through `server/plugins/kanboto.ts`: keep the plugin,
  and never set a `Content-Security-Policy` that would block scripts from that address, nor `X-Frame-Options`
  or `frame-ancestors` (the platform sets the framing headers).
- Demo mode (`useDemo()`, on with `?kb_demo=1` where Kanboto enables it) shows the site with made-up data and
  no sign-in: `useApi()` then answers from `app/demo/fixtures.ts` and calls nothing. Every call a page makes
  has its fixture there, updated in the same pull request as the page; the data is invented, never a real
  name, address or credential.
- The backend is reached through `useApi()` only, and every navigation guard or permission check lets
  everything through when `useDemo()` is true: in demo mode every page opens, filled, without a session.

### Commands

- Install: `npm ci`
- Lint, format, types: `npm run lint`, `npm run typecheck`
- Tests: `npm test`
<!-- kanboto:end -->

## This starter

- `app/` is the Vue application, rendered on the server: `app/pages/` holds the pages (file-based routing),
  `app/app.vue` the root component, `app/composables/` the composables.
- Each page is a route file of `app/pages/`. It sets its title and description with `useSeoMeta()` and has
  one `h1`.
  `pages/index.vue` is a placeholder: replace it. A page of the signed-in area is a route under `pages/app/`.
- `app/demo/fixtures.ts` holds the made-up answers of the demo mode, by method and path
  (`'GET /api/v1/items/:id'`). `useApi()` returns them instead of calling the backend when `useDemo()` is true;
  they are loaded only then.
- `app/components/ui/` holds shadcn-vue primitives (button, input, label, table…), styled by shadcn's colour
  classes (`bg-primary`, `text-muted-foreground`…) that `app/assets/css/tailwind.css` maps onto the design
  tokens. Import them from their folder (`import { Button } from '~/components/ui/button'`); add one with
  `npx shadcn-vue@latest add <name>` and drop its `dark:` classes. Write everything else in Tailwind classes
  that read the tokens, never a value outside them.
- Kanboto loads one script on every page, `kanboto.js`, through `server/plugins/kanboto.ts` (when
  `NUXT_PUBLIC_KANBOTO_URL` is set): the inspector of its page review when the page is framed, the audience
  measurement otherwise. Keep the plugin, and never set a `Content-Security-Policy` that would block scripts
  from that address. The framing headers are set by the platform, in front of the site: never set
  `X-Frame-Options` or `frame-ancestors`.
- Audience is measured by Kanboto, without cookies: page views and clicks on links and buttons are reported on
  their own. Add no analytics tool, no tracking code and no cookie banner for it. The legal pages announce it,
  with the words and the link to Kanboto that the page content gives: keep both, never write that the site
  measures nothing.
- The application's name comes from `NUXT_PUBLIC_APP_NAME` (`runtimeConfig.public.appName`), shown on the home
  page and as the page title. When scaffolding a project from this starter, set its default in
  `nuxt.config.ts` and its value in `.env.example` to the project's name.
- Configuration lives in `runtimeConfig` (`nuxt.config.ts`): each key holds a default, overridden at runtime by
  its `NUXT_*` variable, listed in `.env.example` and in the README. Read it with `useRuntimeConfig()`, never
  `process.env` and never a value baked in at build time: one image serves every environment. Keys under
  `public` reach the browser; a secret goes at the top level of `runtimeConfig`, read on the server only.
- Search engines: `@nuxtjs/robots`, `@nuxtjs/sitemap` and `nuxt-schema-org` read `runtimeConfig.public.site`
  (`NUXT_PUBLIC_SITE_*`). Each page sets its title and description with `useSeoMeta()`; `app/app.vue` adds the
  canonical address, the language and the Open Graph defaults, `server/plugins/site.ts` the site's name. When
  scaffolding, set `NUXT_PUBLIC_SITE_DEFAULT_LOCALE` to the language of the pages.
- Design: `app/assets/design/tokens.css` (every style reads it; `app/assets/css/tailwind.css` maps Tailwind's
  theme onto shadcn's variables and holds no value) and `tokens.json` (read by `nuxt.config.ts` for
  the fonts, by the share image template and by the tab icon). The share image is
  `app/components/OgImage/Page.takumi.vue`, declared once in `app/app.vue` (`defineOgImage('Page')`); Takumi
  lays it out like flexbox, with inline styles. Its addresses are signed with `NUXT_APP_SECRET`
  (`runtimeConfig.appSecret`).
- The backend API is called through `useApi()` (`app/composables/useApi.ts`): its address and timeout come
  from the runtime config. Each other service gets its own `NUXT_*` variable.
- `server/` is the Nitro server. `server/routes/` holds the probes and the metrics endpoint;
  `server/plugins/observability.ts` (request id, request log and metrics, error log, JSON console),
  `server/plugins/shutdown.ts` (drain, then Nitro's graceful shutdown), `server/lib/` and
  `app/plugins/route-pattern.server.ts` implement the runtime contracts; keep them.
- Server code logs through `log()` (`server/lib/log.ts`), one JSON line per event, with neither personal data,
  query string nor body. Metrics are labelled by route pattern, never by raw path.
- Nothing is written to disk outside `/tmp`: the image runs on a read-only filesystem.
- Commands: `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.
