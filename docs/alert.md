# UiAlert and UiBadge

[← Reference](README.md)

A message that stays in the page's flow, in the toast's variants, and a word in an outcome colour.

```js
import '@rak200/ui';
```

## Contents

- [`<ui-alert>`](#ui-alert)
- [`<ui-badge>`](#ui-badge)
- [An alert announces nothing](#an-alert-announces-nothing)
- [Say it in words](#say-it-in-words)
- [Selecting on state](#selecting-on-state)
- [Styling](#styling)

## `<ui-alert>`

```html
<ui-alert variant="warning">
  <strong slot="heading">Two invoices are due this week</strong>
  Acme and Globex have not paid yet.
  <ui-button slot="actions" variant="secondary">Remind them</ui-button>
</ui-alert>
```

An alert is a message that stays where it is put, in the page's flow: above a form whose import
failed, at the head of a settings page whose plan is about to end. It is drawn in the toast's
variants — the edge, the icon, the message — with room for a heading and for actions. The class is
exported as `UiAlert`; importing the package registers it, so nothing has to be called.

| Attribute | Type                                         | Default | Means                                 |
| --------- | -------------------------------------------- | ------- | ------------------------------------- |
| `variant` | `info` \| `success` \| `warning` \| `danger` | `info`  | the outcome it is drawn in; reflected |

| Slot      | Holds                                                                       |
| --------- | --------------------------------------------------------------------------- |
| `heading` | a heading above the message, on a line of its own, its weight its element's |
| (default) | the message                                                                 |
| `actions` | buttons of yours, after the message, at their own width                     |

The variant's type is `ToastVariant`, the toast's four, since an alert is a toast's variants in the
page's flow. **An alert with no actions draws no room for them.**

## `<ui-badge>`

```html
<p>Invoice 4207 <ui-badge variant="danger">Overdue</ui-badge></p>
```

A badge is a word in an outcome colour, edged in it, on the surface: a status beside what it
describes. With no variant it is drawn in the muted text, for a status that is no outcome, such as
_Draft_. The class is exported as `UiBadge`.

| Attribute | Type                                         | Default | Means                                       |
| --------- | -------------------------------------------- | ------- | ------------------------------------------- |
| `variant` | `info` \| `success` \| `warning` \| `danger` | none    | the outcome its word is drawn in; reflected |

**A badge is not filled.** A fill in each outcome would need a label of its own on each fill, which
no palette has, for what the word in its colour already says.

## An alert announces nothing

**Neither element claims a role**, as `<ui-card>` claims none, and an alert is read where it stands,
as the page's text is. An alert present as the page loads is not announced by a screen reader, and
one added later is, by most, as an interruption — which hinders readers with visual and cognitive
disabilities when it comes often. **A message that must be heard as it arrives goes in a
[toast](toast.md)**, whose toaster holds the page's two live regions, written before any message,
which is what a role on an inserted element cannot give. An alert is for what stays.

## Say it in words

**The colour and the icon repeat the message; they do not carry it.** A reader who cannot tell the
outcomes apart, and forced colours, which draw every edge alike, lose the colour; a screen reader
never hears the icon, which is hidden from the tree. So the message says what happened — _The last
import failed, and nothing was saved_ — and a badge's word is the status itself.

## Selecting on state

| Selector                     | Reaches                               |
| ---------------------------- | ------------------------------------- |
| `ui-alert[variant='danger']` | an alert in a variant, which reflects |
| `ui-badge:not([variant])`    | a badge in the muted text             |

## Styling

Every colour and every length is a [token](tokens.md); no part is exposed but the alert's
`message`.

| What                                     | Token                                                                              |
| ---------------------------------------- | ---------------------------------------------------------------------------------- |
| an alert's edge, and its icon opaque     | `--ui-color-toast-edge`, the variant's colour until something sets it              |
| the outcomes                             | `--ui-color-info`, `--ui-color-success`, `--ui-color-warning`, `--ui-color-danger` |
| an alert's surface and its message       | `--ui-color-surface-raised`, `--ui-color-text`                                     |
| a badge's surface, and one in no outcome | `--ui-color-surface`, `--ui-color-text-muted`                                      |
| the icon                                 | `--ui-icon-size`, `--ui-icon-stroke`                                               |
| the room, the corners and the type       | `--ui-space`, `--ui-radius`, `--ui-font`, `--ui-text-supporting`                   |

**The alert's edge is the toast's token**, so it follows the toast wherever a theme or a setting
moves it: a reader who asks for more contrast gets every variant edged in the text, and Glass
softens the edge, the icon kept opaque. An alert lies in the page rather than over it, so it is
lifted by no shadow, where a toast is. Every pair it draws is one the floors in
`tests/tokens.test.ts` already hold: each outcome at 4.5:1 as text on the surface, and at 3:1 as an
icon on the raised surface.
