import {Schema} from 'effect'
import {Head} from 'effect/ui'
import {Html} from 'effect/ui/html'

import {Headline, Link, LinkList, Prose} from '../components/typography.ts'
import {AppRoute} from '../routes.ts'
import {TITLE} from '../site.ts'

export const NotFound = Html.component({
  name: 'NotFound',
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: ($) => $.model,
  head: () => [Head.title(`Not found · ${TITLE}`)],
  view: (h) =>
    h.div(
      Headline(h).children('Hello, you seem lost'),
      Prose(h).children('There is nothing here but you.'),
      LinkList(h).children(
        h.li(
          Link(h)
            .attr('href', AppRoute.Home.href())
            .children('Go somewhere else')
        )
      )
    ),
})
