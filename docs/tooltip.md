# UiTooltip

[← Reference](README.md)

Supplementary text on hover and on keyboard focus.

```js
import '@rak200/ui';
```

## Contents

- [`<ui-tooltip>`](#ui-tooltip)
- [Slots](#slots)
- [The trigger has to be focusable, and in your tree](#the-trigger-has-to-be-focusable-and-in-your-tree)
- [What it shows and what dismisses it](#what-it-shows-and-what-dismisses-it)
- [Touch](#touch)
- [Where it lands, and who put it there](#where-it-lands-and-who-put-it-there)
- [The arrow](#the-arrow)
- [On a control you wrote](#on-a-control-you-wrote)
- [Inside a button or a link](#inside-a-button-or-a-link)
- [Motion](#motion)
- [Styling](#styling)

## `<ui-tooltip>`

```html
<ui-tooltip>
  <button type="button">Save</button>
  <span slot="tip">Saves without closing the dialog.</span>
</ui-tooltip>
```

A wrapper around a trigger you wrote and a tip you wrote. It lays nothing out — `display: contents`,
so wrapping a control does not move it — and it owns four things: the popover, the description, when
the tip appears, and where it lands.

The class is exported as `UiTooltip` for a host that needs the type; importing the package registers
the element, so nothing has to be called.

| Attribute | Type          | Default         | Means                                   |
| --------- | ------------- | --------------- | --------------------------------------- |
| `side`    | `TooltipSide` | `'block-start'` | the side of its trigger the tip goes on |

## Slots

| Slot      | Holds                                                              |
| --------- | ------------------------------------------------------------------ |
| _default_ | the trigger: the one child carrying no `slot` attribute            |
| `tip`     | the text — the element becomes a popover and gets `role="tooltip"` |

**Both stay in your tree.** An IDREF does not cross a shadow boundary, so a tip rendered inside this
element's shadow root could not be the target of the trigger's `aria-describedby` — the same measured
constraint that shapes [`<ui-input>`](input.md) and every other control here.

What the element writes on your tip: an `id` (only if it has none), `role="tooltip"` (only if you
wrote no role), `popover="manual"`, a `data-side` saying which side of the trigger it landed on, and
in its `style` where along it [the arrow](#the-arrow) points, `--ui-fx-arrow`, and how long that edge
is, `--ui-fx-arrow-span`. What it writes on your trigger: `aria-describedby`, **added to** whatever
was already there rather than replacing it.

**And it takes that one entry back out when it lets go.** Replace either child and the wiring
follows: a new tip is described and the old id is removed, a new trigger is described and the old
one is left bare. Whatever else was in `aria-describedby` stays, because the entry this element
removes is the one it wrote.

## The trigger has to be focusable, and in your tree

**A tooltip describes the element the browser actually focuses.** So the trigger should be a native
focusable element — `<button>`, `<a href>`, an `<input>` — or something you made focusable yourself.

**A reference does not reach into a shadow root**, in either direction — measured: an element
inside one cannot resolve an id in the document, and an `aria-describedby` on the host sits on a
different node than the one a screen reader reads when focus lands. Every control in this package
draws its own, so for most of it the reference alone announces nothing.

**So the text is handed over instead of pointed at.** The tooltip dispatches the tip's sentence at
its trigger; a component that accepts it renders the text into its own shadow root and points its
own control at it, which puts both ends in one scope. Nothing at the call site changes, there is no
attribute or property to write, and editing the tip changes what is announced.

The receiving half is one internal helper, `Description`, shared by every control that takes the
handoff — so what a component adds is the two lines that point its own control at the carrier, and
never a second copy of the protocol.

**The test is the console, not a list of tags.** A component that does not accept the sentence is
told about in a warning naming the trigger and the way out — nothing on the page looks wrong
otherwise, because the tip shows and lands where it should. So the question _will my trigger be
announced?_ is answered by opening the console rather than by counting elements here: a roster of
tags goes stale the way the sentence it replaced did, which named one element and was true when it
was written. The line is [`ui-tooltip:stranded`](console.md#ui-tooltipstranded), said once a page
for the trigger's tag, however often its tip is edited.

**Every control in this package takes it**, so wrapping one is the whole of what you write. What
the warning is left for is a trigger of your **own** that draws a control inside a shadow root:
there the description has to come from a control you wrote, which is the composition below.

**A trigger the keys never reach is shown by a pointer alone.** A `<span>`, an `<a>` with no
`href` and an element with `tabindex="-1"` take no tab stop, so a reader on the keyboard never
sees the tip, and a reader with a mouse sees nothing wrong. The tooltip says
[`ui-tooltip:unreachable`](console.md#ui-tooltipunreachable) the first time a pointer shows such a
tip, once a page for the trigger's tag. Write the trigger as a control, which a `<ui-button>`, or a
box round a button, already is by what it holds. An item with `tabindex="-1"` inside a toolbar, a
menu or another widget the arrows move through is reached by the arrows, and says nothing.

**A tooltip on a disabled control is shown by no key**, and the console says nothing of it, since a
tip on one is common and meant to say why the control is disabled. The platform takes a disabled
control out of the tab order: Tab passes a disabled `<button>` or `<ui-button>` by, and a pointer
alone shows its tip, in Chromium 153, Firefox 155 and WebKit 26.5 alike. Where the reason matters to
a reader on the keyboard, write `aria-disabled="true"` in place of `disabled`. The button keeps its
tab stop, so the keys show the tip, and a screen reader hears it as disabled all the same. A
`<ui-button>` is then drawn as a disabled one and refuses the press itself, as
[button.md](button.md#disabled) says:

```html
<ui-tooltip>
  <ui-button aria-disabled="true">Save</ui-button>
  <span slot="tip">Saving needs a name first.</span>
</ui-tooltip>
```

On a `<button>` the press still arrives and the platform draws the button as enabled, so refusing
the press and drawing the disabled look are yours:

```html
<ui-tooltip>
  <button type="button" aria-disabled="true">Save</button>
  <span slot="tip">Saving needs a name first.</span>
</ui-tooltip>
```

```js
const save = document.querySelector('button[aria-disabled]');

save.addEventListener('click', () => {
  if (save.getAttribute('aria-disabled') === 'true') {
    return;
  }

  // Save.
});
```

**Never make the tip the only place information exists.** A tooltip is supplementary by definition:
anything a person must have in order to complete the task belongs in the page, not behind a hover.

## What it shows and what dismisses it

|          |                                                              |
| -------- | ------------------------------------------------------------ |
| shows on | pointer entering the trigger, and keyboard focus reaching it |
| hides on | the pointer leaving, focus leaving, and **Escape**           |

**Focus leaving means leaving.** Focus moving between two things inside the trigger — a component
that renders its own button and slots its items, say — is not a departure and does not close the
tip.

WCAG 2.2's **1.4.13 Content on Hover or Focus** asks for three things, and the shape of the component
answers all three:

- **Dismissible** — Escape closes it without moving your focus, and **stops there**: one press
  reaches every open layer at once, so a tip inside a dialog would otherwise take the dialog with
  it. The tip claims the key when it had something to dismiss and leaves it alone when it did not,
  which is the order you already expect — the topmost thing closes, and the next press reaches the
  next. A dismissed tip stays dismissed until you leave the trigger, so nothing the component does
  with focus brings it back. The tip is a `popover="manual"`, which is deliberate: an `auto` popover
  light-dismisses, and dismissing one closes the others, so a tooltip appearing over an open menu
  would close the menu. What `manual` costs is Escape, which it does not handle — measured — so this
  element wires it.
- **Hoverable** — the pointer can travel onto the tip and it stays open, because the tip is a DOM
  child of `<ui-tooltip>`: moving into it never leaves the element that is listening. The gap between
  trigger and tip is `--ui-space` ÷ 2, small enough that a pointer crossing it does not leave first,
  and at the trigger's middle [the arrow](#the-arrow) fills it, which is the tip's own.
- **Persistent** — no timer closes it. It stays until you leave it or dismiss it.

There is no delay before it opens and no fade. A tooltip is information asked for; a transition is a
delay in delivering it.

## Touch

**There is no hover on a touch screen, and this is documented rather than emulated.** A tap fires a
pointer event and then focus, so a tooltip that answered both would appear, be dismissed by the tap,
and appear again. The element ignores a pointer whose `pointerType` is `touch` and lets focus do the
work — so on a touch device the tip appears when the trigger is focused, which is what tapping a
button does.

That is a real limitation, not a solved problem: content only reachable by hovering is content a
touch user may never see. See the rule above about the tip never being the only place.

## Where it lands, and who put it there

The tip is a **popover**, so the platform promotes it to the top layer: it escapes `overflow:
hidden` and every stacking context above it, and there is no `z-index` anywhere in this component to
tune.

**The platform places it too**, by CSS anchor positioning. It goes above the trigger, centred on it,
flips below when there is no room, and is pulled back inside the viewport at either edge — placed as
it is shown, and kept against the trigger through every scroll, with no script. A tip that flipped
stays on the side it flipped to while it still fits there.

**In a part of the page whose direction is not the page's** — a right-to-left passage in a
left-to-right page, or the reverse — the tip hangs from its trigger's leading edge instead of
centring over it, and turns to the trigger's other edge where that would run off the screen. Firefox
mirrors a centred tip there and put it off the screen in every form measured (Mozilla bug 2019601),
where the trigger's edges are placed alike in all three engines. A right-to-left page is no such
part: the tip is centred there, as it is left to right.

### A side of its own

```html
<ui-tooltip side="inline-end">
  <button type="button">Save</button>
  <span slot="tip">Saves without closing the dialog.</span>
</ui-tooltip>
```

**`side` asks for another side**, one of the `TooltipSide` names, in the tip's own direction:
`block-start`, above the trigger, which is where a tip goes until told otherwise; `block-end`,
below it; `inline-start` and `inline-end`, beside it at its start and its end — left and right in a
passage left to right, right and left in one right to left — centred on its middle. Each turns to
the opposite side where its own has no room, and keeps the gap on its trigger's side. A name it does
not know is above. Reflected.

**In a part of the page whose direction is not the page's**, a side of its own is taken by the
trigger's edges, read in the tip's direction: below hangs from the trigger's leading edge as above
does, and beside starts from the edge on its side, centred on the trigger's middle. Measured, the
platform's own placement read such a part's sides in the page's direction in Chromium and WebKit,
and Firefox misplaced the tip on every side there.

**The side it took is written as [`data-side`](#styling)**, since the CSS writes it nowhere: the
element reads it off where the tip landed as it is shown, as `side` changes while the tip is open,
and again after every scroll and resize, once the page has been laid out under it. Chromium and
Firefox move the tip after the scroll that moved its trigger, so read in the scroll the tip was
where it had been: a tip that turned below on a scroll went on saying it was above.

**The tip is shown from its trigger, which is what anchors it**, so it needs no anchor name: an
`anchor-name` of your own on the trigger leaves the tip where it is.

A positioning dependency was the other option. It solves scroll containers, virtual anchors and
continuous auto-update — none of which a tooltip against a real element needs — and it would be this
package's second runtime dependency.

## The arrow

```html
<ui-tooltip side="inline-end">
  <button type="button">Save</button>
  <span slot="tip">Saves without closing the dialog.</span>
</ui-tooltip>
```

**The tip points at its trigger**, from the side it landed on: an arrow in the gap, drawn in the
tip's surface, boundary and lift, which opens into the tip's edge. Under forced colours it keeps its
edge, as the tip keeps its own. It is the tip's own `::before`, so it goes where the tip goes, comes
and goes with it, and a point on it is the tip: the pointer crossing the gap over it has not left.

**It points at the trigger's middle, which is not always the tip's.** Where the tip is pulled inside
the screen, or hangs from its trigger's edge in a part of the page whose direction is not the
page's, the arrow is where the trigger is, and it keeps clear of the tip's rounded corners by
`--ui-radius` and half its base. CSS cannot point it at the trigger from inside the tip — measured,
in all three engines, for RFC 0010 — so the element writes its place from the same two boxes it
reads [the side](#a-side-of-its-own) off, and the arrow takes it by `translate`: Firefox lost the
tip's anchor where an inset of the arrow's moved after the tip was shown, and kept it under a
translate.

**The tip's overflow shows**, which the arrow outside it needs: the user agent's `overflow: auto`
for a popover clipped it, and kept the pointer from it. So a word longer than the tip's ceiling
breaks inside the tip, where it used to scroll.

**Under [Glass](theme.md#glass) it meets the tip at its edge**, which runs on across its base: the
glass is translucent, so a part of the arrow laid over the tip would show twice. Where the glass
stands down, under more contrast or less transparency, the arrow opens into the edge again. The
glass is read through a container style query, which Firefox has from 151, so before it the arrow
opens into the edge on glass too.

**A rule of yours on the tip's `::before` outweighs every one of the sheet's**, as a rule outside a
shadow root does, so `content: none` takes the arrow away:

```css
.plain [slot='tip']::before {
  content: none;
}
```

An arrow of your own is drawn on the tip's `::after`, with this one taken away, so no declaration of
the sheet's is left under it. That leaves the tip's lift no layer but the tip itself, so a theme's
glow is lit in the tip's text, where a card's or a menu's is lit in the accent.

## On a control you wrote

```html
<label for="amount">Amount</label>
<ui-tooltip>
  <input id="amount" type="number" name="amount" />
  <span slot="tip">Two decimals, in BRL.</span>
</ui-tooltip>
```

**What makes the description arrive is the control being yours** — measured: `aria-describedby` on
the `<input>` carries the tip's id, and that id resolves in the control's own root, because both
ends are in your tree.

**A description this element did not write is kept.** The tip's id is added to whatever
`aria-describedby` already held rather than replacing it, because a description that silently
replaced another is the failure nobody sees.

A tooltip around [`<ui-input>`](input.md) or any other control this package draws needs none of
this. Those take the sentence rather than the reference, and render it where their own control can
resolve it — so the composition above is for a control of yours, not for one of theirs.

## Inside a button or a link

```html
<ui-menu>
  <span slot="trigger">Actions</span>
  <button type="button">
    <ui-tooltip>
      <ui-icon name="pencil"></ui-icon> Rename
      <span slot="tip">Rename the invoice</span>
    </ui-tooltip>
  </button>
  <button type="button">Duplicate</button>
</ui-menu>
```

**Written inside a `<button>` or an `<a href>`, round its label, a tooltip describes the button or
the link**, whatever it holds itself: the button carries the description, the tip shows as the
reader focuses the button or points anywhere on it, and it sits against the button. It is the
composition for a trigger whose place is fixed, as a [menu's](menu.md#supplementary-text) item is:
the menu takes an item only as its own child, so a tooltip written round one takes it out of the
menu.

**The tip is kept out of the button's name, and a click on it from the button.** It lies inside the
button, so its text would join the name while it shows, read after the button's own words, and a
click on it would click the button. So the tooltip writes `aria-hidden="true"` on the tip, which the
description still reaches, and a click on the tip chooses nothing and follows no link. Both are
undone once the tooltip leaves the button.

## Motion

**A tip rises as it shows and sinks as it goes**, in RFC 0004's motion, where you choose nothing and
the default theme's taste runs: it comes a quarter rem toward where it sits as it fades in, and goes
back toward its trigger as it fades out, over `--ui-duration-overlay` on `--ui-easing-enter` and
`--ui-easing-exit`. Under [Glass](theme.md#glass) it comes into focus from half a rem out of it
instead, `refocus`, and goes out of it, `defocus`, over an overlay's step and a quarter, whole by
half the way and gone over the second half. `--ui-motion-enter` and `--ui-motion-exit`, written on
the tooltip or anywhere above it, choose for yourself, and `none` shows and hides a tip at once, as
a tooltip did before effects existed. Written on the tooltip, they reach the trigger it holds too,
an icon's entrance among them; the tooltip's own names, `--ui-motion-tooltip-enter` and
`--ui-motion-tooltip-exit`, reach tips alone — [Theme](theme.md#taste).

Each is a transition, so a tip you leave before it has arrived turns back from where it is, and one
pointed at again as it leaves comes back from where it got to. **None scales a tip**, as RFC 0004
chose. A tip beside its trigger moves across the line, toward the trigger and away, where one above
or below it moves up and down. An entrance comes from the side the tip last landed on, since the
side is read once the tip is shown — the side asked for until it has landed somewhere else.

**Only Chromium plays an exit.** A tip is held on the page while it goes by transitioning its
display and its overlay, which Chromium honours for a popover; Firefox and WebKit take a popover
away at once, so there a tip is gone the moment it is dismissed, whatever exit is chosen. Under
reduced motion every duration collapses, and a tip shows and goes at once everywhere.

**Under [Matrix](theme.md#matrix) a tip is typed in and flickers out.** As it shows, its text is
typed out a character at a time behind a caret of the accent, a character every tenth of
`--ui-duration-overlay`, 24ms at its default; a space the line broke at, or one the layout
collapsed, takes no time. Nothing of your text is rewritten: what is not typed yet is a highlight
drawn in no colour, through the CSS Custom Highlight API, so the sentence the tooltip hands its
trigger, and the one a reader of the page meets, is whole from the start. A tip you leave as it is
typed comes to a halt where it got to, and one pointed at again before it has gone goes on from
there. As it goes, it flickers out in bands side to side, its text split into `--ui-color-danger`
and `--ui-color-info`, over the overlay's step. The highlight's rules are adopted into the tree your
tip is in, which is where an engine draws them. An engine without highlights shows the tip whole, at
once, and under reduced motion nothing is typed.

**A tip opened as another closes glides over from where the other was**, in every theme, the
default's taste naming `glide` for `--ui-motion-next`: along a row of triggers, one tip seems to
follow the pointer. A tip that opens within 300ms of another closing is the next, a reading of the
pointer rather than motion; both their effects are ended at once, the other's exit and the new one's
entrance, typing and all, and it moves from the other's place by its middle and the edge nearest its
trigger, over `--ui-duration-overlay` on `--ui-easing-move`. Only a tip still on the page hands
over, and `none` lets each tip come and go as it would.

**Nothing a tip covers follows the pointer**, as under [a menu's panel](menu.md#motion): the lights
a theme draws where the pointer is go out under the tip and light again once it has gone. The
trigger beside it keeps its own, and keeps it while the pointer is on the tip.

## Styling

Every value is a [token](tokens.md); nothing here is hardcoded.

| Part                 | Token                                                                       |
| -------------------- | --------------------------------------------------------------------------- |
| padding              | `--ui-space` ÷ 2 and `--ui-space`                                           |
| gap from the trigger | `--ui-space` ÷ 2                                                            |
| maximum width        | `--ui-space` × 40                                                           |
| surface              | `--ui-color-surface-raised`, and `--ui-backdrop-raised` behind it           |
| text                 | `--ui-color-text`                                                           |
| boundary             | `--ui-color-border-overlay`                                                 |
| corner               | `--ui-radius`                                                               |
| lift                 | `--ui-elevation-raised`, lit in the tip's text if written in `currentColor` |
| font                 | `--ui-font`, at `--ui-text-supporting`                                      |
| arrow                | the gap long, twice that broad, in the surface, boundary and lift above     |
| arrow's clearance    | `--ui-radius` and half the arrow's base, from each corner                   |

**It is a small raised surface rather than an inverted one.** A dark bubble on a light page is the
convention, and it would need a colour pair no other component in this kit uses — a category invented
for one component, which is what the token layer's schedule exists to prevent. Surface, boundary and
lift were all already here.

**The maximum width is a ceiling, not a width.** The tip is `max-content` up to it: a phrase stays on
one line, and a sentence wraps at a readable measure rather than at whatever the trigger happens to
be near.

The `data-side` attribute is written on your tip and says which way it went — `block-start`,
`block-end`, `inline-start` or `inline-end`, in the tip's direction — which is the side the arrow is
drawn on, and what a host that wants a different gap has to select on.

`::part()` is not exposed. There is nothing in the shadow root to aim it at: the trigger and the tip
are your own elements, styleable directly.
