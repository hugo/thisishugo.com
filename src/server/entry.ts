/// <reference types="effect/ui/html/HtmlServerViteDocument" />
import {Clipboard} from '@effect/platform-browser'
import {Layer} from 'effect'
import {HttpRouter} from 'effect/http'
import {layerHttp} from 'effect/ui/html/HtmlServerHttp'
import {document} from 'virtual:effect/ui/document'

import {App} from '../client/App.ts'
import {AppRoute} from '../client/routes.ts'
import {Logging} from './logging.ts'
import {servePages, status} from './pages.ts'

const Pages = layerHttp(App, {routes: AppRoute, document, status}).pipe(
  Layer.provide(Clipboard.layer)
)

// NOTE: The Vite plugin serves the default export in development and builds it into `dist/server/index.js`.
export default servePages(Pages).pipe(
  // The production server logs each request itself.
  Layer.provide(HttpRouter.disableLogger),
  // NOTE: The entry runs in a runtime of its own, which does not inherit the server's logger.
  Layer.provideMerge(Logging)
)

// NOTE: The Vite plugin reads this export, and the build warns when it is missing.
export const prerender: ReadonlyArray<string> = []
