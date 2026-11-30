/**
 * Demo mode: the site shown with made-up data and no sign-in, for Kanboto's page workshop. On only where
 * `NUXT_PUBLIC_KANBOTO_DEMO` is set (Kanboto sets it outside production only) and the address carries
 * `?kb_demo=1`; once on, it stays on while the visitor moves from page to page.
 *
 * In demo mode `useApi()` answers from `app/demo/fixtures.ts` and never calls the backend. A navigation guard
 * or a permission check lets everything through when `useDemo()` is true.
 */
export function useDemo(): boolean {
  const on = useState('kb-demo', () => false)
  if (!on.value && useRuntimeConfig().public.kanbotoDemo) {
    on.value = useRoute().query.kb_demo === '1'
  }
  return on.value
}
