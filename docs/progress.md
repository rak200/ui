# UiProgress and UiMeter

[← Reference](README.md)

How far a task has got, and a measurement within a known range, each drawn from the token layer over
the platform's own element.

```js
import '@rak200/ui';
```

## Contents

- [`<ui-progress>`](#ui-progress)
- [`<ui-meter>`](#ui-meter)
- [Which one to reach for](#which-one-to-reach-for)
- [Naming it](#naming-it)
- [No value: indeterminate, and the spinner](#no-value-indeterminate-and-the-spinner)
- [Less motion](#less-motion)
- [The meter's regions](#the-meters-regions)
- [Forced colours](#forced-colours)
- [Selecting on state](#selecting-on-state)
- [Styling](#styling)
- [Motion](#motion)

## `<ui-progress>`

```html
<ui-progress label="Uploading the statements" value="0.4"></ui-progress>
```

A progress. It renders the platform's `<progress>` and its label into one shadow root, and draws the
share done over the track. The class is exported as `UiProgress` for a host that needs the type;
importing the package registers the element, so nothing has to be called.

| Attribute | Type             | Default | Means                                                               |
| --------- | ---------------- | ------- | ------------------------------------------------------------------- |
| `label`   | string           | `''`    | the accessible name, and the text above the track                   |
| `value`   | number           | none    | how much is done, against `max`; none makes it indeterminate        |
| `max`     | number           | `1`     | what a full progress reaches; one where it is none, nothing or less |
| `shape`   | `bar` \| `round` | `bar`   | `round` draws an indeterminate progress as a spinner; reflected     |

`ProgressShape` is the type `shape` takes. A value is held between nothing and `max`, as the
platform holds its own, and a value that is no finite number counts as none. Setting `value` to
`null` from script makes the progress indeterminate again.

## `<ui-meter>`

```html
<ui-meter label="Storage, 75% used" value="0.75" low="0.6" high="0.85" optimum="0"></ui-meter>
```

A meter: a measurement within a known range. It renders the platform's `<meter>` and its label into
one shadow root, as the progress does, and draws its fill in the colour of the region its value
falls in. The class is exported as `UiMeter`.

| Attribute | Type   | Default    | Means                                                   |
| --------- | ------ | ---------- | ------------------------------------------------------- |
| `label`   | string | `''`       | the accessible name, and what the value means, in words |
| `value`   | number | `0`        | the measurement                                         |
| `min`     | number | `0`        | the range's low end                                     |
| `max`     | number | `1`        | the range's high end, raised to `min` where it is lower |
| `low`     | number | `min`      | where the low part of the range ends                    |
| `high`    | number | `max`      | where the high part starts, never below `low`           |
| `optimum` | number | the middle | the value that is best, which decides the regions       |

Each number is held within the range by the HTML standard's own clamps, and handed to the platform's
`<meter>`, which is what a screen reader hears. A number that is no finite number counts as none.

## Which one to reach for

**A progress for a task that moves toward done** — an upload, a check, an import. **A meter for a
measurement that stands within a range** — the storage used, a password's strength, how far a budget
has gone. A meter is not a progress: it has no state of not knowing, and a reader hears it as a
meter where a progress is a progress bar.

## Naming it

`label` names the element and draws its text above it, through a `<label for>` in the same shadow
root, as a field's label names its control. One with no label has no accessible name, which axe
refuses.

**Say the number in the label where it matters.** The track shows how far, and the label is what a
reader can quote back: _Uploading the statements, 40%_.

## No value: indeterminate, and the spinner

```html
<ui-progress label="Checking the archive"></ui-progress>
```

A progress with no `value` is indeterminate, as `<progress>` is: work goes on, and how much is left
is not known. A band of the accent crosses the track toward its inline end, right to left too, and
keeps crossing. A host's sheet selects it as `:state(indeterminate)`.

```html
<ui-progress label="Syncing your files" shape="round"></ui-progress>
```

`shape="round"` draws it as a spinner: a ring beside the label, an icon's size, its stroke an icon's,
so it stands in a line of text as a glyph does. **A spinner says nothing of how far**, so a progress
with a value is drawn as a bar, whatever its shape.

## Less motion

**The loop is the message**: a band that stopped would read as stuck. So for a reader who asked for
less motion it is not stopped but slowed — the band crosses three times slower, and the spinner
turns three times slower. It answers the collapse the [token sheet](tokens.md) writes, read off
`--ui-iteration-settle` falling to one, and the reader's setting itself, so an engine with no
container style query slows it too.

Its periods are no token, for the reason [the toast's dwell](toast.md) is none: the collapse takes
every duration to nothing, and a loop with no period left would stop or spin at once.

## The meter's regions

The fill is drawn in the outcome colour of the region its value falls in, which the HTML standard
reads off `low`, `high` and `optimum`:

| Where `optimum` lies           | `--ui-color-success` | `--ui-color-warning`        | `--ui-color-danger` |
| ------------------------------ | -------------------- | --------------------------- | ------------------- |
| under `low`                    | at `low` or under it | past `low`, up to `high`    | past `high`         |
| over `high`                    | at `high` or over it | from `low`, short of `high` | under `low`         |
| at `low`, at `high` or between | from `low` to `high` | outside them                | never               |

**The colour is not enough on its own.** Forced colours draw every region in one colour, and a
reader who cannot tell the outcomes apart sees one bar. Say in the label what the value means —
_Storage, 95% used — nearly full_ — as a toast says what happened in words.

## Forced colours

The track keeps its edge in the mode's text colour, and the fill and the spinner's arc are drawn in
`Highlight`, since every colour the component draws is forced away.

## Selecting on state

```css
ui-progress:state(indeterminate) {
  opacity: 0.8;
}
```

| Selector                | Reaches                                        |
| ----------------------- | ---------------------------------------------- |
| `:state(indeterminate)` | a progress with no value, `<ui-progress>` only |
| `[shape='round']`       | the attribute, which reflects                  |

## Styling

Every colour and every length is a [token](tokens.md); no part is exposed.

| What                                 | Token                                                           |
| ------------------------------------ | --------------------------------------------------------------- |
| the track                            | `--ui-color-surface-muted`, edged in `--ui-color-border`        |
| a progress's fill, the spinner's arc | `--ui-color-accent`                                             |
| a meter's fill                       | `--ui-color-success`, `--ui-color-warning`, `--ui-color-danger` |
| the track's height                   | `--ui-space`, three quarters of it                              |
| the track's corners                  | `--ui-radius`                                                   |
| the spinner's size and stroke        | `--ui-icon-size`, `--ui-icon-stroke`                            |
| the room between label and track     | `--ui-space`, half of it                                        |

**The track is edged** because the muted surface it is drawn in all but vanishes beside the page,
and its edge is what says where the whole ends, which the share is read against.

## Motion

Neither element takes an effect yet. The value's glide, the moment the two have of their own, is
RFC 0013's, and reaches them in a pull request of its own.
