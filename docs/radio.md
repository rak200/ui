# UiRadioGroup and UiRadio

[← Reference](README.md)

One choice out of a set, drawn from the token layer and behaving because the platform does.

```js
import '@rak200/ui';
```

## Contents

- [`<ui-radio-group>`](#ui-radio-group)
- [`<ui-radio>`](#ui-radio)
- [The behaviour is the platform's](#the-behaviour-is-the-platforms)
- [Why the choices are not `<input type="radio">`](#why-the-choices-are-not-input-typeradio)
- [In a form](#in-a-form)
- [Orientation](#orientation)
- [Cards](#cards)
- [Errors](#errors)
- [Supplementary text](#supplementary-text)
- [Interaction states](#interaction-states)
- [Motion](#motion)
- [Styling](#styling)

## `<ui-radio-group>`

```html
<ui-radio-group label="Plan" name="plan" help="You can change it at any time.">
  <ui-radio value="free" checked>Free</ui-radio>
  <ui-radio value="pro">Pro</ui-radio>
</ui-radio-group>
```

The set, laid out and named as one thing. It renders the controls, the label beside each one, its
own name, help and message, and it joins the form in their place.

| Attribute     | Meaning                                                 |
| ------------- | ------------------------------------------------------- |
| `label`       | the accessible name of the set, and the text above it   |
| `name`        | what the chosen value is submitted under                |
| `value`       | the choice in force; empty means _the declared default_ |
| `help`        | supporting text, which an error does not replace        |
| `error`       | the message, which also paints the boundaries           |
| `orientation` | `vertical` (the default) or `horizontal`                |
| `variant`     | `radios` (the default) or `cards`                       |
| `required`    | invalid while no choice is made                         |
| `disabled`    | the whole set refuses interaction, and submits nothing  |

`form`, `validity` and `validationMessage` are readable properties, and `change` is dispatched from
the element when a choice is made. Exported as `UiRadioGroup`; importing the package registers the
element, so nothing has to be called.

## `<ui-radio>`

One choice: a `value`, whether it is `checked` by default, whether it is `disabled`, a
`description`, and the text beside it.

**It draws nothing.** The group renders the real `<input type="radio">` and the `<label>` around
it. Exported as `UiRadio`.

```html
<ui-radio-group label="Plan" name="plan">
  <ui-radio value="free" description="One project, and the community forum.">Free</ui-radio>
  <ui-radio value="pro" description="Unlimited projects, and priority support.">Pro</ui-radio>
</ui-radio-group>
```

**A `description` is drawn under the choice's text and heard with it**, in the muted text at the
supporting size, from where the text starts. The group draws it in its own root beside the control,
since a reference reaches nothing in your tree from in there, and the control names it with
`aria-describedby`. It is drawn inside the label, so a click on it chooses the choice, and hidden
there, so the control's name stays the choice's text alone. It describes the one choice, where
[`help`](#supplementary-text) describes the set.

## The behaviour is the platform's

**Nothing here installs a roving tabindex, and no state machine was added.** Neither was needed —
native radios sharing a `name` already are the APG **Radio Group** pattern:

| What the pattern asks                   | Who does it                    |
| --------------------------------------- | ------------------------------ |
| one tab stop for the whole set          | native radios sharing a `name` |
| arrow keys move focus **and** selection | the same                       |
| the set wraps at either end             | the same                       |
| entering focuses the selected option    | the same                       |
| left and right swap under `dir="rtl"`   | the same                       |

**And it holds inside a shadow root**, which is not obvious and is measured rather than assumed. A
radio group is the radios sharing a `name` within one form owner — and where there is no form
owner, within one **tree**. The controls here have no form owner, so the group is scoped by the
shadow root the component renders into.

Two consequences worth having: the internal `name` never collides, because two elements are two
trees rather than two sets sharing one form; and none of the behaviour above had to be written.

## Why the choices are not `<input type="radio">`

You used to write the controls. Now you declare the choices, and the reason is structural rather
than stylistic: the `role="radiogroup"`, the name pointing at it and the controls it contains have
to share **one tree scope**, or the reference resolves to nothing. Rendering them together is what
makes that true, and a control the host wrote cannot be rendered by the component.

That is the same rule [`<ui-select>`](select.md) met from the other side, and
[ARCHITECTURE.md](../ARCHITECTURE.md) states it in full.

## In a form

The element joins the form itself, so the controls do not have to:

```html
<form>
  <ui-radio-group label="Plan" name="plan" required>
    <ui-radio value="free">Free</ui-radio>
    <ui-radio value="pro">Pro</ui-radio>
  </ui-radio-group>
</form>
```

One entry is submitted for the set, under the group's `name`. `required` is validated on the group
— the platform computes it, and the message is the engine's own. A reset returns to the choice the
declarations name. A `<fieldset disabled>` above the element disables the set, and enabling the
fieldset enables it again, leaving the `disabled` attribute as you wrote it. The browser restores
the choice made on a back-navigation, and Firefox on a reload too: one nobody made stays unmade,
and a state another element saved, which Firefox hands over, is refused (#380).

<kbd>Enter</kbd> on a choice clicks the form's default button, as on a native radio, and does
nothing in a form that has none: measured, Chromium and WebKit submit nothing there, where Firefox
submits. The group hands the key on a task after it, so a listener that cancels it stops it.

**`value` is the state, not the default.** It is not reflected, the way a native control's
`checked` IDL attribute is not: the declared `<ui-radio checked>` is what a reset returns to, so an
empty `value` means _whatever the declarations say_ rather than _nothing chosen_.

## Orientation

```html
<ui-radio-group label="Plan" orientation="horizontal">…</ui-radio-group>
```

`vertical` (the default) or `horizontal`, typed as `RadioOrientation`. The attribute lays the
options out **and** sets `aria-orientation`, so the drawn shape and the announced one cannot
disagree — which is why it exists at all rather than leaving the layout to a `flex-direction` rule
in your own stylesheet. Arrow keys work either way; that part is the platform's and was never
oriented.

## Cards

```html
<ui-radio-group label="Plan" name="plan" variant="cards">
  <ui-radio value="free" description="One project, and the community forum.">Free</ui-radio>
  <ui-radio value="pro" checked description="Unlimited projects, and priority support."
    >Pro</ui-radio
  >
  <ui-radio value="team" description="Everything in Pro, for the whole team.">Team</ui-radio>
</ui-radio-group>
```

**`variant="cards"` draws each choice as a card**, typed as `RadioVariant`: larger than a radio and
its text, on a control's fill and edge, and joined to the next as
[`<ui-button-group>`](group.md)'s buttons are, each edge they share drawn once and the corners they
share squared. A column of them follows `orientation`'s default, and `horizontal` lays them in one
row, each as wide as the next, the first at the start: the left, or the right where the set runs right to left.

- **The card chosen is drawn in the selected names** a select's chosen option is drawn in, laid over
  the card's fill and edged in the accent; its text and its description take the selected names'
  label. Every palette holds them at 4.5:1, chosen or not, at rest and under the pointer.
- **The control stays in the card**, drawn as it is, so what says a choice is made is the radio
  still; the card is its surface.
- **A click anywhere on a card chooses it**: the card is the label. The keyboard is the platform's
  radio group's, as it is in every drawing: one tab stop, and the arrows moving and choosing.
- **Under the pointer an unchosen card's edge goes to the text**, as a control's does, and a card
  under the pointer or chosen is drawn over its neighbours, so its whole edge shows. The set is a
  stacking context of its own, so it is drawn over them alone and never over what follows the set.
- **An error edges every card in the danger**, as it edges every control, the chosen one and the one
  under the pointer among them, and a disabled card is muted and takes no pointer's edge.
- **Under forced colours**, which take the chosen card's fill back to a card's, its edge is the
  system's highlight, as the control's fill is.

## Errors

```html
<ui-radio-group label="Plan" name="plan" error="Pick a plan to continue.">…</ui-radio-group>
```

**The error belongs to the set, not to an option** — what a radio group gets wrong is the choice.
The group marks itself `aria-invalid`, announces the message with the set, and turns every option's
boundary to `--ui-color-danger`. There is one source, and it is the one a screen reader is already
using.

## Supplementary text

**Write it in a tip rather than in `help`.** Wrap the group in a [`<ui-tooltip>`](tooltip.md) and
the sentence lives in one place:

```html
<ui-tooltip>
  <ui-radio-group label="Plan" name="plan">
    <ui-radio value="free">Free</ui-radio>
    <ui-radio value="pro">Pro</ui-radio>
  </ui-radio-group>
  <span slot="tip">You can change it whenever you like.</span>
</ui-tooltip>
```

The tooltip cannot point at anything in this element's shadow root — an IDREF resolves in one tree
scope — so it **hands the text over** and the group renders it into its own root, where the
`role="radiogroup"` it draws can be described by it. There is no attribute or property to write;
the sentence lives in the tip, and editing the tip changes what is announced.

**It describes the set, not an option** — the same rule the error above follows, for the same
reason: the description is about the question. Per option it would be read once per choice.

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

## Interaction states

Unselected, the boundary finishes the mix it started, the way [`<ui-input>`](input.md)'s does.
Selected, the boundary is not what the eye is on, so the fill moves instead, the way
[`<ui-button>`](button.md)'s does. Both are guarded against `:disabled`, which still matches
`:hover`.

The focus ring is `:focus-visible`, never transitioned, and never removed — on a radio group it is
the only thing that says which option an arrow key just moved to.

**The control is drawn at 24×24 at least.** WCAG 2.2's _2.5.8 Target Size (Minimum)_ asks that of a
target the author sized, and a native radio — 13×13 in this engine — escapes it only through that
criterion's _user agent control_ exception, which drawing our own gives up.

**Forced colors is handled rather than inherited**, exactly as it is for
[`<ui-checkbox>`](checkbox.md): the selected state names `Highlight`, and the disabled one names
`GrayText` instead of dimming, because opacity is not a colour and is not forced.

## Motion

**A check is the control's own moment** in RFC 0004's motion, chosen with `--ui-motion-check`, and
where you choose nothing the theme's taste runs, `pop` in every shipped theme: **the dot pops in
from a fifth of its size as the reader chooses**, on `--ui-easing-emphasis` over
`--ui-duration-effect`, and never as the group renders a choice made, nor as a script makes one. The
choice it leaves fades out as it did, and the chosen control takes its fill at once while its dot
pops, as [the checkbox's box](checkbox.md#motion) does for its tick. A theme's taste reaches it
under the radio's name, `--ui-taste-radio-check`, since the controls the group draws are radios. It
collapses under `prefers-reduced-motion: reduce`.

**Under the pointer and at the focus a radio answers as [a checkbox does](checkbox.md#motion)**: its
boundary stays as it rests while its fill takes the hover colour, or the deeper accent once chosen,
with its boundary, and a drop shadow raises it; at the focus it is raised and lifted, and the ring glides over. A radio
in a group with no choice is indeterminate to the platform, and is still drawn empty. An error on the
set keeps every radio's red. The ring asked for `none` gives its place up as a checkbox's does.

At the focus a radio's own label takes the accent, and a set in error sends a band of the danger out
from every radio and flashes each, as [a checkbox does](checkbox.md#motion), the chosen radio's dot
losing most of its contrast at each round's start. **Under [Matrix](theme.md#matrix)** a radio
answers as a checkbox does there: tinted and glowing under the pointer, the hover colour, a burst, a
glitching ring and a glowing label at the focus, and every radio of a set in error split. **Under
[Glass](theme.md#glass)** a radio keeps a light along its inside at the focus, the sheen swept under
its dot and its ring refocused, and every radio of a set in error holds a light of the danger and
flashes. Under the pointer a radio takes its sheen where the pointer is and a band along its
boundary nearest it.

## Styling

Every colour is a [token](tokens.md); nothing here is hardcoded, including the mark.

| Part                         | Token                                                                                   |
| ---------------------------- | --------------------------------------------------------------------------------------- |
| size                         | `--ui-space` × 3, floored at 24px                                                       |
| space between options        | `--ui-space` ÷ 2, and `--ui-space` × 2 across a row                                     |
| resting fill                 | `--ui-color-surface-control`, the surface unless set                                    |
| boundary                     | `--ui-color-border`                                                                     |
| selected fill                | `--ui-color-accent`, and `--ui-color-accent-hover` on hover                             |
| the dot                      | `--ui-color-accent-contrast`                                                            |
| unselected boundary on hover | `--ui-color-text`                                                                       |
| in error                     | `--ui-color-danger`                                                                     |
| focus ring                   | `--ui-color-focus`                                                                      |
| glow                         | `--ui-elevation-control`, lit in the accent, or the danger in error; none when disabled |
| supporting text              | `--ui-text-supporting`, `--ui-color-text`                                               |
| motion                       | `--ui-duration-state`, `--ui-easing-state`                                              |

The exposed parts are `stack`, `label`, `options`, `option`, `control`, `option-label`, `help` and
`error`.
