import type {Html} from 'effect/ui/html'

export const Headline = <M>(h: Html.H<M>) =>
  h.h1.class(
    'mb-4 text-4xl leading-none font-semibold tracking-tight text-accent md:text-5xl xl:text-6xl'
  )

export const Prose = <M>(h: Html.H<M>) =>
  h.p.class('mb-8 text-lg leading-relaxed text-muted')

export const Link = <M>(h: Html.H<M>) =>
  h.a.class(
    'inline-flex items-center gap-2 border-b border-fg/15 py-0.5 font-mono text-fg hover:border-accent hover:text-accent focus-visible:border-accent focus-visible:text-accent'
  )

export const LinkList = <M>(h: Html.H<M>) => h.ul.class('flex flex-col gap-3')

export const LinkRow = <M>(h: Html.H<M>) =>
  h.li.class('flex flex-wrap items-center gap-2')
