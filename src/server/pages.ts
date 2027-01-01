import {Array, Effect, Layer} from 'effect'
import {HttpRouter, HttpServerResponse} from 'effect/http'
import type {HtmlServer} from 'effect/ui/html'

import {AppRoute} from '../client/routes.ts'

const methodNotAllowed = HttpServerResponse.text('Method Not Allowed', {
  status: 405,
  headers: {allow: 'GET, HEAD'},
})

// NOTE: The router rejects a `*` route beside the `GET` route of `layerHttp`, so each method is named.
const OtherMethods = HttpRouter.addAll(
  (['POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'] as const).map((method) =>
    HttpRouter.route(method, '/*', methodNotAllowed)
  )
)

const HTML = 'text/html'

const withPageHeaders = (response: HttpServerResponse.HttpServerResponse) => {
  const uncached = HttpServerResponse.setHeader(
    response,
    'cache-control',
    'private, no-store'
  )
  if ('contentType' in response.body && response.body.contentType === HTML) {
    return HttpServerResponse.setHeader(
      uncached,
      'content-type',
      `${HTML}; charset=utf-8`
    )
  }
  return uncached
}

// NOTE: `layerHttp` names no charset and sets no cache policy.
const PageHeaders = HttpRouter.middleware((app) =>
  Effect.map(app, withPageHeaders)
).layer

// NOTE: The server around these pages sees only the finished response, so the cause of a failure is logged here.
const FailureLog = HttpRouter.middleware((app) =>
  Effect.tapCause(app, (cause) => Effect.logError(cause))
).layer

// NOTE: A component that throws renders as nothing and is listed in `failures`; `layerHttp` answers 200 regardless.
export const status = (
  route: AppRoute,
  {failures}: HtmlServer.Rendered<unknown>
) =>
  Array.match(failures, {
    onEmpty: () =>
      AppRoute.match(route, {Home: () => 200, NotFound: () => 404}),
    onNonEmpty: () => 500,
  })

export const servePages = <E, R>(pages: Layer.Layer<never, E, R>) =>
  Layer.mergeAll(pages, OtherMethods).pipe(
    Layer.provide(PageHeaders),
    Layer.provide(FailureLog)
  )
