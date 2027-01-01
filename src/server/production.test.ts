import {execFileSync} from 'node:child_process'

import {NodeHttpServer} from '@effect/platform-node'
import {assert, it} from '@effect/vitest'
import {Effect, Layer} from 'effect'
import {HttpClient, HttpServer} from 'effect/http'
import {type Page, chromium} from 'playwright'
import {beforeAll} from 'vitest'

import {EMAIL} from '../client/site.ts'
import {SecurityPolicy} from './policy.ts'
import {ProductionServer} from './production.ts'

beforeAll(() => {
  // NOTE: Vitest sets NODE_ENV to `test`, which Vite would build for.
  execFileSync('npm', ['run', 'build'], {
    env: {...process.env, NODE_ENV: 'production'},
  })
})

// NOTE: This outlasts the wait for the toast, so a failure names the missing element.
const BROWSER_TIMEOUT = 30_000

const openPage = Effect.gen(function* () {
  yield* Layer.build(
    ProductionServer.pipe(Layer.provide(SecurityPolicy.production))
  )
  const browser = yield* Effect.acquireRelease(
    Effect.promise(() => chromium.launch()),
    (launched) => Effect.promise(() => launched.close())
  )
  const baseURL = yield* HttpServer.addressFormattedWith(Effect.succeed)
  return yield* Effect.promise(() =>
    browser.newPage({
      baseURL,
      permissions: ['clipboard-read', 'clipboard-write'],
    })
  )
})

const copyEmail = async (page: Page) => {
  await page.goto('/')
  await page.getByRole('button', {name: 'Copy email address'}).click()
  await page.getByText('Email copied').waitFor({timeout: 5000})
}

it.live(
  'the built page copies the email address',
  () =>
    Effect.gen(function* () {
      const page = yield* openPage
      yield* Effect.promise(() => copyEmail(page))
      const copied = yield* Effect.promise(() =>
        page.evaluate<string>('navigator.clipboard.readText()')
      )
      assert.strictEqual(copied, EMAIL)
    }).pipe(Effect.provide(NodeHttpServer.layerTest)),
  BROWSER_TIMEOUT
)

it.live(
  'the built page runs without browser errors',
  () =>
    Effect.gen(function* () {
      const page = yield* openPage
      const errors: Array<string> = []
      page.on('pageerror', ({message}) => errors.push(message))
      page.on('console', (message) => {
        if (message.type() === 'error') {
          errors.push(message.text())
        }
      })
      yield* Effect.promise(() => copyEmail(page))
      assert.deepStrictEqual(errors, [])
    }).pipe(Effect.provide(NodeHttpServer.layerTest)),
  BROWSER_TIMEOUT
)

it.live('a directory of static files is not found', () =>
  Effect.gen(function* () {
    yield* Layer.build(
      ProductionServer.pipe(Layer.provide(SecurityPolicy.production))
    )
    const response = yield* HttpClient.get('/images')
    assert.strictEqual(response.status, 404)
  }).pipe(Effect.provide(NodeHttpServer.layerTest))
)
