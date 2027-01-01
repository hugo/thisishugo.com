import {Schema} from 'effect'
import {Html, HtmlHead} from 'effect/ui/html'

import {Email} from '../components/Email.ts'
import {GithubIcon} from '../components/icons.ts'
import {
  Headline,
  Link,
  LinkList,
  LinkRow,
  Prose,
} from '../components/typography.ts'
import {ORIGIN} from '../site.ts'

const GITHUB_URL = 'https://github.com/hugo'

export const Home = Html.component({
  name: 'Home',
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: ($) => $.model,
  head: () => [
    HtmlHead.link({rel: 'canonical', href: ORIGIN}),
    HtmlHead.meta({property: 'og:url', content: ORIGIN}),
  ],
  view: (h) =>
    h.div(
      Headline(h).children('Hello, this is Hugo'),
      Prose(h).children('I talk to computers. Sometimes they listen.'),
      LinkList(h).children(
        LinkRow(h).children(
          Link(h)
            .attrs({
              href: GITHUB_URL,
              target: '_blank',
              rel: 'noopener noreferrer',
            })
            .children(GithubIcon(h), 'github.com/hugo')
        ),
        Email(h, {})
      )
    ),
})
