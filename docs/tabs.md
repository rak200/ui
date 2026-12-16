# UiTabs

[← Reference](README.md)

Tabs over panels, in the APG's shape, over the tabs and panels you write.

```js
import '@rak200/ui';
```

## Contents

- [`<ui-tabs>`](#ui-tabs)
- [Tabs and panels, matched in order](#tabs-and-panels-matched-in-order)
- [What it writes onto them](#what-it-writes-onto-them)
- [The keys](#the-keys)
- [Found by the page's find](#found-by-the-pages-find)
- [Events](#events)
- [Selecting on state](#selecting-on-state)
- [Styling](#styling)
- [Motion](#motion)

## `<ui-tabs>`

```html
<ui-tabs label="Account">
  <button type="button" slot="tab">Profile</button>
  <button type="button" slot="tab">Billing</button>
  <div slot="panel"><p>Your name, your photo and the language the app speaks.</p></div>
  <div slot="panel"><p>The card you pay with, and every invoice the app has sent you.</p></div>
</ui-tabs>
```

The tabs are the buttons you write in `slot="tab"`, and the panels the elements you write in
`slot="panel"`. The component draws the tab list round the tabs, a mark under the selected one and a
frame round the panels. The class is exported as `UiTabs` for a host that needs the type; importing
the package registers the element, so nothing has to be called.

| Attribute  | Type   | Default | Means                                                          |
| ---------- | ------ | ------- | -------------------------------------------------------------- |
| `label`    | string | `''`    | what the set of tabs is, which names the tab list; reflected   |
| `selected` | number | `0`     | the place of the selected tab, counted from nothing; reflected |

**Name the tab list with `label`.** It is a copied string rather than a reference, because the list
is drawn in the component's shadow root, where an `aria-labelledby` written in your page would point
at nothing. A `selected` past either end selects the tab nearest it, and one that is no whole number
is read down to one, so the list always keeps a stop.

## Tabs and panels, matched in order

The first tab shows the first panel, the second tab the second, and so on. A tab with no panel shows
an empty frame and points at none; a panel with no tab is not drawn, and neither is a child in no
slot. Tabs and panels you add, take away or move to another slot later are read again as they
change.

**Write each tab as a `<button type="button">`.** The component writes `role="tab"` onto it, which a
button may take, and a press on it selects it; the type keeps it from submitting a form it stands in.

## What it writes onto them

The tabs and panels are yours, so both ends of every reference between them stand in your page's
tree. The component writes them onto your elements, as the menu writes onto its items:

| On      | What it writes                                                                                          |
| ------- | ------------------------------------------------------------------------------------------------------- |
| a tab   | `role="tab"`, `aria-selected`, `aria-controls` naming its panel, `tabindex`, and an `id` if it had none |
| a panel | `role="tabpanel"`, `aria-labelledby` naming its tab, `tabindex="0"`, and an `id` if it had none         |

An `id` you gave is kept. The rest is written again as the selection moves, so write none of it
yourself.

## The keys

<kbd>Tab</kbd> reaches the selected tab, and then its panel, which takes a stop of its own so that a
reader reaches it whatever it holds. On a tab, <kbd>←</kbd> and <kbd>→</kbd> move to the tab before
and after and select it as they go, the APG's automatic activation, round from the last to the first
and back, and turned where the text runs right to left. <kbd>Home</kbd> and <kbd>End</kbd> go to the
first tab and the last. A press selects the tab pressed.

## Found by the page's find

Each panel is shown in a room of the frame's, and every room but the selected tab's is hidden
`until-found`. The page's find searches every panel, and the tab whose panel it lands in is
selected, scrolled to the match in Chromium and Firefox, and in Safari selected without being
scrolled to it.

**The room is hidden, not your panel.** An element hidden `until-found` hides only what it holds, so
a panel hidden itself would keep its padding, its border and its height in the frame, and its stop in
the tab order. In a room, a hidden panel keeps none of them, and a stylesheet of yours that hides
`[hidden]` does not reach it.

## Events

| Event    | Fired on              | When                                                                   |
| -------- | --------------------- | ---------------------------------------------------------------------- |
| `change` | the tabs, and bubbles | the reader selects another tab, by a press, by the keys or by the find |

A selection the page writes, by setting `selected`, says nothing, as a toggle button's does. Read
`selected` off the set that announced it, `event.target`, since a set of tabs in one of your panels
announces through the set round it too.

## Selecting on state

| Selector                             | Reaches                                                    |
| ------------------------------------ | ---------------------------------------------------------- |
| `[slot="tab"][aria-selected="true"]` | the selected tab                                           |
| `ui-tabs[selected="1"]`              | a set whose second tab is selected, as `selected` reflects |

## Styling

Every colour and every length is a [token](tokens.md); no part is exposed.

| What                                          | Token                                      |
| --------------------------------------------- | ------------------------------------------ |
| the text                                      | `--ui-color-text`, `--ui-font`             |
| a tab                                         | `--ui-color-text-muted`                    |
| a tab under the pointer                       | `--ui-color-hover`, `--ui-color-text`      |
| the selected tab's mark, and the frame's edge | `--ui-color-accent`                        |
| the selected tab's label, and its ring        | `--ui-color-accent-contrast`               |
| the focus ring                                | `--ui-color-focus`                         |
| the room round tabs and panels                | `--ui-space`, `--ui-radius`                |
| the light under the pointer                   | `--ui-duration-state`, `--ui-easing-state` |

**The selected tab takes the accent and runs into the frame.** A mark of the component's lies under
it in the accent, its foot flaring into the frame round the panels, whose edge is the accent too.
The tab's label is the accent's label, a pair every palette holds at 4.5:1, and its focus ring is
drawn inside the tab in that label, since the focus colour would vanish into the mark. In forced
colours the mark, its foot and the frame are drawn in `Highlight`, and the selected tab's label and
ring in `HighlightText`.

**The component's rules on your tabs and panels are `::slotted()` rules**, which a rule of your own
outweighs. A background you give the selected tab covers the mark under it. The foot is drawn over
the tabs instead, so a background on the tab beside the selected one, yours or the light under the
pointer, leaves it whole.

## Motion

A tab's light under the pointer moves on `--ui-duration-state`, which the reduced-motion collapse
takes to nothing, and the mark moves to the tab selected at once. The mark gliding there is RFC
0013's `select` moment, and reaches the tabs in a pull request of its own.
