/**
 * Made-up data of the demo mode (`useDemo()`): what `useApi()` answers instead of the backend, by method and
 * path. A `:name` segment matches any value. A value is returned as is; a function receives the path
 * parameters, the query and the body sent.
 *
 *   'GET /api/v1/items': [{ id: 1, name: 'First item' }],
 *   'GET /api/v1/items/:id': ({ params }) => ({ id: Number(params.id), name: 'First item' }),
 *
 * A read without a fixture fails with a 404, so the page shows its error state. A write without a fixture
 * succeeds and changes nothing. Nothing here is real: never a real name, address or credential.
 */
import type { DemoFixtures } from './respond'

export const fixtures: DemoFixtures = {
  'GET /api/v1/items': [
    { id: 1, name: 'First item' },
    { id: 2, name: 'Second item' },
  ],
}
