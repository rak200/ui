# UiDialog

[← Reference](README.md)

A modal dialog.

```js
import '@rak200/ui';
```

## Contents

- [`<ui-dialog>`](#ui-dialog)
- [Slots](#slots)
- [`open`](#open)
- [`alert`](#alert)
- [Where the focus starts](#where-the-focus-starts)
- [`show()` and `close()`](#show-and-close)
- [Opened from markup](#opened-from-markup)
- [Closed by its form](#closed-by-its-form)
- [`returnValue`](#returnvalue)
- [The `ui-close` event](#the-ui-close-event)
- [What the platform does, and what this element adds](#what-the-platform-does-and-what-this-element-adds)
- [The accessible name](#the-accessible-name)
- [Motion](#motion)
- [Limits](#limits)
- [Styling](#styling)

## `<ui-dialog>`

```html
<ui-dialog>
  <h2 slot="title">Delete account</h2>
  <p>This cannot be undone.</p>
  <ui-button slot="actions" variant="secondary">Cancel</ui-button>
  <ui-button slot="actions">Delete</ui-button>
</ui-dialog>
```

The element delegates to a real `<dialog>` and opens it with `showModal()`. That is the whole
design: the top layer, the inert background, the focus trap, <kbd>Esc</kbd> and focus returning to
whatever opened it are the browser's job rather than this component's.

The class is exported as `UiDialog` for a host that needs the type; importing the package registers
the element, so nothing has to be called.

## Slots

| Slot        | Holds                                                                  |
| ----------- | ---------------------------------------------------------------------- |
| `title`     | the heading, which is also where the accessible name comes from        |
| _(default)_ | the body                                                               |
| `actions`   | the buttons, laid out as a row that wraps and aligns to the inline end |

## `open`

```html
<ui-dialog open>
  <h2 slot="title">Delete account</h2>
  …
</ui-dialog>
```

Whether the dialog is showing. Reflected, so a host stylesheet can select on it and a host can read
it back.

**It is the single source of truth, and the only one.** The attribute, the property, the methods
below, a button's [command](#opened-from-markup) and <kbd>Esc</kbd> all move this one value, so there
is no second path that can disagree with it. Setting it to `false` runs the [exit](#motion) and closes when that has finished.

A dialog that is dismissed sets `open` back to `false` itself and
[announces it](#the-ui-close-event). A host that binds `open` from its own state should listen for
that event and follow it, the same way a `<details>` or a native `<dialog>` is followed — otherwise
the next render puts the dialog straight back up.

## `alert`

```html
<ui-dialog alert>
  <h2 slot="title">Delete account</h2>
  <p>This cannot be undone.</p>
  <ui-button slot="actions" variant="secondary">Cancel</ui-button>
  <ui-button slot="actions" variant="danger">Delete</ui-button>
</ui-dialog>
```

**For a choice the reader has to make**, the APG's alert dialog: `alert` gives the `<dialog>` in
the element's root `role="alertdialog"`, which is what a screen reader meets as the focus goes in,
so it can say the dialog is an alert rather than a dialog. Reflected.

**It is a dialog in every other way.** Its name is its title's, as any dialog's is; the focus goes
in and comes back as a dialog's does, <kbd>Esc</kbd> dismisses it, as the APG lets an alert dialog
be dismissed, and the page is held behind it. It takes no light dismissal, as no dialog here does.
What a screen reader says of it is measured by a person, on `tests/manual/dialog-alert.html`.

**Let the focus start on the choice that undoes nothing**, `Cancel` above, as the APG asks: write it
first, or [mark it `autofocus`](#where-the-focus-starts).

## Where the focus starts

```html
<ui-dialog>
  <h2 slot="title">Invite a colleague</h2>
  <p>They see every project. <a href="#roles">What a role can do</a></p>
  <ui-input label="Email" name="email" type="email" autofocus></ui-input>
  <ui-button slot="actions">Invite</ui-button>
</ui-dialog>
```

**As the dialog opens, the focus goes to the element you mark `autofocus`**, an element of this
package or any other of yours. Where you mark none, it goes to the first control the dialog holds,
in the order it is drawn: the title's, the body's, then the actions'. That is where <kbd>Tab</kbd>
would first stop, so a control that is disabled or out of sight is passed by, marked or not, and a
set of radios takes it on the one chosen. Where nothing in the dialog takes the focus, the dialog
does.

**A long dialog is one to mark.** The browser scrolls to what takes the focus, so a dialog whose
one button is at its foot opens there, as a `<dialog>` of yours would. The APG's answer is to start
on the title, which `tabindex="-1"` lets take the focus and keeps out of the way of
<kbd>Tab</kbd>:

```html
<ui-dialog>
  <h2 slot="title" tabindex="-1" autofocus>Terms of service</h2>
  <p>A long text.</p>
  <ui-button slot="actions">Close</ui-button>
</ui-dialog>
```

**The element places it, the same in every engine.** The platform looks for it in the `<dialog>`'s
own tree, and what you write is slotted, in yours: Firefox 155 and WebKit 26.5 left it on the
`<dialog>`, and Chromium 153 found the first control but passed by an `autofocus` on an element of
this package. So the element moves it itself, by `start()` in `src/start.ts`, straight from the
`<dialog>`: no control but the one it lands on hears a focus as the dialog opens.

**A dialog that joins the page open waits a frame** where something in it has yet to draw, with the
focus on the `<dialog>` meanwhile. If your page has moved it somewhere else by then, it stays there.

## `show()` and `close()`

```js
document.querySelector('ui-dialog').show();
```

Sugar over `open = true` and `open = false`. They are deliberately not a second way in: a method
that opened by its own route would produce a state the attribute does not describe. `close(value)`
takes a value, as a `<dialog>`'s does, which is the dialog's [`returnValue`](#returnvalue) once it
closes; `close()` leaves that as it was.

`show()` is named for the pair it forms with `close()`. It is always modal — there is no
non-modal mode, because the `open` attribute on a bare `<dialog>` is exactly the thing that looks
modal and traps nobody.

## Opened from markup

```html
<button type="button" commandfor="delete-account" command="--show">Delete account</button>

<ui-dialog id="delete-account">
  <h2 slot="title">Delete account</h2>
  <p>This cannot be undone.</p>
  <button slot="actions" type="button" commandfor="delete-account" command="--close">Cancel</button>
</ui-dialog>
```

**A button aimed at the dialog by `commandfor` opens and closes it, with no script.**
`command="--show"` opens it as `show()` does, and `command="--close"` closes it as `close()` does,
its exit and all, with the button's `value` as its [`returnValue`](#returnvalue), as a `<dialog>`'s
own `close` command takes one; any other command is left alone. The platform hands any element a command as a
`command` event, and a `<dialog>`'s own, `show-modal` and `close`, reach no custom element, in
Chromium 153, Firefox 155 and WebKit 26.5 alike, so these two are the element's own. Only a
`CommandEvent` is a command, so an event of the name a script dispatches opens nothing.

**The focus goes back where `close()` sends it**: to whatever had it as the dialog opened, which is
the button wherever pressing it focuses it, from the keys in every engine.

**The button is a `<button>` of yours.** `commandfor` names the dialog by its `id` in the button's
own tree, and it is a button's attribute, which a `<ui-button>` does not hand the button it draws.

## Closed by its form

```html
<ui-dialog>
  <h2 slot="title">Delete account</h2>
  <form method="dialog" id="choice">
    <p>This cannot be undone.</p>
  </form>
  <button slot="actions" form="choice" value="cancel">Cancel</button>
  <button slot="actions" form="choice" value="delete">Delete</button>
</ui-dialog>
```

**A `<form method="dialog">` in it closes it**, with the `value` of the button that sent it as its
[`returnValue`](#returnvalue), as a form in a `<dialog>` closes that. The platform closes a form's
nearest `<dialog>`, and a form slotted into this element has none, since its `<dialog>` is in its
root: measured in Chromium 153, Firefox 155 and WebKit 26.5, the `submit` reached the element with
its button as the submitter, and nothing closed or was sent. So the element closes itself:

- **for a form whose nearest dialog it is**, so a form in a dialog inside it closes that one alone;
- **by the method the submission takes**, a button's `formmethod` over its form's `method`, so a
  form sent anywhere else is left alone;
- **once every listener has heard the `submit`**, as the platform closes a `<dialog>` once its
  form's `submit` has been dispatched, so a listener that cancels it, wherever it listens, keeps the
  dialog open.

A button with no `value` leaves `returnValue` as it was, as Chromium and WebKit do and the HTML
standard asks, where Firefox writes it empty. A [`<ui-button>`](button.md#in-a-form) reports no
submitter, so a form one sends closes the dialog and leaves `returnValue` as it was.

## `returnValue`

```js
dialog.addEventListener('ui-close', () => {
  if (dialog.returnValue === 'delete') {
    // Delete.
  }
});
```

The value the dialog was last closed with: the `value` of the button that sent [its
form](#closed-by-its-form), or of the button whose [`--close`](#opened-from-markup) closed it, or
one given to `close(value)`. It is the `<dialog>`'s own, so an opening leaves it as it is, nothing
reflects it, and a host can write it. It is there to read as [`ui-close`](#the-ui-close-event) is
announced.

## The `ui-close` event

```js
dialog.addEventListener('ui-close', () => {
  /* the dialog is closed and focus is back on the trigger */
});
```

Fired after the dialog has closed, however it was closed — the exit finishing, <kbd>Esc</kbd>, or
the element being removed from the document while open. It bubbles and is composed, so a host can
delegate it and it crosses a shadow boundary.

**A dialog opened again in the turn it closed in announces nothing for that close.** The platform
reports a close a turn after it happens, and by then the dialog is open: the announcement would
tell a host that an open dialog is closed.

## What the platform does, and what this element adds

Everything in the first list is the browser's, and delegating it is the design decision rather than
a shortcut — a component that stopped calling `showModal()` would look identical and trap nobody.

| The platform's                     | How                                                     |
| ---------------------------------- | ------------------------------------------------------- |
| Top layer, above everything        | `showModal()` — no `z-index` anywhere                   |
| Background inert                   | enforced by the user agent, not by a JS trap            |
| Focus trap                         | the same                                                |
| **Focus returns to the trigger**   | the platform remembers what was focused                 |
| <kbd>Esc</kbd> dismisses           | the `cancel` event, which this element runs its exit on |
| `aria-modal` and the `dialog` role | implicit in a modal `<dialog>`                          |

What this element adds is the rest: [where the focus starts](#where-the-focus-starts) in what you
slotted, the scroll lock, the accessible name across the shadow boundary, an exit that can be seen,
and the tokens.

**Nothing behind it follows the pointer.** The lights a theme draws where the pointer is, Glass's
spotlight and band among them, light only what the dialog holds while it is open, since the page
behind is inert; what was lit as it opened lets go at once, though the pointer has not moved. This
holds for a `<dialog>` of your own opened with `showModal()` as well. The internal engine finds the
dialog on the path of each pointer event, which the platform sends to the dialog or to what it
holds, and climbs from each light to it with `drawnIn()` in `src/reach.ts`, through the slots and
shadow roots between.

**No state machine is involved**, here or anywhere in this package.
[ARCHITECTURE.md](../ARCHITECTURE.md), _Behaviour is delegated_, carries that decision.

### The scroll lock

`<dialog>` does not stop the page behind it scrolling, and that is the one piece of modality left
to the component. While any dialog is open the document is `overflow: hidden`, and where the
scrollbar was **taking layout space** its gutter is reserved with `scrollbar-gutter: stable`, so the
page does not jump sideways as the scrollbar goes.

**Taking space, not scrolling.** Those are different questions and only one of them is the right
one: an overlay scrollbar floats over the content and reserves nothing, so a page can scroll and
still have no gutter to keep — reserving one there pulls the content in by the width of a scrollbar
nobody was using, which is the same shift in the other direction. `reservedGutter` is the rule, and
it is decided from the viewport width against the content width rather than from whether the page
scrolls; `applyLock` is what writes the two properties the lock is made of, in the one place either
is named.

Whatever the host had set is given back, not cleared — a page with its own `overflow` or its own
gutter keeps them, through the lock as well as after it. The lock is counted, so a confirm opened
over a form does not hand the page back when the inner dialog closes.

**Verified where it can be.** The suite's browser reports no scrollbar width at all, so the absence
of a layout shift is not observable there — the suite asserts the mechanism and the rule, and
`tests/manual/scroll-lock.mjs` measures the effect on a headed browser that draws a scrollbar. It
reads `shift 0px` in both directions: with a scrollbar to keep, and without one to invent.

## The accessible name

The dialog is named after its own `title` slot, and the name is a **copy of that text** rather than
a reference to the element.

That is forced rather than chosen. The APG pattern names a modal with `aria-labelledby` pointing at
its heading, and an IDREF does not cross a shadow boundary — so the `<dialog>` in this element's
shadow root cannot point at a heading in your tree. Every other component answers that constraint
by rendering both ends itself; a dialog cannot, because the element that has to reach the top layer
is the one this component renders. What does cross is a string.

The copy is kept current: rewriting the title's text, with no element changing, updates the name.

**A dialog with no title has no accessible name.** Nothing is invented and no blank `aria-label` is
written — a present-but-empty attribute is the shape that makes an audit read as handled. Give it a
title.

## Motion

The dialog and the scrim fade in along `--ui-easing-enter` and out along `--ui-easing-exit`, both
over `--ui-duration-state`.

The exit is the reason the token layer collapses reduced motion to `0.01ms` rather than to zero:
this component waits for the end of its transition before closing, and a zero-length transition
fires no end at all. Under `prefers-reduced-motion: reduce` the exit still runs — the time is what
goes, not the lifecycle.

To retune it, set the purpose rather than the step:

```css
ui-dialog {
  --ui-duration-state: 300ms;
}
```

A host that sets it to `0s` still gets a dialog that closes: the exit waits on the animations
themselves, and an empty list resolves rather than blocks.

**The fade is the default theme's, and one of five choices**, RFC 0004's: `--ui-motion-enter` and
`--ui-motion-exit`, written on the dialog or anywhere above it, choose its entrance and its exit,
and where you choose nothing the theme's taste runs. Written on the dialog, they reach a card or an
icon it holds as well; the dialog's own names, `--ui-motion-dialog-enter` and
`--ui-motion-dialog-exit`, reach dialogs alone — [Theme](theme.md#taste). Under [Matrix](theme.md#matrix) the panel is
put together from pieces appearing where they belong, at random, `materialize`, and broken into
pieces vanishing where they are, `erode`; under [Glass](theme.md#glass) it comes into focus from
half a rem out of it, in sight by half the way, `refocus`, and goes out of focus as it closes,
wholly by half the way and gone over the second half, `defocus`, as a toast and a tip come and go
there.
**The defocus blurs before it fades**, so the panel is wholly out of focus while it can still be
seen, even where a page draws the close in a few frames. `dissolve` brings it out of a fine
grain and dissolves it into one. `none` takes the fade away: the panel is there at once and
gone at once. The scrim keeps its own fade whichever you choose.

**Every effect on the panel takes `--ui-duration-modal` whole**, 200ms at its default: from the
first piece setting off to the last landing or going, the grain's whole span, and the blur's whole
way into focus or out of it. A card's take as
long as the review judged them, in proportion to the entrance's and the exit's times, but a dialog
is opened to be used and closed to get back to the page, so the reader waits on it both ways, and it
holds the page while it does. Under an exit drawn so the panel stands whole for the pieces or the
grain to take away, and the scrim leaves with it over the same step, on the grain's straight clock
under `dissolve`. Under `defocus` the scrim leaves over that step too, so it goes with the panel.

The pieces and the grain are a filter over the panel, drawn in script, and nothing of what you put
in the dialog is copied; the close waits for them as it waits for the fade. Under reduced motion
`--ui-duration-modal` collapses as every duration does, and nothing is cut.

**The scrim has a moment of its own**, `--ui-motion-backdrop`. Its fade is the default theme's, and
`none` puts the scrim there at once and takes it away at once. Under [Glass](theme.md#glass) the
page behind blurs as the scrim comes in, over `--ui-duration-modal`, and comes back into focus as
the dialog closes, `blur`; and where the theme raises its surfaces as glass, the blur stands alone,
with no scrim colour over it, which would tint the page the glass is there to let through. When the
reader asks for more contrast or less transparency the glass stands down, and the scrim is laid over
the blur again. However the scrim came in, it leaves over the panel's own step, so it is never cut
short when the dialog closes.

**Glass costs an opening frames, the first one most.** Chromium on a GPU compiles the shaders of
each blur the first time it draws one, again in every browser session, and holds a frame of the
first opening while it does. A browser drawing in software blurs the whole page behind again on each
frame of every opening. Where frames matter more than the glass, draw the dialog as the default
theme does, opaque over the scrim and faded in:

```css
[data-ui-theme='glass'] ui-dialog {
  --ui-motion-dialog-enter: fade;
  --ui-motion-dialog-exit: fade;
  --ui-motion-dialog-backdrop: fade;
  --ui-color-surface-raised: initial;
  --ui-backdrop-raised: initial;
}
```

The dialog then has no blur to draw. What a button takes under Glass, pressed or focused, is still
compiled the first time. **Take the glass off with the blur**: the scrim's colour comes back as the
blur goes, and in the light scheme it takes the page behind the panel past [the grey Glass holds
over](theme.md#glass). Over a white page, an error message on a panel left as glass fell to 2.24:1.

**Under [Matrix](theme.md#matrix) code rains over the scrim**, `char-rain`: columns of characters at
three depths, each trail lit at its head and fading toward its tail, drawn in the colour your accent
resolves to. It comes in with the scrim, over `--ui-duration-modal`, and falls for four rounds of
`--ui-duration-loop`, `--ui-iteration-settle` of them, slowing to rest inside the five seconds WCAG
2.2.2 lets motion run before a reader must be able to stop it; then it is a still wall of code for
as long as the dialog is open, and under reduced motion it is that wall from the start. It is a
picture, drawn on a canvas, since a picture cannot read a token, and each dialog draws it once for
each colour and display density. **Drawing it holds the page**, so a dialog draws it ahead of the
opening: in a moment the page is idle once the dialog is on it, within two seconds, and a second
after it joins the page in WebKit, which has no idle callback. The opening draws it only where it
was not drawn ahead — a theme, a scheme or a display changed since, or a dialog opened before then —
and after the frame the dialog is first drawn in. Under forced colours the rain stands down and the
scrim is left.

## Limits

- **No light dismiss.** Clicking the scrim does nothing. The APG pattern does not ask for it,
  dismissing a destructive confirm by a stray click is a real cost, and the platform is
  standardising `closedby` — inventing a different answer now would be one to un-invent.
- **Moving an open dialog in the DOM closes it.** The platform drops a removed element out of the
  top layer and announces nothing; this element closes it rather than leaving a dialog that looks
  modal and is not.

## Styling

The inner dialog is exposed as a **part**, so a host can reach it without piercing the shadow root
blindly. Its width is capped rather than tokenised — a size is a layout decision, and this is the
surface for what the token set deliberately does not name:

```css
ui-dialog::part(dialog) {
  max-inline-size: 48rem;
}
```

For colour, radius, spacing, the scrim and the motion, prefer the [tokens](tokens.md) — they
restyle every component at once instead of one selector at a time.

**The panel draws a boundary**, `--ui-color-border-overlay`: the mix [`<ui-card>`](card.md) draws,
under the name every surface floating over the page shares, which more contrast sets to the text.
The scrim alone does not part it from the page in every scheme: over the dark surface it leaves
1.10:1, and the border stands well clear of both the panel and the page under the scrim.

**The panel is a raised surface**, as the card is: `--ui-color-surface-raised`, with
`--ui-backdrop-raised` behind it — the surface and nothing until a theme makes it glass.
