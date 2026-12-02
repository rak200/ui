# UiFile

[← Reference](README.md)

Files chosen with the platform's own file input, or dropped on its box, listed by name and each
taken out by a button of its own, drawn from the token layer.

```js
import '@rak200/ui';
```

## Contents

- [`<ui-file>`](#ui-file)
- [Naming it](#naming-it)
- [Choosing and dropping](#choosing-and-dropping)
- [Taking a file out](#taking-a-file-out)
- [In a form](#in-a-form)
- [In error](#in-error)
- [Supplementary text](#supplementary-text)
- [Events](#events)
- [Interaction states](#interaction-states)
- [Forced colours](#forced-colours)
- [Styling](#styling)
- [Motion](#motion)

## `<ui-file>`

```html
<ui-file label="Receipts" name="receipts" accept="image/*,.pdf" multiple></ui-file>
```

A file field. It renders the platform's `<input type="file">`, its label, a line saying files can be
dropped, the files it holds and — where there are any — its help and its message into one shadow
root, and it is the thing the form talks to. The class is exported as `UiFile` for a host that needs
the type; importing the package registers the element, so nothing has to be called.

| Attribute      | Type    | Default                     | Means                                                      |
| -------------- | ------- | --------------------------- | ---------------------------------------------------------- |
| `label`        | string  | `''`                        | the accessible name, and the text above the box            |
| `name`         | string  | `''`                        | what each file is submitted under                          |
| `accept`       | string  | `''`                        | the kinds of file the picker offers, as on an input        |
| `multiple`     | boolean | `false`                     | holds several files, which files chosen again join         |
| `required`     | boolean | `false`                     | invalidates the form while the field holds no file         |
| `help`         | string  | `''`                        | an instruction under the box, announced with the input     |
| `error`        | string  | `''`                        | a message under the box, which edges it and invalidates it |
| `remove-label` | string  | `'Remove'`                  | what a file's button does, said before the file's name     |
| `drop-text`    | string  | `'Or drop the files here.'` | the line about dropping; empty draws none                  |
| `disabled`     | boolean | `false`                     | refuses interaction, files dropped included                |

Every attribute is reflected. `element.files` is the `FileList` the field holds, and `element.form`,
`element.validity` and `element.validationMessage` answer for it as they would for a native control.

**`remove-label` and `drop-text` are words a reader hears or sees that the page did not write**, so
each is an attribute with an English default, as `dismiss-label` is on a toast: a page in another
language writes its own.

## Naming it

`label` names the input, through a `<label for>` in the same shadow root, and names the list of the
files it holds, by an id in the same root. One with no label has no accessible name, which axe
refuses. Say in `help` what the field takes, where it matters — _Pictures or PDFs, up to 10 MB
each_.

## Choosing and dropping

The button is the platform's own, so Enter and the space bar open the system's picker, and a press
anywhere on the input opens it too, as on the platform's. **The box takes files dropped by a
pointer**, and is edged in the accent while files are dragged over it; the button stays the way in
for the keys and for a screen reader, which no drop needs.

- **Where the field takes several, files chosen or dropped again join the list** rather than take
  its place, since a list a reader takes files out of has to be one they can add to. A file already
  in it is not added twice: two files are one where their name, their size and when each was last
  modified agree.
- **Where it takes one, the last chosen or dropped is the one it holds.**
- **`accept` is the picker's.** A file dropped is taken whatever its kind, as Chromium's own file
  input takes one, measured. Check the kind where the files arrive, as a server checks them anyway.
- **A field that cannot be used takes no drop**, and says nothing of dropping.

## Taking a file out

Each file is listed by name with a button named `remove-label` and the file's name — _Remove
receipt.pdf_. Pressing it takes the file out of the list, the input and the form, and **the focus
goes on to the next file's button**, or the one before where it was the last, or the input where
none is left, so it is not lost with the button it was on.

## In a form

```html
<form>
  <ui-file label="Receipts" name="receipts" multiple></ui-file>
  <ui-button type="submit">Send</ui-button>
  <ui-button type="reset" variant="secondary">Reset</ui-button>
</form>
```

- `name` is what each file is called in the form's data. **A field that holds no file sends an empty
  one**, with no name, no body and the type of unknown bytes, as the platform's own file input sends
  in the three engines, measured. A field with no name sends nothing, and neither does a disabled
  one.
- **A reset empties the field**, as it empties the platform's own.
- A `<fieldset disabled>` above the element disables it, and enabling the fieldset enables it again.
  It leaves the `disabled` attribute as you wrote it, as it does on an `<input>`.
- **The browser restores the files in Firefox alone.** The element saves them for a
  back-navigation through `keptFiles()`, in the internal `src/state.ts`, and Firefox hands them back
  to `restoredFiles()`, which takes back only a state the element saved itself (#380). Chromium
  restores no state of an element of this kind that is not text, and WebKit hands it back without
  its files, measured (#529), so there the field comes back empty, where the platform's own file
  input comes back with its files.
- **<kbd>Enter</kbd> opens the picker**, as on the platform's own file input, and submits nothing.

Constraint validation is the platform's: the element writes the files it holds back onto its input,
so `required` makes the form invalid while it holds none, with the browser's own message, and
`form.reportValidity()` focuses the input — focus is delegated, so it lands there.

## In error

```html
<ui-file
  label="Proof of address"
  name="proof"
  required
  error="A proof of address dated in the last three months is needed."
>
</ui-file>
```

`error` renders the message under the box, marks the input `aria-invalid`, points `aria-describedby`
at the message, edges the box in `--ui-color-danger`, and hands the same string to `setValidity`, so
the form cannot be submitted past a message the reader can see. Clear it by setting `error` to the
empty string. A message of the host's wins over the one `required` writes.

## Supplementary text

Wrap it in a [`<ui-tooltip>`](tooltip.md) and write the sentence once, in the tip:

```html
<ui-tooltip>
  <ui-file label="Receipts" name="receipts" multiple></ui-file>
  <span slot="tip">Seen only by our accounts team.</span>
</ui-tooltip>
```

The tooltip cannot point at the input in this element's shadow root, so it hands the text over and
the element renders it into its own root, where the input can be described by it. It is announced
after the message and the help, in that order.

## Events

| Event    | When                                                                       |
| -------- | -------------------------------------------------------------------------- |
| `input`  | as files are chosen, dropped or taken out, composed, as the input's is     |
| `change` | after each `input`, once, and not composed, as the platform's own `change` |

The input announces files chosen itself, and the element hands its `change` on where it stopped at
the shadow boundary: Chromium and WebKit fire it not composed, as HTML has it, and Firefox composed,
measured, so a `change` is never said twice. A drop and a file taken out are announced by the
element, since the input says nothing of either. A listener reads the files already taken, on
`element.files`. A reset announces nothing, as on the platform.

## Interaction states

The box is a field's, edged in the boundary colour round everything the field holds but its label.
**The button is a secondary [`<ui-button>`](button.md)'s box**, written onto the platform's own and
measured against one, and it answers the pointer wherever it is on the input, since a press on the
platform's line beside the button opens the picker too, in the three engines, measured. **The focus
ring is drawn round the button**, which is what the keys press, as `:focus-visible`, and never
removed. A file's button is the toast's dismiss button: the glyph in the muted text, a hover and a
ring, and no smaller than 24 by 24, WCAG 2.2's _2.5.8_, since the list stacks them.

Files dragged over the box edge it in the accent on the pointer's fill, and what it says there takes
the text, since the muted text fell to 3.28:1 on that fill. **One that cannot be used is faded by
half by its colours rather than its opacity**, as a button marked `aria-disabled` is, so the names
it lists keep the floor their text keeps; its input fades itself, and it lights no glow.

## Forced colours

That mode replaces every author colour, which would draw files dragged over the box as at rest, so
the edge takes `Highlight` then; and a field that cannot be used is edged in `GrayText`, where its
faded edge would be forced back to the one at rest.

## Styling

Every colour is a [token](tokens.md); nothing here is hardcoded.

| Part                 | Token                                                                                                                      |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| box                  | `--ui-color-surface-control`, edged in `--ui-color-border`, at `--ui-radius`                                               |
| box in error         | edged in `--ui-color-danger`                                                                                               |
| box with files over  | `--ui-color-hover`, edged in `--ui-color-accent`                                                                           |
| glow                 | `--ui-elevation-control`, lit in the accent, or the danger in error                                                        |
| button               | a secondary button's: `--ui-color-surface-control`, `--ui-color-text`, `--ui-color-border-button`, `--ui-elevation-button` |
| button under pointer | `--ui-color-hover`, edged in `--ui-color-border-button-hover`                                                              |
| button pressed       | `--ui-color-pressed`                                                                                                       |
| the input's own line | `--ui-color-text-muted`                                                                                                    |
| line about dropping  | `--ui-color-text-muted`, at `--ui-text-supporting`                                                                         |
| files                | `--ui-color-text`, at `--ui-text-supporting`                                                                               |
| a file's button      | `--ui-color-text-muted`, `--ui-color-hover` under the pointer, `--ui-icon-size`                                            |
| label                | `--ui-color-text`, and `--ui-color-text-muted` when disabled                                                               |
| help                 | `--ui-color-text`, at `--ui-text-supporting`                                                                               |
| in error             | `--ui-color-danger`, at `--ui-text-supporting`                                                                             |
| focus ring           | `--ui-color-focus`                                                                                                         |
| space                | `--ui-space`                                                                                                               |

**Ten parts are exposed:**

| `::part()` | Is                                         |
| ---------- | ------------------------------------------ |
| `stack`    | the column holding everything              |
| `label`    | the `<label>`                              |
| `box`      | the field's box, which takes files dropped |
| `control`  | the `<input type="file">` itself           |
| `drop`     | the line about dropping, when there is one |
| `files`    | the list of files, when it holds any       |
| `file`     | one file's line                            |
| `remove`   | one file's button                          |
| `help`     | the instruction, when there is one         |
| `error`    | the message, when there is one             |

The platform's button is `::file-selector-button`, which a part does not reach through the input, so
it is retuned through the tokens above.

## Motion

The field takes no effect yet; its colours move on `--ui-duration-state`, which the reduced-motion
collapse takes to nothing. A file's line arriving is RFC 0013's, and reaches the field in a pull
request of its own.
