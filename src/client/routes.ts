import {Route} from 'effect/ui'

export const AppRoute = Route.union(
  {
    Home: Route.make('/'),
    NotFound: Route.make('/*'),
  },
  Route.redirect('/index.html', () => ({_tag: 'Home', params: {}, search: {}}))
)
export type AppRoute = typeof AppRoute.Type
