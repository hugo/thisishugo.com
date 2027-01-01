import {execFileSync} from 'node:child_process'

import {NodeHttpServer} from '@effect/platform-node'
import {assert, it} from '@effect/vitest'
import {Effect, Layer} from 'effect'
import {HttpClient} from 'effect/http'
import {beforeAll} from 'vitest'

import {SecurityPolicy} from './policy.ts'
import {ProductionServer} from './production.ts'

beforeAll(() => {
  // NOTE: Vitest sets NODE_ENV to `test`, which Vite would build for.
  execFileSync('npm', ['run', 'build'], {
    env: {...process.env, NODE_ENV: 'production'},
  })
})

it.live('a directory of static files is not found', () =>
  Effect.gen(function* () {
    yield* Layer.build(
      ProductionServer.pipe(Layer.provide(SecurityPolicy.production))
    )
    const response = yield* HttpClient.get('/images')
    assert.strictEqual(response.status, 404)
  }).pipe(Effect.provide(NodeHttpServer.layerTest))
)
