import {Context, Effect, Layer, Predicate, Schema} from 'effect'
import {
  HttpEffect,
  HttpRouter,
  type HttpServerError,
  HttpServerRequest,
  HttpServerResponse,
  HttpStaticServer,
} from 'effect/http'

import {policy} from './policy.ts'

const CLIENT_DIRECTORY = 'dist/client'
const SERVER_ENTRY = new URL('../../dist/server/index.js', import.meta.url)

class BuildError extends Schema.TaggedError<BuildError>()('BuildError', {
  cause: Schema.Defect(),
}) {
  override get message(): string {
    return `could not load ${SERVER_ENTRY.pathname}; run \`npm run build\` first`
  }
}

type Handler = (request: Request) => Promise<Response>
type Dispose = () => Promise<void>

const ServerEntry = Schema.Struct({
  handler: Schema.declare((u): u is Handler => Predicate.isFunction(u)),
  dispose: Schema.declare((u): u is Dispose => Predicate.isFunction(u)),
})

class Pages extends Context.Service<
  Pages,
  {
    readonly page: Effect.Effect<
      HttpServerResponse.HttpServerResponse,
      HttpServerError.HttpServerError,
      HttpServerRequest.HttpServerRequest
    >
  }
>()('thisishugo/Pages') {
  static readonly layer = Layer.effect(
    Pages,
    Effect.acquireRelease(
      Effect.tryPromise((): Promise<unknown> => import(SERVER_ENTRY.href)).pipe(
        Effect.flatMap(Schema.decodeUnknownEffect(ServerEntry)),
        Effect.mapError((cause) => new BuildError({cause}))
      ),
      ({dispose}) => Effect.promise(dispose)
    ).pipe(
      Effect.map(({handler}) => {
        const render = HttpEffect.fromWebHandler(handler)
        // NOTE: The WHATWG Request constructor rejects TRACE, so it is refused before a Request is built.
        const page = HttpServerRequest.HttpServerRequest.use(({method}) => {
          if (method === 'TRACE') {
            return Effect.succeed(
              HttpServerResponse.empty({
                status: 405,
                headers: {allow: 'GET, HEAD'},
              })
            )
          }
          return render
        })
        return Pages.of({page})
      })
    )
  )
}

const Routes = HttpRouter.use(
  Effect.fn(function* (router) {
    const {page} = yield* Pages

    const assets = yield* HttpStaticServer.make({
      root: CLIENT_DIRECTORY,
      cacheControl: 'public, max-age=31536000, immutable',
    })
    const files = yield* HttpStaticServer.make({
      root: CLIENT_DIRECTORY,
      cacheControl: 'public, max-age=0, must-revalidate',
      // NOTE: With an index, a directory gains a trailing slash that the page router redirects away again.
      index: undefined,
    })

    yield* router.add('*', '/', page)
    yield* router.add('GET', '/assets/*', assets)
    yield* router.add(
      'GET',
      '/*',
      files.pipe(
        Effect.catchReason('HttpServerError', 'RouteNotFound', () => page)
      )
    )
  })
)

export const ProductionServer = HttpRouter.serve(Routes, {
  middleware: policy,
}).pipe(Layer.provide(Pages.layer))
