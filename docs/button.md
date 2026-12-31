# UiButton

[← Reference](README.md)

A button.

```js
import '@rak200/ui';
```

## Contents

- [`<ui-button>`](#ui-button)
- [With an icon](#with-an-icon)
- [`variant`](#variant)
- [`disabled`](#disabled)
- [`type`](#type)
- [`name` and `value`](#name-and-value)
- [`toggle` and `pressed`](#toggle-and-pressed)
- [`busy`](#busy)
- [`href` and `current`](#href-and-current)
- [`ButtonVariant`](#buttonvariant)
- [`ButtonType`](#buttontype)
- [In a form](#in-a-form)
- [Supplementary text](#supplementary-text)
- [Interaction states](#interaction-states)
- [Motion](#motion)
- [Styling](#styling)

## `<ui-button>`

```html
<ui-button>Save</ui-button>
```

The element delegates to a real `<button>` inside its shadow root rather than reimplementing one.
That is the whole design: keyboard activation, the accessible name taken from the slotted content,
the disabled semantics and the focus behaviour stay the platform's job. A `<div role="button">`
would need every one of them written by hand, and would get one of them wrong.

The class is exported as `UiButton` for a host that needs the type; importing the package
registers the element, so nothing has to be called.

**It hands its focus to its button.** `focus()` on the element lands on the button it draws, and a
`tabindex` on the element decides that button's stop: `-1` takes it out of the tab order, `0` keeps
one stop. An element with no `tabindex` keeps the stop its button has. That is what lets
[`<ui-button-group toolbar>`](group.md#toolbar) rove one stop over its buttons.

Every state below is asserted against [axe](https://github.com/dequelabs/axe-core) in the suite,
for WCAG A/AA, inside the real browser it renders in — including through the shadow root, which is
where a check that stops at the host silently passes.

## With an icon

An [`<ui-icon>`](icon.md) written in the button beside its label sits centred on the label's line,
and the button stays as tall as one without it:

```html
<ui-button><ui-icon name="trash-2"></ui-icon> Delete</ui-button>
<ui-button>Next <ui-icon name="arrow-right"></ui-icon></ui-button>
<ui-button><ui-icon name="x" label="Close"></ui-icon></ui-button>
```

**The room between the icon and the label is the space you write**, as between two words: leave it
out and the two touch. An icon alone is centred in the button, which is as tall as a labelled one
and stands on the same baseline beside it in a line of text. The icon's size is `--ui-icon-size`, a
fraction of the label's, so it follows the text into a [compact](tokens.md#density) region as well.
[The accessible name](icon.md#the-accessible-name) says when an icon needs a `label`.

**Only an icon written in the button itself is fitted to the label's line.** One inside an element
of yours sits on the middle of its own line, as [an icon in a line of text](icon.md#in-a-line-of-text)
does, and takes the room it needs: an element of yours may lay an icon out where no line is, in a
column over the label say, and an icon fitted to a line would draw over the label there. A mark you
slot without an `<ui-icon>` round it sits as inline content does.

## `variant`

```html
<ui-button variant="secondary">Cancel</ui-button>
```

How much visual weight the button carries — `primary` (the default) or `secondary` — or `danger`,
a primary's weight for an action that cannot be taken back. Reflected, so it can be read back from
the attribute and selected on in CSS.

**A primary button is filled with its own four names**: `--ui-color-primary`, its label
`--ui-color-primary-contrast`, and `--ui-color-primary-hover` and `--ui-color-primary-pressed`. Each
computes what the accent's own does, from `--ui-color-accent`, so moving the accent moves the button.
Overriding the accent's label or its states does not reach the button; set the primary's too. A
theme can fill the button apart from the checked controls, which is what [Glass](theme.md#glass)
does. A secondary button is the surface and the text.

**A danger button is a primary drawn in the danger**, with four names of its own:
`--ui-color-danger-button`, its label `--ui-color-danger-button-contrast`, and
`--ui-color-danger-button-hover` and `--ui-color-danger-button-pressed`. Each computes from
`--ui-color-danger` what the primary's does from the accent, so moving the danger moves the button,
and every effect a primary is lit in the accent, a glow, a sheen, a light that follows the pointer,
what it throws past its edge, is lit in the danger. Its own names rather than the danger's, since
the danger is an error's text and a field's boundary too: a theme fills the button apart from them
through these.

```html
<ui-button variant="danger">Delete</ui-button>
```

## `disabled`

```html
<ui-button disabled>Unavailable</ui-button>
```

Whether the button rejects interaction. The inner `<button>` is disabled while the element matches
`:disabled`, by this attribute or by a `<fieldset disabled>` above it, and that is what actually
stops the click and removes it from the tab order. The attribute is written from the property, so a
host stylesheet can select on it. A tooltip on a disabled button is therefore shown by no key, and
[tooltip.md](tooltip.md#the-trigger-has-to-be-focusable-and-in-your-tree) says what to write where
the reason it is disabled matters to a reader on the keyboard.

```html
<ui-button aria-disabled="true">Save</ui-button>
```

**`aria-disabled="true"` is the state's other spelling, and keeps the tab stop.** Written by you,
as on a `<button>`, it makes a button that cannot be used and that the keys still reach, so a
tooltip on it is shown by them. It is drawn as a disabled button is, with its effects stood down,
and refuses a press as one does: a click on it is cancelled and reaches no listener of yours, sends
no form and turns no toggle, so <kbd>Enter</kbd> in a field sends nothing by it either. Its own button carries
the state as well, for a tree that does not take it from the element. Any other value, `false`
among them, is a button that can be used.

## `type`

```html
<ui-button type="reset">Clear</ui-button>
```

What a click does to the form the button is in, as on `<button>`: `submit`, the default, sends it;
`reset` returns every field to its default; `button` leaves the form alone, and is the one to write
for a button whose click you handle yourself. A value the platform does not know submits, as it
does on `<button>`. Reflected.

## `name` and `value`

```html
<ui-button name="action" value="publish">Publish</ui-button>
```

What the button puts among the form's entries while it is the one submitting it, as a `<button>`
does: `action=publish` here, and nothing from a button with no `name`. Both reflected.

## `toggle` and `pressed`

```html
<ui-button toggle type="button">Bold</ui-button>
<ui-button toggle pressed type="button">Italic</ui-button>
```

**`toggle` makes the button a toggle**, which says whether it is pressed: its own button carries
`aria-pressed`, `false` until `pressed` is written and `true` while it is. A button that is not a
toggle carries none, as a `<button>` that toggles nothing does.

**A click turns it**, and the element says so with a `change` that bubbles. It turns a task after
the click, as the button acts on a form, so a listener that cancels the click keeps it as it was,
and a listener on the click reads the state before it turned: listen for `change`. A disabled
toggle stays as it is. Writing `pressed` yourself turns it and says nothing. In a form it still
does what its `type` says, as a `<button>` does, so a toggle that sends nothing is written
`type="button"`.

**A toggle has one weight of its own, whatever its `variant`**: a secondary's while it is not
pressed, and a primary's in the selected names while it is — `--ui-color-selected`, its label
`--ui-color-selected-contrast`, and `--ui-color-selected-hover` under the pointer and pressed, the
names [a select's chosen option](select.md#the-list-where-the-engine-hands-it-to-the-page) is drawn
in. A primary's fill is the accent those names are too, so a primary toggle would look the same
pressed or not. In forced colours a pressed toggle names the system's `Highlight` and
`HighlightText`, which the mode keeps, as a checked box does, and its focus ring is in `CanvasText`,
the page's own.

Both are reflected, so either can be selected on in CSS.

## `busy`

```html
<ui-button busy>Save</ui-button>
```

**A busy button is one whose task is still running**, which a second press must not reach. It
refuses a press as one marked `aria-disabled="true"` does — a click is cancelled, reaches no listener
of yours, sends no form and turns no toggle — and it keeps its tab stop, where `disabled` would take
the focus from the reader who pressed it, to `<body>`. Its own button carries `aria-disabled`, so a
reader hears that it cannot be used now, and its effects stand down. It is drawn as it rests rather
than faded, under the progress cursor: the work is the page's answer to the reader.

**After a second it draws the indeterminate ring in its label's place**, the
[`<ui-progress>`](progress.md) spinner in the label's colour, the label kept where it was so the
button keeps its width, and its name gains `busy-label` — `busy` unless you write another, so
_Save_ is heard as _Save busy_. A task that ends within the second changes nothing a reader sees or
hears. Under less motion the ring turns three times slower, as every indeterminate progress does.

| Attribute    | Type    | Default  | Means                                                      |
| ------------ | ------- | -------- | ---------------------------------------------------------- |
| `busy`       | boolean | `false`  | the task is running: no press, and the ring after a second |
| `busy-label` | string  | `'busy'` | what the name gains once the ring is drawn                 |

`busy` is reflected. Set it as the task starts and take it off as the task ends; the button is then
as it was, the focus still on it. **What a reader hears as the name of a focused button changes is
the reader's**: some announce it and some do not, which a person measures on
`tests/manual/button-busy.html`.

## `href` and `current`

```html
<ui-button href="/invoices" variant="secondary">All invoices</ui-button>
<ui-button href="/invoices?page=2" current="page">2</ui-button>
```

**Given an address, the button is a link.** It renders an `<a>` where it renders its `<button>`,
drawn as the button is — its variant, its states and every effect a theme gives it — and exposed as
the same part. What it does is a link's, the platform's: a click and <kbd>Enter</kbd> follow it, and
a middle click, a click with a modifier or the context menu open it in a new tab. An empty address
leaves it a button.

**A link does none of what a button does beside.** It acts on no form, whatever its `type`, and is
never a form's default button; it is no toggle, so `toggle` and `pressed` say nothing on it; and
<kbd>Space</kbd>, which follows no link but scrolls the page, presses none, its ripple and its
shatter included. A tooltip's sentence describes it as it describes a button.

**A link has no state for `disabled`**, so a disabled one, or one in a `<fieldset disabled>`, is
the disabled button it renders instead: no stop, and heard as a button that cannot be used. **One
that refuses a press and keeps its stop**, `busy` or marked `aria-disabled="true"`, stays a link
and loses its address while it refuses: named a link, kept in the tab order, heard as one that
cannot be used now, and followed by nothing, a middle click and the context menu included. It takes
its address back with the focus where it was.

**`current` says what the button is the current one of**, in `aria-current`'s words: `page` for
the page a pagination is on, or `step`, `location`, `date`, `time` or `true`. It is written on
the link or the button the element renders, as `pressed` is written as `aria-pressed`, and on
nothing round it, so a reader hears it once. Forced colours draw the current one in `Highlight` and
`HighlightText`, as a pressed toggle, and any other link in `LinkText`, the mode's colour for a
link.

| Attribute | Type   | Default | Means                                                        |
| --------- | ------ | ------- | ------------------------------------------------------------ |
| `href`    | string | none    | the address it is a link to; none, or an empty one, a button |
| `current` | string | none    | what it is the current one of, in `aria-current`'s words     |

Both are reflected. What a reader hears of each is measured by a person on
`tests/manual/button-link.html`.

## `ButtonVariant`

The union of accepted `variant` values: `'primary' | 'secondary' | 'danger'`.

## `ButtonType`

The union of accepted `type` values: `'submit' | 'reset' | 'button'`.

## In a form

```html
<form>
  <ui-input label="Title" name="title"></ui-input>
  <ui-button name="action" value="draft" variant="secondary">Save a draft</ui-button>
  <ui-button name="action" value="publish">Publish</ui-button>
</form>
```

**The element is what the form sees**, through `ElementInternals`, as every field here is: a
`<button>` in a shadow root has no form owner, and a click on it alone would submit nothing. A click
by the pointer, <kbd>Enter</kbd> or <kbd>Space</kbd> submits the form through `requestSubmit()`, so
the form's validation runs and a `submit` event fires, or resets it through `reset()`, as `type`
says.

- **Inside a form a button submits it unless it says otherwise**, which is the platform's default
  and the one people forget: a button that opens a dialog or adds a row takes `type="button"`.
- **It acts a task after the click.** By then the click has reached every listener, so one that
  calls `preventDefault()` on it, wherever it sits, stops the submission, as it stops a `<button>`'s.
- **`event.submitter` is `null`.** The platform takes only a real submit button as a submitter,
  and `new FormData(form, submitter)` throws on anything else. The button's `name` and `value` are
  among the entries all the same while it submits, so `new FormData(form)` in a `submit` listener
  has them.
- **A `<fieldset disabled>` above the element disables it**, and leaves the `disabled` attribute as
  you wrote it, as it does on a `<button>`: enabling the fieldset enables the button again.
- **`form="id"` ties it to a form it is not inside**, as on a `<button>`, and `element.form`
  answers which form that is.
- **It can be the form's default button.** <kbd>Enter</kbd> in a field clicks the form's first
  submit button, a native one or a `<ui-button>`, as the platform does. `implicit()` in
  `src/submit.ts` is where the fields hand the key on, and it knows a `<ui-button>` that submits by
  `submitting()`, both of them internal.

## Supplementary text

Wrap it in a [`<ui-tooltip>`](tooltip.md) and write the sentence once, where you already write it:

```html
<ui-tooltip>
  <ui-button>Save</ui-button>
  <span slot="tip">Saves without closing the dialog.</span>
</ui-tooltip>
```

The tooltip cannot point at anything in this element's shadow root — an IDREF resolves in one tree
scope — so it **hands the text over** and `<ui-button>` renders it into its own root, where its
`<button>` can be described by it. Nothing at the call site says so, and there is no attribute or
property to write: the sentence lives in the tip, and editing the tip changes what is announced.

The copy in here is **not painted**, because the tip is already showing it. Take the tip away and
the description goes with it.

## Interaction states

The button answers a pointer, and every colour it answers with comes from the
[tokens](tokens.md):

| State            | What moves                                                               |
| ---------------- | ------------------------------------------------------------------------ |
| Hover            | the background, over `--ui-duration-state` and along `--ui-easing-state` |
| Pressed          | the background again, further, and **with no transition at all**         |
| Focus (keyboard) | a 2px `--ui-color-focus` ring, immediately                               |
| Disabled         | nothing — a disabled button takes a pointer and does not respond to it   |

**Its edge is drawn on a layer of its own**, in `--ui-color-border-button` — the variant's colour by
default, the text on a secondary button and nothing on a primary — with `--ui-elevation-button`, a
lift a theme gives it, on the same layer. The layer lies under the label and over the fill, so what
a fill effect draws on it lights the button's fill and never its label. Under the pointer the edge goes to
`--ui-color-border-button-hover`, which is the resting edge until a theme gives the pointer its own.
A secondary button is filled with `--ui-color-surface-control`, the fill every control takes.

**A theme can light a button as well**, through `--ui-elevation-control` at rest and
`--ui-elevation-control-hover` under the pointer, both drawn in the accent on a layer over the
button — the second where nothing is chosen for the pointer's shadow, as [Motion](#motion) says.
Both are `none` in the default palette, and a disabled button lights nothing — see
[tokens](tokens.md#a-shadow-written-in-currentcolor-is-lit-in-its-elements-colour).

Three of those are deliberate rather than incidental. The pressed colour lands instantly because a
click is over in about 100ms, so a 150ms transition would finish after the finger has left and the
state would never be seen. The focus ring is left out of the transition for the same kind of reason
in reverse: delaying the affordance that says _this is where you are_ is the opposite of what it
exists for. And the hover and pressed rules are guarded with `:not(:disabled)`, because a disabled
button still matches `:hover` and `:active` — without the guard it would light up under a pointer
that cannot activate it.

**A press is never the only feedback.** Activating with <kbd>Enter</kbd> produces no `:active` at
all, which is why the focus ring and the action itself carry the interaction for a keyboard user.

To retune the motion, set the purpose rather than the step:

```css
ui-button {
  --ui-duration-state: 300ms;
}
```

Under `prefers-reduced-motion: reduce` every duration collapses in the token sheet, and this
component never learns why.

## Motion

The button answers the pointer, the focus and a press with an **effect**, and which effect runs is
yours to choose — RFC 0004. Each moment comes by kind, a custom property apiece, and its value is
the effect's name:

| Property                   | Effect            | What it draws                                             |
| -------------------------- | ----------------- | --------------------------------------------------------- |
| `--ui-motion-hover-fill`   | `tint`            | a little of the accent in the fill, under the pointer     |
| `--ui-motion-hover-fill`   | `spotlight`       | a light where the pointer is, as strong as it is near     |
| `--ui-motion-hover-fill`   | `blur`            | the page behind it blurred, where a theme gives the glass |
| `--ui-motion-hover-fill`   | `flood`           | the hover colour, spread from where the pointer came in   |
| `--ui-motion-hover-fill`   | `shimmer`         | a sheen swept across it, round after round                |
| `--ui-motion-hover-fill`   | `ripple`          | a circle spread once from where the pointer came in       |
| `--ui-motion-hover-fill`   | `scan`            | a thin band of light crossing it once, top to bottom      |
| `--ui-motion-hover-move`   | `lift`            | two pixels up, for as long as the pointer rests on it     |
| `--ui-motion-hover-move`   | `zoom`            | a twentieth larger, for as long                           |
| `--ui-motion-hover-move`   | `magnetic`        | drawn a few pixels toward the pointer as it nears         |
| `--ui-motion-hover-move`   | `tilt`            | turned toward the pointer, in depth                       |
| `--ui-motion-hover-move`   | `breathe`         | swelling and settling, for as long as the pointer rests   |
| `--ui-motion-hover-move`   | `heartbeat`       | two beats outward, the second smaller                     |
| `--ui-motion-hover-move`   | `rubber`          | stretched and squashed by turns                           |
| `--ui-motion-hover-move`   | `flip-vertical`   | turned in from edge-on, top over bottom                   |
| `--ui-motion-hover-move`   | `flip-horizontal` | turned in from edge-on, side over side                    |
| `--ui-motion-hover-move`   | `glitch`          | shaken, its label split in two                            |
| `--ui-motion-hover-shadow` | `raise`           | a drop shadow under the pointer                           |
| `--ui-motion-hover-shadow` | `sink`            | a shadow inside it, as if it were set into the page       |
| `--ui-motion-hover-shadow` | `halo`            | a soft band of the accent round it                        |
| `--ui-motion-hover-shadow` | `glow`            | a light of the accent round the button, under the pointer |
| `--ui-motion-hover-shadow` | `inner`           | a light along the inside of its edge                      |
| `--ui-motion-hover-shadow` | `cast`            | a shadow cast away from the pointer, as near as it is     |
| `--ui-motion-hover-shadow` | `neon`            | a lit line of the accent round it, its glow swelling      |
| `--ui-motion-hover-shadow` | `breathe`         | a light of the accent round it that comes and goes        |
| `--ui-motion-hover-shadow` | `burst`           | the focus's light, thrown twice as far                    |
| `--ui-motion-hover-border` | `accent`          | its edge gone to the accent                               |
| `--ui-motion-hover-border` | `edge`            | a band lit along the edge nearest the pointer             |
| `--ui-motion-hover-border` | `trace`           | a line drawn round its edge, from the top, clockwise      |
| `--ui-motion-hover-border` | `underline`       | a line drawn along its foot, out from the middle          |
| `--ui-motion-hover-border` | `sweep`           | the same line, drawn from where the text starts           |
| `--ui-motion-hover-border` | `rainbow`         | its edge gone round the colours, turn after turn          |
| `--ui-motion-hover-border` | `orbit`           | a light run round its edge, turn after turn               |
| `--ui-motion-hover-border` | `comet`           | a light run round it, clear of the edge, turn after turn  |
| `--ui-motion-hover-border` | `pulse`           | a ring leaving its edge and fading                        |
| `--ui-motion-hover-border` | `explode`         | a thick, soft ring thrown out from its edge               |
| `--ui-motion-hover-border` | `shockwave`       | a thin circle thrown out from behind it                   |
| `--ui-motion-hover-border` | `bloom`           | a disc of light thrown out from behind it                 |
| `--ui-motion-focus-fill`   | `highlight`       | the hover colour, while the focus stays                   |
| `--ui-motion-focus-fill`   | `tint`            | the pointer's tint, while the focus stays                 |
| `--ui-motion-focus-fill`   | `spotlight`       | the pointer's light, from its middle                      |
| `--ui-motion-focus-fill`   | `blur`            | the page behind it blurred, while the focus stays         |
| `--ui-motion-focus-fill`   | `flood`           | the hover colour, spread from its middle                  |
| `--ui-motion-focus-fill`   | `shimmer`         | a sheen swept across it four times, at the focus          |
| `--ui-motion-focus-fill`   | `ripple`          | a circle spread once from its middle                      |
| `--ui-motion-focus-fill`   | `scan`            | a thin band of light crossing it once, top to bottom      |
| `--ui-motion-focus-shadow` | `highlight`       | the glow a theme gives the pointer, at the focus          |
| `--ui-motion-focus-shadow` | `raise`           | the same drop, while the focus stays                      |
| `--ui-motion-focus-shadow` | `sink`            | the same shadow inside it, while the focus stays          |
| `--ui-motion-focus-shadow` | `halo`            | the same soft band round it, while the focus stays        |
| `--ui-motion-focus-shadow` | `glow`            | the same light round it, while the focus stays            |
| `--ui-motion-focus-shadow` | `burst`           | light bursting out round the button as the focus arrives  |
| `--ui-motion-focus-shadow` | `inner`           | a light along the inside of its edge, at the focus        |
| `--ui-motion-focus-shadow` | `neon`            | the same lit line, its glow swelling twice, then out      |
| `--ui-motion-focus-shadow` | `breathe`         | the same light come and gone twice, at the focus          |
| `--ui-motion-focus-move`   | `lift`            | two pixels up, the focus ring with it                     |
| `--ui-motion-focus-move`   | `zoom`            | a twentieth larger, the focus ring with it                |
| `--ui-motion-focus-move`   | `breathe`         | swelling and settling twice, the focus ring with it       |
| `--ui-motion-focus-move`   | `heartbeat`       | two beats outward, the second smaller                     |
| `--ui-motion-focus-move`   | `rubber`          | stretched and squashed by turns                           |
| `--ui-motion-focus-move`   | `flip-vertical`   | turned in from edge-on, top over bottom                   |
| `--ui-motion-focus-move`   | `flip-horizontal` | turned in from edge-on, side over side                    |
| `--ui-motion-focus-move`   | `glitch`          | shaken, its label split in two                            |
| `--ui-motion-focus-border` | `highlight`       | the edge a theme gives the pointer, at the focus          |
| `--ui-motion-focus-border` | `accent`          | its edge gone to the accent, while the focus stays        |
| `--ui-motion-focus-border` | `edge`            | a band lit along the whole edge, from its middle          |
| `--ui-motion-focus-border` | `trace`           | a line drawn round its edge, while the focus stays        |
| `--ui-motion-focus-border` | `underline`       | a line drawn along its foot, out from the middle          |
| `--ui-motion-focus-border` | `sweep`           | the same line, drawn from where the text starts           |
| `--ui-motion-focus-border` | `rainbow`         | its edge gone twice round the colours, back to its own    |
| `--ui-motion-focus-border` | `orbit`           | a light run three times round its edge, then out          |
| `--ui-motion-focus-border` | `comet`           | a light run twice round it, clear of the edge, then out   |
| `--ui-motion-focus-border` | `pulse`           | a ring in the focus ring's colour leaving its edge        |
| `--ui-motion-focus-border` | `explode`         | a thick, soft ring thrown out from its edge               |
| `--ui-motion-focus-border` | `shockwave`       | a thin circle thrown out from behind it                   |
| `--ui-motion-focus-border` | `bloom`           | a disc of light thrown out from behind it                 |
| `--ui-motion-focus-ring`   | `glide`           | the ring glided over from the control seen last           |
| `--ui-motion-focus-ring`   | `glitch`          | the ring shaken and split in two as the focus arrives     |
| `--ui-motion-focus-ring`   | `refocus`         | the ring out of a blur as the focus arrives, and into one |
| `--ui-motion-focus-ring`   | `trace`           | the ring drawn round it once, from the top                |
| `--ui-motion-focus-ring`   | `breathe`         | the ring wide, then closed and opened by turns            |
| `--ui-motion-focus-ring`   | `implode`         | the ring closed in from further out, faint as it starts   |
| `--ui-motion-focus-ring`   | `rainbow`         | the ring gone twice round the colours, back to its own    |
| `--ui-motion-focus-ring`   | `slim`            | a thinner ring, further off                               |
| `--ui-motion-focus-ring`   | `bold`            | a thicker ring                                            |
| `--ui-motion-focus-ring`   | `tight`           | the ring on its edge, with no gap                         |
| `--ui-motion-focus-ring`   | `inset`           | the ring inside its edge                                  |
| `--ui-motion-focus-ring`   | `dashed`          | the ring broken into dashes                               |
| `--ui-motion-focus-ring`   | `double`          | a ring of two thin lines                                  |
| `--ui-motion-focus-ring`   | `solid`           | the plain ring, there at once, where a theme moves it     |
| `--ui-motion-focus-ring`   | `none`            | no ring, while another effect says where the focus is     |
| `--ui-motion-press-fill`   | `ripple`          | a circle spread once from where it was pressed, fading    |
| `--ui-motion-press-fill`   | `scan`            | a thin band of light crossing it once, top to bottom      |
| `--ui-motion-press-move`   | `squish`          | squeezed to 96%, springing back once let go               |
| `--ui-motion-press-move`   | `shatter`         | broken into pieces where it was pressed, until let go     |
| `--ui-motion-press-move`   | `split`           | snapped in two where it was pressed, until let go         |
| `--ui-motion-press-move`   | `spring`          | pressed to 90%, let go on a spring past its rest          |
| `--ui-motion-press-move`   | `heartbeat`       | two beats outward, the second smaller                     |
| `--ui-motion-press-move`   | `rubber`          | stretched and squashed by turns, once let go              |
| `--ui-motion-press-move`   | `flip-vertical`   | turned in from edge-on, top over bottom, once let go      |
| `--ui-motion-press-move`   | `flip-horizontal` | turned in from edge-on, side over side, once let go       |
| `--ui-motion-press-move`   | `glitch`          | shaken, its label split in two, once let go               |
| `--ui-motion-press-shadow` | `sink`            | its shadow sunk inside, as if pressed into the page       |
| `--ui-motion-press-shadow` | `raise`           | the same drop, while the press holds                      |
| `--ui-motion-press-shadow` | `burst`           | the focus's light, thrown twice as far                    |
| `--ui-motion-press-shadow` | `sparks`          | points of light thrown out from its edge                  |
| `--ui-motion-press-shadow` | `beams`           | rays thrown out from its edge, farther than the sparks    |
| `--ui-motion-press-shadow` | `confetti`        | scraps of five colours thrown up, fluttering down         |
| `--ui-motion-press-shadow` | `fragments`       | chips of the accent thrown out, spinning                  |
| `--ui-motion-press-border` | `pulse`           | a ring leaving its edge and fading                        |
| `--ui-motion-press-border` | `explode`         | a thick, soft ring thrown out from its edge               |
| `--ui-motion-press-border` | `shockwave`       | a thin circle thrown out from behind it                   |
| `--ui-motion-press-border` | `bloom`           | a disc of light thrown out from behind it                 |

**Where you choose nothing, the theme's taste runs.** The default theme's — the
[`taste`](tokens.md#taste) the token sheet carries — raises the button under the pointer and at the
focus, lifts it at the focus, glides the ring over and squeezes and sinks it under a press. Under
[Matrix](theme.md#matrix) the button tints and glows under the pointer, takes its hover colour and a
burst at the focus without lifting, its ring glitching there, and shatters under a press, with
neither a colour nor a sinking shadow. Under [Glass](theme.md#glass) it takes a light and a band
that follow the pointer and no shadow, keeps a light along its inside at the focus without lifting,
a sheen sweeping across it and its ring coming into focus there, and a press springs it back and
spreads a circle from where it landed, with no colour of its own.

A choice is inherited, so it reaches as far as the selector it is written under: the page, a region,
every button, or one, and whatever each holds. The button's own name, `--ui-motion-button-<moment>`,
reaches buttons alone, and outweighs the one every component reads — [Theme](theme.md#taste) says
how. A name the button does not offer draws nothing, and the button does what it does today there.

**`none` is nothing.** Where the button answered a moment with nothing before effects existed —
every move, the focus's fill, a press's shadow and border — `none` keeps it as it was. Where it
answered with something of its own, `none` takes that away: the hover colour under the pointer
(`hover-fill`), the pressed colour under a press (`press-fill`), a theme's glow under the pointer
(`hover-shadow`), which Matrix alone lights, a theme's edge under the pointer (`hover-border`),
which Glass alone draws, and the focus ring (`focus-ring`), wherever another effect says as much,
which is told below. `highlight` names what the button did there, and brings it back, as `solid`
does the ring:

```css
/* No movement under a press, on every button. */
ui-button {
  --ui-motion-press-move: none;
}

/* The pressed colour back, under Matrix. */
[data-ui-theme='matrix'] ui-button {
  --ui-motion-press-fill: highlight;
}
```

**The focus wins.** A button the reader can see the focus on is drawn as the focus chose, and the
pointer resting on it changes nothing the focus chose for, since a reader who came by the keyboard
may have left the pointer where it was. **A press is drawn over both**, and lands at once, as the
pressed colour does; letting go runs each effect back, the squeeze along `--ui-easing-emphasis`,
which springs past its rest. Drawn smaller, and until it is back to its size, the button still
answers over the whole of its box at rest, so a pointer or a finger that pressed its edge clicks it
as it lets go; where the pointer or the focus had made it larger, over that larger box. Lifted by
the pointer, or drawn toward it, it goes on answering over what it left of that box, so a pointer
resting there keeps it. The shadow, the move, the line, the light and the glass that hold while the
pointer rests are drawn only where the pointer can hover, so a tap on a touch screen leaves none
behind. A disabled button draws no effect.

**A theme's glow under the pointer is that moment's answer from before effects existed**, so any
choice for the pointer's shadow takes its place and the glow the button rests with stays: under
Matrix the button glows in the accent rather than its ring going solid. At the focus, a choice for
the focus's shadow does the same, but for `highlight`, which is that glow held while the focus
stays.

**The tint is held light** in the light scheme, so the label keeps the contrast the hover colour's
darkening would have spent, and it stays at least 0.6 opaque over a fill a theme lets the page
through. A primary's fill is the accent already, so its tint is the hover colour it goes to anyway.

**The inner light is the accent's**, a line along the inside of the edge and its light from it, the
same under the pointer as at the focus. It lies over whatever lights the fill and over the lift a
theme gives the button, so its line is whole all round. Over the primary's fill, which is the accent
already, the accent is moved two fifths toward the label, which stands off that fill.

**On a dark page a `raise` is a light**, the accent's, since black barely shows under the button
there: as strong as the drop is on a light page. A `sink` is a shadow in both schemes, since a light
along the inside of the top would raise the button instead. On a dark page it falls on the top of
the edge too, and a secondary, whose own fill is near black there, lies on the hover colour. An edge
a theme softens stays whole, and a fill a theme gives its controls stays in place, so under
[Glass](theme.md#glass) a `sink` is the shadow alone. Beside a `shimmer` or a `flood` the fill stays
as it rests: a shimmer over that colour would take the label's contrast, and a flood brings the
colour itself.

**The blur is the glass a theme frosts its raised surfaces with**, `--ui-backdrop-raised`, laid
behind the button, under the pointer in the hover colour's place. It shows where the theme gives
that glass and through a fill the theme lets the page through: under [Glass](theme.md#glass) alone,
of the shipped themes. Anywhere else the button stays as it rests.

**The spotlight, the shimmer, the scan and the ripple are drawn in one light**, on the layer under
the label: the accent, with a fifth of the pole further from the label mixed in. On a button filled
with the accent it would not show, so there it is white or black, whichever way the button's hover
colour goes. A primary, a danger button and a pressed toggle are filled so until a theme or you name
their fill apart, with `--ui-color-primary`, `--ui-color-danger-button` or `--ui-color-selected`. On
each the light is only as strong as the label can take, so the label keeps its 4.5:1 under it, and
under two of them at once. Two internal helpers of `src/tokens.ts` work it out, `farPole()` and
`lightOn()`.

**The spotlight, the cast, the edge, the magnetic and the tilt follow the pointer.** One listener on
the page hands the button where the pointer is, a frame at a time, from 96px away as the pointer
nears until it is 96px away again as it leaves, the lights rising and fading over that distance. The
spotlight is a light 4rem across where the pointer is, and it takes the hover colour's place. The
cast is a shadow on the button that falls away from the pointer, and on a dark page the accent
spills round the side the pointer is on. The edge is a band 2px wide on the edge, lit where the
pointer is nearest, on a layer of its own so the band can be cut to the edge; it takes the place of
the edge a theme gives the pointer. The magnetic draws the button toward the pointer, 6px along and
4px down at most. The tilt turns it toward the pointer, twelve degrees at most each way, and grows
it by up to 6%, so however it is turned the pointer that turned it is still on it. All five follow
only where the pointer can hover and the button can be used, never under reduced motion, never
behind a modal dialog, which leaves only what it holds within the pointer's reach, never under [an
open panel](menu.md#motion), a tip, a toast or a select's list, and the focus wins over all five.
The button hands its control to one internal helper, `follow()` in `src/pointer.ts`, as it draws it.

**At the focus the spotlight and the edge are lit from the middle of the button**, since the focus
is nowhere on it, for as long as the focus stays, each half as strong again as with the pointer on
the middle of the button, since nothing moves there to show it; and on a dark page the edge's light
is twice as strong, but where a theme names `--ui-color-border-button`. The spotlight lies over the
fill as the button rests, whatever colour the pointer resting there would give it. The cast, the
magnetic and the tilt need a place to answer, so the focus has none of the three.

**The flood is the hover colour spread over the button's fill**, a circle from where the pointer
came in out to the farthest corner, and drained toward where it leaves; coming back before it has
gone, it glides to where the pointer came in again. A press takes it to the pressed colour, where
the press brings one. It lies over the fill rather than in its place, so where a theme lets the page
through a primary, as Glass does, the hover colour is moved some way toward the label: as it is, the
two would come to about what was there. The label keeps its 4.5:1 on it. At the focus the circle
spreads from the middle of the button and drains back to it, over the fill as the button rests;
where both moments chose it, the button stays full from one to the other. The button hands its sheet
the point through one internal helper, `flood()` in `src/flood.ts`.

**A line on the edge is drawn in the accent moved away from the page**, so it stands off what is
round the button as well as off its fill, and a glow a theme lights there never seems to run into
the button. On a secondary button it is a step darker on a light page and a step lighter on a dark
one. On a button filled with the accent it is three fifths of the way to black or to white, or to
the other of the two where the accent is too near the first to show. The light of the `edge` goes
the same way, and on a dark page all the way, to white itself: a light fades where a line is whole,
and a fill as bright as a dark page's has less room above it. There a line of the accent in shade
lies along its inside too, and sets the two apart; but where a theme names
`--ui-color-border-button`, as Glass does, the light is alone. `accent` puts the edge itself in it.
`trace` draws a line 2px wide round the edge once, clockwise from the top. `underline` and `sweep`
draw one along the button's foot, out from its middle or from where the text starts, which is the
right where the page reads right to left; the pointer's three share a layer with the `explode`, and
go out while its ring flies. Each of the four takes the place of the edge a theme gives the pointer,
and goes back the way it came, from wherever it has got to, as the pointer leaves or the focus
arrives. In forced colours none of them shows.

**The focus draws the same four on the edge, for as long as it stays.** Its line is on a layer of
its own, over the pointer's, so as the focus leaves it goes back the way it came whatever the
pointer draws there; where both chose the same line it is drawn once, and holds from one to the
other. A choice for the focus's border puts aside the edge a theme gives the pointer, `none` among
them, but for `highlight`, which is that edge.

**The shimmer is a sheen swept across the button**, ten degrees off upright and three quarters as
wide as the button. At the focus it sweeps four rounds of `--ui-duration-loop` and is then at rest
before the start: a focus can rest for minutes, and four rounds stay inside the five seconds a loop
that settles keeps to. Under the pointer it takes the hover colour's place, a quarter slower, and
comes round again for as long as the pointer rests; a press that goes to the pressed colour puts it
out, since over that colour it could cost the label its 4.5:1.

**Seven effects go on for as long as the pointer rests on the button**: the shimmer, the rainbow,
the orbit, the comet, the neon and the two that breathe. What stops them is the pointer leaving, so
`--ui-iteration-loop` counts their rounds without end. Give it a number, and a button runs as many
in all, however often the pointer comes back, and then none. As the pointer leaves, each goes out
from where it was, and goes on from there as the pointer comes back. What breathes, the button's
size, the light round it or the neon's glow, swells over one `--ui-duration-loop` and settles over
the next, and holds still while a press does; the button grows by up to 6% and is never smaller than
it rests. The rainbow and the comet go round in two loops, and the orbit in four thirds of one.

**At the focus the same seven settle**, for the reason the shimmer does: each runs
`--ui-iteration-settle` rounds of `--ui-duration-loop`, and again each time the reader sees the
focus arrive. The other six keep the pace they have under the pointer, and take one round more where
that count is odd, so what swells comes back to where it rests. The light round the button comes in
at its strongest and takes a round fewer, since from nothing it would be a round before it showed
that the focus had come. The rainbow ends on the accent's own hue, and stays there while the focus
does; the orbit, the comet and the neon go out as they come to their end. If the focus leaves first,
the six go out from where they were. The button begins them through one internal helper, `stay()` in
`src/play.ts`.

**The colours that go round the edge start at the accent's hue** and are as light as each other: the
rainbow takes the whole band through them, and the orbit and the comet run a light with a tail in
the accent's hue and a head in the others. The orbit's runs on the edge itself, and the comet's on a
track 3px wide that stands 2px clear of the button, where the focus ring is drawn, and over that
ring at the focus. Never on the fill, so the label keeps its contrast; and in forced colours none of
them shows, nor the neon, the flood or the light that breathes.

**The burst is an animation**: it starts each time the reader sees the focus arrive, plays out on its
own and leaves nothing behind while the focus stays. Only the light round the button moves, so the
label keeps its contrast throughout.

**Six draw the focus ring otherwise, at once and still**, since the ring is what says where the
reader is: `slim`, 1px thick and 4px off; `bold`, 3px thick; `tight`, on the button's edge; `inset`,
two pixels inside it and in the label's colour; `dashed`; and `double`, two thin lines and the gap
between them. Two of them answer to the button's edge, which is in the button's own colour until a
theme names `--ui-color-border-button`. A tight ring may be the very colour a primary is filled
with, and read as the button drawn larger, so a line in the label's colour parts the two, unless the
focus's border is `accent` or `edge`, which part them themselves. And a secondary's edge is in its
label's colour already, so an inset ring there stays in the ring's own, rather than read as a second
line of the edge.

**Three move the ring, and it is there from the first frame.** The one that breathes comes in 6px
off, closes to where the ring rests and opens again once every `--ui-duration-loop`, and stays
closed from the last of `--ui-iteration-settle` rounds, one more where that count is odd. The
implode closes in from 14px off, two fifths as strong as it starts. The rainbow goes twice round the
hue wheel in the time the one on the edge takes, and ends on the ring's own hue. Its colours are as
strong as that one's, and darker on a light page, so that each keeps the 3:1 a focus ring owes the
page. A ring in black or in white, as the default palette's is for a reader who asks for more
contrast, has no hue to turn and stays as it is.

**`none` takes the ring away and never leaves the focus unseen.** The ring gives its place up only
to something else that says where the focus is, on every button and in every scheme. There is no
ring while the focus holds a `halo`, a `glow`, an `inner` light or a `raise` for its shadow, or a
`trace`, an `edge`, an `underline` or a `sweep` for its border, whatever else it draws beside one.
While a light that goes is playing, the ring is out of sight, and it fades back as that leaves:
within two thirds of `--ui-duration-flourish` for a `burst`, a `pulse`, an `explode`, a `shockwave`
and a `bloom`, and over the last quarter of what a `neon`, a `breathe`, an `orbit` and a `comet`
take. Everywhere else it stays, as `solid` draws it: beside nothing; beside an `accent` or a
`rainbow` border or a `sink` with none of those, since each hardly shows on one button or another;
where the light did not start, as where a key shows a focus a click brought; on a button marked
`aria-disabled`, which draws no light; in forced colours; and for a reader who asks for more
contrast.

So `none` alone does what the theme's taste for the focus's shadow lets it: under the default theme
the button is raised and has no ring; under Matrix the ring comes once the burst has gone; and under
Glass a light along the button's inside is there in its place. **Nothing that holds its place keeps
3:1 against what is round it on every button, theme and scheme**, which WCAG 1.4.11 asks of what
says where the focus is: the halo, the glow and the raise keep it on none, and the line of an
underline and a sweep is along the button's foot alone. The choice is yours, and no shipped theme's
taste makes it.

**The glide, the glitch, the refocus and the trace are flown by a ring of the page's own.** An
outline is drawn round its own element and moves only with it, so a ring that leaves one control and
lands on the button, or jumps about the button's own, is a popover laid in the top layer: it takes
the button's outline, width and colour, follows the button frame by frame — lifting with it — and
hides as it lands, where the button's own outline is back. It is `aria-hidden` and takes no pointer,
and it is styled on itself, so your page needs no sheet for it. The glide starts where the ring the
reader saw last was, and leaves only from a ring the reader saw, for where the focus went: a click,
a script's focus or the page's first focus brings the ring at once. The glitch starts on the
button's own ring, wherever the focus came from, jumps a pixel or three each way about every twelfth
of its time, and splits three times into two lines thrown 3px either way, in `--ui-color-danger` and
`--ui-color-info`. The refocus starts on the button's own ring too, out of a 3px blur, and as the
focus leaves it blurs away on a second ring, fading over the second half, while the next control's
ring may be coming into focus; both take a quarter again `--ui-duration-effect`, on
`--ui-easing-enter` and `--ui-easing-exit`. The trace draws the button's own ring round once, from
the top and clockwise, wherever the focus came from: the one ring that is not whole from the first
frame. One internal helper flies the four, `arrive()` in `src/ring.ts`, and the button calls
`watch()` beside it as it connects, so the ring seen before its first focus is already recorded.

**The shatter is a filter over the button**, which no sheet can draw: it cuts the button as it is
drawn into a dozen or so pieces, smallest where the pointer struck it — the middle, for Space — and
holds each a couple of pixels off until the press is let go, when they go back together. The button
breaks whole, its fill too where a theme lets the page through it, and a theme's glow stays as it
was under the pieces; through the cracks shows whatever is under the button. The filter goes in the
button's own shadow root and is gone once the pieces are together. It answers what the squeeze and
the sink answer: a pointer's primary button and Space, held until the pointer comes up or Space does
or the focus leaves; Enter, which makes no `:active`, breaks nothing. The button binds one internal
helper, `press()` in `src/shatter.ts`, to its `pointerdown` and its `keydown`.

**The split is the shatter in two**: the same filter cuts the button from top to bottom where the
pointer struck it, no nearer an end than a quarter of the way, and holds the halves a couple of
pixels apart, one a little higher than the other, until the press is let go.

**The ripple is a circle spread once from where the button was pressed** — the middle, for Space and
for Enter — from where the pointer came in, or from the middle as the focus arrives, out to its
farthest corner, strongest as it starts and faded to nothing as it gets there. A click is over in
about 100ms, so the circle starts as the press lands and plays out on its own, and it takes the
pressed colour's place, or the hover colour's. It is drawn over the spotlight, and in the shimmer's
place while it spreads, the sweep running on underneath. Enter, which makes no `:active`, ripples
all the same, as the reader pressing the button; a key held down spreads one circle.

**Eleven effects play once, to their own end**, as the ripple does, whatever the pointer, the focus
or the press does after it, and start over for the next. The pointer starts each as it arrives, the
focus each but the burst, which it has one of its own for, and a press starts each as it lands or on
the click it makes:

| Effect                                 | At a press         | Over                           | Along               |
| -------------------------------------- | ------------------ | ------------------------------ | ------------------- |
| `heartbeat`                            | as the press lands | `--ui-duration-effect` × 1.5   | `--ui-easing-state` |
| `scan`, `explode`                      | as the press lands | `--ui-duration-flourish`       | `--ui-easing-state` |
| `burst`, `pulse`, `shockwave`, `bloom` | as the press lands | `--ui-duration-flourish`       | `--ui-easing-enter` |
| `rubber`                               | on the click       | `--ui-duration-flourish`       | an even pace        |
| `flip-vertical`, `flip-horizontal`     | on the click       | `--ui-duration-flourish` × 1.5 | `--ui-easing-enter` |
| `glitch`                               | on the click       | `--ui-duration-effect`         | an even pace        |

**The pointer's arrival draws them as a press does, and never twice.** A pointer resting on the
button starts nothing more until it has left and come back. A finger arrives only to press, so a tap
plays the press's alone; and a pointer that comes in already pressed, in the middle of a press or of
a drag, plays nothing. What it draws takes the place of what the pointer brought before effects
existed: the ripple and the scan, of the hover colour; the burst, of the glow a theme lights; and
the four rings, of the edge a theme draws. A press is drawn over whatever the arrival still plays.

**The focus's arrival draws them too, each time the reader sees the focus come to the button**, by a
key or by a script. A click's focus, which shows no ring, plays nothing. What it starts plays on
once the focus has gone, and is drawn over what the pointer's arrival still plays. The focus ring
stays round the button throughout, and moves as the button does. The pulse is in that ring's colour,
`--ui-color-focus`, on every variant, since it goes out across the ring and past it.

**The rubber, the flips and the glitch take the button from under the pointer**, so at a press they
wait for the click: a press whose pointer is no longer on the button as it is let go is no click,
and started as it landed, they could lose a quick one near the button's edge. So a press let go off
the button plays none of the four, and a click your script makes plays them as a reader's does.
While one of them plays, at any moment, the button goes on answering over the whole of its box at
rest: a pointer resting there is still on the button, and a click there is the button's, even
edge-on. The button binds four internal helpers from `src/effects.ts`, `entered()` to its
`pointerenter`, `focused()` to its `focus`, `pressed()` to its `pointerdown` and its `keydown` and
`clicked()` to its `click`, and all four reach `play()` in `src/play.ts`, which marks the button for
as long as an effect plays.

**The scan's band is two fifths of the button's height**, and never more than `1rem`. It crosses the
button in the place of the spotlight and of the shimmer, whose sweep runs on underneath, and it
takes the pressed colour's place, or the hover colour's. A press that goes to the pressed colour
puts out the band or the circle an arrival sent, which over that colour could cost the label its
4.5:1.

**The rings are in the accent, but for the focus's pulse, and take no room.** The pulse reaches 12px
past the button, the explode 3rem past its edge, and the shockwave and the bloom 4.5rem past its
corner, as far on a full-width button as on a small one. They are drawn as an outline or a shadow,
so they widen no page; a container that clips what it holds cuts them at its edge, the shockwave and
the bloom only where it is positioned. Those two are drawn on an empty element laid behind the
button in its shadow root while they play. The shockwave's line is cut out where the button stands,
so it never passes under the label; the bloom's disc shows through a fill a theme lets the page
through, and leaves the label its 4.5:1 there too. In forced colours no light, band or ring is
drawn, and the button still moves.

**What a press throws leaves the button's edge as the press lands**, each particle its own way at
random, and fades: sixteen sparks, up to 56px out; twelve beams, up to 90px; eighteen fragments of
every shape, slowing as they spin; and two dozen scraps of confetti, up from the button's top and
fluttering down past it. Sparks and beams are in the accent, one in three in `--ui-color-info`;
fragments in the accent, some a little lighter or darker; confetti in the accent, `--ui-color-info`,
`--ui-color-success`, `--ui-color-warning` and `--ui-color-danger`. They fly in the top layer, so
they widen no page, no container cuts them, and they cross whatever is beside the button for a
moment; no pointer finds them and no reader hears them. A flight lasts about
`--ui-duration-flourish`, and a scrap of confetti's two to three times that. In forced colours
nothing is thrown. `pressed()` reaches the helper that lays and flies them, `scatter()` in
`src/particles.ts`.

Each of the others moves over `--ui-duration-effect`, the pieces of a shatter and of a split going
back along `--ui-easing-move`, and the lines along the button's foot along `--ui-easing-enter`; the
trace, of the edge and of the ring, over one and a half of `--ui-duration-flourish` along
`--ui-easing-move`, and the flood over one along the same; the magnetic and the tilt over
`--ui-duration-follow`, as what follows the pointer does; the blur and the accent of the edge over
`--ui-duration-state`, as a colour does; the glide over `--ui-duration-travel` along
`--ui-easing-move`; the focus's burst, the ring's glitch and its implode, the ripple and the spring
a press lets go on over `--ui-duration-flourish`, the implode and the ripple along
`--ui-easing-enter` and the spring along a curve of its own; and what loops at the focus over
`--ui-duration-loop`, `--ui-iteration-settle` rounds of it. All of them collapse with every other
duration under `prefers-reduced-motion: reduce`: the button still rises, lifts, grows and sinks, a
line is still drawn, the flood is whole, the pointer's neon lit, and the focus's light and band from
the middle, at once; nothing goes round, breathes or follows the pointer, the ring neither flies nor
moves, no burst shows, no circle spreads, nothing breaks or is thrown, and nothing plays once. Nor
does the ring fly or the burst show in forced colours, where the ring keeps its shape, its breath
and its implode in the system's colour. An engine without container style queries — Firefox before
151, inside the [browser floor](../ARCHITECTURE.md#the-browser-floor) — matches no effect, and the
button does what it did before effects existed.

**Every effect here is drawn by one internal sheet**, `buttonEffects()` in `src/effects.ts`, which
the button adopts after its own, built under the button's taste name; the [menu's
trigger](menu.md#motion) adopts the same sheet under the menu's. The shatter's `press()`, the
ripple's `spread()`, in `src/ripple.ts`, `flood()`, `play()` and `stay()` reach the button through
the listeners of the same module, `pressed()`, `clicked()`, `entered()` and `focused()`.

## Styling

The inner button is exposed as a **part**, the link a button given an address renders too, so a
host can reach it without piercing the shadow root blindly:

```css
ui-button::part(button) {
  text-transform: uppercase;
}
```

For colour, radius, spacing and the focus ring, prefer the [tokens](tokens.md) — they restyle every
component at once instead of one selector at a time.
