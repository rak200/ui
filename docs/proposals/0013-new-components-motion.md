# RFC 0013 — The new components' motion

- **Scope**: library
- **Created**: 2026-11-28

## Motivation

RFC 0009's components arrive with their interaction states and no effect: RFC 0004's catalogue and
each theme's taste reach each one in a pull request of its own once it has landed, so that it is
judged on its shape before its motion. What reaches it is decided nowhere. RFC 0004's tastes name
the moments of the components that exist, and a new one either answers those, drawing whatever each
theme chose there, or has moments no taste names: a panel opening in the page's flow, a tab chosen,
a value moving, a page still loading.

**A moment's name is public from the first release that draws it**, by RFC 0004's amendment, so the
first component to have one would name it for the rest unseen: the tabs' mark would move as the
pagination's does, and the progress's fill as the meter's. This proposal studies the new
components' motion together, before the first of them lands, and decides which of the page's
moments each answers, which moments it has of its own and what they are called, what each theme's
taste chooses there, and how each is drawn where the platform leaves a gap. What a component is at
rest stays RFC 0009's.

## Study

### What RFC 0004 settled, which this proposal may not reopen

- **A choice is one custom property per moment**, by kind where a moment has several, and the
  narrowest scope wins. `none` is nothing, and a name means one effect wherever it is offered.
- **Every effect collapses under reduced motion**, through the token sheet's one mechanism, which a
  script finds in a value the collapse sets and never in the media query.
- **The focus wins**, and no effect takes its affordance away or delays it. **An effect that colours
  text keeps it at 4.5:1.**
- **An overlay placed by its size never scales or turns**, and **an exit that has to play in every
  engine is held by its component**: a popover's plays in Chromium alone.
- **A theme names the pointer, the focus, a press and an error once, for the page**, and leaves a
  component's own taste for a moment of its own.
- **What ships is what the three tastes name**, and the rest of the catalogue waits for a consumer.

### What the sheets give, and what an item takes

Each of the page's moments is drawn by the sheet of a component's kind in `src/effects.ts`, and
whatever a theme chose for it reaches every component that adopts the sheet: the button's, over a
`<button>` with a `::before`, an `::after` and a `<span>` for the edge; the field's; the drawn
control's; the surface's, with its passage; and the panel's, for an overlay hung from a trigger. So
the sheet a component takes decides which of each theme's choices it draws, each with its mutants.

**An item takes none.** The menu flies the page's ring to its trigger alone, and its items answer
the pointer with their state's colour; the table's rows and the icon answer it with a moment of
their own, `hover`, which their components' tastes name. A component answers the pointer through a
sheet, through a moment of its own, or with its colour alone.

### Measured: the file input's button and a range's thumb take no layer

`::file-selector-button` and a range's thumb, `::-webkit-slider-thumb` and `::-moz-range-thumb`, are
pseudo-elements, which hold no element, and a rule writing `::before` on either was dropped by the
parser in Chromium 153, Firefox 155 and WebKit 26.5. What is drawn on their own properties runs:
their `box-shadow` and their `scale` transitioned, and an animation of their shadow played, in the
three. So of the button's effects, those drawn on the button itself reach them — the raise, the
glow, the inner light, the burst, the lift, the squish, the spring, the sink, the hover colour and
the tint — and those drawn on a layer of its own do not: the spotlight, the shimmer and the ripple
on its `::after`, and the edge on its `<span>`, which are four of Glass's choices. The shatter is a
filter its script lays over the control, which the prototypes measure on a pseudo-element.

**The page's ring lands on the control's box.** `src/ring.ts` reads the box and the outline of the
element the focus reached, so on a slider it flies to the range's whole box, where the outline is
drawn round the thumb alone.

### Measured: a panel's height reaches its content through a grid row

- **`interpolate-size: allow-keywords`**, with a panel's block size transitioned from 0 to `auto`,
  opened it over the transition in Chromium 153 alone; Firefox 155 and WebKit 26.5 opened it at
  once. web-features 3.44.0 dates `interpolate-size` and `calc-size()` in Chromium 129 and nowhere
  else.
- **A grid row transitioned from `0fr` to `1fr`**, round a panel whose overflow is hidden, opened it
  over the transition in the three, from a panel hidden `until-found` as well.
- **Closing, `hidden="until-found"` takes the panel's size at once.** The attribute brings
  `content-visibility: hidden`, which contains the panel's size, so the row has nothing left to shut
  over: 0px a seventh of the way in, in the three, where the same close without the attribute stood
  at 142px of 200. Transitioning `content-visibility` as a discrete value kept the content and its
  size while the row shut in Chromium and Firefox, and not in WebKit, which read the value as
  `visible` and laid the panel out at nothing. So the component writes the attribute once the row
  has shut.

### Measured: a value's fill moves in two engines of three

A `<progress>`'s and a `<meter>`'s value, changed under a transition on the pseudo-element that
paints it — `::-webkit-progress-value`, `::-webkit-meter-optimum-value`, `::-moz-progress-bar`,
`::-moz-meter-bar` — moved the fill over the transition in Chromium 153 and WebKit 26.5, and jumped
in Firefox 155, where the bar's size is laid out rather than styled. The slider's prototype already
fills its track from a value it writes, in the two engines without `::-moz-range-progress`.

**And one rule cannot reach both families.** A rule naming `::-webkit-progress-value` and
`::-moz-progress-bar` in one selector list was dropped whole by Chromium 153 and WebKit 26.5, which
do not know the second, and kept by Firefox 155, which takes an unknown `-webkit-` name. The
progress's first prototype had written its forced-colors fill that way, and painted it in Firefox
alone.

**Drawn on an element of the component's own, the fill moves in the three.** On the progress's
prototype, a box over the track, hidden from the tree and as wide as the share the component writes,
glided to a new value in Chromium, Firefox and WebKit, and the meter's took its region's colour over
the same step. Under the frame's collapse and under the reader's setting, its transition took
0.01ms, as every duration does.

### Measured: a mark anchored to the chosen tab glides in two engines of three

A mark anchored to a tab — `left: anchor(left)` and `inline-size: anchor-size(width)`, both
transitioned — glided to the tab chosen next, whether its `position-anchor` turned or the
`anchor-name` moved between the tabs, in Chromium 153 and WebKit 26.5, and jumped in Firefox 155.
Drawn in a shadow root and anchored by a `::slotted()` rule to the host's tab, it sat under the tab
in the three and glided in the same two. So the mark can be the component's own, under the tab the
host wrote, with no script.

### The indeterminate progress, and the collapse

RFC 0009 names the conflict: the collapse takes every loop to one round, and a bar that stops reads
as stuck. Its prototype draws the loop at times of its own and slows it under
`prefers-reduced-motion`, which misses the playground's control and a host's own collapse, under
which the bar crosses at its full speed. The package already holds both halves of an answer: the
toast's dwell is no token, because a dwell that collapsed would take the notice from the reader who
asked for less motion; and the toast's ring stands down under `not style(--ui-iteration-settle: 1)`,
the count the collapse takes to one.

**The prototype draws five readings of less motion side by side**, each for the bar and the
spinner, and each ran alike in Chromium, Firefox and WebKit: the band fading where it stands, the
band crossing three times slower, the whole track pulsing, the band stepping between three places,
and the band standing still. A sixth, one round and stopped, is the fifth once its round has run.

**Measured: a band that fades leaves the floor a graphic is held to.** At its full strength the
band stood 4.06:1 from its track in the default theme's light scheme and up to 15.30:1 in Matrix's
dark one. Faded to 0.4, it fell to between 1.48:1 and 2.90:1 across the themes and schemes, under
the 3:1 WCAG 1.4.11 asks of a graphic that carries meaning; holding 3:1 throughout means fading no
lower than 0.82 in the default theme's light scheme, the narrowest. The pulse, whose fill covers the
whole track, came within 1.10:1 of the bare track at its faintest.

### Simulation plan

RFC 0009's [prototypes](0009-new-components/README.md) take each component's motion, page by page,
as RFC 0004's did: a panel of the choices for each moment, the three tastes as the review settles
them, and a control that writes the collapse rather than asking the media query. Each page is
judged in Chromium, Firefox and WebKit, in both schemes and compact, and measures what its effects
could break: the text's 4.5:1 under them, the focus seen from the first frame, an overlay's place,
and what still runs once the collapse is written. The page's find opening a panel as it grows is a
person's to check, on a page in `tests/manual/`, since no driver here searches a page.

## Proposed design

### 1 — Which of the page's moments each component answers

- **A button answers them as a button.** The popover's trigger takes the button's sheet under its
  own taste name, as the menu's does.
- **A form control answers the form's.** The slider and the file input take the label at the focus
  and an error, and the pointer's and the focus's kinds as far as their pseudo-elements draw them:
  the effects on the control's own properties, and none of those on a layer, each left out with that
  reason on its page. The slider draws its focus round the whole control, where the ring lands, or
  hands the ring its thumb's box; the prototype draws both.
- **An item answers with its colour, as the menu's do.** The tabs, the pagination's pages, the
  accordion's headers and the breadcrumb's links take no sheet and fly no ring; their moment is
  their own.
- **The alert arrives and leaves as a card does, and answers neither the pointer nor a focus
  within**: it is a message in the page's flow, which nothing asks the reader to point at.

### 2 — The moments of their own

Each name below is the moment's, and each effect one the catalogue already draws where a component
that exists draws its like; a blank is left to the review of the prototypes.

| Component  | Moment   | Default | Matrix      | Glass    | Its like                                 |
| ---------- | -------- | ------- | ----------- | -------- | ---------------------------------------- |
| popover    | `enter`  |         | glitch      | refocus  | the menu's panel; a cascade needs items  |
| popover    | `exit`   | fold    | glitch      | defocus  | the menu's panel                         |
| alert      | `enter`  | fade    | materialize | dissolve | the card                                 |
| alert      | `exit`   | fade    | erode       | dissolve | the card                                 |
| accordion  | `enter`  |         |             |          | none: an overlay's never moves the page  |
| accordion  | `exit`   |         |             |          | none                                     |
| accordion  | `caret`  | flip    | flip        | flip     | the menu's caret                         |
| tabs       | `select` | glide   | glide       | glide    | the ring and the next tip                |
| pagination | `select` | glide   | glide       | glide    | the tabs                                 |
| progress   | `value`  | glide   | glide       | glide    | the tabs' mark                           |
| meter      | `value`  | glide   | glide       | glide    | the progress                             |
| skeleton   | `busy`   | shimmer | scan        | shimmer  | the button's sheen and scan              |
| avatar     | `enter`  | fade    | pop         | refocus  | the icon, whose draw follows its strokes |
| stepper    | `check`  | draw    | draw        | draw     | the checkbox                             |
| file       | `enter`  | glow    | glow        | glow     | a table's row as it is added             |
| file       | `drop`   |         |             |          | none                                     |

**`glide` is one effect**: what marks a place moves there from the place it marked before, as the
ring flies from the control the reader saw it on last and the next tip from the one before it. A
file's `enter` is its line in the list, and a badge has no moment.

### 3 — Where the platform leaves a gap

- **The accordion's panel opens and shuts on a grid row**, the one height transition the three
  engines run in CSS, and the component writes `hidden="until-found"` once the row has shut: an exit
  held by its component, as the dialog's and the toast's are.
- **The progress and the meter draw their fill on an element of their own**, from the share they
  write, rather than through each engine's pseudo-element, so it moves in Firefox too, and the
  meter reads its region from the HTML standard's rule itself. That changes how RFC 0009's first
  step draws its fill, so it is settled ahead of the rest, as the fourth point is.
- **The tabs' and the pagination's mark is anchored to the item chosen**, in the component's root,
  and glides on a transition, which Firefox skips, as it closes a popover at once: CSS where it has
  the primitive, by RFC 0004's fifth answer, over a script that would measure both items.
- **A loop that waits — the skeleton's — collapses to one round**, since its shape already says
  that something is loading; it brings a count the collapse takes to one, as RFC 0004 has each name
  arrive with the first effect that reads it.

### 4 — The indeterminate progress is the component's drawing, not an effect

Its loop is the message, so it is no effect of the catalogue's and the collapse does not stop it:
under reduced motion its band crosses three times slower, and its spinner turns three times slower,
at periods that are no token, for the dwell's reason; and it reads the collapse off the count, as
the toast's ring does. It reads the reader's setting off the media query as well, since an engine
with no container style query, Firefox before 151, sees no count, and would cross at full speed for
the reader who asked for less motion; the prototype slowed the band and the ring under both in the
three engines. Of the five readings the prototype drew, the slower crossing is the one the review
chose: the band stays whole, so it keeps its contrast against the track where a fading one fell
under 3:1, and it stays the movement a reader knows as work going on, at a third of its pace. Its
cost is that a reader who asked for less motion still sees the band travel.

Whether a theme's taste swaps the loop for one of the catalogue's, the scan or the sheen, is the
review's; such a loop collapses as any effect does, back to the component's own.

### Alternatives, and what retired each

- **Each component's motion decided in its own pull request**, as RFC 0009 leaves it: the first to
  have a moment names it for the rest, unseen.
- **Every new component answering the page's moments**: each would draw every theme's choice for
  the pointer and the focus — a tab raised under the default theme, lit under Glass's spotlight,
  cast and edge — where the menu's items answer with their colour, and pay each one's mutants.
- **A view transition for the tabs' mark and panel**: a document's captures the whole page until it
  ends, one at a time, which a component cannot take from its host, and an element's own is in
  Chromium 147 alone, by web-features 3.44.0.
- **`interpolate-size` for the accordion**: Chromium alone.
- **A `<button>` of the component's for the file input, opening the picker by `showPicker()`**: it
  would take every effect of the button's, at the cost of RFC 0009's design, the platform's control
  named by its own label.
- **The value painted through each engine's pseudo-element**: its fill jumps in Firefox, and no one
  rule names both engines' families.
- **A registered property painting a layer of the element's own background**: no element of its
  own, but a layer's end cannot be rounded, and a property is registered once a page, a side effect
  of the module the package already sets aside from mutation elsewhere.

## Decision

**Not taken yet.** The proposal is in study. Two questions are settled, ahead of the rest since
RFC 0009's first step needs them, and the proposed design above is written to them:

1. **Under less motion, the indeterminate progress crosses three times slower**, and its spinner
   turns three times slower: the second of the five readings the prototype drew, chosen over the
   fade, whose band fell under 3:1 against its track at its faintest.
2. **The progress and the meter draw their fill on an element of their own**, from the share they
   write, over the track their platform element draws, and the meter reads its region by the HTML
   standard's rule: the fill glides in the three engines, where each engine's pseudo-element jumped
   in Firefox, and no rule has to name two families of prefixed pseudo-elements. Chosen over the
   engines' own bars and over a registered property painting the element's background.

## Rollout

1. **The prototypes' motion**, a pull request of its own on RFC 0009's pages, where the review
   settles each taste.
2. **Each component's effects in a pull request of its own once it has landed**, RFC 0009's rule,
   building what this proposal settles, with the tokens and the tastes they read.
3. **Each enters ROADMAP.md with an issue of its own** once this proposal is accepted.

## Related

- [RFC 0004](0004-motion.md), the catalogue, the mechanism and the tastes this proposal extends.
- [RFC 0009](0009-new-components.md), the components, and the rule that their motion comes after
  them.
