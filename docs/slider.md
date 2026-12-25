# UiSlider

[← Reference](README.md)

A number picked along a range, drawn from the token layer over the platform's own range.

```js
import '@rak200/ui';
```

## Contents

- [`<ui-slider>`](#ui-slider)
- [Naming it](#naming-it)
- [The value](#the-value)
- [The keys](#the-keys)
- [In a form](#in-a-form)
- [In error](#in-error)
- [Supplementary text](#supplementary-text)
- [Events](#events)
- [Interaction states](#interaction-states)
- [Right to left](#right-to-left)
- [Forced colours](#forced-colours)
- [Styling](#styling)
- [Motion](#motion)

## `<ui-slider>`

```html
<ui-slider label="Volume" name="volume" value="40"></ui-slider>
```

A slider. It renders the platform's `<input type="range">`, its label, a reading of its value and —
where there are any — its help and its message into one shadow root, and it is the thing the form
talks to. The class is exported as `UiSlider` for a host that needs the type; importing the package
registers the element, so nothing has to be called.

| Attribute  | Type    | Default      | Means                                                                |
| ---------- | ------- | ------------ | -------------------------------------------------------------------- |
| `label`    | string  | `''`         | the accessible name, and the text above the range                    |
| `name`     | string  | `''`         | what the value is submitted under                                    |
| `value`    | string  | the midpoint | where the range starts, and what a reset returns to                  |
| `min`      | string  | `''`         | the least the value can be: `0` where it is empty or no number       |
| `max`      | string  | `''`         | the most: `100` where it is empty, and `min` where it is under it    |
| `step`     | string  | `''`         | the steps it moves in, counted from `min`: `1` where empty, or `any` |
| `help`     | string  | `''`         | an instruction under the range, announced with it                    |
| `error`    | string  | `''`         | a message under the range, which rings the thumb and invalidates it  |
| `disabled` | boolean | `false`      | refuses interaction, and submits nothing                             |

Every attribute but `value` is reflected. `element.form`, `element.validity` and
`element.validationMessage` answer for it as they would for a native control.

## Naming it

`label` names the range, through a `<label for>` in the same shadow root. One with no label has no
accessible name, which axe refuses.

**Say the unit in the label where it matters** — _Monthly budget, in steps of R$ 50_ — since the
reading beside the label is the bare number, and a screen reader hears the range's own value, which
is the number too.

## The value

```html
<ui-slider
  label="Monthly budget"
  name="budget"
  min="0"
  max="2000"
  step="50"
  value="750"
></ui-slider>
```

**The platform settles it.** A range holds its value within `min` and `max`, on the nearest `step`
counted from `min`, and stands at its midpoint where it was given no value or no number; where `max`
is under `min`, it stands at `min`. `element.value` is always what the range holds, so it reads
`'50'` on a slider given no value, and `'100'` on one written `value="1000"`.

The element settles a value as it draws, against the bounds written beside it, whatever their
order in the markup. **A value written from script settles as the element next draws**: read it back
after `await element.updateComplete`.

The number at the end of the label's line is a reading for the eye. It is hidden from the tree, so a
screen reader hears the range's own value once, and it stands on the label's line rather than
beside the track, so a value that grows a digit takes no width from the track the thumb runs along.

## The keys

They are the range's own: the arrows move it one step, Page Up and Page Down a tenth of the range,
and Home and End to either end, measured alike in Chromium, Firefox and WebKit. A drag moves it, and
so does a press anywhere along the track.

## In a form

```html
<form>
  <ui-slider label="Brightness" name="brightness" value="40"></ui-slider>
  <ui-button type="submit">Save</ui-button>
  <ui-button type="reset" variant="secondary">Reset</ui-button>
</form>
```

- `name` is what the entry is called. **A slider always sends a value**, as a range does: the
  midpoint where the page wrote none. A disabled one sends nothing.
- **`value` is the default, not the live state.** It is the attribute a reset returns to, settled at
  once against the bounds, which is what `value` does on a native range: the property tracks what
  the reader did, the attribute does not follow it.
- A `<fieldset disabled>` above the element disables it, and enabling the fieldset enables it again.
  It leaves the `disabled` attribute as you wrote it, as it does on an `<input>`.
- **The browser restores the value** on a back-navigation, and Firefox on a reload too. The element
  saves a state of its own for it and takes back only that, refusing the one another element saved,
  which Firefox hands over (#380).
- **<kbd>Enter</kbd> clicks the form's default button**, as a native range does in Chromium and
  WebKit, and does nothing in a form that has none. Firefox submits nothing from a range of its own,
  and the element takes the other two engines' reading. It hands the key on a task after it, so a
  listener that cancels it stops it.

A range is never invalid by its own constraints, since the platform holds its value within them, so
`element.validity` is valid unless `error` says otherwise, and `form.reportValidity()` focuses the
range — focus is delegated, so it lands there.

## In error

```html
<ui-slider
  label="Treble"
  name="treble"
  value="90"
  error="Treble above 80 distorts on these speakers."
>
</ui-slider>
```

**One property, and it says everything once.** `error` renders the message under the range, marks
the range `aria-invalid`, points `aria-describedby` at the message, rings the thumb in
`--ui-color-danger`, and hands the same string to `setValidity`, so the form cannot be submitted
past a message the reader can see. The run up to the value keeps the accent. Clear it by setting
`error` to the empty string.

## Supplementary text

Wrap it in a [`<ui-tooltip>`](tooltip.md) and write the sentence once, in the tip:

```html
<ui-tooltip>
  <ui-slider label="Volume" name="volume" value="40"></ui-slider>
  <span slot="tip">Sets how loud the alerts are.</span>
</ui-tooltip>
```

The tooltip cannot point at the range in this element's shadow root, so it hands the text over and
the element renders it into its own root, where the range can be described by it. It is announced
after the message and the help, in that order: the error that sent the reader looking, the
instruction under the range, then the tip's sentence.

## Events

| Event    | When                                                                                       |
| -------- | ------------------------------------------------------------------------------------------ |
| `input`  | as the reader moves it: the range's own, composed, so it arrives retargeted to the element |
| `change` | as the reader lets it go, or a key moves it: the range's, handed on                        |

`change` is **re-dispatched**: the platform marks it non-composed, so the one the range fires stops
at the shadow boundary. Neither fires for a value written from script, as on the platform.

## Interaction states

Under the pointer the thumb's ring takes the accent's hover colour, guarded against `:disabled`,
which still matches `:hover`, and in error keeps its red. **The focus ring is drawn round the
thumb**, which is what the keys move, as `:focus-visible`, and never removed. One that cannot be used
is drawn at half its opacity, its label and reading muted, and lights no glow.

**The thumb is drawn at 24×24 at least.** WCAG 2.2's _2.5.8 Target Size (Minimum)_ asks that of a
target the author sized, and drawing the thumb gives up the exception the platform's own has. It is
three spaces wide, as the checkbox's control is, so shrinking `--ui-space` scales everything else
and cannot take it below the floor; the track is a quarter of it.

## Right to left

In a right-to-left page the range runs from the right, and so does the run up to the value, which
the element lays from the right where it draws it itself, in Chromium and WebKit, and Firefox lays
itself. The reading stands at the left end of the label's line. Chromium and Firefox turn the arrow
keys with the range, and WebKit does not, as on its own range.

## Forced colours

That mode replaces every author colour, and Chromium drops the image the run up to the value is
drawn with, which left the track one colour. So the range keeps its own colours and draws in the
mode's: the run in `Highlight`, the track and the thumb in `Canvas` edged in `CanvasText`, and the
thumb in `Highlight` under the pointer. One that cannot be used names `GrayText` instead of dimming,
because opacity is not a colour and is not forced.

## Styling

Every colour is a [token](tokens.md); nothing here is hardcoded.

| Part              | Token                                                                              |
| ----------------- | ---------------------------------------------------------------------------------- |
| thumb             | `--ui-color-surface-raised`, ringed in `--ui-color-accent`                         |
| thumb on hover    | ringed in `--ui-color-accent-hover`                                                |
| the run to it     | `--ui-color-accent`                                                                |
| track             | `--ui-color-surface-muted`, edged in `--ui-color-border`                           |
| size              | `--ui-space` × 3 for the thumb, floored at 24px, and a quarter of it for the track |
| label and reading | `--ui-color-text`, and `--ui-color-text-muted` when disabled                       |
| help              | `--ui-color-text`, at `--ui-text-supporting`                                       |
| in error          | `--ui-color-danger`, the message at `--ui-text-supporting`                         |
| focus ring        | `--ui-color-focus`                                                                 |
| glow              | `--ui-elevation-control`, lit in the thumb's ring colour; none when disabled       |

**The muted track is edged** because its surface all but vanishes beside the page, as the
[progress's](progress.md) does: the edge, in a field's boundary colour, is what clears 3:1, and its
end is what the value is read against.

**Six parts are exposed:**

| `::part()` | Is                                            |
| ---------- | --------------------------------------------- |
| `stack`    | the column holding everything                 |
| `label`    | the `<label>`                                 |
| `reading`  | the `<output>` at the end of the label's line |
| `control`  | the `<input type="range">` itself             |
| `help`     | the instruction, when there is one            |
| `error`    | the message, when there is one                |

The thumb and the track are each engine's own pseudo-elements, which a part does not reach, so they
are retuned through the tokens above rather than styled directly.

## Motion

The slider takes no effect yet, and its states change at once. The label at the focus and an error,
and the pointer's and the focus's effects as far as the thumb draws them, are RFC 0013's, and reach
the slider in a pull request of their own.
