/** Answers a call of `useApi()` from the fixtures of the demo mode, without any request. */
export interface DemoCall {
  params: Record<string, string>
  query: Record<string, unknown>
  body: unknown
}

export type DemoFixtures = Record<string, unknown | ((call: DemoCall) => unknown)>

export class DemoMissing extends Error {
  statusCode = 404
  constructor(route: string) {
    super(`No demo fixture for ${route}`)
  }
}

function match(pattern: string, path: string): Record<string, string> | undefined {
  const wanted = pattern.split('/')
  const given = path.split('/')
  if (wanted.length !== given.length) return undefined
  const params: Record<string, string> = {}
  for (const [index, part] of wanted.entries()) {
    const value = given[index]!
    if (part.startsWith(':')) params[part.slice(1)] = decodeURIComponent(value)
    else if (part !== value) return undefined
  }
  return params
}

/** The fixture of that call. A write without one succeeds with nothing; a read without one is a 404. */
export function respond(
  fixtures: DemoFixtures,
  request: string,
  options: { method?: string, query?: Record<string, unknown>, body?: unknown } = {},
): unknown {
  const method = (options.method ?? 'GET').toUpperCase()
  const url = new URL(request, 'http://demo.invalid')
  const path = url.pathname.replace(/\/+$/, '') || '/'
  const query = { ...Object.fromEntries(url.searchParams), ...options.query }
  for (const [key, fixture] of Object.entries(fixtures)) {
    const [verb, pattern] = key.split(' ')
    const params = verb === method && pattern ? match(pattern, path) : undefined
    if (!params) continue
    const answer = typeof fixture === 'function' ? fixture({ params, query, body: options.body }) : fixture
    return structuredClone(answer)
  }
  if (method === 'GET' || method === 'HEAD') throw new DemoMissing(`${method} ${path}`)
  return null
}
