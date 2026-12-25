# UiSelect, UiOption and UiOptgroup

[← Reference](README.md)

A drop-down over a native `<select>`, drawn from the token layer rather than replaced.

```js
import '@rak200/ui';
```

## Contents

- [`<ui-select>`](#ui-select)
- [`<ui-option>` and `<ui-optgroup>`](#ui-option-and-ui-optgroup)
- [Why the choices are not `<option>`](#why-the-choices-are-not-option)
- [The element is the control](#the-element-is-the-control)
- [In a form](#in-a-form)
- [In error](#in-error)
- [Supplementary text](#supplementary-text)
- [The list, where the engine hands it to the page](#the-list-where-the-engine-hands-it-to-the-page)
- [What the platform still refuses](#what-the-platform-still-refuses)
- [Motion](#motion)
- [Styling](#styling)

## `<ui-select>`

```html
<ui-select label="Currency" name="currency">
  <ui-option value="brl" selected>Real</ui-option>
  <ui-option value="usd">Dollar</ui-option>
</ui-select>
```

The class is exported as `UiSelect` for a host that needs the type; importing the package registers
the element, so nothing has to be called.

| Attribute     | Type    | Default | Means                                                   |
| ------------- | ------- | ------- | ------------------------------------------------------- |
| `label`       | string  | `''`    | the accessible name, and the text above the control     |
| `help`        | string  | `''`    | supporting text under it, which an error does not hide  |
| `error`       | string  | `''`    | a message, which also makes the control invalid         |
| `placeholder` | string  | `''`    | the words shown while no choice is made                 |
| `name`        | string  | `''`    | what the choice is submitted under                      |
| `value`       | string  | `''`    | the choice in force; empty means _the declared default_ |
| `required`    | boolean | `false` | the form is invalid while no choice is made             |
| `disabled`    | boolean | `false` | refuses interaction, and submits nothing                |
| `multiple`    | boolean | `false` | a list rather than a drop-down                          |

`form`, `validity` and `validationMessage` are read-only properties.

**A placeholder is the platform's own**: the first choice, with no value, which a `required` select
refuses, so the form cannot be sent before a choice is made.

```html
<ui-select label="Currency" name="currency" placeholder="Choose a currency" required>
  <ui-option value="brl">Real</ui-option>
  <ui-option value="usd">Dollar</ui-option>
</ui-select>
```

It is disabled, so it is the state before a choice and never one the reader makes, and a reset
returns to it. A choice declared `selected` is in force over it, and a `multiple` list draws none.

## `<ui-option>` and `<ui-optgroup>`

```html
<ui-select label="Currency" name="currency">
  <ui-optgroup label="Americas">
    <ui-option value="brl" selected>Real</ui-option>
    <ui-option value="usd">Dollar</ui-option>
  </ui-optgroup>
  <ui-optgroup label="Europe">
    <ui-option value="eur">Euro</ui-option>
  </ui-optgroup>
</ui-select>
```

**These draw nothing**, and they are the first elements here that do not. They are declarations: the
real `<option>` elements the platform needs are built from them.

| `<ui-option>` | Type    | Default | Means                                      |
| ------------- | ------- | ------- | ------------------------------------------ |
| _text_        |         |         | what the reader sees                       |
| `value`       | string  | `''`    | what a form submits for this choice        |
| `selected`    | boolean | `false` | the **default** — where the control starts |
| `disabled`    | boolean | `false` | whether this choice can be made at all     |

| `<ui-optgroup>` | Type    | Default | Means                                 |
| --------------- | ------- | ------- | ------------------------------------- |
| `label`         | string  | `''`    | the heading the platform draws        |
| `disabled`      | boolean | `false` | whether every choice in it is refused |

Exported as `UiOption` and `UiOptgroup`. Anything else you put inside a `<ui-select>` is ignored.
A `<ui-input>` takes `<ui-option>`s too, as the [suggestions](input.md#suggestions) its control
offers.

**A disabled group refuses its choices one by one as well.** iOS takes `disabled` on a group and
ignores it, so each choice the element draws inside a disabled group carries `disabled` itself,
which iOS honours on a choice. That is by the browser compatibility data, and has not yet been seen
on a device.

**Change them however you like.** Adding one, removing one and writing a property all reach the
control — including from inside a group:

```js
document.querySelector('ui-option[value=usd]').selected = true;
```

## Why the choices are not `<option>`

**Because it does not work**, and that is measured rather than argued. A `<slot>` inside a
`<select>` assigns the nodes and the select sees none of them:

```
assignedElements  2
options.length    0
value             ""
selectedIndex     -1
```

`HTMLSelectElement.options` is built from the select's own children, not from the flattened tree. So
the choices could not be slotted `<option>`s under any arrangement that puts the `<select>` in this
element's shadow root — and putting it anywhere else strands the label.

Mirroring host-written `<option>`s into the control was measured too, and it fails on the case that
matters most: `option.selected = true` is a property write, and no `MutationObserver` reports one, so
the control never moved. Declarations this package owns have reactive properties, so the change is
the platform's own rather than a watcher over somebody else's element.

## The element is the control

**You write the tag, its attributes and the choices.** The `<select>`, its `<label for>`, its help
text and its message are rendered together into this element's shadow root, so every IDREF resolves
in one tree scope — see [`<ui-input>`](input.md#the-element-is-the-control), which changed for the
same reason and records it.

**The native element is the decision, not a shortcut.** A custom listbox is an accessibility project
of its own, and it would have to reimplement the platform picker a phone already opens — which is
the part a consumer notices most and a library gets wrong most. What is rendered here is a real
`<select>` with real `<option>`s in it, so the keyboard, the typeahead, the semantics and the picker a
phone opens are all still the platform's.

## In a form

- `name` is what the entry is called. A control with no `name` submits nothing, and neither does a
  disabled one.
- **`value` empty means _the declared default_, not _nothing_.** That is what lets
  `<ui-option selected>` mean what `<option selected>` means. With no choice marked, the control
  starts on the first — the platform's own rule.
- A form reset returns to that declared default.
- The browser restores the choice made on a back-navigation, and Firefox on a reload too. One
  nobody made stays unmade, and a state another element saved, which Firefox hands over, is
  refused (#380).
- A `<fieldset disabled>` above the element disables it, and enabling the fieldset enables it
  again. It leaves the `disabled` attribute as you wrote it, as it does on a `<select>`.
- <kbd>Enter</kbd> does not submit the form, as it does not from a native `<select>`.

## In error

```html
<ui-select label="Currency" name="currency" error="Pick a currency.">
  <ui-option value="">Choose…</ui-option>
  <ui-option value="brl">Real</ui-option>
</ui-select>
```

One property renders the message, marks the control `aria-invalid`, points `aria-describedby` at it,
paints the boundary and reaches `setValidity` — the same shape [`<ui-input>`](input.md#in-error)
has, and the same warning applies: select on `:invalid`, never on `[error]`.

## Supplementary text

**Write it in a tip rather than in `help`.** Wrap the element in a [`<ui-tooltip>`](tooltip.md) and
the sentence lives in one place:

```html
<ui-tooltip>
  <ui-select label="Currency" name="currency">
    <ui-option value="brl">Real</ui-option>
    <ui-option value="usd">Dollar</ui-option>
  </ui-select>
  <span slot="tip">What the amounts below are quoted in.</span>
</ui-tooltip>
```

The tooltip cannot point at the `<select>` in this element's shadow root — an IDREF resolves in one
tree scope — so it **hands the text over** and the element renders it into its own root, where the
box it draws can be described by it. There is no attribute or property to write; the sentence lives
in the tip, and editing the tip changes what is announced.

**The box is what is described, and the choices are not.** A description on an `<option>` is
announced only while that option is the one under the cursor, which is the wrong moment for an
instruction about the field.

**Why the tip rather than `help`.** A line under every control is a layout decision this library
would be making for you: it is there whether or not it is wanted, it pushes the fields apart, and
only some of these elements have one at all. The tip is the same sentence read when it is asked
for, and every element here accepts it.

**`help` is not deprecated, and here is what it is for.** A popover covers the field above it, so
two instructions that have to be read _together_ — or one read beside a neighbour's error — cannot
come from one. That is the case it stays available for.

**The three do not compete.** All of them are announced, in that order — the message first,
because it is what sent the reader looking; the help second; the handed sentence last.

The copy in here is not painted, because the tip is already showing it. Take the tip away and the
description goes with it.

## The list, where the engine hands it to the page

**Where the engine hands the list to the page, this element draws it.** That is under
`appearance: base-select`, which Chromium and WebKit have, and a pointer that hovers and is fine,
`(hover: hover) and (pointer: fine)`. The keyboard and the typeahead stay the platform's there: Enter
opens the list on the choice already made, the arrows move, a letter finds a choice, Enter chooses,
and Escape closes without choosing.

- **The list** is a raised surface, as [`<ui-menu>`](menu.md)'s panel is: its glass, its edge, its
  corner and its lift, half a space from the control, on whichever side the platform hangs it.
- **A choice** is a menu's item: the hover colour under the pointer, the focus ring inside it, and
  the muted text when it cannot be made. A group after the first is set off by a line.
- **The choice already made** is filled, its text and its check in the fill's label, and its focus
  ring goes round the fill. The arrows move the focus and leave the fill where it is.
  [Glass](theme.md#glass) tints it instead.
- **The caret** moves into the icon the base appearance gives the control, the same two triangles in
  the same place, and turns over while the list is open.

**Everywhere else, the list is the system's**, as the next section describes: in Firefox, which keeps
the base appearance behind a preference that is off, and on a phone, which keeps the picker it opens.
A `multiple` control is never drawn here, because its list is in the box.
[ARCHITECTURE.md](../ARCHITECTURE.md), _The platform owns what the platform is good at_, says why the
kit draws the list in two engines of three.

**Nothing the list covers follows the pointer** while it is open, as under
[a menu's panel](menu.md#motion): the lights a theme draws where the pointer is go out under it and
light again once it has closed. The platform says neither where it hung the list nor when, so the
internal engine asks it what is at the point, only while the list is open, and looks again at each
click: a list you open or close by the keys is met at the pointer's next move.

## What the platform still refuses

**Where the system draws the list**, the one thing a rule here reaches inside it is the colour each
choice paints. The box, the caret and the states are this package's; the popup, and the highlight on
the choice under the pointer, are not. That is the cost of delegating to a native `<select>`, and it
is the reason to.

## Motion

**The box answers the pointer and the focus as a field does** — every effect
[`<ui-input>`](input.md#motion) draws, from the same sheet, on the `<select>` and the box round it:
raised under the pointer and at the focus, lifted at the focus, its ring glided over, its label in
the accent there, and in error a band sent out and its fill flashed, under the default theme's
taste; under Matrix it takes the tint at the focus too, where Matrix's page names a hover colour a
field leaves out. Where the caret is drawn in the box's background, a shimmer's sheen sweeps in
front of it, and a spotlight lights in front of it, rather than in its place; where the base
appearance draws it in the icon, nothing is drawn behind them. A select has no placeholder, so the flash takes nothing of its text under 4.5:1. A theme's
taste reaches it under its own name, `--ui-taste-select-<moment>`.
A select has no read-only state, so the only one the pointer's effects step over is disabled.

**Where the select draws its list, the list opens as a menu's panel does**: its entrance and exit
and its caret's turn are its own moments, `--ui-motion-enter`, `--ui-motion-exit` and
`--ui-motion-caret` under the select's taste name, drawn by the same internal sheet as the menu's,
`panelEffects()` in `src/effects.ts`. Under the default theme the list is there at once and its
choices come into it one after another from above, `cascade`; it closes covered back toward the
control, `fold`; and the caret turns over its middle line, `flip`. Under [Matrix](theme.md#matrix)
the list jumps in and flickers out in bands, its choices split into `--ui-color-danger` and
`--ui-color-info`, `glitch`; under [Glass](theme.md#glass) it comes into focus and goes out of it,
`refocus` and `defocus`. Every time is a part of `--ui-duration-overlay`, as the menu's are, and
`none` takes each away. The platform places the list and writes nowhere which side it took, so its
choices always come from above; only Chromium holds the list on the page while it goes; and where
the list is the system's — a phone, or an engine without the base appearance — none of this is
drawn.

## Styling

Every colour is a [token](tokens.md); nothing here is hardcoded, including the caret.

| Part                              | Token                                                                                                                                               |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| surface                           | `--ui-color-surface-control`, the surface unless set                                                                                                |
| text and the label                | `--ui-color-text`, and `--ui-color-text-muted` when disabled                                                                                        |
| boundary                          | `--ui-color-border`, `--ui-color-text` on hover, and `--ui-color-danger` in error, on hover too                                                     |
| the caret                         | `--ui-color-text-muted`                                                                                                                             |
| the list                          | `--ui-color-surface-raised` under `--ui-backdrop-raised`, edged in `--ui-color-border-overlay`, lifted by `--ui-elevation-raised` lit in the accent |
| a choice in it                    | `--ui-color-text`, `--ui-color-hover` under the pointer, `--ui-color-text-muted` when it cannot be made                                             |
| the choice made                   | `--ui-color-selected`, its text and its check `--ui-color-selected-contrast`, and `--ui-color-selected-hover` under the pointer                     |
| a group's line                    | `--ui-color-border`                                                                                                                                 |
| each choice, in the system's list | `--ui-color-surface`                                                                                                                                |
| message in error                  | `--ui-color-danger`, at `--ui-text-supporting`                                                                                                      |
| help text                         | `--ui-color-text`, at `--ui-text-supporting`                                                                                                        |
| focus ring                        | `--ui-color-focus`                                                                                                                                  |
| glow                              | `--ui-elevation-control`, around the box, lit in the accent, or the danger in error; none when disabled                                             |
| value in error                    | `--ui-color-text-invalid`, which is the text unless a theme writes it                                                                               |
| corner                            | `--ui-radius`                                                                                                                                       |
| padding and rhythm                | `--ui-space`                                                                                                                                        |
| motion                            | `--ui-duration-state`, `--ui-easing-state`                                                                                                          |

The same five parts [`<ui-input>`](input.md#styling) exposes — `stack`, `label`, `control`, `help`
and `error` — aimed at a `<select>` rather than an `<input>`.

**The caret is two gradients, not a picture**, and that is what keeps its colour overridable: a
gradient takes `var()`, while an SVG in a `data:` URI freezes whatever colour is drawn into it.
[`<ui-checkbox>`](checkbox.md) needs a path for its tick, so it keeps the path as a mask and paints
the colour under it; a caret is two triangles, and needs neither.

**In the system's list, each choice paints the surface itself.** That list takes its colours from the
select unless an option brings its own, so a fill you make translucent would otherwise be what the open list is drawn
on. In an opaque palette this changes nothing you can see. A `multiple` control is left alone: its
list is in the box, and the platform marks a chosen option by painting its background, which a
colour here would paint out.

**It follows the control's direction.** `padding-inline-end` is logical and flips on its own, and so
does the icon the caret is drawn in where the page draws the list. In the background,
`background-position` has no logical form, so the caret is mirrored explicitly against `:dir(rtl)`.

**It is not drawn on a `multiple` control**, where the list has nothing to open and a chevron would
be a promise of something that is not there.

**The box is written out rather than shared with [`<ui-input>`](input.md)**, and the duplication is
answered on its own terms rather than dodged: `tests/select.test.ts` mounts both and asserts they
agree on the boundary, the corner, the padding, the type and the frame around them. Something
compares them, and it fails when they drift.
