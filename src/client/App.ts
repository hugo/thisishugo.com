import {Schema} from 'effect'
import {Head, Router, UiSchema} from 'effect/ui'
import {Html, HtmlHead} from 'effect/ui/html'
import {ToastProvider} from 'effect/ui/kit'

import {Photo, photoPreload} from './components/Photo.ts'
import {Home} from './pages/Home.ts'
import {NotFound} from './pages/NotFound.ts'
import {AppRoute} from './routes.ts'
import {DESCRIPTION, ORIGIN, TITLE} from './site.ts'

export const AppMessage = UiSchema.TaggedEnum({
  ChangedRoute: {route: AppRoute},
})

const fontPreload = (href: string) =>
  HtmlHead.link({
    rel: 'preload',
    href,
    as: 'font',
    type: 'font/woff2',
    crossorigin: '',
  })

export const App = Html.component({
  name: 'App',
  props: Schema.Struct({route: AppRoute}),
  model: Schema.Struct({route: AppRoute}),
  message: AppMessage,
}).make({
  init: ($) => ({route: $.props.route}),
  update: {
    ChangedRoute: ($, {route}) => $.evolve({route: () => route}),
  },
  subscriptions: ({model}) => [
    Router.subscription(AppRoute, model.route, (route) =>
      AppMessage.ChangedRoute({route})
    ),
  ],
  // NOTE: The font paths and theme colour mirror `styles.css`; `src/server/consistency.test.ts` keeps them in step.
  // NOTE: Open Graph ends a structured group at the next root tag, so the `og:image:*` tags must follow `og:image` directly.
  // NOTE: X falls back from `twitter:*` to `og:*`, so only `twitter:card` and `twitter:site` are set.
  // NOTE: `og:site_name` would repeat `og:title`, and `og:locale` would name a territory `lang="en"` does not.
  head: () => [
    HtmlHead.lang('en'),
    Head.title(TITLE),
    fontPreload('/fonts/SourceSans3VF-Upright.otf.woff2'),
    fontPreload('/fonts/SourceCodeVF-Upright.otf.woff2'),
    photoPreload,
    HtmlHead.link({rel: 'icon', href: '/icons/favicon.ico', sizes: '48x48'}),
    HtmlHead.link({
      rel: 'icon',
      href: '/icons/favicon.svg',
      type: 'image/svg+xml',
    }),
    HtmlHead.link({
      rel: 'apple-touch-icon',
      href: '/icons/apple-touch-icon.png',
    }),
    HtmlHead.meta({name: 'theme-color', content: '#F2BDCD'}),
    HtmlHead.meta({name: 'description', content: DESCRIPTION}),
    HtmlHead.meta({property: 'og:type', content: 'website'}),
    HtmlHead.meta({property: 'og:title', content: TITLE}),
    HtmlHead.meta({property: 'og:description', content: DESCRIPTION}),
    HtmlHead.meta({
      property: 'og:image',
      content: `${ORIGIN}/images/social.jpg`,
    }),
    HtmlHead.meta({property: 'og:image:width', content: '1200'}),
    HtmlHead.meta({property: 'og:image:height', content: '630'}),
    HtmlHead.meta({
      property: 'og:image:alt',
      content: 'Hugo at Yosemite National Park',
    }),
    HtmlHead.meta({property: 'og:image:type', content: 'image/jpeg'}),
    HtmlHead.meta({name: 'twitter:card', content: 'summary_large_image'}),
    HtmlHead.meta({name: 'twitter:site', content: '@dissimile'}),
  ],
  view: (h, {route}) =>
    ToastProvider(h, {
      props: {timeout: 2000},
      view: (toasts) =>
        h.div.class('fixed inset-0 h-dvh overflow-auto bg-accent').children(
          h.div
            .class('flex h-full flex-col md:h-auto md:flex-row xl:bg-bg')
            .children(
              h.div
                .class(
                  'relative min-h-12 shrink grow basis-1/2 bg-accent md:min-w-0 md:shrink-0 md:grow-0 xl:flex-1'
                )
                .children(Photo(h)),
              h.main
                .class(
                  'flex min-h-1/2 shrink-0 grow-0 items-center bg-bg pt-8 pb-safe-bottom pl-safe-left pr-safe-right md:min-h-dvh md:min-w-0 md:basis-1/2 xl:w-lg xl:flex-none xl:basis-auto md:pt-safe-top'
                )
                .children(
                  h.div.class('mx-auto w-full max-w-lg').children(
                    AppRoute.match(route, {
                      Home: () => Home(h, {key: AppRoute.printPath(route)}),
                      NotFound: () =>
                        NotFound(h, {key: AppRoute.printPath(route)}),
                    })
                  )
                ),
              h.div.class('hidden xl:block xl:flex-1')
            ),
          toasts
            .viewport(
              h.div.class(
                'inset-auto bottom-0 left-1/2 m-0 flex -translate-x-1/2 flex-col gap-2 overflow-visible border-0 bg-transparent px-4 pb-safe-bottom'
              )
            )
            .children(
              toasts.toasts.map((toast) =>
                toasts
                  .root({
                    element: h.div.class(
                      'rounded-md bg-fg px-4 py-2 font-mono text-sm text-bg shadow-lg'
                    ),
                    toast,
                  })
                  .children(
                    toasts.title({element: h.p, toast}).children(toast.title)
                  )
              )
            )
        ),
    }),
})
