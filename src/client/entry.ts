import {Clipboard} from '@effect/platform-browser'
import {Effect, Layer, Schema} from 'effect'
import {Router} from 'effect/ui'
import {BrowserRouter, HtmlHydrate} from 'effect/ui/html'

import {App} from './App.ts'
import {AppRoute} from './routes.ts'

const State = Schema.fromJsonString(
  Schema.Record(Schema.String, Schema.Unknown)
)

const Main = Layer.unwrap(
  Effect.gen(function* () {
    const root = yield* Effect.fromNullishOr(document.getElementById('root'))
    const state = yield* Schema.decodeUnknownEffect(State)(
      document.getElementById('state')?.textContent
    )
    return HtmlHydrate.hydrate(App, Router.props(AppRoute), root, state)
  })
).pipe(
  Layer.provide([BrowserRouter.layer({routes: AppRoute}), Clipboard.layer])
)

Effect.runFork(Layer.launch(Main))
