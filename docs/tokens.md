# Tokens

[← Reference](README.md)

The design tokens — the single source of truth for the visual language.

```js
import {
  tokens,
  derivedTokens,
  defaults,
  formulas,
  darkScheme,
  taste,
  tokenStyleSheet,
} from '@rak200/ui';
```

## Contents

- [The set is open](#the-set-is-open)
- [Two kinds of name](#two-kinds-of-name)
- [Overriding a token](#overriding-a-token)
- [Light and dark](#light-and-dark)
- [Themes](#themes)
- [Density](#density)
- [Motion](#motion)
- [More contrast](#more-contrast)
- [`tokens`](#tokens)
- [`defaults`](#defaults)
- [`derivedTokens`](#derivedtokens)
- [`formulas`](#formulas)
- [`darkScheme`](#darkscheme)
- [`moreContrast`](#morecontrast)
- [`taste`](#taste)
- [`tokenStyleSheet`](#tokenstylesheet)
- [`Token`](#token)
- [`DerivedToken`](#derivedtoken)

## The set is open

**Names are added as components arrive**, and a category enters with the pull request of the
component that consumes it — elevation with a card, a type scale with a table. So the set below is
what exists today, not a promise of what exists forever.

Adding a name is a `feat` rather than a break, and it costs a consumer nothing at runtime: a custom
property nobody reads does nothing. The one pattern it does break is **enumerating the whole set** —
a `Record<Token, string>` that has to stay exhaustive, or a `switch` over every name. Write a
**partial** map instead, which is what a theme is anyway:

```ts
const overrides: Partial<Record<Token, string>> = { '--ui-color-accent': 'rebeccapurple' };
```

Every release that adds a name names it in the release notes, because the consumers who do break
find out at compile time and deserve to read why.

## Two kinds of name

Some names have a **value**; others have a **formula**. Both are overridden in exactly the same way,
and the difference only shows if you try to read one back.

|                     | [`tokens`](#tokens) | [`derivedTokens`](#derivedtokens)       |
| ------------------- | ------------------- | --------------------------------------- |
| Has a default value | yes                 | no — it has a formula                   |
| Emitted at `:root`  | yes                 | **never**                               |
| You can override it | yes                 | yes                                     |
| You can read it     | yes                 | **no** — write-only                     |
| Follows your theme  | you set it          | automatically, from the tokens it mixes |

Components reach both through one internal helper, `reference()`, which attaches the default or the
formula to the `var()` it writes. That is why a component renders correctly on a page that declares
no tokens at all — and why a derived role tracks your accent, your surface and the scheme without
you declaring anything.

## Overriding a token

Every token is a CSS custom property under `--ui-`, so a host overrides one by setting it anywhere
above the component. No build step, no theme object, no fork:

```css
:root {
  --ui-color-accent: rebeccapurple; /* everything derived from the accent follows */
  --ui-radius: 0;
  --ui-color-hover: #f3f4f6; /* and a derived name is still overridable */
}
```

Tokens exist from day one because they are the only thing that reaches every target the roadmap
has: the components consume them as custom properties, and a native shell can read the same values
without the components. A token added later is a token some target already hardcoded.

## Light and dark

Insert [`tokenStyleSheet()`](#tokenstylesheet) and you have both. Each ground that differs by scheme
is declared as `light-dark(light, dark)`, and the sheet declares `color-scheme: light dark` beside
them, so the browser picks the branch:

```html
<style>
  /* whatever tokenStyleSheet() returned */
</style>
```

| What you want               | What you write                                |
| --------------------------- | --------------------------------------------- |
| Follow the operating system | nothing — that is what the sheet already does |
| Force light                 | `color-scheme: light` on any ancestor         |
| Force dark                  | `color-scheme: dark` on any ancestor          |

`color-scheme` inherits, so one declaration governs everything below it — a region, a dialog, or the
document. There is no media query to write and no three-state selector to get right.

**Without the sheet there is no dark rendering.** Components carry each token's _light_ value as
their `var()` fallback, so a page that declares no tokens at all still renders, in light. That is
the trade: nothing breaks without the sheet, and nothing goes dark without it either.

## Themes

**A scheme is not a theme, and the two are independent axes.** A scheme is the light or dark
rendering of whichever theme is in force. A theme is a named set of decisions, selected with the
`data-ui-theme` attribute — an attribute rather than a class, so two values cannot fight.

A whole theme is a handful of grounds, each carrying both of its schemes:

```css
[data-ui-theme='brand'] {
  --ui-color-surface: light-dark(#faf5ff, #1a0b2e);
  --ui-color-text: light-dark(#3b0764, #f3e8ff);
  --ui-color-accent: light-dark(#7e22ce, #c084fc);
}
```

```html
<div data-ui-theme="brand">…</div>
```

Three declarations, and the accent's label, the hover and the pressed colours follow into **both
schemes of both themes** without appearing anywhere — that is what [`formulas`](#formulas) buys.
Nothing is scoped to `:root`, so a theme can be a region of a page rather than the whole of it.

**A theme inside another inherits what its own block leaves out.** A custom property inherits, so a
region takes each name it does not declare from the theme around it, and a formula follows only
where nothing around it declared the name. Inside [`matrix`](theme.md#matrix), which writes its
hover and pressed as values, the block above renders its purple in Matrix's font, glow, hover and
pressed.

The package ships themes of its own as well, as data with a function that renders them — see
[theme.md](theme.md).

## Density

**A region says it is dense, and every component in it answers.** Write
`data-ui-density="compact"` on any element, and the sheet writes two things there: the space every
component multiplies at its compact step, `--ui-space-compact`, and the text a step smaller,
`--ui-text-compact`. A control 40px tall comes to about 33px, a table's row to 32px and a menu's item
to 25px, in a page whose text is 16px.

```html
<form data-ui-density="compact">…</form>
```

**The text is written once, on the region.** A compact region inside another does not shrink again,
and your own text in one shrinks with it unless you sized it in `rem` or `px`. **On the root element
the sheet writes both on `<body>` instead**, so `rem` stays where it is: the space token is written
in `rem`, and a smaller root would take every length you wrote in it along.

**What it leaves alone.** A checkbox, a switch and a radio stay on the 24px WCAG 2.2's 2.5.8 asks of
a target, which the default space already sets them on, and the gaps round them tighten. A menu's
item takes the same floor, which compact comes within a pixel of, so your own compact space cannot
take it under. A tooltip's ceiling and a textarea's least height stay on the space token, so they
come down a quarter. The theme, the scheme and more contrast are axes of their own.

**Retune compact as you retune the default**, through its two tokens:

```css
:root {
  --ui-space-compact: 0.3125rem;
  --ui-text-compact: 0.9em;
}
```

Both rules sit under `:where()`, so a rule of yours outweighs either wherever you write it. There is
one level, and the default needs no attribute. The attribute is matched where the token sheet is, in
the document, so the sheet does not see one written inside a shadow root of your own.

## Motion

Components read a **purpose** — `--ui-duration-state` — never a step of the scale underneath it. So
a host who wants slower state changes has a name to reach for without first reading a component's
CSS to discover which step it uses.

The scale is named by ordinals with gaps — `--ui-duration-100`, leaving room for a `-150` — because
a naming scheme that turns _inserting a step_ into a rename is a scheme that breaks on a foreseeable
change. Duration and easing are separate names so that changing a speed does not mean restating a
curve.

**An effect has a purpose of its own**, `--ui-duration-effect`, over a second step,
`--ui-duration-200`. The two purposes answer different things — a state recolours a component, an
effect moves it — so a host who wants livelier effects moves one and keeps the colour changes as
they were. `--ui-easing-emphasis` is the curve a press let go of springs back along, past its rest
and back. **Something that travels has a third**, `--ui-duration-travel` over `--ui-duration-300`,
because a crossing takes as long as its distance asks — the focus ring glided from one control to
the next — and it moves along `--ui-easing-move`, quick out of the gate and slow into place. **A
flourish has a fourth**, `--ui-duration-flourish` over `--ui-duration-400`: an effect that plays out
on its own once a moment fires it — the burst of light at the focus, the ring's glitch, the spring a
press lets go on — which runs longer than an effect that holds for as long as its moment does. **A
movement that follows the pointer has a fifth**, `--ui-duration-follow` over `--ui-duration-50`, the
step the ordinals left room for under the first: what follows the pointer is moved again every frame
the pointer moves, so it catches up in 75ms on a straight clock — a card leaning toward it in a
tilt — where an effect's time would leave it trailing. **An entrance and an exit have a sixth and
a seventh**, `--ui-duration-enter` over `--ui-duration-300` and `--ui-duration-exit` over
`--ui-duration-200`, the exit a step quicker, beside the curves each already had — a card fading in
as it is put on the page, and out as it leaves. A surface's pieces and its grain take as long
again as the review judged them at these two's defaults, in proportion as either is moved. **A modal
has an eighth**, `--ui-duration-modal` over `--ui-duration-150`, the step the ordinals left room for
between the first two: every effect a dialog draws takes its 200ms whole, since the reader waits on
a dialog both ways. **An overlay has a ninth**, `--ui-duration-overlay` over `--ui-duration-200`: a
tooltip's tip, a menu's panel and a select's list come and go in its 240ms both ways, a step quicker
than a surface's entrance, as the review judged the overlays in the prototypes.
**A loop has a period and a count**: `--ui-duration-loop`, 1.2s, off the scale and so a purpose with
a value of its own, and `--ui-iteration-settle`, the four rounds a loop runs where it settles — a
focus can rest for minutes, and four rounds stay inside the five seconds WCAG 2.2.2 lets motion run
before a reader must be able to stop it. The shimmer at the focus reads both, as Matrix's rain over
a dialog's scrim does. **A loop the pointer holds has a count of its own**, `--ui-iteration-loop`,
without end: what a [button](button.md#motion) loops while the pointer rests on it, the reader stops
by moving the pointer away. A count is a category of its own, `--ui-iteration-*`, and the reader's
collapse takes each to one round. Which effect runs is a choice rather than a token, and
[`taste`](#taste) is the default one.

## More contrast

**A reader who asks for more contrast gets it in every component, and nothing in a component
knows.** The sheet answers `prefers-contrast: more` the way it answers reduced motion: the text, the
surface, the accent and the focus ring go to black and white, with the dark scheme on pure black.
The accent's label follows on its own, being derived from the accent, and so do the border and the
muted text, which mix toward the text. What floats over the page — a dialog, a tip, an open menu, a
select's drawn list — is edged in the text itself, and so is a toast, its icon with it. Every pair the text makes with a surface clears 7:1, WCAG's enhanced
level.

**The outcome colours stay where they are.** An error that turned grey would stop saying it is an
error, so `--ui-color-danger`, `-success`, `-warning` and `-info` keep the 4.5:1 they were chosen
at.

**The states are written out rather than derived.** Over pure black a mix toward the text barely
moves, and a black or white accent has no room to shade toward, so the hover, the pressed, the
striped row, the accent's two states, the primary button's and the hover on the choice already made
in a select's list are given as values — at the steps the default palette's own
states take. Those values are declared at `:root`, so they reach under a theme of your own too: a
theme that answers the setting itself declares its own states, or resets them with `initial` to hand
them back to their formulas.

It is the reader's setting, not a theme you select: a reader who needs it should not depend on a
host having shipped a picker. [`moreContrast`](#morecontrast) holds the values.

**Easing has three names and duration has one purpose, which is not an inconsistency.** A state
change reverses mid-flight — a pointer leaves a button while the hover is still arriving — so
`--ui-easing-state` is symmetric. An overlay does not reverse: it arrives and it leaves, and
`--ui-easing-enter` and `--ui-easing-exit` are asked to feel different on purpose. No second
duration step came with them, because nothing needed one; a step enters when a component judges it
against something rather than when a name looks incomplete.

**The icon pair are the two knobs that decide whether an adopted set looks like it belongs.**
`--ui-icon-size` is in `em`, so an icon beside a word is the size of that word — the placement that
dominates — and a host who wants a fixed size sets one. `--ui-icon-stroke` is unitless because it is
a `stroke-width` against a 24-unit viewBox: it scales with the glyph rather than staying two device
pixels at every size. There is no icon _colour_, and that is deliberate rather than missing — a glyph
strokes with `currentColor`, so it takes the colour of whatever it sits in, which is what lets one
registration serve a primary button, a danger message and body text.

**Reduced motion is honoured in the sheet, once.** `tokenStyleSheet()` emits a
`@media (prefers-reduced-motion: reduce)` rule that collapses every duration — ground and derived
alike, so a host who tuned one still gets the collapse — and takes every loop's count to one round,
since with its period alone collapsed an infinite loop runs on in all three engines. It collapses to `0.01ms` rather than to
zero, and that difference is not cosmetic: at zero a transition still lands but fires no
`transitionstart` and no `transitionend`, so anything waiting on the end of one waits forever, and
only for the people who asked for less motion.

**Two of those percentages are read off a measurement rather than chosen.** A control's boundary is
what identifies the component, so WCAG 1.4.11 asks 3:1 against the surface, and a placeholder is
text, so 1.4.3 asks 4.5:1. `--ui-color-border` clears 3 at 50% (3.39 light, 3.96 dark) and does not
at 45% (2.94 light); `--ui-color-text-muted` clears 4.5 at 65% (5.24, 6.07) rather than at the 60%
that first cleared it, because 4.52 is a rounding error away from failing. The suite holds both
floors, in both schemes.

[`<ui-dialog>`](dialog.md) is the component that makes that concrete: it waits for its exit to
finish before closing, so it is the thing that would have waited forever.

## `tokens`

The names that have a default and are emitted at `:root` — the **ground** half of the set.

| Token                      | Covers                                                            |
| -------------------------- | ----------------------------------------------------------------- |
| `--ui-color-accent`        | a checked control's fill, and a primary button's by default       |
| `--ui-color-surface`       | a neutral surface                                                 |
| `--ui-color-text`          | body and secondary text                                           |
| `--ui-color-focus`         | the focus ring — see the floor below                              |
| `--ui-color-danger`        | error text                                                        |
| `--ui-color-success`       | a successful outcome                                              |
| `--ui-color-warning`       | an outcome worth a second look                                    |
| `--ui-color-info`          | an outcome that is neither                                        |
| `--ui-color-toast-edge`    | the edge of a toast, its variant's colour by default              |
| `--ui-color-border-button` | the edge of a button, its variant's colour by default             |
| `--ui-color-scrim`         | the dim behind a modal                                            |
| `--ui-radius`              | corner radius                                                     |
| `--ui-space`               | the spacing step components scale from                            |
| `--ui-font`                | the font stack                                                    |
| `--ui-duration-100`        | the first step of the duration scale                              |
| `--ui-easing-state`        | the curve a state change follows                                  |
| `--ui-easing-enter`        | the curve an overlay arrives along                                |
| `--ui-easing-exit`         | the curve it leaves along                                         |
| `--ui-duration-200`        | the second step of the duration scale                             |
| `--ui-easing-emphasis`     | the curve that runs past its end and settles back                 |
| `--ui-duration-300`        | the third step of the duration scale                              |
| `--ui-easing-move`         | the curve something travelling between two places follows         |
| `--ui-duration-400`        | the fourth step of the duration scale                             |
| `--ui-duration-loop`       | a loop's period, off the scale                                    |
| `--ui-iteration-settle`    | how many rounds a loop runs where it settles                      |
| `--ui-iteration-loop`      | how many it runs while the pointer rests there, without end       |
| `--ui-duration-50`         | the step under the first, for what follows the pointer            |
| `--ui-duration-150`        | the step between the first two, for a dialog's effects            |
| `--ui-icon-size`           | how big a glyph is drawn                                          |
| `--ui-icon-stroke`         | how heavy its stroke is, on a 24 grid                             |
| `--ui-elevation-100`       | the first step of the elevation scale                             |
| `--ui-elevation-control`   | the glow a theme lights a control with, none by default           |
| `--ui-elevation-button`    | the lift a theme gives a button, none by default                  |
| `--ui-backdrop-raised`     | what a raised surface does to the page behind it, none by default |
| `--ui-text-100`            | the first step of the type scale                                  |
| `--ui-space-compact`       | the space a [compact](#density) region writes in `--ui-space`     |
| `--ui-text-compact`        | a compact region's text, a step under the text around it          |

It is not called `groundTokens`, and that is a cost rather than an oversight: renaming an exported
name is breaking. Read it as _the names that have a default_.

### Four tokens carry a text floor

`--ui-color-danger`, `--ui-color-success`, `--ui-color-warning` and `--ui-color-info` each clear
**4.5:1 against the surface** in both schemes — the floor for text, not the 3:1 a coloured edge
would owe. The floor a value has to clear is the strictest use it is put to, and nothing stops a host
writing one of these as text; every control's error message already writes the first one that way.

Override one and you own that ratio. A `success` that only ever draws an edge can be lighter; one that
also labels something cannot.

### One token carries a floor

`--ui-color-focus` is the visual information that identifies a focused control, so WCAG 1.4.11 asks
for **3:1 against the surface it sits on** — `outline-offset` puts the surface on both sides of the
ring, so the surface is what it is measured against rather than the control underneath.

An override is yours to choose, but a focus ring below that ratio is one some people cannot see, and
so is no ring at all where what is [in its place](button.md#motion) falls under it. The default is
the accent's own colour in each scheme — 5.17:1 on the light surface, 6.98:1 on the dark one — so
the ring is drawn in the palette's colour, as each shipped theme draws it in its own. It is a ground
rather than a derivation of the accent: move the accent and the ring stays where it was unless you
move it too.

### A shadow follows the scheme only through its colour

`--ui-elevation-100` is a `box-shadow`, and `light-dark()` takes colours, so the shadow cannot be a
pair the way every colour here is. **The colour inside it can**: a shadow whose colour is a
`light-dark()` pair follows the scheme, which is how [`matrix`](theme.md#matrix) and
[`glass`](theme.md#glass) write theirs. The default writes one colour for both schemes, and on a
dark page it does almost nothing: the shadow is black at a low alpha, and black on charcoal is
black.

The component that consumes it answers that: [`<ui-card>`](card.md) draws a boundary as well as a
shadow, and the boundary is derived — it mixes
toward the text, so it is correct in both schemes by construction. The lift is the light scheme's
cue; the edge is what both schemes have.

### A shadow written in `currentColor` is lit in its element's colour

`--ui-elevation-control` is `none` until a theme writes one. **Write it in `currentColor`** and each
control lights it in the colour of its state: the accent, or the danger on an invalid control. The
box that draws it sets its own colour for that and has no text for the colour to reach, so one
value serves every control:

```css
[data-ui-theme='neon'] {
  --ui-elevation-control: 0 0 0 1px currentColor, 0 0 12px rgb(from currentColor r g b / 0.5);
}
```

A colour named in the value instead lights every control in that one colour, an invalid one
included — a variable inside a custom property is resolved where the property is declared, before
any control can change it. A control that cannot be used lights nothing. Every control draws it:
the checkbox, the switch, the radio, the text fields, the select, the button and the menu's trigger.
A button and the trigger light to `--ui-elevation-control-hover` under the pointer, which is the
resting glow until a theme writes a brighter one.

**`--ui-elevation-100` takes `currentColor` the same way.** The card and the open menu draw their lift
on a layer in the accent, a select's drawn list on itself in the accent, and a toast on one in its edge colour, `--ui-color-toast-edge` — its
variant's, unless you set the name. The tooltip's tip is your own element, so it lights the lift in
its text. The default palette's lift names its colour, so none of this changes how it renders.

## `defaults`

The default value of every ground token. Deliberately plain rather than branded: a design system's
defaults are what a host sees before it has decided anything.

```js
defaults['--ui-color-accent']; // '#2563eb'
defaults['--ui-duration-100']; // '150ms'
```

## `derivedTokens`

The roles computed from the grounds rather than declared beside them.

| Token                               | Covers                                         |
| ----------------------------------- | ---------------------------------------------- |
| `--ui-color-accent-contrast`        | every mark on the accent                       |
| `--ui-color-accent-hover`           | a checked control under the pointer            |
| `--ui-color-accent-pressed`         | the step past the hover                        |
| `--ui-color-primary`                | the fill of a primary button                   |
| `--ui-color-primary-contrast`       | its label                                      |
| `--ui-color-primary-hover`          | a primary button under the pointer             |
| `--ui-color-primary-pressed`        | a primary button being pressed                 |
| `--ui-color-danger-button`          | the fill of a danger button                    |
| `--ui-color-danger-button-contrast` | its label                                      |
| `--ui-color-danger-button-hover`    | a danger button under the pointer              |
| `--ui-color-danger-button-pressed`  | a danger button being pressed                  |
| `--ui-color-selected`               | the choice already made in a select's list     |
| `--ui-color-selected-contrast`      | its text and its check                         |
| `--ui-color-selected-hover`         | that choice under the pointer                  |
| `--ui-color-hover`                  | a neutral surface under the pointer            |
| `--ui-color-pressed`                | a neutral surface being pressed                |
| `--ui-color-border`                 | the boundary of a control                      |
| `--ui-color-border-overlay`         | the edge of a dialog, a tip, a menu, a list    |
| `--ui-color-border-raised`          | the edge of a card                             |
| `--ui-color-border-button-hover`    | the edge a button goes to under the pointer    |
| `--ui-color-text-invalid`           | the value written in a field in error          |
| `--ui-color-text-muted`             | text that is not a value yet                   |
| `--ui-duration-state`               | how long a state change takes                  |
| `--ui-duration-effect`              | how long an effect a moment fires takes        |
| `--ui-duration-travel`              | how long something takes to cross to its place |
| `--ui-duration-flourish`            | how long a flourish takes                      |
| `--ui-duration-follow`              | how long what follows the pointer takes        |
| `--ui-duration-enter`               | how long an entrance takes                     |
| `--ui-duration-exit`                | how long an exit takes                         |
| `--ui-duration-modal`               | how long a modal's effect takes                |
| `--ui-duration-overlay`             | how long an overlay takes to come and go       |
| `--ui-elevation-raised`             | a surface lifted off the page                  |
| `--ui-elevation-control-hover`      | the glow a button lights to under the pointer  |
| `--ui-text-supporting`              | text that explains what is beside it           |
| `--ui-color-surface-muted`          | a second surface tone, for grouping            |
| `--ui-color-surface-raised`         | the colour of a raised surface                 |
| `--ui-color-surface-control`        | the fill of a control, and of a table          |

**These are write-only, and it is the one cost of the design worth knowing about.** Set one and
every component picks it up, exactly like a ground token. Read one back and there is nothing to
read: a derived name is never declared anywhere, so `getComputedStyle(el).getPropertyValue()`
returns an empty string for it, and it takes no row in [`defaults`](#defaults).

What that buys is an override surface you can hold in your head. Change `--ui-color-accent` and its
label, its hover and its pressed colours follow, in both schemes and under any theme, because each
is a formula that resolves where it is used rather than a value somebody has to keep in step.

**The accent's label is one of them.** `--ui-color-accent-contrast` is white or black, whichever
stands further from the accent, so no accent you pick leaves its label under 4.5:1. The hover and
the pressed move toward whichever pole leaves them room — away from the label while it has little to
spare, toward it once it stands at 10:1 — so every accent but pure black keeps a state you can see.
You can still set the label yourself; a derived name takes an override like any other. It is drawn
opaque whatever the accent's opacity, so a mark on an accent a theme made translucent is still drawn
whole.

**The primary button has four names of its own**, `--ui-color-primary`, `-primary-contrast`,
`-primary-hover` and `-primary-pressed`. Each computes what the accent's own does, from the accent: a
formula reads grounds only, so the four cannot point at the accent's derived names. Moving the
accent moves the button; overriding the accent's label or states reaches the checked controls and
not the button, so set the primary's too. A theme fills the button apart from the checked controls
through them, as [Glass](theme.md#glass) inverts it.

**The danger button has four names of its own**, `--ui-color-danger-button`, `-danger-button-contrast`,
`-danger-button-hover` and `-danger-button-pressed`, each computing from `--ui-color-danger` what
the primary's computes from the accent. Its own rather than the danger's, which is an error's text, a
field's boundary and a toast's stripe as well: a theme fills the button apart from them through these,
and a host that moves it apart from the danger sets all four.

**The choice already made in a select's list has three names of its own**, `--ui-color-selected`,
`-selected-contrast` and `-selected-hover`, where the page draws the list —
[`<ui-select>`](select.md#the-list-where-the-engine-hands-it-to-the-page) says where that is. Each
computes what the accent's own does, from the accent, for the reason the primary button's do, so a
theme marks the choice apart from the checked controls through them, as
[Glass](theme.md#glass) tints it.

**The edge of what floats is the boundary under a name of its own.** `--ui-color-border-overlay`
computes what `--ui-color-border` does, and is a second name because
[more contrast](#more-contrast) edges a dialog, a tip and a menu in the text while a control's
boundary stays where its floor put it. A formula reads grounds only, never another derived name, so
setting `--ui-color-border` leaves this one alone: set both to move both. A card's edge,
`--ui-color-border-raised`, is a third name for the same mix, because more contrast leaves it alone.

**A raised surface has a colour of its own**, `--ui-color-surface-raised`, and a filter it lays over
the page behind it, `--ui-backdrop-raised`: the card, the toast, the tip, the dialog, the open menu
and a select's drawn list read both. They are the surface and nothing until something sets them,
which is how a theme makes those six glass. Not an alpha on `--ui-color-surface`: every derivation mixes the surface, so
a translucent one would take the border, the muted text and the hover translucent with it.

**A button's edge is a name of its own, and may soften**, `--ui-color-border-button`, with the edge it
goes to under the pointer, `--ui-color-border-button-hover`, and the lift a theme gives it,
`--ui-elevation-button`. A button's label already identifies it, so WCAG 1.4.11 asks its edge for no
3:1, where a field's edge is what identifies the field and keeps the derived border. The edge is drawn
on a layer in the variant's colour and defaults to it — the text on a secondary button and the menu's
trigger, nothing on a primary — so each draws what it drew before until something sets it.

**A control has a fill of its own**, `--ui-color-surface-control`: a field, a select, an empty
checkbox or radio, a switch that is off, and a table. It is the surface until something sets it, and
a name apart from the raised surface's, because a control rests on a raised surface and on the page
alike. A select's choices still paint `--ui-color-surface` where the system draws its list, since
that list reads them.

## `formulas`

How each derived role computes when you have not set it.

```js
formulas['--ui-color-hover'];
// 'color-mix(in oklab, var(--ui-color-text, #1f2937) 16%, var(--ui-color-surface, #ffffff))'

formulas['--ui-duration-state'];
// 'var(--ui-duration-100, 150ms)'
```

| Token                               | Computes                                                          |
| ----------------------------------- | ----------------------------------------------------------------- |
| `--ui-color-accent-contrast`        | white or black, whichever stands further from the accent          |
| `--ui-color-accent-hover`           | the accent, 12% of the way toward the pole it has room to move to |
| `--ui-color-accent-pressed`         | the accent, 22% of the way toward that pole                       |
| `--ui-color-primary`                | the accent                                                        |
| `--ui-color-primary-contrast`       | the accent's label                                                |
| `--ui-color-primary-hover`          | the accent's hover                                                |
| `--ui-color-primary-pressed`        | the accent's pressed                                              |
| `--ui-color-danger-button`          | the danger                                                        |
| `--ui-color-danger-button-contrast` | white or black, whichever stands further from the danger          |
| `--ui-color-danger-button-hover`    | the danger, 12% of the way toward the pole it has room to move to |
| `--ui-color-danger-button-pressed`  | the danger, 22% of the way toward that pole                       |
| `--ui-color-selected`               | the accent                                                        |
| `--ui-color-selected-contrast`      | the accent's label                                                |
| `--ui-color-selected-hover`         | the accent's hover                                                |
| `--ui-color-hover`                  | the surface, 16% of the way toward the text                       |
| `--ui-color-pressed`                | the surface, 26% of the way toward the text                       |
| `--ui-color-border`                 | the surface, 50% of the way toward the text                       |
| `--ui-color-border-overlay`         | the same mix as `--ui-color-border`                               |
| `--ui-color-border-raised`          | the same mix again                                                |
| `--ui-color-border-button-hover`    | the resting edge, `--ui-color-border-button`                      |
| `--ui-color-text-invalid`           | the text                                                          |
| `--ui-color-text-muted`             | the surface, 65% of the way toward the text                       |
| `--ui-duration-state`               | the first step of the duration scale                              |
| `--ui-elevation-raised`             | the first step of the elevation scale                             |
| `--ui-elevation-control-hover`      | the resting glow, `--ui-elevation-control`                        |
| `--ui-text-supporting`              | the first step of the type scale                                  |
| `--ui-color-surface-muted`          | the surface, 5% of the way toward the text                        |
| `--ui-color-surface-raised`         | the surface                                                       |
| `--ui-color-surface-control`        | the surface                                                       |

Each ground inside a formula carries its own default, and that is not decoration. A formula only
ever runs as the fallback of a name nobody declared — which is exactly the page that inserted no
`:root` block. A bare `var(--ui-color-text)` there is invalid at computed-value time and takes the
whole mix down with it, so the declaration would be dropped rather than fall back to anything.

Mixing toward the **text** rather than toward black or white is what makes one formula right in both
schemes: on a light page the colour darkens under the pointer, on a dark one it lightens, and the
contrast against the label rises either way.

**A formula is never declared at `:root`, and neither should yours be.** Written there it resolves
once, against the grounds in force at the root, and freezes — a dark subtree then inherits the light
mix, and a themed region inherits the untheme'd one. Components put it in the `var()` fallback at the
point of use instead, which is what makes a derived role follow a theme without being restated in it.

You rarely read this directly. It is exported because a target that is not CSS cannot evaluate
`color-mix()`, and has to resolve these itself — frozen per theme — from the same source the
components read. `reference()`, internal to this package, is what turns one into the CSS a component
writes.

## `darkScheme`

The grounds whose value differs when the page is rendered dark — a **partial** map, because most
tokens do not vary. A radius is a radius in either scheme; a surface is not.

```js
darkScheme['--ui-color-surface']; // '#111827'
darkScheme['--ui-radius']; // undefined
```

Eight entries today: `--ui-color-surface`, `--ui-color-text`, `--ui-color-accent`,
`--ui-color-focus`, which follows the accent, and the four outcomes — `--ui-color-danger`,
`--ui-color-success`, `--ui-color-warning` and `--ui-color-info`. Each of those four is a mid-dark
hue that reads on white and goes muddy on charcoal, so each is inverted here for the same reason.
`--ui-color-scrim` is absent because dimming is dimming in either — it is the one neutral here that
does **not** follow the text, since mixing toward the text would lighten the page behind a dialog on
a dark one.

Only colours may appear here, and that is a rule rather than a coincidence: `light-dark()` takes
colours, so a dark value for `--ui-radius` would emit CSS the browser discards.

You rarely read this directly either — [`tokenStyleSheet()`](#tokenstylesheet) composes it into the
sheet. It is exported because a target that is not CSS cannot evaluate `light-dark()` and needs the
two values as data.

## `moreContrast`

The default palette's answer to `prefers-contrast: more`: each name it moves, with a light value and
a dark one.

```js
moreContrast['--ui-color-surface']; // ['#ffffff', '#000000']
moreContrast['--ui-color-danger']; // undefined
```

A pair rather than two maps, so a name cannot be given one scheme and forgotten in the other, and so
a target that is not CSS reads two values instead of parsing `light-dark()`. It names derived roles
as well as grounds — the states, which [More contrast](#more-contrast) says why it writes out.
[`tokenStyleSheet()`](#tokenstylesheet) composes it into the sheet.

## `taste`

The default theme's taste — RFC 0004's: which motion effect each moment runs where nobody chose one,
in the shape a theme's [`Taste`](theme.md#taste) takes.

```js
taste.page['hover-shadow']; // 'raise'
taste.page['press-move']; // 'squish'
```

| Moment           | Effect      | What it draws                                                          |
| ---------------- | ----------- | ---------------------------------------------------------------------- |
| `hover-fill`     | `highlight` | a drawn control's fill in the hover colour, under the pointer          |
| `hover-shadow`   | `raise`     | a drop shadow under the pointer                                        |
| `focus-shadow`   | `raise`     | the same drop, at the focus                                            |
| `focus-move`     | `lift`      | two pixels up at the focus, the ring with it                           |
| `focus-ring`     | `glide`     | the ring glided over from the control seen last                        |
| `focus-label`    | `accent`    | a field's or a drawn control's label in the accent, at the focus       |
| `press-move`     | `squish`    | squeezed under a press, springing back once let go                     |
| `press-shadow`   | `sink`      | its shadow sunk inside under a press                                   |
| `invalid-border` | `pulse`     | a band of the danger sent out from a field or a drawn control in error |
| `invalid-fill`   | `flash`     | a field or a drawn control in error tinted from the danger, and back   |

A check is each drawn control's own moment, so it is named for each. So is a drawn control's
boundary under the pointer, which stays as it rests while the fill moves: named for the page, its
`none` would take a field's darkening too, which is a field's answer to the pointer beside the
raise. A card's entrance and its exit are its own moments as well, and so are a toast's, a
tooltip's, a menu's and a select's.

| Component  | Moment         | Effect          | What it draws                                     |
| ---------- | -------------- | --------------- | ------------------------------------------------- |
| `checkbox` | `check`        | `draw`          | the tick drawn on as the reader checks the box    |
| `checkbox` | `hover-border` | `none`          | the boundary at rest under the pointer            |
| `switch`   | `check`        | `spring`        | the thumb sprung over to the other side           |
| `switch`   | `hover-border` | `none`          | the boundary at rest under the pointer            |
| `radio`    | `check`        | `pop`           | the dot popped in as the reader chooses           |
| `radio`    | `hover-border` | `none`          | the boundary at rest under the pointer            |
| `card`     | `enter`        | `fade`          | faded in as it is put on the page                 |
| `card`     | `exit`         | `fade`          | faded out as `leave()` takes it away              |
| `toast`    | `enter`        | `slide-elastic` | slid in, springing past where it lands            |
| `toast`    | `exit`         | `slide`         | slid out toward the edge it came from             |
| `toast`    | `dwell`        | `ring`          | the time it has left, round its dismiss button    |
| `toaster`  | `stack`        | `spring`        | the others sprung into place as one comes or goes |
| `tooltip`  | `enter`        | `rise`          | the tip risen toward where it sits as it shows    |
| `tooltip`  | `exit`         | `sink`          | the tip sunk back toward its trigger as it goes   |
| `tooltip`  | `next`         | `glide`         | a tip glided over from the one closed just before |
| `menu`     | `enter`        | `cascade`       | the items brought in one after another            |
| `menu`     | `exit`         | `fold`          | the panel covered back toward its trigger         |
| `menu`     | `caret`        | `flip`          | the caret turned over its middle line             |
| `select`   | `enter`        | `cascade`       | the choices brought in one after another          |
| `select`   | `exit`         | `fold`          | the list covered back toward its control          |
| `select`   | `caret`        | `flip`          | the caret turned over its middle line             |
| `icon`     | `enter`        | `draw`          | each stroke drawn from its start                  |
| `icon`     | `hover`        | `glow`          | a light in the accent round its strokes           |
| `table`    | `hover`        | `highlight`     | a veil of the text over the row under the pointer |
| `table`    | `enter`        | `glow`          | a row added arrives in the accent, which drains   |

**It stands under every theme, as `defaults` does**, so a shipped theme's own taste replaces it
moment by moment, and **it is the package's motion**: each entry changes what a component does on a
page that inserts the sheet and chooses nothing. A choice runs instead, at any scope, and one made
for a component alone goes under its own name, `--ui-motion-card-hover-fill` —
[Theme](theme.md#taste) says how:

```css
:root {
  --ui-motion-press-move: none;
}
```

`none` keeps a component as it was for that moment. An entry arrives with the first component that
draws the effect it names — [the button](button.md#motion) draws the pointer's, the focus's and a
press's, [a field](input.md#motion) the pointer's, the focus's, its label's and an error's, and
[a drawn control](checkbox.md#motion) its check, the pointer's, the focus's, its label's and an
error's, [the card](card.md#motion) the pointer's, a focus on something it holds, its entrance and
its exit, [the toast](toast.md#motion) the pointer's, a focus in it, its entrance, its exit and the
time it has left, and the toaster its stack — and
the suite refuses an entry no component draws. [The menu's trigger](menu.md#motion) answers each a
button answers as the button does, and a field's box lifts rather than its control.

## `tokenStyleSheet`

Every token as CSS, for a host that wants them without importing a component. Returns the text of a
`:root` block, the reduced-motion rule beside it, the answer to `prefers-contrast: more` after both,
the default theme's [`taste`](#taste), and the two rules of the compact [density](#density) last;
the host inserts them however it prefers.

```js
tokenStyleSheet();
// ':root {
//   color-scheme: light dark;
//   --ui-color-accent: light-dark(#2563eb, #60a5fa);
//   --ui-radius: 0.375rem;
//   … }
//
// @media (prefers-reduced-motion: reduce) {
//   :root {
//     --ui-duration-100: 0.01ms;
//     --ui-iteration-settle: 1;
//     --ui-iteration-loop: 1;
//     --ui-duration-state: 0.01ms;
//   } }
//
// @media (prefers-contrast: more) {
//   :root {
//     --ui-color-accent: light-dark(#000000, #ffffff);
//     … } }
//
// :where(:root) {
//   --ui-taste-hover-shadow: raise;
//   … }
//
// :where([data-ui-density='compact']:not(:root), :root[data-ui-density='compact'] > body) {
//   --ui-space: var(--ui-space-compact, 0.375rem); }
//
// :where([data-ui-density='compact']:not(:root, [data-ui-density='compact'] *), …) {
//   font-size: var(--ui-text-compact, 0.875em); }'
```

A token with a dark value is emitted as a `light-dark()` pair; one without is emitted plain. The
`color-scheme` declaration rides along because it is a real property rather than a custom one, so it
can never be a token — and a dark scheme that depends on every host remembering to declare it is one
that mostly does not happen.

The two media rules are the only places a **derived** name is declared, and it is legal there
because what each declares is a literal rather than a formula. If you want a different `color-scheme`
— `only light`, say — declare it after this sheet.

## `Token`

The union of ground custom properties this package defines — useful for typing a partial override
map. The type stays exact rather than accepting any string: the set is open, and the type is what
catches `--ui-color-surfase`.

## `DerivedToken`

The union of the computed ones. `Token` and `DerivedToken` are deliberately separate: a derivation
is not a declaration, and only the first half has a value to look up.
