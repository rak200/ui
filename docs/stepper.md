# UiStepper

[← Reference](README.md)

The steps of a task, in their order, the one the reader is on marked, and each step's state said in
words as well as drawn.

```js
import '@rak200/ui';
```

## Contents

- [`<ui-stepper>`](#ui-stepper)
- [The steps are yours](#the-steps-are-yours)
- [What a reader hears](#what-a-reader-hears)
- [In the page's language](#in-the-pages-language)
- [What is drawn](#what-is-drawn)
- [Forced colours](#forced-colours)
- [Styling](#styling)
- [Motion](#motion)

## `<ui-stepper>`

```html
<ui-stepper label="Checkout" current="3">
  <span>Cart</span>
  <span>Address</span>
  <span>Payment</span>
  <span>Review</span>
</ui-stepper>
```

A stepper. It lays the steps the host writes in an `<ol>` of its own, one step to an item. The class
is exported as `UiStepper` for a host that needs the type; importing the package registers the
element, so nothing has to be called.

| Attribute    | Type   | Default   | Means                                                 |
| ------------ | ------ | --------- | ----------------------------------------------------- |
| `current`    | number | `1`       | the step the reader is on, counted from one           |
| `label`      | string | `Steps`   | what the steps are of, which names the list           |
| `done-label` | string | `done`    | the word a step done is heard with, after its name    |
| `next-label` | string | `to come` | the word a step to come is heard with, after its name |

Every attribute is reflected. A `current` past the last step makes every step done, and one before
the first, or no number, makes every step one to come.

## The steps are yours

**Each element the host writes is a step**, slotted into a list item of the component's, so its
text, its markup and any link in it stay the host's. The stepper watches its children, and draws
again as a step is added or taken away. A step written as a link, to go back to one done, is the
host's link, and takes the focus as any link does.

## What a reader hears

A list named by `label`, of so many items, and each step by its name. **The step the reader is on
takes `aria-current="step"`**, written onto the host's element, which a reader hears as the current
step. **Every other step says its state after its name** — _Cart, done_; _Review, to come_ — in
words hidden from the eye, which sees the state drawn. The marks and the lines between them are
hidden from the tree.

## In the page's language

The words a reader hears are attributes with an English default, so a page in another language
writes its own, as it does a toast's `dismiss-label`:

```html
<ui-stepper label="Cadastro" current="2" done-label="concluído" next-label="a seguir">
  <span>Conta</span>
  <span>Empresa</span>
  <span>Banco</span>
</ui-stepper>
```

Right to left, the steps and the lines between them run the other way.

## What is drawn

Each step is a mark and its name, joined to the step before it by a line:

| State            | Mark                                                 | Name              |
| ---------------- | ---------------------------------------------------- | ----------------- |
| done             | the accent, a tick in the accent's label             | the text          |
| the current step | ringed in the accent, its number in the text         | the text, heavier |
| to come          | ringed in the boundary, its number in the muted text | the muted text    |

A line is the accent where it joins two steps done, and the boundary otherwise. The marks wrap with
their names, never apart from them, on a line too narrow for every step.

## Forced colours

That mode takes the accent away, which would draw a step done and the current one as steps to come,
so a done step's mark is drawn in `Highlight` with its tick in `HighlightText`, the current step is
ringed in `Highlight`, and so is the line after a step done.

## Styling

Every colour is a [token](tokens.md); nothing here is hardcoded.

| Part            | Token                                                           |
| --------------- | --------------------------------------------------------------- |
| a step done     | `--ui-color-accent`, its tick `--ui-color-accent-contrast`      |
| the current one | ringed in `--ui-color-accent`                                   |
| a step to come  | ringed in `--ui-color-border`, named in `--ui-color-text-muted` |
| a line          | `--ui-color-border`, and `--ui-color-accent` after a step done  |
| a mark          | `--ui-space` × 3.5 wide, its number at `--ui-text-supporting`   |
| the tick        | `--ui-icon-size` and `--ui-icon-stroke`                         |
| the names       | `--ui-color-text`, in `--ui-font`                               |

**The pairs are held by the floors**: a done step's tick is the accent's label on the accent, which
`tests/tokens.test.ts` holds at 4.5:1 with a checked control's mark; the rings are the accent and
the boundary, held at 3:1 beside the page; and the names are the text and the muted text.

**Three parts are exposed**: `::part(list)`, the `<ol>`; `::part(step)`, each item; and
`::part(mark)`, each mark. The steps themselves are your elements, which your own sheet styles.

## Motion

Nothing moves yet. A step's check is RFC 0013's, and reaches the stepper in a pull request of its
own.
