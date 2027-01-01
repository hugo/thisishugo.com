import {Clipboard} from '@effect/platform-browser'
import {Effect, Schema} from 'effect'
import {Command, Component, Renderer, UiSchema} from 'effect/ui'
import {Html} from 'effect/ui/html'
import {ToastProvider} from 'effect/ui/kit'

import {EMAIL} from '../site.ts'
import {ClipboardIcon, EnvelopeIcon} from './icons.ts'
import {Link, LinkRow} from './typography.ts'

export const EmailMessage = UiSchema.TaggedEnum({
  ClickedCopyEmail: {},
  SucceededCopyEmail: {},
  FailedCopyEmail: {},
})

const EmailAddress = Html.ref('EmailAddress', 'span')

class CopyEmail extends Command.Service<CopyEmail>()('CopyEmail', {
  args: {},
  success: EmailMessage,
}) {
  static readonly layer = this.toLayer(
    Effect.gen(function* () {
      const clipboard = yield* Clipboard.Clipboard
      return () =>
        clipboard.writeString(EMAIL).pipe(
          Effect.match({
            onSuccess: () => EmailMessage.SucceededCopyEmail(),
            onFailure: () => EmailMessage.FailedCopyEmail(),
          })
        )
    })
  )
}

// NOTE: `HtmlCommand.select` covers only text fields, so selecting other text goes through the DOM.
const SelectEmail = Command.make('SelectEmail', {args: {}}, () =>
  Effect.gen(function* () {
    const refs = yield* Renderer.Refs
    const email = yield* Effect.flatMap(
      refs.lookup(EmailAddress),
      Effect.fromOption
    )
    const selection = yield* Effect.fromNullishOr(window.getSelection())
    selection.selectAllChildren(email)
  }).pipe(Effect.ignore)
)

export const Email = Html.component({
  name: 'Email',
  model: Schema.Null,
  message: EmailMessage,
})
  .make({
    init: () => null,
    update: {
      ClickedCopyEmail: ($) => $.run(CopyEmail.make({})),
      SucceededCopyEmail: ($) =>
        $.send(ToastProvider, {
          _tag: 'RequestedAdd',
          toast: {id: 'email-copied', title: 'Email copied', type: 'success'},
        }),
      FailedCopyEmail: ($) => $.run(SelectEmail.make({}).pipe(Command.asNoop)),
    },
    view: (h) =>
      LinkRow(h).children(
        Link(h)
          .attr('href', `mailto:${EMAIL}`)
          .children(EnvelopeIcon(h), h.span.ref(EmailAddress).children(EMAIL)),
        h.button
          .attrs({type: 'button', 'aria-label': 'Copy email address'})
          .class(
            'inline-flex cursor-pointer items-center p-1 text-muted hover:text-accent focus-visible:text-accent'
          )
          .on('click', EmailMessage.ClickedCopyEmail())
          .children(ClipboardIcon(h))
      ),
  })
  .pipe(Component.provide(CopyEmail.layer))
