import {assert, it} from '@effect/vitest'
import {Effect} from 'effect'
import {HttpRouter} from 'effect/http'

import {ORIGIN} from '../client/site.ts'
import entry from './entry.ts'

const respond = (path: string, init?: RequestInit) =>
  Effect.acquireUseRelease(
    Effect.sync(() => HttpRouter.toWebHandler(entry, {disableLogger: true})),
    ({handler}) =>
      Effect.promise(() => handler(new Request(`${ORIGIN}${path}`, init))),
    ({dispose}) => Effect.promise(dispose)
  )

it.effect('the home page is served as uncached UTF-8 HTML', () =>
  Effect.gen(function* () {
    const response = yield* respond('/')
    assert.strictEqual(response.status, 200)
    assert.strictEqual(
      response.headers.get('cache-control'),
      'private, no-store'
    )
    assert.strictEqual(
      response.headers.get('content-type'),
      'text/html; charset=utf-8'
    )
  })
)

it.effect('/index.html redirects to the home page', () =>
  Effect.gen(function* () {
    const response = yield* respond('/index.html')
    assert.strictEqual(response.status, 301)
    assert.strictEqual(response.headers.get('location'), '/')
  })
)

it.effect('any other path is not found', () =>
  Effect.gen(function* () {
    assert.strictEqual((yield* respond('/nope')).status, 404)
  })
)

it.effect('only the home page names a canonical address', () =>
  Effect.gen(function* () {
    const canonical = `rel="canonical" href="${ORIGIN}"`
    const home = yield* respond('/')
    const missing = yield* respond('/nope')
    assert.include(yield* Effect.promise(() => home.text()), canonical)
    assert.notInclude(
      yield* Effect.promise(() => missing.text()),
      'rel="canonical"'
    )
  })
)

it.effect('methods other than GET and HEAD are not allowed', () =>
  Effect.gen(function* () {
    const response = yield* respond('/', {method: 'POST'})
    assert.strictEqual(response.status, 405)
    assert.strictEqual(response.headers.get('allow'), 'GET, HEAD')
  })
)
