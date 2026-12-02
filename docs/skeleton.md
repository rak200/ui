# UiSkeleton

[← Reference](README.md)

The shape of what is loading — lines of text, a block, a circle — on the muted surface, where the
content will stand once it has loaded.

```js
import '@rak200/ui';
```

## Contents

- [`<ui-skeleton>`](#ui-skeleton)
- [Say the region is busy](#say-the-region-is-busy)
- [The shapes](#the-shapes)
- [Hidden from the tree](#hidden-from-the-tree)
- [Forced colours](#forced-colours)
- [Styling](#styling)
- [Motion](#motion)

## `<ui-skeleton>`

```html
<ui-skeleton lines="3"></ui-skeleton>
```

A skeleton. It draws its shapes into its shadow root, and nothing else: no text, no role, no tab
stop. The class is exported as `UiSkeleton` for a host that needs the type; importing the package
registers the element, so nothing has to be called.

| Attribute | Type                          | Default | Means                                                  |
| --------- | ----------------------------- | ------- | ------------------------------------------------------ |
| `shape`   | `text` \| `block` \| `circle` | `text`  | what it stands for; any other value stands for text    |
| `lines`   | number                        | `1`     | how many lines of text, a whole number; one where less |

`SkeletonShape` is the type `shape` takes. `shape` is reflected; `lines` is not, as a number a
component draws from rarely is.

## Say the region is busy

```html
<section aria-busy="true" aria-label="Client">
  <ui-skeleton shape="circle"></ui-skeleton>
  <ui-skeleton lines="3"></ui-skeleton>
</section>
```

**The skeleton announces nothing**, so a reader hears of the loading from the region it stands in:
write `aria-busy="true"` on the region while its content loads, and take it away once the content
has arrived, when the skeleton goes. Only the page knows when that is, which is why the attribute is
the page's to write and not the component's. Name the region, as any region is named, so a reader
knows what is busy.

## The shapes

- **Lines of text, the default, hold the place the text will take.** Each line is a line of the text
  it stands for — the bar three quarters of the line's height, in the middle of it — so three lines
  take what three lines of the text will take, and the content does not move as it arrives. The last
  line of several is the short one, and starts where the text starts, right to left as well. A
  compact region, whose text is smaller, draws smaller lines.
- **A block is twelve spaces high** until the page gives it a height of its own, which it fills:
  `<ui-skeleton shape="block" style="block-size: 6rem">`.
- **A circle is five spaces wide**, and as high, until the page gives it a width:
  `<ui-skeleton shape="circle" style="inline-size: 4rem">`. It keeps that width in a row, where a
  flex item would shrink and stop being round.

**The page sizes a block and a circle as it sizes any box**, with its own `block-size` or
`inline-size` on the tag. No custom property carries the size: a `--ui-` name is a
[token](tokens.md) or a name of the motion's, and a size a page gives one element is neither.

## Hidden from the tree

The shapes are no content, so the element is hidden from the accessibility tree by its own
`ElementInternals`, which leaves every attribute of the tag the page's: measured, Chromium's tree
leaves it out as an element hidden by `aria-hidden`. The shapes carry no text either, so nothing of
the skeleton is announced in an engine that read the internals otherwise. What a screen reader says
of a busy region is measured by a person, on `tests/manual/skeleton.html`.

## Forced colours

That mode takes the muted surface to the page's canvas, where a shape would vanish, so each shape is
edged in `CanvasText` there, inside its box, so it holds the same place in either mode.

## Styling

Every colour is a [token](tokens.md); nothing here is hardcoded.

| Part           | Token                                                        |
| -------------- | ------------------------------------------------------------ |
| shape          | `--ui-color-surface-muted`, at `--ui-radius`                 |
| a circle       | round, whatever the radius                                   |
| block's height | `--ui-space` × 12, until the page sets one                   |
| circle's width | `--ui-space` × 5, until the page sets one                    |
| a line         | three quarters of the text's line, in the middle of the line |

**One part is exposed**, `::part(shape)`, which is each line, or the block, or the circle.

The shapes are faint beside the page on purpose, as a placeholder is: nothing is read off a shape,
and the region's `aria-busy` is what says the content is coming.

## Motion

Nothing moves yet. A shimmer is an effect, RFC 0013's, and reaches the skeleton in a pull request of
its own.
