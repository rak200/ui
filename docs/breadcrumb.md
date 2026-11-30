# UiBreadcrumb

[← Reference](README.md)

The trail of pages to the one the reader is on, as links you write, with separators no reader hears.

```js
import '@rak200/ui';
```

## Contents

- [`<ui-breadcrumb>`](#ui-breadcrumb)
- [The links](#the-links)
- [The separators](#the-separators)
- [Selecting on state](#selecting-on-state)
- [Styling](#styling)
- [Motion](#motion)

## `<ui-breadcrumb>`

```html
<ui-breadcrumb>
  <a href="#home">Home</a>
  <a href="#clients">Clients</a>
  <a href="#acme">Acme</a>
  <a href="#invoice-4207">Invoice 4207</a>
</ui-breadcrumb>
```

The links are the ones you write, in order, the last the page the reader is on. The component draws
a navigation round a list, with an item for each link, and a separator between two links. The class
is exported as `UiBreadcrumb` for a host that needs the type; importing the package registers the
element, so nothing has to be called.

| Attribute | Type   | Default      | Means                                             |
| --------- | ------ | ------------ | ------------------------------------------------- |
| `label`   | string | `Breadcrumb` | what the navigation is, which names it; reflected |

**`label` is a user-facing string, and so it is an attribute**, as a toast's `dismiss-label` is: a
page that is not in English writes its own rather than forking the component.

```html
<ui-breadcrumb label="Caminho">
  <a href="#inicio">Início</a>
  <a href="#configuracoes">Configurações</a>
</ui-breadcrumb>
```

## The links

A reader hears the navigation by its name, a list of so many items, and each link, the last one as
the current page: **the component writes `aria-current="page"` onto your last link**, and takes it
off every other, so a link you add or take away later moves it. Write none yourself. If the page
should not link to itself, write the last as an `<a>` with no `href`.

Only links are drawn: a child of the breadcrumb that is not an `<a>` is not. Links you add or take
away later are read again as they change.

## The separators

Between two links the component draws a slash, **with an empty alternative text**, so a reader is
handed the links and nothing between them. Each separator stands beside the link after it, so a trail
longer than its line wraps between links, and never between a separator and its link. Right to left,
the links and their separators run the other way, and the slash is drawn as it is.

## Selecting on state

| Selector                       | Reaches                           |
| ------------------------------ | --------------------------------- |
| `ui-breadcrumb [aria-current]` | the link to the current page      |
| `ui-breadcrumb[label]`         | a breadcrumb, as `label` reflects |

## Styling

Every colour and every length is a [token](tokens.md); no part is exposed.

| What                                 | Token                          |
| ------------------------------------ | ------------------------------ |
| the text, and the links              | `--ui-color-text`, `--ui-font` |
| the current page, and the separators | `--ui-color-text-muted`        |
| the room round a separator           | `--ui-space`                   |
| the focus ring                       | `--ui-color-focus`             |

The links keep their underline, and the current page is drawn without it, so the two differ by more
than their colour, in forced colours too. **Each link is a target no shorter than 24px**, its text
centred in it, as a menu's item is: a trail that wraps lays its lines one against the next, where
WCAG 2.2's 2.5.8 saves no target by its spacing.

**The component's rules on your links are `::slotted()` rules**, which a rule of your own outweighs.

## Motion

None of its own: a link moves as your page moves it. What the links do as the reader points at them
is RFC 0013's, and reaches the breadcrumb in a pull request of its own.
