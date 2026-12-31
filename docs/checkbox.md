# UiCheckbox and UiSwitch

[← Reference](README.md)

Boolean form controls, drawn from the token layer rather than replaced.

```js
import '@rak200/ui';
```

## Contents

- [`<ui-checkbox>`](#ui-checkbox)
- [`<ui-switch>`](#ui-switch)
- [Which one to reach for](#which-one-to-reach-for)
- [The element is the control](#the-element-is-the-control)
- [Naming it](#naming-it)
- [In a form](#in-a-form)
- [In error](#in-error)
- [Supplementary text](#supplementary-text)
- [The mixed state](#the-mixed-state)
- [Events](#events)
- [Interaction states](#interaction-states)
- [Motion](#motion)
- [Selecting on state](#selecting-on-state)
- [Styling](#styling)

## `<ui-checkbox>`

```html
<ui-checkbox label="Send a receipt" name="receipt"></ui-checkbox>
```

A checkbox. It renders the control, its label and — where there are any — its help and its error
message, and it is the thing the form talks to.

The class is exported as `UiCheckbox` for a host that needs the type; importing the package
registers the element, so nothing has to be called.

| Attribute       | Type    | Default | Means                                               |
| --------------- | ------- | ------- | --------------------------------------------------- |
| `label`         | string  | `''`    | the accessible name, and the text beside the box    |
| `name`          | string  | `''`    | what the value is submitted under                   |
| `value`         | string  | `'on'`  | what a ticked box submits                           |
| `checked`       | boolean | `false` | the **default** state — see [In a form](#in-a-form) |
| `indeterminate` | boolean | `false` | the mixed state, `<ui-checkbox>` only               |
| `disabled`      | boolean | `false` | refuses interaction, and submits nothing            |
| `required`      | boolean | `false` | the form is invalid while the box is off            |
| `help`          | string  | `''`    | an instruction under the control, announced with it |
| `error`         | string  | `''`    | a message, which also makes the control invalid     |

`form`, `validity` and `validationMessage` are read-only properties, and they answer for the
element rather than for anything inside it.

## `<ui-switch>`

```html
<ui-switch label="Email notifications" name="notify" checked></ui-switch>
```

The same control, drawn as a track and a thumb and announced as a switch. **`role="switch"` is set
by the element**, on the control it renders, so a switch cannot ship looking like one and
announcing as a checkbox because an attribute was forgotten.

There is no native switch to delegate to: `<input type="checkbox" switch>` is unsupported in the
engine this package's suite measures, so a switch is drawn rather than adopted. It takes every
attribute above except `indeterminate` — `role="switch"` has no third value.

Exported as `UiSwitch`.

## Which one to reach for

**The difference is semantic, and the drawing follows it rather than the other way round.**

- A **checkbox** is a value you are about to submit. It sits in a form, it can be required, and
  nothing happens until the form is sent.
- A **switch** takes effect when you flick it. There is no submit to wait for and no cancel to
  reach for, so it is wrong for anything a person should be able to change their mind about before
  committing.

If the answer is _it goes in the form_, it is a checkbox. Two components that differed only in
appearance would be one component with a `variant`.

## The element is the control

**You write the tag and its attributes. There is no `<input>` to supply and nothing to wrap it
in.** The `<input type="checkbox">` and the `<label>` around it are rendered together into this
element's shadow root, which is what makes every behaviour below the platform's rather than this
package's: the toggle, <kbd>Space</kbd>, the click target over the label text, and the rule that a
link inside a label follows the link instead of toggling.

> **This changed.** These elements used to take a control you wrote, in the light DOM, because an
> ARIA relationship by IDREF does not cross a shadow boundary. That is still true — and it was
> never the whole rule. What a relationship needs is for **every end of it to share a tree scope**,
> and a `<label>` that _contains_ its control needs no IDREF at all. RFC 0005 measured that in
> Blink, Gecko and WebKit and moved both ends inside together.

**The element is what the form sees**, through `ElementInternals`: an `<input>` in a shadow root
has no form owner, so the value reaches a submit because this element passes it on.

## Naming it

`label` is the short road, and it is the accessible name:

```html
<ui-checkbox label="Send a receipt" name="receipt"></ui-checkbox>
```

For a name an attribute cannot hold, fill the `label` slot instead:

```html
<ui-checkbox name="terms">
  <span slot="label">I accept the <a href="/terms">terms of service</a></span>
</ui-checkbox>
```

The slot wins where both are given. The markup stays in your own tree — only the `<label>` around
it is in the shadow root — so a link inside it is a link: clicking it follows the link rather than
toggling the box, which is the platform's own rule rather than one written here.

**Give it one or the other.** A control with neither has no accessible name.

## In a form

```html
<form>
  <ui-checkbox label="Send a receipt" name="receipt" checked></ui-checkbox>
</form>
```

- `name` is what the entry is called, and `value` — `'on'` by default — is what a ticked box
  submits. An unticked one submits nothing, and neither does a disabled one.
- **`checked` is the default, not the live state.** It is the attribute a reset returns to, which
  is exactly what `checked` does on a native `<input>`: the property tracks what the user did, the
  attribute does not follow it. Read `element.checked` for the state, and see
  [Selecting on state](#selecting-on-state) to style on it.
- A `<fieldset disabled>` above the element disables it, and enabling the fieldset enables it
  again. It leaves the `disabled` attribute as you wrote it, as it does on an `<input>`.
- **The browser restores the state** on a back-navigation, and Firefox on a reload too, a box the
  reader unticked included. The element saves a state of its own for it and takes back only that,
  refusing the one another element saved, which Firefox hands over (#380).
- **<kbd>Enter</kbd> clicks the form's default button**, as on a native checkbox, and does nothing
  in a form that has none: measured, Chromium and WebKit submit nothing there, where Firefox
  submits. The element hands the key on a task after it, so a listener that cancels it stops it.

Constraint validation is the element's, because a control in a shadow root is not a submittable
one. `required` makes the form invalid while the box is off, `element.validity` and
`element.validationMessage` answer for it, and `form.reportValidity()` focuses it — focus is
delegated, so it lands on the control.

## In error

```html
<ui-checkbox
  label="I accept the terms"
  name="terms"
  required
  error="The terms have to be accepted."
>
</ui-checkbox>
```

**One property, and it says everything once.** `error` renders the message under the control, marks
the control `aria-invalid`, points `aria-describedby` at the message, paints the boundary from
`--ui-color-danger`, and hands the same string to `setValidity` — so the form cannot be submitted
past a message the reader can see, and nothing the reader sees can disagree with what the form
thinks. Clear it by setting `error` to the empty string.

A custom message wins over the one `required` writes for itself.

## Supplementary text

Wrap it in a [`<ui-tooltip>`](tooltip.md) and write the sentence once, in the tip:

```html
<ui-tooltip>
  <ui-checkbox label="Send a receipt" name="receipt"></ui-checkbox>
  <span slot="tip">Ticking this is how a receipt is sent.</span>
</ui-tooltip>
```

The tooltip cannot point at the control in this element's shadow root — an IDREF resolves in one
tree scope — so it **hands the text over** and the element renders it into its own root, where the
control it draws can be described by it. There is no attribute or property to write; the sentence
lives in the tip, and editing the tip changes what is announced. It works the same on
`<ui-switch>`.

**It does not compete with `error`.** Both are announced, in that order — the message first,
because it is what sent the reader looking, then the instruction. Neither replaces the other, and
clearing `error` leaves the tip's sentence where it was. A `help` is announced between the two, as a
field's is: the error, the help written under the control, then the tip's sentence.

The copy in here is not painted, because the tip is already showing it. Take the tip away and the
description goes with it.

## The mixed state

```html
<ui-checkbox label="Select all" indeterminate></ui-checkbox>
```

A checkbox drawn by this package **draws the mixed state**, and that is not a tri-state feature
being offered. `appearance: none` takes the platform's own dash away along with the rest of the
drawing, so a control set `indeterminate` would otherwise render as plainly _unchecked_ — a wrong
answer rather than a missing one. The dash exists to stop that.

It takes an attribute where the platform offers only a property, which is this element having
become the control. A toggle answers the question the mixed state was asking, so the first click
clears it.

`<ui-switch>` has no mixed state at all, because `role="switch"` has no third value.

## Events

`change` and `input` both reach a listener on the tag, with `event.target` being the element.

`change` is **re-dispatched**, and that is worth knowing rather than assuming: the platform marks
it non-composed, so the one the inner control fires stops at the shadow boundary. `input` is
composed and arrives on its own, retargeted.

## Interaction states

Unchecked, the boundary finishes the mix it started, the way [`<ui-input>`](input.md)'s does.
Checked, the boundary is not what the eye is on, so the fill moves instead, the way
[`<ui-button>`](button.md)'s does. Both are guarded against `:disabled`, which still matches
`:hover`.

The focus ring is `:focus-visible`, never transitioned, and never removed.

**The control is drawn at 24×24 at least.** WCAG 2.2's _2.5.8 Target Size (Minimum)_ asks that of a
target the author sized, and a native checkbox — 13×13 in this engine — escapes it only through
that criterion's _user agent control_ exception, which drawing our own gives up. Shrinking
`--ui-space` scales everything else and cannot take these below the floor.

**Forced colors is handled rather than inherited.** That mode replaces every author colour, so the
accent that says _checked_ would become the same `Canvas` as the surface that says _not_ — the state
would disappear for the people who turned the mode on to see states more clearly. The checked and
mixed states name `Highlight`, and the disabled one names `GrayText` instead of dimming, because
opacity is not a colour and is not forced.

## Motion

**A check is each control's own moment** in RFC 0004's motion, chosen with `--ui-motion-check`, and
where you choose nothing the theme's taste runs — the same in every shipped theme:

| Control         | Effect   | What it draws                                               |
| --------------- | -------- | ----------------------------------------------------------- |
| `<ui-checkbox>` | `draw`   | the tick drawn on from its start to its end, over an effect |
| `<ui-switch>`   | `spring` | the thumb carried past its place and back, on a spring      |

**The tick is drawn as the reader checks the box, and never as it renders checked**, nor as a script
checks it: the mark is played from the control's `change`, which a reader's check fires and a
script's write does not. Clearing it plays nothing. While the tick is drawn the box takes its
colour at once, since a fill still fading in left the white tick drawn on white. **The switch's
thumb springs** about 3px past its place and back over `--ui-duration-flourish`, its track taking
its colour at once; on the state's own fade the thumb read as the slide it stood in for.

The tick takes `--ui-duration-effect` on `--ui-easing-enter`. Both collapse under
`prefers-reduced-motion: reduce`, where the tick appears whole and the thumb slides at once, and an
engine without container style queries draws neither. A theme's taste reaches each control under
its own name, `--ui-taste-checkbox-check` or `--ui-taste-switch-check`.

**Under the pointer and at the focus, the default theme's taste answers as it answers a button.**
Under the pointer an empty control's boundary stays as it rests rather than darkening —
`hover-border: none`, named for each control — and its fill takes the hover colour instead; a full
one, checked or mixed, takes the deeper accent as it does today, its boundary with it, so no ring is
drawn round a control that is only being pointed at. A drop shadow raises it. At the focus the same drop raises
it and it lifts two pixels, its mark with it, and the focus ring glides over from the control the
reader saw it on last. The shadows are drawn on the control's `::after`, so a theme's glow stays
under them; each answer to the pointer yields to the focus, and a control in error keeps its red.
`--ui-motion-hover-border: highlight` keeps today's darkening, which is that moment's answer from
before effects existed.

**At the focus the label takes the accent, and in error the control sends a band out and flashes**,
as a field does. The text beside the control goes to the accent with a fifth of the text's colour
mixed in, which holds 4.5:1 in every theme. A control in error sends a band of the danger out from
its boundary to 10px, added to any glow a theme lights it with, and its fill flashes from a fifth of
the danger back, four rounds of `--ui-duration-flourish` that settle. The flash is the field's,
mixed into the surface, so at each round's start the mark of a checked or mixed box, and a switch's
thumb, lose most of their contrast against the tint until the round fades.

**The ring asked for `none` gives its place up as [a button's](button.md#motion) does**: to a light
along the control's inside, `--ui-motion-focus-shadow: inner`, or to the drop that raises it,
`raise`, for as long as either stays, and to a `burst` while it plays. Beside anything else the ring
is there, and `solid` is the plain one.

**Under [Matrix](theme.md#matrix)** a control tints and glows under the pointer, its boundary at
rest; at the focus it takes the hover colour and a burst of light, its ring glitches and its label
glows; and in error its boundary splits into the danger and the info, its fill as it is. The burst
and the split are added to the ring and glow the theme lights the control with, and Chromium draws
that ring and glow transparent while either plays, where Firefox and WebKit keep them. Whatever
draws the boundary or the fill under the pointer or at the focus, a control in error keeps its red.

**Under [Glass](theme.md#glass)** a control keeps a light along its inside at the focus, a sheen
sweeps under its mark four times and its ring comes into focus from a blur, and it does not lift; in
error it holds a light of the danger round it and flashes its fill. The sheen lies under the mark,
as a button's lies under its label: over it, a full control's mark fell to 2.47:1 at the sheen's
peak. A switch sweeps none, since its thumb is a layer of its own background that a sheen could only
pass over, and an off thumb fell under 3:1 beneath any band. Under the pointer a control takes its
sheen where the pointer is, under its mark again and a switch's excepted, and a band lit along its
boundary nearest it, in the colours of [a button's edge](button.md#motion), its boundary at rest.
The lights that follow the pointer are handed where it is by one internal engine, `follow()` in
`src/pointer.ts`, bound to a frame round the control that is its size: the band is drawn on the
frame, since the control's own two layers are its mark and its lights.

The effects are drawn by one internal sheet, `controlEffects()` in `src/effects.ts`, and the tick
is played by one internal helper, `checked()` in `src/check.ts`, which each control calls from its
`change` listener.

## Selecting on state

```css
ui-checkbox:state(checked) {
  font-weight: 600;
}
ui-checkbox:state(indeterminate) {
  opacity: 0.8;
}
ui-checkbox:invalid {
  outline: 1px dashed red;
}
```

**Two states are published, and only two**, because they are the two with no other route to the
whole control. The box lives in this element's shadow root, and `::part(box):checked` and
`::part(box):indeterminate` do match — a `::part()` takes any pseudo-class that is not structural —
but a part reaches the box and nothing else. A rule on the element itself, like the `font-weight`
above, needs the host to answer to the state, so `checked` and `indeterminate` are exposed as custom
states as well.

Everything else already works, and none of it is this element's doing:

| Selector                                           | Reaches                                                   |
| -------------------------------------------------- | --------------------------------------------------------- |
| `:state(checked)`                                  | the live state, which `checked` does not reflect          |
| `:state(indeterminate)`                            | the mixed state, `<ui-checkbox>` only                     |
| `::part(box):checked`, `::part(box):indeterminate` | the box alone, by the state the platform keeps on it      |
| `:valid` / `:invalid`                              | constraint validation — a form-associated element gets it |
| `:disabled`                                        | likewise, including from a `<fieldset disabled>`          |
| `[required]`                                       | the attribute, which reflects                             |

**Do not select on `[error]`.** It reflects, and a reflected string whose default is empty is
written as `error=""` — which a presence selector matches on every element, error or not. `:invalid`
is what you want.

## Styling

Every colour is a [token](tokens.md); nothing here is hardcoded, including the tick.

| Part                        | Token                                                                                   |
| --------------------------- | --------------------------------------------------------------------------------------- |
| size                        | `--ui-space` × 3, floored at 24px                                                       |
| resting fill                | `--ui-color-surface-control`, the surface unless set                                    |
| boundary                    | `--ui-color-border`                                                                     |
| checked fill                | `--ui-color-accent`, and `--ui-color-accent-hover` on hover                             |
| unchecked boundary on hover | `--ui-color-text`                                                                       |
| the tick and the dash       | `--ui-color-accent-contrast`                                                            |
| the switch's thumb          | `--ui-color-border` when off, `--ui-color-accent-contrast` on                           |
| label text                  | `--ui-color-text`, and `--ui-color-text-muted` when disabled                            |
| help                        | `--ui-color-text`, at `--ui-text-supporting`                                            |
| in error                    | `--ui-color-danger`, at `--ui-text-supporting`                                          |
| focus ring                  | `--ui-color-focus`                                                                      |
| glow                        | `--ui-elevation-control`, lit in the accent, or the danger in error; none when disabled |
| corner                      | `--ui-radius` (the switch is always a pill)                                             |
| motion                      | `--ui-duration-state`, `--ui-easing-state`                                              |

**Five parts are exposed**, because the drawing is now in here:

| `::part()` | Is                                        |
| ---------- | ----------------------------------------- |
| `label`    | the `<label>`, which wraps the whole pair |
| `box`      | the `<input>` itself                      |
| `text`     | the span holding the label text           |
| `help`     | the instruction, when there is one        |
| `error`    | the message, when there is one            |

**The tick is a shape and a token, not a picture**, and that is what keeps it overridable. An SVG
embedded in a `data:` URI freezes whatever colour is drawn into it, and no host could override that.
A mask has no colour — only its alpha is read — so the tick and the dash are `--ui-color-accent-contrast`
painted over the fill and cut to their shape. That is the accent's label, the colour anything on the
accent owes its contrast to, so a host who retunes the accent has one pair to keep legible rather
than two.
