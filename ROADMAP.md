# Roadmap

Pending work, ordered. Released history lives in [CHANGELOG.md](CHANGELOG.md); a delivered entry
is **removed** by the pull request that delivers it, not annotated as done.

## `<ui-progress>` and `<ui-meter>` (#522)

The first of [RFC 0009](docs/proposals/0009-new-components.md)'s twelve steps: each element beside
its label, its fill on an element of its own, and a progress with no value indeterminate, drawn
round where a spinner is asked for. The busy button below waits on it.

## A busy `<ui-button>` (#439)

[RFC 0010](docs/proposals/0010-component-features.md)'s twelfth step, at the end of the list since
its turn came before RFC 0009's progress landed, which it still waits on, the entry above; the
`aria-disabled` button it rests on has landed. The last step left, which marks RFC 0010
`Implemented`.

## `<ui-accordion>` (#523)

The APG's accordion, each header a button in a heading the host levels, one item kept open where
asked, a closed panel opened by the page's find, and the whole drawn as a menu.

## `<ui-alert>` and `<ui-badge>` (#524)

The toast's variants in the page's flow, announcing nothing, and a word in an outcome colour.

## `<ui-tabs>` (#525)

Over the tabs and panels the host gives it, the roving tabindex written onto them, and the
selected tab in the accent, running into the panel's edge.

## `<ui-breadcrumb>` (#526)

A named `<nav>`, a list item for each link the host slots, the last one the current page, and
separators no reader hears.

## `<ui-popover>` (#527)

The menu's arrangement round any content. What it is to a reader, and where the focus goes as it
opens, its pull request decides.

## `<ui-slider>` (#528)

A seventh form control: the platform's range, its thumb drawn for both engine families and the
track filled up to the value.

## `<ui-file>` (#529)

An eighth form control: the platform's file input in a field's box, its files listed and each
taken out by a button of its own, and a place to drop them.

## `<ui-skeleton>` (#530)

The shape of what is loading, on the muted surface and hidden from the tree.

## `<ui-avatar>` (#531)

The host's picture, and the initials of a name where it fails, on a colour every palette is
measured for.

## `<ui-stepper>` (#532)

An `<ol>` of the host's steps, the current one marked `aria-current="step"`, each step's state in
words as well as drawn.

## An `href` and a `current` on `<ui-button>` (#533)

What RFC 0009's pagination asks of the button: a link rendered in its `<button>`'s place under the
button's sheets, and `aria-current` written on what it renders.

## `<ui-pagination>` (#534)

The last of RFC 0009's steps, after #533: a named `<nav>`, and the pages with their gaps as
`<ui-button>`s, links where the host gives an address and buttons where it gives none. Its pull
request marks RFC 0009 `Implemented`.

## Design tokens beyond the web (#24)

Tokens exist as CSS custom properties today. RFC 0016 keeps a native shell (M4) reachable by
treating tokens as a single source of truth, which will mean emitting them in a second format. No
consumer needs it yet, and the shape of that emission is a decision to make with one in hand.

RFC 0002 narrowed that shape from the other side, and the constraint is worth carrying here rather
than rediscovering: a derived token's value is a `color-mix()` expression, which is a CSS function and
therefore **not a value any emitter outside CSS can read**. A formula plus a concrete theme does yield
one, so the emitter resolves derived roles at build time and emits them frozen per theme, while CSS
keeps them live. That asymmetry is accepted, not solved — and it was accepted knowingly, because
choosing the more expensive structure to protect a target with no consumer is the claim that retired
the Zag adoption, and [ARCHITECTURE.md](ARCHITECTURE.md) is where that argument now lives.

**One category already cannot make the trip in the shape the others do**, and it is worth carrying
for the same reason: elevation is a `box-shadow`, so it is neither a colour an emitter can resolve
nor a value `light-dark()` can carry two of. [ARCHITECTURE.md](ARCHITECTURE.md) says what the web
does about it; what a second format does is this issue's to decide.
