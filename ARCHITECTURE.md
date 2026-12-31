# Architecture

Why `@rak200/ui` is shaped the way it is, and what was rejected on the way. The decisions are
RFC 0016's; this is the half a consumer needs in order to judge whether the package fits.

## Custom elements, not framework components

The kit ships **custom elements**, so it works in any page and any framework, or none.

A React-only component library was considered and rejected: it forfeits portability, and it forfeits
the server-rendered ride-along that a page emitting tags plus one module gets for free. A component
welded to one framework is not reusable outside it, which is the opposite of why this exists.

## Lit

Lit gives a thin runtime, no build step required of the host, and works unbundled.

**Stencil is the documented alternative**, and the two tie on the decisive question — the mobile
path, which is PWA first and Capacitor second. The web side breaks the tie. Revisit only if the
mobile direction becomes Ionic, or if many external framework applications consume the kit.

## Behaviour is delegated, markup is owned

**The state machines were going to come from [Zag](https://zagjs.com), and that adoption is now
retired.** Five components were candidates and five declined, each on its own measurement; the
walk-through below is how a decision taken before the first component existed was answered by the
components themselves, and the last part of this section is where it lands.

Two alternatives were rejected when the adoption was made, and neither came back. Building
accessible behaviour from zero re-opens every APG pattern and its verification cost, per component.
Theming somebody else's monolith gives up the source, and owning the source is not negotiable here.

Zag was **not a dependency yet**, deliberately. A button has no state to model, and a dependency
carried before anything uses it is a claim the code does not back up.

**The first component that could have brought it did not, and that is worth stating rather than
quietly not doing.** `ui-dialog` has dismissable layers and a focus trap — the two things Zag was
adopted for — and it gets both from `<dialog>` and `showModal()`, where the background is inert
because the user agent says so rather than because a script is holding the boundary. Zag's dialog
machine implements the same pattern over a `<div>`, so adopting it there would have meant giving up
the top layer in order to re-acquire in JavaScript what the top layer already grants.

_The platform owns what the platform is good at_ is the older rule, and it wins where the two meet.
Nothing about the adoption changed at that point; what changed was which component would trigger
it. The next candidate was to be the first component the platform has **no element for** — a menu
with roving tabindex and positioning being the nearest — and the roadmap named it.

**`<ui-radio-group>` is the second component that could have brought it, and the test above is what
sent it away.** A radio group is an APG pattern with a roving tabindex in it — one tab stop, arrow
keys that move _and_ select, wrapping at either end — which reads like the trigger until the
question is asked the right way round: native radios sharing a `name` **are** that pattern, and
they keep being it inside a wrapper, which this package's suite measures rather than assumes. So
the group hand-rolls nothing and adopts nothing; what is left for it is the layout, the `role` and
the group-level name. The pattern having state was never the test. Having no element for it is.

**`<ui-toast>` is the third, and it declines on different grounds — which is what showed the test
was carrying more weight than its wording.** Zag ships a toast machine, so this is a refusal rather
than an absence of an option, and the platform has no toast element: read literally, _no element for
the pattern_ says adopt. It was not adopted, because the expensive part of a toast is not behaviour.
It is **announcement** — one live region per politeness, in the document before any message, carrying
no role that would re-read the whole stack — and that is a structural decision no state machine can
make on your behalf, because it depends on what existed when. What is left over is a timer that pauses
while the toast is being read, which is fifteen lines and no machine.

So the test reads, in full: Zag arrives where the **accessible behaviour** is the expensive part —
keyboard interaction, focus management, a layer that dismisses. Where the platform supplies that,
Zag is redundant; where there is barely any of it to supply, Zag is overhead. `<ui-dialog>` and
`<ui-radio-group>` are the first case and `<ui-toast>` is the second, and at this point the roadmap
still named a component expected to be neither.

**`<ui-menu>` was that component, and it declined too — which makes four, and turns a deferral
into a question.** A menu button is the pattern the adoption was written for: a single tab stop,
arrow keys, Home/End, typeahead, Escape, focus returned to the trigger. Measured in the component's
own arrangement, `popover="auto"` supplies the top layer, light dismissal, Escape, and the ordering
against every other open layer; what is left over is a roving tabindex and four keys, which the
`<ui-radio-group>` refusal already named as not the trigger. The one thing the platform did **not**
supply was focus restoration across the shadow boundary, and that is three lines rather than a
machine.

The second reason is narrower and harder to argue with: Zag's menu positions through Floating UI,
and this package's placement is measured, documented and shared by two components. Adopting the
machine would put a second answer to that question in the same package — which is the trade
`<ui-tooltip>` already refused, from the other direction.

**The fifth candidate was expected to be the one, and it is not.** RFC 0005 moves every form
control's own control inside its shadow root, and the reading of that was that `<ui-radio-group>`
would lose what it delegates to and have to write the pattern by hand: a roving tabindex, arrows
with wrap, selection following focus, the single-selection invariant across the set, and RTL, where
left and right swap. An APG pattern with directionality and wrapping in it is this section's test
met rather than argued — if it were true.

Measured in `tests/radio.test.ts`, it is not. **A radio group is the radios sharing a `name` within
one form owner, and where there is no form owner, within one tree.** An `<input>` in a shadow root
has no form owner — which is the whole premise of RFC 0005 — so the fallback applies and the group
is scoped by the shadow root instead. Every part of the pattern survives the move: the group forms
at all, one tab stop rather than one per option, arrows that move _and_ select, wrapping at either
end, RTL, and the single tab stop under `delegatesFocus`. The delegation is not withdrawn by
variant F. It is **re-scoped**, by the same tree-scope rule the rest of that proposal turns on —
and two groups carrying the same `name` stop colliding, which under a shared form owner they do.

**So the adoption is retired.** Not deferred, and not rejected on principle: the test was applied
five times and answered _no_ five times, and the fifth was the one designed to answer yes.

What replaces it is the rule that was doing the work the whole time — _the platform owns what the
platform is good at_ — with the part that makes it a test rather than a preference: where the
platform has **no element**, what is actually left over gets measured before anything is reached
for. Five times that leftover was three lines, fifteen lines, or four keys. The two alternatives
rejected at the top of this section stay rejected, and neither describes this one: nothing here
builds an APG pattern from zero, because nothing here has had to.

**What would reopen it**, stated so that it stays a decision rather than becoming a habit: a
component whose accessible behaviour the platform supplies no part of, and whose leftover is a
pattern rather than a handful of lines — a combobox with inline autocomplete, a tree with
typeahead, a grid with two-dimensional navigation. None is on `ROADMAP.md`. Adding one is what puts
this question back, and the machines are a better answer then than a dependency carried for five
components that each turned it down.

## The prefix is `ui-`

Tags, CSS custom properties and exported classes all carry it: `<ui-button>`, `--ui-radius`,
`UiButton`. It is the repository name, so a reader can derive it from something that exists.

The trade-off is stated rather than hidden. A generic prefix collides more easily, and the collision
worth naming is **not** with another kit: a distinctive prefix is the web-components convention
(`sl-`, `md-`, `ion-`), which leaves the generic space largely unclaimed by libraries. It is with the
host application's own components, where `ui-card` is the first thing anyone reaches for.

That collision is unrecoverable rather than degraded. `customElements.define` throws on a name
already registered, and these components register themselves at import — so whichever side loads
second breaks, and if that is this package, it breaks on load. Opt-in registration would remove it,
and is the change to make if it ever bites; nothing needs it today.

## The platform owns what the platform is good at

A component wraps the real element wherever one exists — `<ui-button>` renders a `<button>` — so
keyboard activation, the accessible name, disabled semantics and focus behaviour stay the browser's
job. A `<div role="button">` needs every one of them written by hand, and gets one of them wrong.

**Where an element exists but is half-styleable, the limit is published rather than papered over.**
`<ui-select>` wraps a native `<select>`, so the picker a phone opens stays the platform's. A custom
listbox would style the drop-down list and would have to reimplement that picker, which is the trade
RFC 0016 declined. `appearance: base-select` removes the trade where an engine has it: the engine
hands the list to the page, and the keyboard and the typeahead stay its own. Chromium and WebKit
have it, and Firefox has it behind a preference that is off — measured — so the kit draws the list
in two engines and the system's list stays in the third. That is the kit looking like two kits in
one place, taken on purpose in #303: the list is the one part of the select the kit cannot draw any
other way short of that listbox, and Firefox's reader keeps a list that works. It is drawn only
under a pointer that hovers and is fine, so a phone keeps the picker it opens, and what a phone
opens under the base appearance was not measured. Where the system draws the list, it stays
unstyleable, which [docs/select.md](docs/select.md) says in as many words.

**Where every engine has the feature and it works as written, the platform places the overlay.**
`<ui-tooltip>` and `<ui-menu>` hang their popovers by CSS anchor positioning: the tip centred over
its trigger, the panel from the trigger's leading edge, each flipped where there is no room and kept
against its trigger through every scroll, with no script — #300 measured both landing where thirty
lines of arithmetic used to, in all three engines. That raised the floor to the releases where the
tooltip's `position-area` works as written, since an engine without the rules shows the overlay at
the screen's corner rather than near its trigger. **Two things stay script, both small.** The CSS
writes nowhere which side it took, and `data-side` is what the overlays' motion reads, the side a
tip's arrow is drawn on and, on a tip, which is the host's own element, what a host selects a gap
on, so each component reads the side off the two boxes as it shows and after every scroll and
resize, once the frame the event came in has been laid out, since Chromium and Firefox move an
anchored overlay after the scroll that moved its trigger. The tooltip writes from the same two boxes
where along the tip its arrow points, the trigger's middle, which CSS cannot point an arrow at from
inside the tip. And Firefox mirrors an area's inline alignment where an overlay's direction is not
the page's — Mozilla 2019601 — which put a centred tip off the screen in every form measured: the
menu is hung by anchored insets, which Firefox does not mirror, and a tip in such an island is
marked as it shows and hangs from its trigger's leading edge too. A flipped overlay stays on the
side it flipped to while it still fits, where the script went back to the side it prefers, and a
panel at the screen's trailing edge hangs from its trigger's other edge rather than being pushed
inside.

**Where no element exists, the component says so rather than pretending one does.** `<ui-switch>` is
a native checkbox carrying `role="switch"` and a drawing, because there is nothing else for it to
be: `<input type="checkbox" switch>` is unsupported in the engine this package's suite measures.

**And taking a drawing over is a debt, not a free hand.** `appearance: none` removes the platform's
tick, its mixed-state dash, its target size and its behaviour under forced colors in one
declaration, and every one of those is then this package's to hold — which is why a checkbox here
draws the mixed state it was never asked for, floors itself at 24×24, and names system colours in a
`forced-colors` block. That list is the price of the decision rather than a set of extras, and it is
the reason a component takes the drawing over only where the alternative is worse.

**An alert announces nothing.** `<ui-alert>` is the toast's variants in the page's flow — the
edge, the icon hidden from the tree, the message — and claims no role, as `<ui-card>` claims
none: the messages that must be heard as they arrive already have the toaster's two regions,
written before any message, which a role on an inserted element cannot supply, and the APG
warns that interruptions hinder readers with visual and cognitive disabilities. Its edge is the
toast's token, so a theme and more contrast move it as they move a toast's. `<ui-badge>` is a
word in an outcome colour, edged in it and not filled, since a fill in each outcome would need a
label no palette has, for what the word already says.

**An accordion is the APG's, not the host's `<details>`.** `<ui-accordion-item>` renders its header,
a button alone in a heading whose level the host sets, and its panel in one shadow root, so both
references resolve. The platform's `<details name>` would open with no script and find for
nothing, but a `<summary>` is a disclosure ARIA in HTML allows no role, heard as a disclosure
triangle, a button or a summary depending on the pairing, and a `name` groups the `<details>` of
one tree only — measured for RFC 0009 in three engines — so panels each in a root of their own
are no group, and `<ui-accordion exclusive>` keeps one open itself, a few lines. A closed panel
is still hidden `until-found`, so the page's find opens it. It is drawn as a menu is: each header
as the menu's item and an open one in the accent.

**Tabs write onto the host's elements, and hide a room of their own.** `<ui-tabs>` takes the APG's
shape over the tabs and panels the host writes, and writes the roles, the ids, `aria-controls` and
`aria-labelledby` onto them, as the menu writes onto its items, so both ends of every reference stand
in the host's tree; the tab list is a role drawn round the tabs, named by a copied string, and its
roving tabindex and keys are a few lines, as the menu's are. A panel out of sight is hidden
`until-found`, as a closed accordion panel is, but on a room of the component's into which the panel
is slotted, never on the panel: `until-found` hides only what an element holds, so a host's panel
hidden itself kept its padding, its border and its stop in the tab order, measured, and a host's
`[hidden] { display: none }` reset, which normalize.css and Bootstrap both ship, would take it from
the find. A room for each panel means slots assigned by hand, and so a watch on the host's children,
which draws the tabs again as one is added, removed or moved to another slot. The selected tab takes
the accent as a mark of the component's under it, whose foot flares into the frame round the panels.

**A breadcrumb's separators are drawn and never heard.** `<ui-breadcrumb>` slots each link the host
writes into a list item of its own, by hand as the tabs slot their panels, in a `<nav>` named by
`label`, `Breadcrumb` unless a page writes another, as `dismiss-label` is; the last link takes
`aria-current="page"`. Each separator is generated content with an empty alternative text,
`content: '/' / ''`, so a reader is handed the links and nothing between them, as Chromium's
accessibility tree shows, and an item lays its separator and its link side by side, so a trail wraps
between links and never inside a pair. Wrapped, its lines lie one against the next, where WCAG 2.2's
2.5.8 saves no target by its spacing, so each link is no shorter than 24px, as a menu's item is.

**A popover is what its host says it is to a reader.** `<ui-popover>` is the menu's arrangement
round any content: its trigger and its panel in one root, the panel `popover="auto"`, hung from the
trigger as the menu's is and as wide as what it holds, so it turns at the screen's edge rather than
narrowing. RFC 0009 left its reading to its pull request, and the libraries a host compares it with
split, a disclosure in one and a dialog in another, so the host says which by `kind`. A disclosure,
the default, leaves the focus on the trigger, and Tab goes into the panel by the platform's own
popover order, measured across the root. A dialog that is not modal is named by its trigger's text
unless `label` names it, and takes the focus to the first control it holds, which the platform's
own dialog does not: shown as a popover it focused itself, and never what is slotted, measured.
**The focus comes back to the trigger where the reader was inside as the panel closed**, which is
read as the panel starts to close, so an Escape that closes a menu in the panel decides nothing,
where the menu's own reading, a flag Escape sets, would have kept one for the panel's next close.

**Where the focus starts in a dialog is the one part of `showModal()` the element does not leave to
the platform** (#492). The HTML standard looks for it among what the `<dialog>` holds in its own
tree, and what a host writes is slotted, in another: Firefox 155 and WebKit 26.5 left the focus on
the `<dialog>`, a <kbd>Tab</kbd> short of the first control, and Chromium 153 looked through the
slots but passed by an `autofocus` on a component. The standard's rule is an open question,
whatwg/html#9245, so the element waits for none of the three: it takes the focus to what is marked
`autofocus`, else to where <kbd>Tab</kbd> would first stop, by the walk a popover's dialog takes it
by, `src/start.ts`. What it holds is out of sight while `showModal()` runs, so the platform gives
the focus to the `<dialog>` and to no control the reader is not headed for: a field focused and left
on the way would be blurred, which a form's page may read as one left empty. A dialog longer than
the screen opens at its first control, as the platform's does, and a title marked `autofocus` is how
a host opens it at its start, which is the APG's advice.

**A progress and a meter keep their element and draw their own fill.** `<ui-progress>` and
`<ui-meter>` render the platform's `<progress>` and `<meter>`, so the role, the value a reader hears
and the indeterminate state stay the platform's. What the platform draws there does not survive a
theme: each engine paints the value through pseudo-elements of its own family, a selector list
naming both families is dropped whole by an engine that knows one, and Firefox lays its bar out
rather than styling it, so a fill painted there jumps where the other two move it — measured for
RFC 0013. So the engine's bar is drawn in nothing, and the fill is a box of the component's over the
track, as wide as the share it writes. The meter reads its region off `low`, `high` and `optimum` by
the HTML standard's rule, since no engine says which region it drew, and draws it in the outcome
colours. The track is edged in a field's boundary colour: the muted surface it is drawn in stood at
1.03 to 1.52:1 beside the page, measured over every palette, and its end is what the share is read
against.

**A slider's value is settled before it is drawn.** `<ui-slider>` renders the platform's `<input
type="range">` beside its label and joins the form as every field does, so its keys and what a
reader hears of it are the platform's. The platform holds a range's value within its bounds and on a
step, and at its midpoint where it was given none, and the element needs that value as it draws, for
its reading, its form value and the run up to it: read off the drawn range, it would take a second
render. So it reads the value off a range of the same bounds that the page never draws, and the same
range, taken to either end with no step, reads the two ends the run is measured between. Each range
is given its bounds before its value, since a value given first stays where the default bounds held
it, measured in the three engines. The run is the engine's in Firefox, through
`::-moz-range-progress`, and an image the component sizes in Chromium and WebKit, which have no
pseudo-element for it; each family's pseudo-elements take rules of their own, as the progress found,
so what they draw in is written on the range as custom properties, which a state and forced colours
write once for both. <kbd>Enter</kbd> clicks the form's default button, as the platform's range does
in Chromium and WebKit, where Firefox submits nothing from one.

**A file field keeps the platform's button and lists what it holds.** `<ui-file>` renders the
platform's `<input type="file">` beside its label, so the picker, the keys and what a reader hears
of the button are the platform's. The button is a secondary button's box written onto
`::file-selector-button`, which takes no layer of its own, as RFC 0013 measured, so the glow a theme
lights a field with is drawn on the field's box instead, and the button answers the pointer anywhere
on the input, since a press on the platform's line beside it opens the picker too, measured in the
three engines. The element lists the files it holds, each with a button that takes it out, and
writes them back onto the input, so the platform still judges `required` and writes the message.
Files chosen again join the list where it takes several, since a list a reader takes files out of
has to be one they can add to, and the box takes files dropped whatever `accept` says, as Chromium's
own input takes them, measured. It sends an empty file where it holds none, as the platform's own
input does in the three engines, and hands its input's `change` on only where it stopped at the
root: Chromium and WebKit fire it not composed, and Firefox composed, measured.

**A skeleton holds the place of what is loading, and says nothing of it.** `<ui-skeleton>` draws
lines of text, a block or a circle on the muted surface, and is hidden from the tree by its own
`ElementInternals`, which leaves the page's attributes alone and which Chromium's accessibility tree
honours as it honours `aria-hidden`, measured; its shapes carry no text either. That something is
loading is the region's to say, by `aria-busy`, since only the page knows when to take it away. A
line of text is a line of the text it stands for, the bar three quarters of the line's height in the
middle of it, so the content takes the place the skeleton held and nothing under it moves as it
arrives, measured in the three engines. A block and a circle are sized by the page as any box is: no
custom property could carry a size a page gives one element, since a name of this package's is a
token or a name of the motion's.

**An avatar is the host's picture, and its name where the picture fails.** `<ui-avatar>` renders the
platform's `<img>` with the alternative text it is given, the name unless the page writes an `alt`,
and the initials of the name in its place where there is no picture or it fails to load, named
alike, so a reader hears the name in both; an `alt` written empty says nothing in both, as an `<img
alt="">` does. The initials are the first character of the first word and of the last, cut by
grapheme, so a letter and its accent written apart or an emoji are taken whole. They are drawn in
the accent's label on the accent, the pair a checked control's mark already holds at the text's
4.5:1 in every palette, which the floors now name the avatar in. Each size is a number of spaces,
and the initials two fifths of the circle read off it as a container, so a page sizes one as any
box, with no custom property.

**A stepper writes onto the host's steps, and says each state in words.** `<ui-stepper>` slots each
step the host writes into a list item of its own, by hand as the breadcrumb slots its links, in an
`<ol>` named by `label`, and writes `aria-current="step"` onto the host's element the reader is on,
which a reader hears as the current step. Every other step says its state after its name, in words
hidden from the eye, `done-label` and `next-label`, attributes with an English default as every word
a reader hears and the host did not write is, so the state is heard as well as drawn. The marks and
the lines between steps are hidden from the tree. The current step's number is drawn in the text and
ringed in the accent, where the prototype drew it in the accent: the accent is held at 3:1 beside
the page, as a boundary, and a number is text, which the text is held at 4.5:1 for.

**A pagination's pages are the library's buttons, and the reader asking for one is announced.**
`<ui-pagination>` renders a `<nav>` named by `label`, the list of the pages and every page in its
own shadow root, so the name, the list and the current page share one tree scope and nothing is
slotted. Every page is a `<ui-button>`, the current one a primary marked `aria-current="page"`, so a
page takes the button's look, its effects and every theme's taste: a link where the host gives an
address, `href` with `{page}` where the number goes, and a button where it gives none, a page out of
reach a disabled button. Asking for a page announces `ui-page` with the page, and unless a listener
cancels it a link is followed and the pagination moves there, a task after the click, as the button
acts on its form: moved in the click, the list was drawn again before the platform read the link
pressed, and the platform followed the next page's address, measured. Cancelled, the pagination
stays and no link is followed, for a page that moves by script. The list keeps its length, seven
pages once there are more than six where the prototype grew from four to seven, and every number and
every gap is as wide as the widest, laid unseen in each, so the page back and the page on stay under
the pointer as the reader pages through, where a gap narrower than a page moved them as a second gap
came. Each page is heard by `page-label`, `Page {page}` unless the host writes its own, so the word
stands where the page's language puts it.

## The browser floor

**Chrome and Edge 144, Firefox 148 and Safari 26.2, on iOS as well**, and the same numbers on
Android. It is where everything renders as it was measured — the contrast floors, the focus ring and
every drawing the suite asserts — and the features `src/` uses with nothing to fall back to set it:

| Feature                                                         | Chrome | Firefox | Safari              | Without it                                                                   |
| --------------------------------------------------------------- | ------ | ------- | ------------------- | ---------------------------------------------------------------------------- |
| anchor positioning — the tooltip and the menu                   | 144    | 148     | 26.2                | the overlay at the screen's corner                                           |
| `popover` — the tooltip, the menu, the toaster                  | 114    | 125     | 17, and 18.3 on iOS | the overlay never opens; before iOS 18.3, a tap outside leaves the menu open |
| `ElementInternals.states` — the checkbox, the switch            | 125    | 126     | 17.4                | writing the checked state throws                                             |
| `light-dark()` — every colour token's two schemes               | 123    | 120     | 17.5                | a colour that reads one is unset                                             |
| relative colour syntax — the accent's label, the shipped themes | 125    | 128     | 18                  | the same                                                                     |
| `@starting-style` — the dialog's and the toast's entrances      | 117    | 129     | 17.5                | no entrance                                                                  |
| `backdrop-filter` — the raised surfaces                         | 76     | 103     | 18                  | no blur behind a raised surface                                              |
| `scrollbar-gutter` — the dialog's scroll lock                   | 94     | 97      | 18.2                | the page shifts by a scrollbar's width while it is locked                    |

**Anchor positioning's numbers are the releases that fixed it, past the ones that shipped it.**
Written alone, as the tooltip's `block-start` is, `position-area` let the tip run off the screen
before Chrome 144 and Firefox 148, and left `inset: auto` unresolved, the tip at the corner, in
Chrome 130 to 142, Firefox 147 and Safari before 26.2 — #300's reading of the two engines' bugs.

**It is the floor where every component works as measured, not the lowest one where nothing
throws.** That one is Chrome 125, Firefox 126 and Safari 17.4, the `popover` and states rows: below
the floor a colour token can resolve to nothing, which takes the contrast floors with it, and an
overlay with no anchor rules sits at the screen's corner. Nothing below the floor was measured.

**A feature newer than the floor either leaves a component as it was where it is missing, or raises
the floor.** The select's drawn list sits under `@supports (appearance: base-select)`, and an engine
without it keeps the system's list, and a tooltip's tip is typed only under
`@supports selector(::highlight())`, so an engine without highlights shows it whole. RFC 0004's
motion effects will draw under container style
queries, which need Chrome 111, Firefox 151 and Safari 18: inside the floor, Firefox 148 to 150
lacks them, and keeps each component's own motion.

**The floor moves as an ordinary change.** A feature that raises it enters `src/` in a pull request
that moves the floor here and in [README.md](README.md), and names the new floor in its title, which
is what the changelog carries. It is not marked as a break.

**Nothing in CI checks it.** The suite runs in Chromium alone, and the CSS lives in Lit's templates
inside TypeScript. `tests/manual/browser-floor.mjs` is the check a person runs: it finds what each
feature `src/` uses needs, by web-features' compat keys, and says whether the floor still follows.
These numbers are web-features 3.44.0's, and the step reproduces them from `src/`.

## A relationship needs one tree scope

Where a component wires an ARIA relationship between elements — a label to a control, help text to
`aria-describedby` — **every end of it is in one tree**, and which tree follows from who owns the
elements.

Not a preference. An IDREF is resolved _within_ a tree scope, and a shadow root is one of those: a
`<label for>` inside a component's shadow root leaves a slotted `control.labels` empty, and an
`aria-describedby` pointing in resolves to nothing. Measured in the browser the suite runs in, both
ways round.

**So two arrangements work and one does not.** Both ends in the host's tree, with the component
generating the ids and pointing them at each other; or both ends in the component's, rendered
together. What fails is one of each.

This section used to say _ARIA association is light-DOM only_, which was the middle arrangement
measured correctly and read too broadly: what strands a slotted control is the label staying
outside, not the control being inside. RFC 0005 measured the other shapes and moved every form
control here to the second arrangement.

**Where a component owns _both_ ends, the relationship goes inside**, and `<ui-menu>` is the
first that does, `<ui-popover>` taking its arrangement round any content. A menu button's `aria-haspopup`, `aria-expanded` and `aria-controls` all point from a
trigger at a panel, and both are elements the component renders — so they share one tree scope, the
IDREF resolves, and a consumer has nothing to miswire. That is not an exception to the rule above
but the same rule read forwards: the elements in a relationship must be in one tree, and which tree
follows from who owns them. The menu's _items_ stay slotted, because they are the host's controls
and what binds them is containment rather than a name.

**`<ui-checkbox>` and `<ui-switch>` are the second arrangement in full**, and they are what
reversed the reading above. Each renders a real `<input type="checkbox">` inside a real `<label>`
in its own shadow root, so there is no IDREF to strand — a label that _contains_ its control needs
none — and the toggle, <kbd>Space</kbd>, the click target over the text and the rule that a link
inside a label follows the link all stay the platform's. What moved is form participation, not
accessibility: an `<input>` in a shadow root has no form owner, so the element joins the form
itself through `ElementInternals` and answers for the value, the validity and the three form
lifecycle callbacks.

**Containment is the one relationship that does cross, and `<ui-toaster>` is what made the
distinction concrete.** An IDREF is resolved inside a tree scope, which is exactly what a shadow root
is one of — so a reference fails. A live region is not a reference: it holds whatever is _inside_ it,
and the accessibility tree is built from the flattened tree, where a slotted element really is inside
the slot's parent. So the toaster's two `aria-live` regions are rendered in its shadow root and the
toasts stay in the host's tree, slotted into them — which is the arrangement this section forbids for
a label and permits for a region, for a reason and not by exception. The rule is about how the
relationship is _expressed_: by name, or by position.

**Where the platform's own association cannot reach, the ARIA one is used instead**, and
`<ui-radio-group>` is what made that concrete. `<label for>` reaches a **labelable** element and
nothing else, so a group — an element with a role — is named by `aria-labelledby` rather than by
`for`. The order is the rule rather than the mechanism: `for` wherever it works, because it names
the control _and_ makes the label a click target for it, and a reference only where it cannot.

The group renders both ends now, so the reference resolves in one scope and the choice is visible
in one file: **the set** is named by reference, and **each option** by containment, its label
wrapping its control with no id anywhere.

**It binds the control itself, not only the text around it**, and `<ui-input>` is what made that
concrete — twice, in opposite directions. A styled text field is the obvious candidate for
rendering the `<input>` into a shadow root, and measured there it was an axe `label` violation at
critical impact with an `aria-describedby` that dangled. The library was built on that measurement:
the control stayed the host's own element, and the component was a box around it.

**The measurement holds; the conclusion drawn from it did not.** The label had been left in the
host's tree, so it was one end on each side — the arrangement this section names as the one that
fails. Rendered _together_ with the control, a `<label for>` and its `aria-describedby` resolve
cleanly, in all three engines. Every form control here now owns both ends of its own relationship:
`<ui-checkbox>`, `<ui-switch>`, `<ui-input>`, `<ui-textarea>`, `<ui-select>`, `<ui-radio-group>`,
`<ui-slider>` and `<ui-file>` render their control, their label, their help and their message into
one shadow root, and a host writes the tag and its attributes.

**What that costs is `ElementInternals`, and it is smaller than it looks.** A control in a shadow
root has no form owner, so the element joins the form itself and answers for the value, the
validity and the three form lifecycle callbacks. **Constraint validation is not reimplemented** —
the rendered control is a real one, so it still computes its own `type="email"`, `min`, `pattern`
and `required`, and the element hands the whole `ValidityState` over with the message the engine
wrote. `change` is re-dispatched, being non-composed; `input` is not, being composed.

**A form is acted on from inside it too, and that half was missing until #379.** The form owner a
control in a shadow root lacks is also what a click on a `<button>` submits through, and what the
platform's implicit submission starts from when <kbd>Enter</kbd> is pressed in a field. So
`<ui-button>` joins the form as the fields do and submits or resets it as its `type` says, and each
field hands <kbd>Enter</kbd> on to the form's default button, or submits a form with no button from
its one text field, as the native control would: `src/submit.ts` keeps the rules, measured against
the platform's own controls in three engines. **What no component here can be is a submitter**: the
platform takes only a real submit button there, so the `submit` event reports none, and a
`<ui-button>` puts its own `name` and `value` among the entries while it is the one submitting.

**A form the browser restores is the one the reader left**, which took two decisions (#380). Each
field saves a state of its own through `setFormValue()`'s second argument, what brings it back as
it was rather than what it submits: an unticked box submits nothing and a select with no choice made
submits the declared one, and neither is the state. And each takes back only a state it wrote,
because Firefox hands a form-associated element the state another saved where the two joined the
form out of tree order — measured with two plain elements and no library, so a field cannot stop
it. `src/state.ts` marks a state with the field's tag and `name`; one the mark does not open is
refused, which leaves the field as its markup declares, as a reload does in Chromium and WebKit.
A field of files saves them in a `FormData` after its mark, which only Firefox hands back whole:
Chromium restores no state of a form-associated element that is not text, and WebKit drops the
files from one, measured (#529), so there a file field comes back empty, where the platform's own
file input comes back with its files.

**A `<fieldset disabled>` reaches every element here through `:disabled`, never through its
attribute** (#382). The platform tells a form-associated element whether it is disabled by its own
attribute and a fieldset together, and the fields once wrote that into their `disabled`, which
reflected it: the attribute the fieldset left kept each field disabled once the fieldset was
enabled again, and nothing called it back. So each element writes its own `disabled` onto the
attribute before it renders and gives its controls `:disabled`, which takes both. The attribute
stays the host's, and `disabled` reads `false` under a disabled fieldset, as on a native control.

**A button that cannot be used now keeps its stop.** `disabled` takes the focus from the reader
who pressed a button, to `<body>`, in all three engines, measured for RFC 0010. So a `<ui-button>`
the page marks `aria-disabled="true"`, and one that is `busy`, refuse a press without it: the click
is cancelled before any listener hears it, no form is acted on, and their own button carries
`aria-disabled` for the tree. A busy button is drawn as it rests rather than faded, and after a
second — Spectrum's, so a quick task flashes nothing — draws the indeterminate ring of a
`<ui-progress>` in its label's place and joins a word to its name. What a reader hears of that
change is the reader's, which a person measures.

**A button given an address is a link, drawn as the button is.** `<ui-button>` takes an `href`,
which RFC 0010's catalogue priced and left out and RFC 0009's pagination asked for: it renders an
`<a>` in its `<button>`'s place, under sheets that name the two together, so a page of a pagination
takes the button's look, its effects and every theme's taste, and what it does is the platform's. It
acts on no form, turns as no toggle, and is pressed by no Space, which follows no link. A link has
no state for `disabled`, so a disabled one is the disabled button. One that refuses a press and
keeps its stop, busy or marked `aria-disabled`, stays a link and loses its address while it refuses,
so nothing follows it, from a middle click or the context menu either, which no click the element
cancels reaches. What it is the current one of is written on the control, as `aria-current`, the way
`pressed` is written as `aria-pressed`: written on the element, it would stay on a generic round the
control, which Chromium keeps in the tree, measured for RFC 0009, and a reader could hear it twice.

**The attribute pass-through is a declared API rather than a forwarding table.** Each element
declares the attributes it accepts, and the objection this shape used to answer — _no pass-through
list to fall out of step with `type`, `inputmode` or whatever comes next_ — is answered differently
rather than dodged: the list is the component's interface, which is where a design system's
attributes live anyway. A denylist that forwarded everything else was the alternative, and it is
not stable in the way it looks: `id` would collide with the label's `for`, `style` would apply
twice, and an `aria-describedby` written on the host would dangle across the very boundary this
section is about.

**One element could not take the shape, and that is measured too.** `<ui-select>`'s choices cannot
be slotted `<option>`s: a `<slot>` inside a `<select>` assigns the nodes and the select sees none of
them, because `HTMLSelectElement.options` is built from its own children rather than from the
flattened tree. So the choices are `<ui-option>` and `<ui-optgroup>` — declarations that draw
nothing, from which the platform's own elements are built. That is the first time this library has
added an element to say something rather than to show something, and it was the platform's refusal
that asked for it.

**`<ui-field>` was what all of this left behind, and it is gone.** It existed to point scattered
ends at each other, and no control in this package has scattered ends any more. What remained was a
wrapper for a control **you** wrote — an element the package itself never reached for, which every
change to the ARIA story then had to be analysed against. Keeping it cost nothing on any single
day and something on every one of them; removing it is #138.

**A reference cannot reach in, so the text is handed over instead.** The rule this section states
for a component's own relationship holds just as firmly against a component _outside_ it:
`<ui-tooltip>` writes `aria-describedby` from the host's tree, and an IDREF crosses a boundary in
neither direction — so a tooltip on an element that draws its own control used to describe a node
the reader never lands on.

**RFC 0006 answered it by moving the sentence rather than the reference.** The tooltip dispatches a
cancelable event at its trigger carrying the tip's text; a component that accepts it renders the
text into its own shadow root and points its own control at it, which puts both ends of the
reference in one scope by the mechanism `help` already uses. A component that does not accept it is
left alone and says so in the console.

**The handoff is deliberately not public API.** The platform is solving this — Reference Target
would let a component nominate the node a reference aimed at its host resolves to, at which point
the tooltip's existing `aria-describedby` starts working and the handoff becomes deletable. An
internal protocol is a deletion where a published property would have been a deprecation cycle.

**Every control here takes it**, which is what made `help` stop being the answer to _where does
supplementary text go_. A line under every control is a layout decision this library was making on
a host's behalf, in four elements and not the other four; a tip is the same sentence, read when it
is asked for, available on all eight. `help` stays for the case a popover cannot serve — two
instructions read together, or one read beside a neighbour's error — and that is a capability
rather than a recommendation. #156

**Where a trigger's place is fixed, the tooltip is written inside it.** A menu takes an item only as
its own child, so a tooltip written round an item took it out of the menu: drawn as the browser's
own button, passed over by the keys, and a button in a `role="menu"`. Written inside the item, round
its label, a tooltip describes the button or the link it lies in, which is what the reader points at
and focuses, and the tip is shown from it, which anchors the tip with no name to collide. A tip
inside its trigger costs two things a tip beside it does not: its text joined the trigger's name
while it showed, in all three engines, and a click on it clicked the trigger. So the tip is hidden
from the name, which the description still reaches, and a click on it is kept from the trigger.

## Glyphs are adopted, the delivery is owned

The icons come from [Lucide](https://lucide.dev), vendored under its ISC licence; `<ui-icon>`, the
registry behind it and the accessibility contract are this repository's.

**This is the build-versus-adopt rule aimed at the axis that actually carries cost.** RFC 0016 turned
that question on accessibility and interaction behaviour, and neither exists for an icon — there is
no APG pattern for drawing a padlock. What a glyph set costs is volume and optical consistency:
hundreds of marks on one grid at one stroke weight, each corrected by eye. That is designer-months
with no differentiation at the end of it, so drawing our own was an easier reject than Zag's was.

Adopting gives up no source. Under ISC the SVGs are copied in and are ours to edit, with no upstream
to fight — the copy-in model RFC 0016 wanted for components and could not have.

**A glyph module carries the geometry alone.** Every Lucide SVG has the same wrapper — 24 grid,
`fill="none"`, `stroke="currentColor"`, one stroke width — and that wrapper belongs to the element,
which is what keeps the grid, the stroke and the colour one decision rather than two thousand.

**The glyph is selected by an attribute, not by a value passed in**, and that follows from the first
decision in this document: a page that only emits tags has no way to hand a component a value. So
importing a glyph module registers it, and `<ui-icon name>` starts working. The price is a global map
of names and one silent failure — an unregistered name draws nothing — which is why the element says
so in the console rather than leaving a blank box: once the page has loaded, since a glyph a later
script imports registers after the icon is first drawn (#399).

**A mark the set does not have is slotted rather than registered**, and gets the adopted grid's
stroke, caps and colour applied to it — so a brand glyph is indistinguishable from a vendored one,
which is the condition under which drawing your own is worth doing at all.

**An icon sits on the middle of its line of text, and a control fits it to its label's line.** The
icon stands on a baseline of its own, the one a line of its text would have, centred on the glyph,
so it stays with that text however the line around it is laid out, and opens the line as far as
its size and no further. A rule holding it to the line's top lost its text in a line something
taller had opened, and margins written for every icon drew a larger one over the lines beside it.
A control is the one place a line must not grow, so the button and the menu hand the icon a fit,
which takes it to the line's height by its margins: the button on an icon written in it, so a
layout of the host's inside it is left alone, and the menu through its trigger's label and each
item, which are the host's own elements and which no selector of the menu's reaches inside. #393,
#395

## The accessibility bar

**Every component meets WCAG 2.2 AA and conforms to its WAI-ARIA APG pattern.**

Verification is two-layered, because automated tooling catches only a fraction of failures:

- **Automated**, and wired into the `test` verb: axe-core runs over each component in a real
  browser, across the WCAG A/AA tags, and any violation of serious or critical impact fails the
  suite. Tests run in a browser rather than a DOM emulator precisely because shadow DOM, focus and
  event ordering are where an emulator and a browser disagree.
- **Manual**, and required per component: a keyboard-only pass and a screen-reader pass. This is a
  recurring cost the automated floor cannot absorb.

## One place speaks to the console

**Every line this package says in the console goes through one module, `src/console.ts`**, and
nothing else in `src/` calls the console, which `eslint.config.js` holds through `no-console`. RFC
0011 decided it once it had measured two components saying it for themselves: the icon said a
missing glyph once an icon, so a typo copied down a list was a line for each, and the tooltip said
a stranded description again at every edit of its tip, neither with a code.

**A line is said once a page for each code and cause**, however far apart its repeats come. It
starts with its code, ends with a link to the code's entry in `docs/console.md`, and hands the
element over for the devtools to reveal. It takes the console's level that says what it is: `warn`
for a mistake of the page's, `info` for what the page asked to hear, `error` for a failure of the
package's own and never a mistake of the page's. **A page quiets a code, a level or all of it**
with `data-ui-quiet` on any element, as it chooses a density on a region: what is inside it, across
the shadow roots it is drawn in, and on the root the whole page, read at every line.

**A console that speaks too often is one nobody reads**, so a line speaks unasked only for a
failure the page cannot see otherwise: silent, known the moment it is written, and out of axe's
sight. **The rest is `diagnose()`**, an entry of its own, `@rak200/ui/diagnose.js`, which a page
asks once it is done, since what is missing as a component connects may still arrive. It returns
what it finds as data, logs it at `info` only when asked and only what the page has not heard, and
leaves to axe the names axe reports. `tests/silence.ts` fails any test on a console call it did
not expect, and every story and every example in `docs/` is diagnosed with its log on as it
mounts, so a component written wrong in either fails the test that mounted it.

## A page's policy refuses no style

**No component writes a `style` attribute.** Under a content security policy whose `style-src`
leaves out `'unsafe-inline'`, which many sites send, the browser ignores every one, whoever writes
it, and leaves alone what a script writes through the `style` property. Lit writes a template's
`style=${…}` as the attribute, and a `styleMap()` too as it is first drawn. So on such a page a
progress was empty and a slider full until the value changed, the sentence a tip hands its control
was on the page, and a button broken by the shatter pushed the page down. A template writes an inline
style with `styled()`, from `src/styled.ts`, and a script through the property. #610

**`tests/policy.test.ts` holds it on a page that has one**, a frame in which every example in `docs/`
is mounted and anything refused fails the test, because no other test could see it: the suite's own
page has no policy, and what a component tells a screen reader was right all along. What a policy has
to allow all the same is images, a tick's and the rain's, and
[docs/policy.md](docs/policy.md) says so to a page that sends one.

## Every visual decision is a token

Colour, radius, spacing and motion are CSS custom properties with fallbacks, so a host restyles the
kit without forking it. Components read `var(--ui-*, fallback)`; a hardcoded value is a decision a
host cannot override.

Tokens are also the single source of truth that keeps a native shell reachable later, which is why
they exist from day one rather than being extracted once something needs them.

### The set splits into grounds and derivations

A **ground** carries a literal value and is declared at `:root`. A **derived** role carries a
formula — `color-mix()` over the grounds — and is declared nowhere: it lives in the `var()` fallback
at the point of use.

That placement is the whole of it, and the alternative was measured rather than argued about. A
derivation written beside its grounds resolves **once**, against the grounds in force there, and
freezes — a dark subtree then inherits the light mix, and a themed region inherits the untheme'd
one, with nothing anywhere to read. In the fallback it resolves against the grounds in force at that
element instead, so a hover colour follows a scheme and a theme without either restating it.

The price is real and is stated where a consumer meets it: a derived name is **write-only**. You can
override one; nothing can read one back. What it buys is an override surface a host can hold in
their head — change the accent and its label, its hover and its pressed colours follow, rather than
being one more name each. The label joined the derivations with RFC 0003: as a ground, a host's
accent beside the default label was a pair nothing measured, and as the accent's own pole it reads
on every accent a host can pick. **The primary button has four names of its own**, which compute what
the accent's do, from the accent: a theme can then fill the button apart from the checked controls,
which Glass needs, and the price is that overriding the accent's derived names no longer reaches the
button — a formula reads grounds only, so the button's names cannot point at the accent's.

### A theme and a scheme are two axes

A **scheme** is the light or dark rendering of whichever theme is in force, selected with
`color-scheme`, with each ground carrying both of its values in one `light-dark()`. A **theme** is a
named set of decisions, selected with the `data-ui-theme` attribute. They are independent: two
themes cost two blocks rather than two blocks plus two guarded media queries, and a whole theme is
three grounds.

**The package ships themes, as data a host opts into** — RFC 0003. Only a shipped theme is
measured: the contrast floors run over every palette this package ships, in each scheme and under
the reader's contrast setting, and a palette a host writes from a description is exactly the one
nothing measures. A theme is the object `defaults` and `darkScheme` already are, rendered by
`themeStyleSheet()` and never emitted by `tokenStyleSheet()`, so no host pays for a theme it does
not select. Two wanted themes became something every palette does instead: the accent's label is
derived, so a host's own accent gets a legible one, and `prefers-contrast: more` is answered in the
token layer, so a reader's setting does not depend on a host shipping a picker.

### More contrast is the reader's setting, answered once

`prefers-contrast: more` is answered where reduced motion is, in the token sheet: the text, the
surface, the accent and the focus ring go to black and white, what floats over the page is edged in
the text, and the states are written out as values, because over pure black a mix toward the text
barely moves. The outcome colours stay — an
error that turned grey would stop saying it is an error. The written states are declared at `:root`
and reach under every theme, so a theme's own answer declares its states or hands them back to
their formulas with `initial`, which `themeStyleSheet()` writes for it.

**A theme that lets the page through stops when the reader asks for more contrast or less
transparency** — Glass, under RFC 0003. Its translucency is data of its own, set apart from its
values, and `themeStyleSheet()` stands it down under either setting: each name goes back to the
theme's opaque value where it gives one, or to its default. Set apart rather than reset, because
the accent is a ground: `initial` would hand a translucent accent back to the default palette's blue
rather than to the theme's own slate, so the opaque value has to be the theme's to write.

**A translucent surface is measured over a page, and the page is the host's.** What rests on glass is
read against the glass and whatever is behind it, and black and white bound a page that follows no
scheme, which no host draws. So Glass states the page it holds over — no darker than `#cecece` in
the light scheme, no lighter than `#363636` in the dark — and the floors run there, each scheme on
its own limit: one step past it, the error message and a secondary button's hover fall under their
floors. That
is a condition on the host, documented with the theme, rather than an opacity raised until any page
passes, which leaves the glass reading as milk.

### Density is a third axis, chosen on a region

**A page that holds a lot makes a region of it compact** — RFC 0008 — with
`data-ui-density="compact"` on any element, and every component under it answers: the space at its
compact step and the text a step smaller, each a ground of its own, so a host retunes compact as it
retunes the default. There is one level, and the axis moves neither the theme nor the scheme.

**The space token alone is not a density.** Brought down far enough to matter, it narrowed every
tooltip and shortened every textarea, left the text as it was, and could not reach the checkbox, the
switch or the radio, which already stood on the 24px WCAG 2.2's 2.5.8 asks of a target. With the
text a step smaller beside it, the space comes down only a quarter, to 0.375rem: at 0.25rem a menu's
item came to 23px, and items sit one against the next, so the criterion's spacing exception does not
save them. A menu's item takes the floor itself, so a host's own compact space cannot take it under.

**The text is written once, on the region, and never on the root.** Written on every component, it
compounds where components nest — a button in a card two steps down. Written on the root, it moves
`rem`, which the space token is written in, and every length a host wrote in it. So the sheet writes
the size on the outermost compact region alone, and on `<body>` where that region is the root; the
space it writes on every region, since a length in `rem` does not compound.

### Motion is tokens, and reduced motion is one rule

Components read a **purpose** — `--ui-duration-state` — over a scale named by ordinals with gaps, so
inserting a step later is additive rather than a rename. `prefers-reduced-motion` is honoured once,
in the token layer, and collapses every duration to `0.01ms` rather than to zero — at zero a
transition still lands but fires no `transitionend`, so anything awaiting the end of one waits
forever, and only for the people who asked for less motion. It takes every loop's count to one round
as well: a count is a category of its own, `--ui-iteration-*`, since with its period alone collapsed
an infinite loop runs on in all three engines.

That is the argument for motion being tokens at all, and it is stronger than the theming one: a
hardcoded `150ms` is not merely un-overridable, it is an accessibility defect that every component
would otherwise have to fix on its own.

**One loop is slowed rather than collapsed: the indeterminate progress's**, whose motion is the
message — a band that stopped would read as stuck, the case WCAG's understanding of 2.2.2 names as
motion that is essential. Its periods are no token, as the toast's dwell is none, and for a reader
who asked for less motion its band crosses three times slower and its spinner turns three times
slower. It reads the collapse off the count the collapse takes to one, and the reader's setting off
the media query, which an engine with no container style query still reaches. RFC 0013 chose it over
a band that fades, which fell under 3:1 against the track at its faintest.

### Which effect runs is the consumer's

A component answers the pointer, the focus and a press with an **effect**, and which one runs is a
custom property written per moment — `--ui-motion-press-move: squish` — inherited, so the page, a
region, every instance of a component and one instance choose apart and the narrowest wins
(RFC 0004). **Every instance of one component chooses under the component's own name**,
`--ui-motion-card-hover-fill`, read before the name every component shares and outweighing it
wherever each is written, as a component's own taste outweighs the page's. A rule on the component's
type was the scope RFC 0004 measured, and it reaches what the component holds as well, since a moment
has one name on every component: a card's lit every button and field in the card, and nothing a
consumer can write lets a value from above through while stopping the card's own (#404). **What an
effect is stays the package's.** The ring nothing delays, the press that lands
with the finger and the text kept at 4.5:1 are written into each effect, and a choice picks among
effects rather than retuning one. **Where a light passes under a field's text, the text takes a
halo**: the fill made opaque, round each letter, for as long as the light plays. The placeholder's
colour clears 4.5:1 at rest and no more, so the shimmer's sheen took it to 2.8:1 and the flash's
danger to 3.49:1. A halo that fills the letters' inner details is the text's background, WCAG says,
so the text keeps its rest contrast while the light still shows round it. It is a tool rather than
an exception, and an effect refused for the contrast it took from text may be measured again with
it. **A drawn control's flash is the field's**, a fifth of the danger mixed into the surface, so the
two look alike, and it is kept over what it takes: at each round's start a full control's mark is
all but lost against the tint, 1.05:1 at the least, and an off switch's thumb falls from 3:1 to
2.31:1, until the round fades. Mixing the danger into the accent kept the mark at 4.57:1 or more,
and RFC 0004's one flash was chosen over it. **A drawn control's sheen lies under its mark**, as
a button's under its label, which holds the mark at 5.82:1 or more where over it the mark fell to
2.47:1; a switch sweeps none, since its thumb is a layer of the background a sheen could only pass
over, and an off thumb fell from 3:1 to 1.06:1 under any band.

**An effect is one colour on every component**, within a theme and a scheme: a shadow, a light under
the pointer or a glow is on a field, a card and a toast what it is on the button beside them, and
how far it reaches is what follows the size of what draws it. `tests/effects.test.ts` reads each off
every sheet that draws it, so one that drifts fails there. A component departs from that where its
contrast asks it to, or what it is does. A fill that is the accent or the danger takes a hover
colour of its own, and a light moved off it: on a button white or black, whichever way that hover
colour goes, since the accent moved a fifth of the way to a pole stood no more than 1.15:1 off it,
and 1.01 off Matrix's green. A table's row takes a veil of the text, since the hover colour was too
near a stripe. And **a card takes less of the button's light**, since what is written on it is its
host's: as strong as a button sweeps it, the light took the card's muted text to 2.12:1, and the
halo, which everything a card holds inherits, would ring a light label on a fill of its own in the
card's colour. Two thirds of what a button takes under the pointer leaves every shipped palette's
text and muted text at 4.5:1 in the dark. In the light scheme the light darkens the ground, where
the muted text has nothing to spare, so the card takes its tint there. It takes its tint over glass
too: on Glass's own dark page two thirds of the light moved a card by 1.16:1, and the tint, at least
0.6 opaque over a glass that lets the page through, moves it by 1.34:1 in the light's own colour.

**A surface is raised as a button is**, on a button's drop at twice its size. RFC 0004's prototype
raised the card and the toast on a near black drop on a dark page, so they darkened the page there,
where every control that rises lights it in the accent. The theme's lift, which each drew a second
time as it rose, is left out: Glass's is a shadow on a dark page, over which the light came to 1.12:1
off the page where a button's came to 1.24:1, and its highlight turned the toast's edge white along
the top.

**A drop on a dark page is a light, as strong as the shadow is on a light one.** A control's drop
kept its near layer black there and its wide one at 0.45 of the accent, and under the default theme
it changed the page a third as much as in the light scheme. So both layers are the accent's, at 0.4
and 0.6. A surface's drop is twice as wide and changed about as much in both schemes already, so it
stays as it was.

**A sunk shadow is black on a dark page too, and what it falls on changes.** On a secondary, whose
fill is near black there under the default theme and Matrix, it hardly showed. A light of the accent
in its place did show, and raised the button: light along the top is what a thing that stands out of
the page has. The button's own edge is such a light on a dark page, so the shadow falls on the top
of it as well, and takes it to 55% of its colour; and the fill goes to the hover colour, over which
a theme already holds the label. The pressed colour showed the shadow better, and the light of a
scan or a shimmer over it took Matrix's label under 4.5:1. Neither changes where a theme has its
own: Glass softens the edge and lets the page through the fill, so the shadow shows there by itself,
and an opaque fill under it took the glass away.

**A field and a toast take the button's light whole**, and see to what they write under it. Theirs
was the card's tint: over a white page it moved a field by 1.04:1, which nobody saw, over any other
it lit a toast white where a button darkens, and in the dark it was wider and fainter than the light
on the button beside it. The button's left a field's placeholder at 3.73:1 at the least and a toast's
icon at 2.68:1, so each takes some of the text's colour in as the light comes, a quarter for the
placeholder and for what the box holds beside the control, and a tenth for the icon, in the light
scheme alone. The halo is for a light that passes, where this one stays for as long as the pointer
does, and over a fill a theme lets the page through a halo held that long is a white line round every
letter. The light gives way to a button in the field or in the toast while the pointer is on it: it
hid the fill their own buttons are read by there, and came through the page's.

**A card's pieces are a filter over it, not copies of
it**: the prototypes cut a card from thirty-six copies, and a copy of what a host put in a card is
that content again — an iframe loaded and a video played once a copy, a field in a form round the
card submitted with every copy's value, an open dialog shown as a modal by each. The filter cuts the
card as it is drawn, and its pieces fade where they are without shrinking toward the middle as the
copies did; its grain was one filter and no copy in the prototypes already, and a toast's wind
slides its pieces without turning them. A dialog's panel takes each passage whole in one step,
`--ui-duration-modal`, where a card's take as long as the review judged them: the reader waits on a
dialog both ways, and it holds the page while it comes and goes. Matrix's rain over a dialog's scrim
is a picture in the accent the page resolves, drawn on a canvas, since a picture cannot read a
token; it settles inside the five seconds WCAG 2.2.2 allows into a still wall of code, and forced
colours take it away. It is drawn ahead of the opening, in a moment the page is idle, because
drawing it holds the page: drawn as the dialog opened, it took most of the panel's entrance in
Chromium and all of it in Firefox — measured for #292. **An overlay moves, blurs and fades, and
never scales**, as RFC 0004 settled it while a script placed both overlays by their boxes: a tip
that started at 0.9 of its size landed 11px off its trigger's middle in all three engines. Its exit
is held on the page by transitioning display and overlay, which only Chromium honours for a popover,
so elsewhere a tip is gone at once. A name a component does not offer draws nothing. **`none` is
nothing**: where a component answered a moment with nothing before effects existed it keeps the
component as it was, and where it answered with something of its own — the button's colour under a
press — the component draws `none` and takes that away, while `highlight` names what it did.

**Where nobody chose, a theme's taste runs**: data beside its palette, and the default theme's
stands under every theme, as its values do. That makes it the package's motion. On a page that
inserts the token sheet and chooses nothing, the button — and the menu's trigger, which is one —
rises under the pointer and at the focus, lifts at the focus, takes its focus ring glided over from
the control before it, and squeezes and sinks under a press; and a field rises under the pointer and
at the focus, its box lifting there rather than the control the reader types in, takes its ring
glided over and its label to the accent, and in error sends a band of the danger out and flashes its
fill; and a drawn control takes the hover colour in its fill under the pointer, its boundary at rest,
rises there and at the focus, lifts and takes its ring glided over and its label to the accent at
the focus, sends a band of the danger out and flashes its fill in error, and its check draws the
tick on, springs the switch's thumb over and pops the radio's dot in, as the reader makes it; and a
card rises under the pointer, rises and lifts while a focus the reader can see is on something it
holds, and fades in as it is put on the page and out as it leaves; and a toast rises under the
pointer, rises and lifts while a focus the reader can see is in it, and slides in from the page's
edge and back out toward it, the time it has left a ring round its dismiss button; and the toasts a
toaster holds spring into their place as one arrives or leaves.
RFC 0004 accepted that as the cost of having motion at all. A shipped theme's taste replaces it
moment by moment, and names `none` where it wants nothing in place of an effect; a component's own
entry outweighs a page's in either, so a theme replaces one the default theme names for a component
by naming that component's. An effect enters the catalogue with the first component that draws it,
bringing the tokens and the script it needs:
_a category arrives with the component that consumes it_, applied to an effect. **Every effect the
proposal's prototypes draw is to enter it, not only what the shipped tastes name** (#598), on every
component they draw it for and under the name they give it: a theme of a consumer's own can only
name an effect a component draws, and what the three shipped themes chose would leave it nothing
else to choose. One nobody names runs nowhere and changes no page.

**Each component draws its effects in its own shadow root, under a container style query** on the
moment. An engine without style queries matches none of them and keeps the component's own motion
— [The browser floor](#the-browser-floor). Reduced motion stays one rule: every effect moves over a
duration token, so the collapse that takes every duration to `0.01ms` takes the effects with it.

**A component reads each moment's choice once, and its effects ask for what it read.** An effect is
looked for under four names, a choice and a taste, each for one component or for all of them. Every
effect a component carries asked for the four again, and that was most of what its effects cost a
page to style, chosen or not. An effect drawn on the component itself still does, since a query asks
an element's ancestors and never the element.

**The focus ring's flights are the one thing the package lays in the page.** An outline is drawn
round its own element and moves only with it, so a ring that leaves one control and lands on
another, or jumps about its own, is a popover of the page's own, in the top layer: `aria-hidden`,
out of the pointer's way, styled on itself so the page needs no sheet, and standing in for the
control's outline until it lands. The glide flies it from the ring the reader saw last; the glitch
shakes it over the control's own; the refocus brings the control's own into focus from a blur, and
blurs it away on a second ring as the focus leaves; the trace draws the control's own round once,
the one ring that is not whole from its first frame. **The sheet decides and the script reads**: a
control hands the ring its flight, and its time, only where its query chose that flight and the
reader can see the focus. So the ring cannot fly where the sheet draws nothing — in an engine
without style queries, in forced colours — and under reduced motion it finds the collapse in the
time it is handed, never in the media query. **The shatter is read the
same way and drawn nowhere but the button**: a filter in the button's own shadow root cuts it as it
is drawn, since no sheet can cut an element, for as long as the press the sheet chose it for. **So is
the pointer engine**, which hands a control where the pointer is a frame at a time while a light
that follows it is chosen: the sheet hands it a duration it reads no other way, only where the
pointer can hover, so it finds the collapse there and follows nothing a touch screen or a reader who
asked for less motion would see. It follows a control from 96px out as the pointer nears, as its
lights fade over 96px as the pointer leaves, and measures only the controls whose sheet chose a
light, reading each sheet again a second on, since nothing reports that a sheet chose otherwise.
It lights nothing behind a modal dialog: the platform makes the page behind inert, so every pointer
event reaches the dialog, which the engine finds on the event's path and lights only what is drawn
in.
**Nor does it light what a surface covers**, a menu's panel or a popover's, a tip, a toast, or the
list of a select, which leave the page under them live, so a light there showed through their glass.
A component hands the engine each surface it lays over the page, and an element goes dark while one
lies over the part of it nearest the pointer. What stands beside a surface keeps its light, its
trigger first, since the pointer may be on its way back there. The surface on the event's path alone
would have answered only for a pointer on it: a field under a panel changed as much of the panel's
glass with the pointer 8px beside it. And the boxes are compared rather than the platform asked what
is on top of each light, which cost Chromium up to 0.8ms a light where a box costs a microsecond —
measured. Only a select's list, which has no box a page can read, is asked for, and only while it is
open.
**So is the ripple**, a circle the sheet draws and the script starts as a press lands, or as the
pointer or the focus arrives, on the time and curve the sheet hands it: a click is over before an effect drawn
under `:active` could play out, and RFC 0004's S7 measured it cut short.
**So is what plays once**, at a press or as the pointer or the focus arrives, the heartbeat, the scan,
the burst and the rings thrown past the button: the script marks the button, the sheet starts the
animation under the mark, and the mark goes once what it started is over. **What takes the button from under
the pointer waits for the click**, at a press, the rubber, the flips and the glitch. A click is a
press and a release over one element, and a button turned edge-on, or narrowed, is no longer under
the pointer that pressed it near its edge: started as the press landed, a flip lost the click of a
quick press there in the three engines, and the rubber in Firefox and WebKit — measured. Capturing
the pointer keeps a mouse's click and loses a finger's, in all three, and turns a release 160px away
into a click.
**And it leaves the button's box at rest answering**, on a span inside the button that plays the
same move the other way about, so it stays where it is on the page. The pointer's arrival needs that
as the click does: a button turned edge-on under a pointer that rests on it leaves that pointer and
comes back to it, so the arrival started over and over, and a click in the middle of it fell on the
element round the button, in the three engines — measured.
**What a press throws flies in the top layer**, as the focus ring does: a particle goes past
whatever clips the button, and in the page's flow it would widen the page. The sheet says what is
thrown and draws each particle by its place in the flock, and the script only flies them, since each
goes its own way at random, which no sheet can say.

**A ring asked for none goes only where something else says where the focus is.** `outline: none` is
how a page loses its keyboard's readers, so the name does not mean that. The sheet takes the ring
away beside an effect that stays and can be told on every button, keeps it out of sight while one
that goes is playing, under the mark that started it, and draws it everywhere else: with nothing
beside it, with an accent edge or a sunk shadow alone, each hard to see on one button or another, in
forced colours, where no light is drawn, and for a reader who asks for more contrast, since no
effect that takes its place holds a focus indicator's 3:1 everywhere. The default theme's taste
raises what the focus is on, so a page that asks for no ring and nothing else is left with that.

**A table's row is the one place a component draws its effects outside its shadow root**, because
the rows are the host's, in the host's tree, where `ui-table` already adopts the sheet that styles
them; a row's container is its `tbody`, which inherits a choice from the element and anywhere above
it, so every scope reaches it. **The row under the pointer takes a veil of the text rather than the
hover colour** RFC 0004 named: the hover colour stood 1.235 to 1.25:1 from a stripe in the dark
scheme — measured — short of the 1.25:1 a neutral state owes, where the text at the hover's own
share, laid over the row as it rests, holds 1.34:1 or more from a plain row and a striped one in
every shipped palette. And **a row the host adds glows only once its table has settled**, two frames
after it joins the page, since a sheet's entrance is drawn for every element as it is first styled,
and the rows a table arrives with are not rows anyone added.

### A shadow follows the scheme only through its colour

`light-dark()` takes **colours**, so a ground whose value is a shadow has no dark value beside it
the way a colour does — and elevation is the first such category to arrive. `--ui-elevation-100`
is a `box-shadow` in one colour for both schemes, and on a dark page it does almost nothing: it is
black at a low alpha, and black on charcoal is black.

The answer is at the component rather than in the token layer, because that is where it can be
judged: `<ui-card>` draws a **boundary** as well as a lift, and the boundary is derived — it mixes
toward the text, so it is correct in both schemes by construction. The shadow is the light scheme's
cue; the edge is what both schemes have.

**What cannot follow the scheme is a shadow's geometry, not its colour.** A whole shadow in
`light-dark()` is refused by the parser, but the colour inside one can be a `light-dark()` pair, and
the colour is the part a scheme has reason to change — RFC 0003 measured both. That is how Matrix's
glow follows the scheme through the same `--ui-elevation-100` the card reads, with no second axis in
the emitter.

**A control's glow is written in `currentColor`, and the control decides what that is.** Matrix
lights an invalid control in the danger and every other one in its green, and a theme declares its
values on one element above all of them. A variable inside a custom property is resolved where the
property is declared, so a glow that named its colour through one would reach every control already
green, and an invalid one could not turn it red — measured. `currentColor` is resolved where the
shadow is drawn instead, so `--ui-elevation-control` is one value, and the box that draws it sets
its colour to the accent, or to the danger when the control is invalid. The alternative was a name
per state, every one of them a value each theme would have to write and keep in step with its
accent.

**The raised surfaces' lift takes `currentColor` the same way**, so a toast can glow in its own edge
where the card glows in the accent. Each draws its lift on a layer of its own, because a surface's
colour is its text: the card and the open menu's layer is in the accent, the toast's in
`--ui-color-toast-edge`, the variant's colour until the answer to more contrast sets it to the text.
A positioned layer is painted over the content it covers, so each takes no pointer — measured, a
click inside a card otherwise lands on the card. **A popover's panel and a tooltip's tip are the
exceptions**, lit in their text, since a layer would take something the host was given. The panel
scrolls what it holds, which would cut what a layer draws outside it, and its own colour is its
text's, which a host may write through its part. The tip is the host's element, reached through
`::slotted()`, and of its two pseudo-elements one is the arrow and the other is left to an arrow of
the host's own.

**A raised surface has a colour of its own, and a filter, rather than an alpha on the surface.**
Every derivation mixes `--ui-color-surface`, so a translucent surface would take the border, the
muted text and the hover translucent with it — RFC 0003 measured muted text at 0.755 over a surface
at 0.3. `--ui-color-surface-raised` is the surface until a theme sets it, and `--ui-backdrop-raised`
is a category of its own because a backdrop filter is not a colour; the card, the toast, the tip, the
dialog and the open menu read both, and the surface itself stays opaque, so every mix of it stays where its floor was measured. **A control's
fill is a name of its own too**, `--ui-color-surface-control`, because a control rests on a raised
surface and on the page alike: a theme fills it apart from whatever it rests on, and its edge stays
the opaque boundary its floor was measured for.

**A button's edge may soften; a field's may not.** WCAG 1.4.11 asks a boundary 3:1 only where the
boundary is what identifies the control, and a button's label already does — so a button and the
menu's trigger draw their edge in a name of their own, `--ui-color-border-button`, on a layer in the
variant's colour, and Glass softens it to the glass's own edge. A field's edge is what shows where an
empty field is, so it stays the derived border every palette measures.

### A category arrives with the component that consumes it

Elevation lands with a card, a type scale with a table, `success` and `warning` with a toast — not
before. **Or with a shipped theme, when its default is the identity** — `none`, transparent, zero —
so the default palette renders exactly as before and there is no default to correct later: the value
that is not the identity is the theme's, judged in the theme's story, and the components that read
the new name change in the same pull request. RFC 0003 added that clause, for a glow on a control and
a glass behind a surface, which no component would ever ask for on its own.

**The type scale is the case where the rule paid off most visibly, and it did so backwards.** It
arrived with `<ui-table>` as scheduled, and what it found on arrival was not a gap but a **defect**:
`font-size: 0.875em` was already shipping in three places across the form wrapper of the day and
`<ui-tooltip>` — all three agreeing, none of them compared to anything, and every one of them a
decision a host could not override. Had the category been admitted earlier, on a schedule, those
three would have read a token from the start and nothing would have recorded that they were once a
literal. Waiting is what made the extraction a correction rather than a formality.

The rule cuts the other way as often as it looks like it will: the first overlay was
expected to bring a layering category, and brought none, because a modal `<dialog>` is promoted to
the top layer and there is no `z-index` anywhere in it to name. Four overlays have now arrived and
none has brought one — the other three are `popover`s, which the platform promotes the same way, and
with the v0 surface delivered the category never opened at all. `<ui-checkbox>`, `<ui-switch>` and
`<ui-radio-group>` brought none either, being drawn entirely from the boundary and the accent that
were already there — a component arriving with no category is the schedule working, not a corner
being cut. Values chosen with no component to judge them against get corrected when one arrives, and
correcting a published default silently moves the rendering of every host that did not override it.

**The exception is a component's own interaction states, which are not a later category but a
present defect.** A component that accepts interaction and shows no feedback is incomplete, so
`:hover` and `:focus` ship together with the component or the component does not ship.

This is a schedule, not a licence to invent: a name is checked against the categories the token
layer declares, and one matching none fails the suite. What made an unmanaged token set a pile was
never lateness — it was each component naming things its own way.

## Distribution

A versioned npm package in its own repository, ESM only. No dual build: a package that ships two
formats ships two behaviours and debugs three.

The quality bar mirrors the ecosystem's PHP side — strict types, strict lint, a coverage floor, and
a mutation floor at 100% — so a consumer gets the same guarantees whichever language an artifact is
written in.
