# UiCard

[← Reference](README.md)

A container: a surface with a boundary, a corner and a lift.

```js
import '@rak200/ui';
```

## Contents

- [`<ui-card>`](#ui-card)
- [Slots](#slots)
- [It is not a button](#it-is-not-a-button)
- [Opened where it is clicked](#opened-where-it-is-clicked)
- [It claims no role](#it-claims-no-role)
- [A row of cards](#a-row-of-cards)
- [Taking a card away](#taking-a-card-away)
- [Motion](#motion)
- [Styling](#styling)

## `<ui-card>`

```html
<ui-card>
  <h3 slot="header">Monthly plan</h3>
  <p>Everything in the free tier, plus priority support.</p>
  <div slot="footer"><ui-button>Choose</ui-button></div>
</ui-card>
```

Presentational, with no behaviour and no state. The class is exported as `UiCard` for a host that
needs the type; importing the package registers the element, so nothing has to be called.

## Slots

| Slot      | Holds                                         |
| --------- | --------------------------------------------- |
| `header`  | the top region — a heading, usually           |
| _default_ | the body: everything with no `slot` attribute |
| `footer`  | the bottom region — actions, usually          |

**Three, and no more.** A card with more regions than that is a layout, and a layout is the host's.

**The regions render in the order this element declares them**, whatever order you wrote them in —
which is the first of the two things a named slot buys here. The second is the alignment below.

**An unfilled region costs nothing.** A `<slot>` is `display: contents`, so it contributes no box:
a card with no footer has no empty row at the bottom and no gap where one would have been. Nothing
in this element has to know whether you filled a slot, because nothing draws a region — it draws
the card, and your elements sit in it.

## It is not a button

**A clickable card is a button or a link.** This element grows no `clickable` attribute, and the
reason is what such an attribute would have to do first: reimplement keyboard activation, the
accessible name, the focus ring and the disabled semantics that `<button>` and `<a>` carry already —
and get one of them wrong, which is how a card ends up mouse-only.

Put the interactive element **inside**, over the part that is actually the target:

```html
<ui-card>
  <h3 slot="header"><a href="/plans/monthly">Monthly plan</a></h3>
  <p>Everything in the free tier, plus priority support.</p>
</ui-card>
```

**Where the whole card must open the link, mark it**, and the card spreads it over itself:
[Opened where it is clicked](#opened-where-it-is-clicked). A link wrapping the whole card would open
it too, at the cost of a name that is the whole card's text.

## Opened where it is clicked

```html
<ui-card>
  <h3 slot="header"><a href="/plans/monthly" data-ui-card-link>Monthly plan</a></h3>
  <p>Everything in the free tier, plus priority support.</p>
  <div slot="footer"><ui-button variant="secondary">Compare plans</ui-button></div>
</ui-card>
```

**The link you mark `data-ui-card-link` covers the card**, its boundary and its corner too, so a
click anywhere on the card follows it. What the pointer is over is the link, so a middle click, a
new tab, the link's menu and the address shown as the pointer rests are all the link's. It stays one
stop for the keys, read by its own text rather than by the whole card's, and a focus on it raises the
card as a focus on anything the card holds does. The text under it cannot be selected: dragging across
it drags the link. Mark one link in a card.

**A control in the card takes its own click**, lifted over the link: a link of its own, a
`<button>`, a field, a `<select>`, a `<textarea>`, a `<label>`, a `<summary>`, an `<iframe>`, a
`<video>` or an `<audio>` with its controls, anything with a `tabindex` or editable, and
`<ui-button>`, `<ui-checkbox>`, `<ui-switch>`, `<ui-input>`, `<ui-textarea>`, `<ui-select>`,
`<ui-radio-group>` and `<ui-menu>`. Each is lifted by `position: relative` and a `z-index`, at no
weight, so a `position` you gave it stands. A control of your own that is none of these takes
`position: relative; z-index: 1` from you.

**The cover is laid out against the card**, which is the box positioned nearest above the link: a
heading or a wrapper round the link that you position takes its place, and the cover covers that
alone.

**A card that holds a link is a stacking context of its own**, so what it lifts over the link stays
inside it and does not rise over what follows the card. A dropdown in such a card that is no popover
stays under what follows it as well; `<ui-menu>` is a popover, and rises over everything.

**The ring the browser draws at the link's focus is the link's.** Chromium and Firefox draw it round
the link's text; WebKit draws it round the whole card, which the link covers, with square corners.

**The rules are adopted into the tree the card is in**, as [`<ui-table>`](table.md)'s are: the link
is yours, inside what you slot, where the card's own stylesheet does not reach, since `::slotted()`
matches what a slot was given and nothing below it. A card in another component's shadow root adopts
them there, and every rule names a card, so a link you mark outside one is left as it is.

## It claims no role

There is no card element to delegate to and no APG pattern for one, so the shadow root renders
slots and nothing else. What the card _means_ is yours to say:

- a heading in the `header` slot gives it a name and a place in the document outline;
- `<article>` around it, or `role` on it, when the content really is self-contained.

A role invented here would be one every consumer inherits and none of them chose.

## A row of cards

```html
<div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem">
  <ui-card>…</ui-card>
  <ui-card>…</ui-card>
  <ui-card>…</ui-card>
</div>
```

The card is a flex column, and **the footer is pushed to the bottom of whatever height it was
given** — so a row of cards with bodies of different lengths still lines its buttons up. That is
the one thing the `footer` slot buys that writing the element last does not.

The card takes the width it is given. It sets no `max-inline-size` of its own: how wide a card is
belongs to the layout around it, not to the card.

## Taking a card away

| Method    | Does                                                                         |
| --------- | ---------------------------------------------------------------------------- |
| `leave()` | plays the exit, announces it and removes the card; resolves once it has gone |

| Event      | Fires                                                                       |
| ---------- | --------------------------------------------------------------------------- |
| `ui-leave` | after the exit and **before** the card removes itself; bubbles and composed |

**Take a card away with `leave()`**, which plays its [exit](#motion) first. Anything else that
removes it — `remove()`, a framework dropping it from a list — takes it at once, and the exit with
it: no element can hold off a removal it did not ask for. So the exit is the card's own way out, as
`close()` is the dialog's and `dismiss()` the toast's.

**A card that leaves removes itself**, after dispatching `ui-leave` while it is still in the tree, so
the event reaches a listener above it. Drop your own record of it there:

```js
list.addEventListener('ui-leave', (event) => {
  remove(event.target.dataset['id']);
});
```

A framework that removes a node it rendered without checking that it is still there throws on a card
that has already left — React DOM does, as of 19.3 — so under one, drop the entry and let the
framework remove the card, which then leaves at once.

`leave()` is bound, so it can be handed to a listener as it is, and asking twice is one departure.
While it leaves the card is in the custom state `leaving`, which your stylesheet reads as
`ui-card:state(leaving)`. A card put back on the page arrives as any card does.

## Motion

**A card answers the pointer and a focus on something it holds**, in RFC 0004's motion, and where you
choose nothing the theme's taste runs. Under the default theme's:

- under the pointer it rises as a button does, on a drop in the light scheme and on a light of the
  accent in the dark, faded in over `--ui-duration-effect`;
- while a focus the reader can see is on something it holds — a button in its footer — it rises the
  same way and lifts a quarter rem, and the pointer resting on it changes nothing;
- it fades in as it is put on the page, over `--ui-duration-enter` on `--ui-easing-enter`, and out as
  [`leave()`](#taking-a-card-away) takes it away, a step quicker, over `--ui-duration-exit` on
  `--ui-easing-exit`.

A focus a click left is not one the reader sees, and changes nothing. **A focus that moves from one
thing the card holds to another stays the card's**, so what the card does at a focus plays as the
focus arrives in it, and not again at each step inside it, and ends as the focus leaves it. Each
rise is drawn on a layer of its own in the card's shadow root, an empty span that means nothing. The
lift, the entrance and the exit move the card itself, which a container query asks the card's
surroundings about, never the card: **a choice written on the one card alone does not reach
them**, where one written on anything round it does — RFC 0004's S8, which the card leaves marked.
Under `prefers-reduced-motion: reduce` each lands at once.

**A choice for cards alone goes under the card's own name**, `--ui-motion-card-<moment>`. A choice
is inherited, so a rule on `ui-card` reaches every button and field a card holds too:
`ui-card { --ui-motion-hover-fill: spotlight; }` lights them all, where
`:root { --ui-motion-card-hover-fill: spotlight; }` lights the cards alone —
[Theme](theme.md#taste) says how the two names weigh.

**Under [Matrix](theme.md#matrix)** a card glows under the pointer, a light of the accent round it,
and takes a burst of light at a focus it holds; it does not lift, and keeps its fill as it is at
both. **The card takes no tint, because a field's is the card's**: a field's tint is a little of the
accent in a control's fill, which there is the card's own, and the pointer over a field, a
checkbox, a radio or a switch the card holds, or a focus in a field, is the card's too. Over a
tinted card the tint each takes there stood at 1.01:1 at most from the card round it, in both
schemes. `--ui-motion-card-hover-fill: tint` and `--ui-motion-card-focus-fill: tint` give the cards
theirs back, over which the card's text and muted text hold 4.5:1 in every shipped palette. **A
fill lies under the card's content, and so does a light held inside its boundary, and that isolates
the card**: the layer each is drawn on stays over the card's own fill
only in a stacking context of the card's, and in one anything the card holds with a `z-index` of its
own — a dropdown that is no popover — stops stacking over what follows the card. So the card is
isolated only where one of them is chosen, as under Glass, whose glass isolates it already; the
default theme and Matrix leave it as it was. The isolation is drawn on the card itself, so S8
reaches it too: a fill chosen on the one card alone, and not round it, lies behind the card's own
and does not show.

Under Matrix a card also comes and goes in pieces: it is put together from pieces appearing where
they belong, at random, as it is put on the page, and broken into pieces vanishing where they are,
at random, as [`leave()`](#taking-a-card-away) takes it away. The last piece lands 650ms in, and the
last goes about a second after `leave()`, each in proportion to `--ui-duration-enter` and
`--ui-duration-exit` from their defaults. **The pieces are a filter over the card as it is drawn,
and nothing is copied**: a copy of what you put in a card would be that content again — an iframe
loaded and a video played once a copy, a field in your form submitted with each copy's value. While
a passage like this runs, the card carries an inline `filter` of its own — and in pieces a `rotate`
of nothing — in place of any you wrote there, and gives yours back after.

**Under [Glass](theme.md#glass)** a card lights a band along its boundary nearest the pointer, as
strong as the pointer is near, so it fades as the pointer moves off the card; its shadow and its
fill stay as they are. **The card takes no light where the pointer is**: the pointer
over a control the card holds is over the card too, and a spotlight on the card lit the card round
the control as the control lit, 1.17:1 to 1.19:1 from its rest in the light scheme where the
control moved 1.11:1 to 1.21:1, so the control's light was no longer its own.
`--ui-motion-card-hover-fill: spotlight` gives the cards theirs back. At a focus it holds, a light
sweeps across it, `--ui-iteration-settle` rounds of `--ui-duration-loop`, and a light of the accent
holds along its inside; it does not lift. **The card takes less of a light than a button**, where the
pointer is and in the sweep: as strong as a button sweeps it, the light took the card's muted text to
2.12:1, and a field's answer, a halo round its text, would be inherited by everything the card holds
and ring a light label on a fill of its own in the card's colour. So in the dark scheme the card
takes two thirds of the light a button takes under the pointer. Over glass that little barely shows
on a dark page, so the card takes its tint there, which comes to the light's own colour. In the light
scheme the light darkens the card, where the muted text has nothing to spare, and the card takes its
tint as well. Over each the card's text and muted text hold 4.5:1 in every shipped palette. **The
tint is a field's**, the accent in a control's fill rather than in the card's: Glass raises the card
in a dark glass that is black, and mixed into that the tint was a grey that barely lit it beside the
fields it holds.

Under Glass a card also comes out of a fine grain as it is put on the page, and dissolves into one as
`leave()` takes it away, its glass and its glow with it: noise made the card's alpha, eaten grain by
grain. Each takes 780ms at the defaults, in proportion to `--ui-duration-enter` and
`--ui-duration-exit`, on a straight clock, since the grain is sparse at both ends already. The grain
is a filter over the card too, and copies nothing.

**A card leans toward the pointer only where you choose it**, with `--ui-motion-hover-move: tilt`:
five degrees at most each way, over `--ui-duration-follow`, as strong as the pointer is near. No
shipped theme names it. The lean is a transform on the card itself, which makes the card a stacking
context and the box what it holds that is fixed is placed in, as Glass's glass does already.

**Under Glass, whatever follows the pointer paints the card's glass again on every frame it moves**,
and the glass of every card it is near: a light comes in from 96px off, so the cards beside the one
it crosses light too. Measured on a page of nine Glass cards 1.5rem apart, each holding a button,
with the pointer crossing one: the card's band and the button's light and band took the page from 60
frames a second to 55 in Chromium on a GPU, and to 12 in Chromium and 8 in Firefox drawing in
software; a lean on top took them to 33, 11 and 6. Where
frames matter more than the lights, in a browser drawing in software above all, choose `none` for
`hover-fill` and `hover-border`, which leaves nothing to follow the pointer: 60 frames a second in
all three.

The lights that follow the pointer, and the lean, read where it is from an internal engine, which
follows the card from 96px away as the pointer nears, and nothing under reduced motion, for a
pointer that cannot hover, or behind a modal dialog. A card goes dark, and stands straight, while
[an open panel](menu.md#motion), a tip, a toast or a select's list lies over the part of it nearest
the pointer, the panel of a menu it holds among them. The engine is handed its time on the card
itself too, so S8 reaches the lights: chosen on the one card alone, and not round it, none of them
is followed, and none shows.

The effects are drawn by one internal sheet, `surfaceEffects()` in `src/effects.ts`. The card is
marked by two internal helpers in `src/held.ts`, `held()` bound to its `focusin` and `released()` to
its `focusout`, since no selector reads a focus the reader can see in what a host holds in every
engine, and handed to `follow()` in `src/pointer.ts` as it is made.

## Styling

Every value is a [token](tokens.md); nothing here is hardcoded.

| Part                                 | Token                                                                   |
| ------------------------------------ | ----------------------------------------------------------------------- |
| padding, and the gap between regions | `--ui-space` × 2                                                        |
| surface                              | `--ui-color-surface-raised`, the surface unless set                     |
| what it does to the page behind      | `--ui-backdrop-raised`, nothing unless set                              |
| text                                 | `--ui-color-text`                                                       |
| boundary                             | `--ui-color-border-raised`, the boundary's mix unless set               |
| corner, and the link's cover         | `--ui-radius`                                                           |
| lift                                 | `--ui-elevation-raised`, lit in the accent if written in `currentColor` |
| font                                 | `--ui-font`                                                             |

**The boundary and the shadow are one decision made twice**, and each covers where the other cannot.
The shadow says _raised_ on a light page and nearly nothing on a dark one: the default's is black at
a low alpha in both schemes. Only a shadow's colour can follow the scheme, as a `light-dark()` pair
inside it — [`matrix`](theme.md#matrix) and [`glass`](theme.md#glass) write theirs that way — and
the default writes one colour. The boundary is derived, so it mixes toward the text and is correct
in both schemes by construction. Drop either and the card loses its edge in one scheme.

**The surface and the text colour are set as a pair**, never half of it: a surface declared without
the colour chosen against it inherits whatever the page set, and the contrast the token layer
measured stops holding at the one place it was measured for.

**The lift is read through a purpose, not a step.** Components read `--ui-elevation-raised`; the
value lives in `--ui-elevation-100`, the first step of the scale. Flatten every card by setting the
role:

```css
ui-card {
  --ui-elevation-raised: none;
}
```

`::part()` is not exposed. There is nothing in the shadow root to aim it at — the regions are your
own elements, in your own tree, so they are styleable directly. So is the link's cover, as
`[data-ui-card-link]::after`.
