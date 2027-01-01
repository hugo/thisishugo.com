import {NodeServices} from '@effect/platform-node'
import {assert, layer} from '@effect/vitest'
import {Array, Effect, Option} from 'effect'
import * as FileSystem from 'effect/FileSystem'
import {HttpRouter} from 'effect/http'

import {ORIGIN} from '../client/site.ts'
import entry from './entry.ts'

// NOTE: These values live in more than one file and nothing else ties them together.

const styles = FileSystem.FileSystem.use((fs) =>
  fs.readFileString('src/client/styles.css')
)

const home = Effect.acquireUseRelease(
  Effect.sync(() => HttpRouter.toWebHandler(entry, {disableLogger: true})),
  ({handler}) =>
    Effect.promise(() =>
      handler(new Request(ORIGIN)).then((response) => response.text())
    ),
  ({dispose}) => Effect.promise(dispose)
)

const cssToken = (css: string, name: string) =>
  new RegExp(`--${name}:\\s*([^;]+);`, 'u').exec(css)?.[1]?.trim()

const remToPx = (rem: string | undefined) =>
  Number.parseFloat(rem ?? 'NaN') * 16

layer(NodeServices.layer)((it) => {
  it.effect('the photo breakpoints match the layout breakpoints', () =>
    Effect.gen(function* () {
      const css = yield* styles
      const html = yield* home
      const medium = remToPx(cssToken(css, 'breakpoint-md'))
      const wide = remToPx(cssToken(css, 'breakpoint-xl'))
      assert.include(html, `media="(min-width: ${medium}px)"`)
      assert.include(html, `(min-width: ${wide}px)`)
    })
  )

  it.effect('every preloaded font is a declared font face', () =>
    Effect.gen(function* () {
      const css = yield* styles
      const html = yield* home
      const preloads = Array.getSomes(
        Array.map(
          Array.fromIterable(
            html.matchAll(/<link rel="preload" href="([^"]+)" as="font"/gu)
          ),
          ([, href]) => Option.fromNullishOr(href)
        )
      )
      assert.isNotEmpty(preloads)
      assert.deepStrictEqual(
        Array.filter(preloads, (href) => !css.includes(`url("${href}")`)),
        []
      )
    })
  )

  it.effect('the theme colour is the accent colour', () =>
    Effect.gen(function* () {
      const css = yield* styles
      const html = yield* home
      const accent = cssToken(css, 'color-accent')?.toLowerCase()
      assert.include(
        html.toLowerCase(),
        `<meta name="theme-color" content="${accent}"`
      )
    })
  )
})
