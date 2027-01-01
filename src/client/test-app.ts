import {Clipboard} from '@effect/platform-browser'
import {Effect, Layer} from 'effect'
import {Router} from 'effect/ui'
import {BrowserHost, BrowserRouter} from 'effect/ui/html'
import {vi} from 'vitest'
import {page} from 'vitest/browser'

import {App} from './App.ts'
import {AppRoute} from './routes.ts'
import './styles.css'

export const runApp = async (path = '/'): Promise<void> => {
  window.history.replaceState(null, '', path)
  const container = document.createElement('div')
  document.body.append(container)
  BrowserHost.mount(App, Router.props(AppRoute), container).pipe(
    Layer.provide([BrowserRouter.layer({routes: AppRoute}), Clipboard.layer]),
    Layer.launch,
    Effect.runFork
  )
  await vi.waitFor(() => page.getByRole('main').element())
}
