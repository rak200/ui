# UiAccordion and UiAccordionItem

[← Reference](README.md)

Items that each open a panel under their header, in the APG's shape, drawn as a menu is drawn.

```js
import '@rak200/ui';
```

## Contents

- [`<ui-accordion>`](#ui-accordion)
- [`<ui-accordion-item>`](#ui-accordion-item)
- [Headings, and their level](#headings-and-their-level)
- [One open at most](#one-open-at-most)
- [The keys](#the-keys)
- [Found by the page's find](#found-by-the-pages-find)
- [Why it is not `<details>`](#why-it-is-not-details)
- [Events](#events)
- [Selecting on state](#selecting-on-state)
- [Styling](#styling)
- [Motion](#motion)

## `<ui-accordion>`

```html
<ui-accordion>
  <ui-accordion-item open>
    <span slot="heading">How do I send an invoice?</span>
    <p>Open it, check the client's address, and press Send.</p>
  </ui-accordion-item>
  <ui-accordion-item>
    <span slot="heading">Can I change one once it is sent?</span>
    <p>No: send a credit note, and then a new invoice.</p>
  </ui-accordion-item>
</ui-accordion>
```

The accordion holds the items you write and draws them as one, bounded on every side as a menu's
panel is, with a menu's separator between two items. The class is exported as `UiAccordion` for a
host that needs the type; importing the package registers both elements, so nothing has to be
called.

| Attribute   | Type    | Default | Means                                                           |
| ----------- | ------- | ------- | --------------------------------------------------------------- |
| `exclusive` | boolean | `false` | one item open at most, the rest closing as one opens; reflected |

## `<ui-accordion-item>`

Each item renders its header — a button alone in a heading — and its panel, both in its own shadow
root, so the header's `aria-controls` and the panel's `aria-labelledby` resolve. What you write is
the heading's text, in `slot="heading"`, and the content, which goes into the panel. The class is
exported as `UiAccordionItem`.

| Attribute | Type    | Default | Means                                       |
| --------- | ------- | ------- | ------------------------------------------- |
| `open`    | boolean | `false` | whether the panel is open; reflected        |
| `level`   | number  | `3`     | the level of the heading the header sits in |

**The header opens and closes its panel** on a press, by the pointer, <kbd>Enter</kbd> or
<kbd>Space</kbd>, as the platform's button it is. Its `aria-expanded` says which, and the panel is a
region named by the header.

## Headings, and their level

The header is a button alone in a heading, the APG's shape, so a reader moves from header to header
by heading. **Set `level` for where the accordion stands in your page**: under a page's title, a
settings page's sections take the second level.

```html
<ui-accordion-item level="2">
  <span slot="heading">Business</span>
  <p>The company's name, its tax number and its bank.</p>
</ui-accordion-item>
```

A level that is no whole number from one up is read as three.

## One open at most

```html
<ui-accordion exclusive>…</ui-accordion>
```

`exclusive` keeps one item open at most: as one opens, the accordion closes the one that was, and
closing the open one leaves none. **It applies as items open**, so items you write open together
stay open until one of them is pressed. An accordion inside one of its panels is left to its own.

## The keys

<kbd>Tab</kbd> reaches each header in turn, and <kbd>Enter</kbd> and <kbd>Space</kbd> open and close
it. On a header, the APG's optional keys move between the headers: <kbd>↓</kbd> and <kbd>↑</kbd>,
round from the last to the first and back, and <kbd>Home</kbd> and <kbd>End</kbd>, to the first and
the last. **Only on a header**: a field in a panel keeps its own arrows.

## Found by the page's find

A closed panel is hidden `until-found`, so the page's find searches what it holds, and the item opens
as the find lands there, scrolled to the match in Chromium and Firefox, and in Safari opened without
being scrolled to it.

## Why it is not `<details>`

The page's own `<details name>` would open and close with no script and find for nothing, but a
`<summary>` is the platform's disclosure, not the APG's header: ARIA in HTML allows it no role, and
what a reader hears of it depends on the browser and the reader — a disclosure triangle, a button or
a summary, the heading inside it exposed in some and not in others. And a `name` groups the
`<details>` of one tree, so panels each in a root of their own would be no group, which is why the
accordion keeps one open itself.

## Events

| Event       | Fired on              | When                                                 |
| ----------- | --------------------- | ---------------------------------------------------- |
| `ui-toggle` | the item, and bubbles | it opens or closes, by a press, the find or a script |

As `<details>` announces `toggle`, and not as the item is first drawn. Read `open` off the item that
announced it, `event.target`.

## Selecting on state

| Selector                  | Reaches                             |
| ------------------------- | ----------------------------------- |
| `ui-accordion-item[open]` | an open item, which `open` reflects |
| `ui-accordion[exclusive]` | an accordion that keeps one open    |

## Styling

Every colour and every length is a [token](tokens.md); no part is exposed.

| What                                  | Token                                          |
| ------------------------------------- | ---------------------------------------------- |
| the edge and the separators           | `--ui-color-border`                            |
| the surface                           | `--ui-color-surface-raised`                    |
| the text                              | `--ui-color-text`, `--ui-font`                 |
| a header under the pointer            | `--ui-color-hover`                             |
| an open header, and under the pointer | `--ui-color-accent`, `--ui-color-accent-hover` |
| an open header's text                 | `--ui-color-accent-contrast`                   |
| the focus ring                        | `--ui-color-focus`                             |
| the caret                             | `--ui-icon-size`, `--ui-icon-stroke`           |
| the room round headers and panels     | `--ui-space`, `--ui-radius`                    |

**An open header takes the accent and its label**, a pair every palette holds at 4.5:1, at rest and
under the pointer, so it stands apart from what it opened. Its focus ring goes outside, as a primary
button's does, since the ring is drawn in the accent's colour. In forced colours an open header is
drawn in `Highlight`.

## Motion

The header's colour and the caret's turn move on `--ui-duration-state`, which the reduced-motion
collapse takes to nothing, and the panel opens at once. What the accordion's moments of their own
draw — the panel coming and going, the caret's flip — is RFC 0013's, and reaches it in a pull request
of its own.
