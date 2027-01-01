import {assert, it} from '@effect/vitest'
import {Cause, Effect, Layer, Logger, Schema} from 'effect'
import {HttpRouter} from 'effect/http'
import {Html} from 'effect/ui/html'
import {layerHttp} from 'effect/ui/html/HtmlServerHttp'

import {AppRoute} from '../client/routes.ts'
import {ORIGIN} from '../client/site.ts'
import {servePages, status} from './pages.ts'

const failure = new Error('broken')

const appWith = (text: () => string) =>
  Html.component({
    name: 'App',
    props: Schema.Struct({route: AppRoute}),
    model: Schema.Null,
    message: Schema.Never,
  }).make({
    init: () => null,
    update: ($) => $.model,
    view: (h) => h.p(text()),
  })

const fail = () => {
  throw failure
}

const respond = (pages: Layer.Layer<never, never, HttpRouter.HttpRouter>) =>
  Effect.acquireUseRelease(
    Effect.sync(() => HttpRouter.toWebHandler(pages, {disableLogger: true})),
    ({handler}) => Effect.promise(() => handler(new Request(ORIGIN))),
    ({dispose}) => Effect.promise(dispose)
  )

it.effect('a page that fails to render is a server error', () =>
  Effect.gen(function* () {
    const pages = servePages(
      layerHttp(appWith(fail), {
        routes: AppRoute,
        document: ({html}) => html,
        status,
      })
    )
    const response = yield* respond(
      pages.pipe(Layer.provideMerge(Logger.layer([])))
    )
    assert.strictEqual(response.status, 500)
  })
)

it.effect('the cause of a page that fails to render is logged once', () =>
  Effect.gen(function* () {
    const logged: Array<unknown> = []
    const capture = Logger.make(({cause}) => {
      logged.push(
        ...cause.reasons.filter(Cause.isDieReason).map(({defect}) => defect)
      )
    })
    const pages = servePages(
      layerHttp(
        appWith(() => 'Hello'),
        {routes: AppRoute, document: fail, status}
      )
    )
    const response = yield* respond(
      pages.pipe(Layer.provideMerge(Logger.layer([capture])))
    )
    assert.strictEqual(response.status, 500)
    assert.deepStrictEqual(logged, [failure])
  })
)
