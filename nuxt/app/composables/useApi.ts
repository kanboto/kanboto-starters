/**
 * Client for the backend API, on the server (SSR) and in the browser alike. Its address and timeout come from
 * the runtime config (`NUXT_PUBLIC_API_BASE_URL`, `NUXT_PUBLIC_API_TIMEOUT_S`), read when the app starts, never
 * baked in at build time: the same image serves every environment.
 *
 *   const { data } = await useAsyncData('items', () => useApi()('/api/v1/items'))
 *
 * In demo mode (`useDemo()`) no request leaves: the answer comes from `app/demo/fixtures.ts`, loaded only then.
 */
export function useApi() {
  const { apiBaseUrl, apiTimeoutS } = useRuntimeConfig().public
  if (!useDemo()) return $fetch.create({ baseURL: apiBaseUrl, timeout: apiTimeoutS * 1000 })
  const demo = async (request: string, options?: { method?: string, query?: Record<string, unknown>, body?: unknown }) => {
    const [{ fixtures }, { respond }] = await Promise.all([import('~/demo/fixtures'), import('~/demo/respond')])
    return respond(fixtures, request, options)
  }
  return demo as ReturnType<typeof $fetch.create>
}
