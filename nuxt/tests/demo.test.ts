/**
 * Demo mode: `useApi()` answers from the fixtures, without any request. A read without a fixture is a 404, a
 * write without one succeeds and changes nothing.
 */
import { describe, expect, it } from 'vitest'
import { DemoMissing, respond } from '../app/demo/respond'
import type { DemoFixtures } from '../app/demo/respond'

const fixtures: DemoFixtures = {
  'GET /api/v1/items': [{ id: 1, name: 'First item' }],
  'GET /api/v1/items/:id': ({ params, query }) => ({ id: Number(params.id), view: query.view ?? null }),
  'POST /api/v1/items': ({ body }) => ({ id: 3, ...(body as object) }),
}

describe('a call in demo mode', () => {
  it('gets the fixture of its method and path', () => {
    expect(respond(fixtures, '/api/v1/items')).toEqual([{ id: 1, name: 'First item' }])
    expect(respond(fixtures, '/api/v1/items/', { method: 'get' })).toEqual([{ id: 1, name: 'First item' }])
  })

  it('hands the path parameters, the query and the body to a fixture function', () => {
    expect(respond(fixtures, '/api/v1/items/7?view=full')).toEqual({ id: 7, view: 'full' })
    expect(respond(fixtures, '/api/v1/items/7', { query: { view: 'short' } })).toEqual({ id: 7, view: 'short' })
    expect(respond(fixtures, '/api/v1/items', { method: 'POST', body: { name: 'New' } })).toEqual({ id: 3, name: 'New' })
  })

  it('never hands out the fixture itself, so a page cannot change it', () => {
    const first = respond(fixtures, '/api/v1/items') as { name: string }[]
    first[0]!.name = 'Changed'
    expect(respond(fixtures, '/api/v1/items')).toEqual([{ id: 1, name: 'First item' }])
  })

  it('fails a read without a fixture, and lets a write without one succeed', () => {
    expect(() => respond(fixtures, '/api/v1/unknown')).toThrow(DemoMissing)
    expect(respond(fixtures, '/api/v1/items/7', { method: 'DELETE' })).toBeNull()
  })
})
