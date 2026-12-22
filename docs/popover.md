# UiPopover

[← Reference](README.md)

A button that shows your content in a panel beside it: a disclosure, or a dialog that is not modal.

```js
import '@rak200/ui';
```

## Contents

- [`<ui-popover>`](#ui-popover)
- [A disclosure or a dialog](#a-disclosure-or-a-dialog)
- [The keys, and where the focus goes](#the-keys-and-where-the-focus-goes)
- [Where the panel lands](#where-the-panel-lands)
- [Selecting on state](#selecting-on-state)
- [Styling](#styling)
- [Motion](#motion)

## `<ui-popover>`

```html
<ui-popover>
  <span slot="trigger">What is a credit note?</span>
  <p>An invoice that cancels another, in part or in whole.</p>
</ui-popover>
```

The trigger and the panel are the component's, drawn in one shadow root, so the trigger's
`aria-expanded` and `aria-controls` point at the panel with nothing for you to wire. What you write
is the trigger's label, in `slot="trigger"`, and the panel's content, which is everything else. The
class is exported as `UiPopover`, and `PopoverKind` as the type of `kind`, for a host that needs
them; importing the package registers the element, so nothing has to be called.

| Attribute | Type          | Default      | Means                                                               |
| --------- | ------------- | ------------ | ------------------------------------------------------------------- |
| `open`    | `boolean`     | `false`      | whether the panel is showing; reflected, settable                   |
| `kind`    | `PopoverKind` | `disclosure` | what it is to a reader: `disclosure` or `dialog`; reflected         |
| `label`   | `string`      | `''`         | what a dialog is, which names it in place of the trigger; reflected |

| Slot      | Holds                                               |
| --------- | --------------------------------------------------- |
| `trigger` | the button's label — inline content, not a control  |
| (default) | the panel's content, any content, controls among it |

The panel is the platform's `popover="auto"`: it lies over everything, a click outside closes it
and so does <kbd>Escape</kbd>, and opening another popover or menu closes it.

## A disclosure or a dialog

**`kind` says what the popover is to a reader, and the content decides it.** A disclosure, the
default, is a button that shows more: the trigger is announced as expanded or collapsed, and the
focus stays on it as the panel opens. Reach for it when the panel explains or adds to what is beside
it.

```html
<ui-popover kind="dialog">
  <span slot="trigger">Share</span>
  <ui-input label="Email" name="email" type="email"></ui-input>
  <ui-button>Send</ui-button>
</ui-popover>
```

A dialog that is not modal is a place the reader goes to do something: the trigger says it opens a
dialog, and the focus moves into the panel as it opens. **The dialog is named by the trigger's
text**, `Share` here, unless `label` names it otherwise:

```html
<ui-popover kind="dialog" label="Share the report">
  <span slot="trigger">Share</span>
  <ui-input label="Email" name="email" type="email"></ui-input>
</ui-popover>
```

## The keys, and where the focus goes

| As it                        | A disclosure                                       | A dialog                                                                              |
| ---------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------- |
| opens                        | the focus stays on the trigger                     | the focus goes to the first control in the panel, or to the panel where it holds none |
| is open                      | <kbd>Tab</kbd> goes into the panel, and on past it | <kbd>Tab</kbd> moves through the panel, and on past it                                |
| closes with the reader in it | the focus goes back to the trigger                 | the focus goes back to the trigger                                                    |
| closes on a click outside    | the focus stays where the click put it             | the focus stays where the click put it                                                |

<kbd>Enter</kbd> and <kbd>Space</kbd> on the trigger open and close the panel, as a press does.
**The focus comes back to the trigger wherever the reader was inside the panel as it closed**: on
<kbd>Escape</kbd>, and as your page closes it by setting `open`. The platform alone would leave it on
the page's body, since the trigger is in a shadow root and your content is not. A menu in the panel
that <kbd>Escape</kbd> closes leaves the panel open, as the platform does.

## Where the panel lands

Below the trigger from its leading edge, half a space away; above it where there is no room below;
and from the trigger's other edge where the panel would run off the screen, right to left as well.
The panel is as wide as what it holds, up to a ceiling of 44 spaces and never wider than the screen
leaves it.

**A `<ui-tooltip>` round the popover describes its trigger**: the trigger takes the tooltip's
sentence, as every control in this package does. [tooltip.md](tooltip.md) says how it crosses.

## Selecting on state

| Selector                    | Reaches                          |
| --------------------------- | -------------------------------- |
| `ui-popover[open]`          | a popover whose panel is showing |
| `ui-popover[kind="dialog"]` | a popover that is a dialog       |
| `ui-popover::part(trigger)` | the trigger                      |
| `ui-popover::part(panel)`   | the panel                        |

## Styling

Every colour and every length is a [token](tokens.md).

| What                                  | Token                                                                                |
| ------------------------------------- | ------------------------------------------------------------------------------------ |
| the trigger                           | `--ui-color-surface-control`, `--ui-color-text`, `--ui-font`                         |
| the trigger's edge and lift           | `--ui-color-border-button`, `--ui-elevation-button`, `--ui-elevation-control`        |
| the trigger under the pointer         | `--ui-color-hover`, `--ui-color-border-button-hover`, `--ui-elevation-control-hover` |
| the trigger pressed                   | `--ui-color-pressed`                                                                 |
| the panel                             | `--ui-color-surface-raised`, `--ui-color-border-overlay`, `--ui-elevation-raised`    |
| the panel's blur, under a glass theme | `--ui-backdrop-raised`                                                               |
| the focus ring                        | `--ui-color-focus`                                                                   |
| the room round both                   | `--ui-space`, `--ui-radius`                                                          |
| the light under the pointer           | `--ui-duration-state`, `--ui-easing-state`                                           |

**The trigger is drawn as a secondary `<ui-button>`**, and measured against one, so the two stay
alike. **The panel is a raised surface**, as a menu's is, and where a theme raises its surfaces as
glass its fill lets the page through and its backdrop blurs it, so what the panel holds is not read
over the page's own text.

## Motion

The trigger's light under the pointer moves on `--ui-duration-state`, which the reduced-motion
collapse takes to nothing, and the panel comes and goes at once. The trigger answering the button's
effects, and the panel's entrance and exit, are RFC 0013's, and reach the popover in a pull request
of their own.

**Nothing the open panel covers follows the pointer**, as under [a menu's](menu.md#motion): the
lights a theme draws where the pointer is go out under it and light again once it has closed. What
the panel holds, a `<ui-button>` among it, is lit as it is anywhere.
