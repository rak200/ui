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
first component to have one would name it for the rest unseen: the meter's fill would move by the
progress's moment, and the tabs' mark by the progress's effect. This proposal studies the new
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
- **Every effect the prototypes draw ships**, what the three tastes name first and the rest after
  it, since the amendment of 2026-12-25.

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

Hypotheses, each unrun until it is run. **The prototypes are [a folder of their
own](0013-new-components-motion/README.md)**, one page for each new component with a moment of its
own, as RFC 0004's were: a control for each moment, the three tastes as the review settles them, and
a control that writes the collapse rather than asking the media query. RFC 0009's components have
landed, so each page draws the shipped one with the sheet the proposal would have it carry, and its
own prototype pages, which draw it too now, are left as the record of what that review settled.
Each page is judged in Chromium, Firefox and WebKit, in both schemes and compact, and measures what
its effects could break: the text's 4.5:1 under them, the focus seen from the first frame, an
overlay's place, and what still runs once the collapse is written. The page's find opening a panel
as it grows is a person's to check, on a page in `tests/manual/`, since no driver here searches a
page.

- **S1 — do the platform's pseudo-elements take the button's layers?** _Claim_: the file input's
  button and a range's thumb can be drawn on as a `<button>` is.

  > **Measured, above: they cannot.** Neither holds a layer of its own, and what is drawn on their
  > own properties runs, so the effects drawn on the button itself reach them and those drawn on a
  > layer do not. **The prototypes drew what reaches them**, in the three engines: the raise, the
  > glow, the inner light, the burst, the highlight, the tint, the lift, the squish, the spring and
  > the sink on the slider's thumb and the file input's button, each slider's through the thumb's
  > properties the shipped slider writes once for both engines' thumbs, and the label's accent at
  > the focus.

- **S2 — can a panel's height reach its content in every engine?**

  > **Measured, above: through a grid row**, in the three, where `interpolate-size` ran in Chromium
  > alone; and `hidden="until-found"` takes the panel's size at once as it shuts, so the component
  > writes it once the row has shut.

- **S3 — does a value's fill move in every engine?**

  > **Measured, above: through the engines' pseudo-elements, in two of three**, and on an element of
  > the component's own in the three, which the Decision's second question settles.

- **S4 — can the tabs' mark move in CSS alone?**

  > **Measured, above: anchored and transitioned, it glides in two engines of three**, and S7 found
  > what the glide does to the labels it crosses.

- **S5 — what does less motion do to a loop whose motion is the message?**

  > **Measured, above, and settled by the Decision's first question**: the indeterminate progress
  > crosses three times slower.

- **S6 — can a proposed sheet reach a shipped component from outside?** _Claim_: adopted into its
  shadow root after its own sheets, a sheet written under `query()` draws as the component would
  ship it, so the prototypes can stand in for the components shipping their motion.

  > **Measured in Chromium 153, Firefox 155 and WebKit 26.5: it can.** Every page's moment drew
  > under the theme's taste, a theme the table gives another drew its own, `none` drew nothing,
  > and under the frame's less motion every effect was over before it was read.

- **S7 — does a mark that travels under the labels keep their contrast?** _Claim_: a label that
  changes colour as the tab is chosen keeps 4.5:1 while the mark crosses it.

  > **Measured in the three engines: it does not.** Halfway across, the label left is in the muted
  > text on the accent and the label chosen in the accent's label on the page: 1.00:1 to 2.64:1
  > across the three themes and both schemes, where the two pairs the labels are drawn in hold
  > 4.74:1 to 15.30:1. **Drawn through the mark they keep them**: a copy of the mark over the tabs,
  > its labels in the accent's label and each over its own tab, leaves every label in one pair or
  > the other at every frame, and the tab chosen's ring is drawn on the copy. A label clipped to a
  > box that travels cannot be anchored to its tab, since an anchor is found only inside the
  > containing block of what it places and the clip makes the box that block: the copy's labels all
  > piled where it was. So the copy is moved in script, by Web Animations, as the ring's flight is,
  > and its row of labels the other way, both by their `left`, since a `translate` alone ran on the
  > compositor in Chromium and left the row a frame behind; the script glides in Firefox too.

- **S8 — can a step's tick play as the reader moves on and never as the stepper renders?** _Claim_:
  heard on the host's write of `current`, which no event announces, the tick plays as a checkbox's
  does, from what the sheet hands the step's mark.

  > **Measured in the three engines: it can.** Each step left behind played its tick once the
  > stepper had drawn it, and a page that loads with steps done ran no animation.

- **S9 — does a line a list gains enter by its starting style alone?**

  > **Measured in the three engines: it does.** A file added started its entrance, and the lines a
  > list is drawn with have no style before their first frame, so nothing else plays.

- **S10 — does a loop that waits stop for the reader who asked for less?** _Claim_: with a count of
  its own that the collapse takes to one, as RFC 0004 has each name arrive with the first effect
  that reads it, the skeleton's loop plays one round under the reader's setting.

  > **Measured in the three engines: it does.** With reduced motion emulated before the page loads,
  > the sheen ran one round of 0.01ms and nothing was left running.

- **S11 — do the menu's panel sheet and the button's reach the popover?** _Claim_: built for the
  popover's own parts and adopted after its sheet, they draw its panel as the menu's and its trigger
  as a secondary button, once the trigger is given what the menu gives its own.

  > **Measured in the three engines: they do, and the exit plays in Chromium alone.** The panel
  > glitched in under Matrix and came into focus under Glass, and the trigger rose under the
  > pointer, in the three. Closing, Chromium held the panel on the page while it folded, glitched or
  > blurred away; Firefox took it away at once; and WebKit kept its display through the fold and the
  > glitch but drew nothing, photographed 80ms in, the panel gone from the top layer.

- **S12 — does a card's passage reach a surface in the page's flow?** _Claim_: handed on the
  alert's host, which is its surface, the fade and `src/passage.ts`'s pieces and grain draw it as a
  card.

  > **Measured in the three engines: it does.** The alert faded, came together from its pieces and
  > out of its grain, and went the same ways; the page's button marked it leaving, waited for what
  > played on it and took it away, which the component has no way of its own to do, as the card's
  > `leave()` is.

- **S13 — can the accordion's panel shut over its row while `until-found` waits?** _Claim_: held
  back as the item shuts and written once the row has shut, the attribute leaves the panel a size
  to shut over.

  > **Measured in the three engines: it can.** Held back, the panel shut from 31px to 27px in the
  > first 80ms in Chromium and Firefox and to 22px in WebKit, as the panel opening beside it grew,
  > and the attribute was written once it had shut, at 0px.

- **S14 — where does the slider's ring land?** _Claim_: the page's ring reads the box of the element
  the focus reached, which on a slider is the range, so it can land round the thumb the shipped
  slider rings only if it is handed the thumb's box.

  > **Measured in the three engines: it lands round the whole control or not at all.** Ringed round
  > the thumb, as shipped, the slider flew no ring; ringed round the whole control, the page's ring
  > landed there and flew. The prototype draws both readings, which the review chooses between.

- **S15 — do the items keep their labels' contrast under the fills the page's moments draw?**
  _Claim_: a tab's label, an accordion header's and a breadcrumb link's stay at 4.5:1 over the hover
  colour and the tint, under every theme and scheme.

  > **Measured in the three engines: all but one of them do.** The link to the current page is in
  > the muted text, which stood at 3.27:1 to 4.35:1 over the hover colour in every palette but
  > Glass's light one. So an item's label takes the text's colour over a fill, as a menu item's
  > shortcut does, and every label then stood at 8.90:1 to 19.86:1.

- **S16 — does the page's ring reach the items?** _Claim_: it flies to a tab, a header, a link and
  the button that takes a file out, as it flies to a button.

  > **Measured in the three engines: it does, but not between two items of one shadow root.** It
  > glided from one tab, header and link to the next, once the page was watched for where the focus
  > leaves from, which each button and each field has it watch and an item would have to as well. It
  > glided into a file's button from outside the field, and from one of the field's buttons to the
  > next it was there at once: a focus that moves inside one root is not heard outside it. The
  > pagination's pages and a radio group's radios, as shipped, glide no ring between them for that
  > reason.

**Every hypothesis the proposed design rests on is run.** What is left is the review of the pages,
and then what the catalogue the review settles costs the gate, as RFC 0004 counted its own.

### What the review of the prototypes has settled

- **The items answer the moments of the page**: a tab, an accordion's header, a breadcrumb's link
  and the button that takes a file out take the pointer, the focus and a press, each theme's taste
  there being its taste for the page, and the page's ring flies to them. The review found them
  answering nothing as the pointer and the focus reached them, beside components that do. The fill
  their state has is left alone: the tab chosen's mark, and the open header's accent.

  **Not every taste is drawn on them yet.** The lights that follow the pointer, the band on the
  edge, the sheen, the ripple and the shatter want the pointer engine, a layer of their own or a
  filter. So under Glass the pointer draws on an item what it draws today, which on a link is
  nothing, and under Matrix a press draws nothing. Drawing them is the review's to ask for.

## Proposed design

### 1 — Which of the page's moments each component answers

- **A button answers them as a button.** The popover's trigger takes the button's sheet under its
  own taste name, as the menu's does. The pagination's pages are the library's `<ui-button>`, so
  they answer them under the button's own.
- **A form control answers the form's.** The slider and the file input take the label at the focus
  and an error, and the pointer's and the focus's kinds as far as their pseudo-elements draw them:
  the effects on the control's own properties, and none of those on a layer, each left out with that
  reason on its page. The slider draws its focus round the whole control, where the ring lands, or
  hands the ring its thumb's box; the prototype draws both.
- **An item answers the moments of the page**, as the review asked: the tabs, the accordion's
  headers, the breadcrumb's links and the button that takes a file out take each theme's taste for
  the page, as far as it draws without the pointer engine, a layer of the button's or a filter, and
  the page's ring flies to them; the fill their state has is left alone.
- **The alert arrives and leaves as a card does, and answers neither the pointer nor a focus
  within**: it is a message in the page's flow, which nothing asks the reader to point at.

### 2 — The moments of their own

Each name below is the moment's, and each effect one the catalogue already draws where a component
that exists draws its like; a blank is left to the review of the prototypes.

| Component | Moment   | Default | Matrix      | Glass    | Its like                                 |
| --------- | -------- | ------- | ----------- | -------- | ---------------------------------------- |
| popover   | `enter`  |         | glitch      | refocus  | the menu's panel; a cascade needs items  |
| popover   | `exit`   | fold    | glitch      | defocus  | the menu's panel                         |
| alert     | `enter`  | fade    | materialize | dissolve | the card                                 |
| alert     | `exit`   | fade    | erode       | dissolve | the card                                 |
| accordion | `enter`  |         |             |          | none: an overlay's never moves the page  |
| accordion | `exit`   |         |             |          | none                                     |
| accordion | `caret`  | flip    | flip        | flip     | the menu's caret                         |
| tabs      | `select` | glide   | glide       | glide    | the ring and the next tip                |
| progress  | `value`  | glide   | glide       | glide    | the tabs' mark                           |
| meter     | `value`  | glide   | glide       | glide    | the progress                             |
| skeleton  | `busy`   | shimmer | scan        | shimmer  | the button's sheen and scan              |
| avatar    | `enter`  | fade    | pop         | refocus  | the icon, whose draw follows its strokes |
| stepper   | `check`  | draw    | draw        | draw     | the checkbox                             |
| file      | `enter`  | glow    | glow        | glow     | a table's row as it is added             |
| file      | `drop`   |         |             |          | none                                     |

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
- **The tabs' mark glides in script, as the ring flies**, and draws the labels through it: a copy
  of the mark over the tabs while it travels, its labels in the accent's label, each over its own
  tab. Moved under the labels alone, the mark took them to 1.00:1, and CSS cannot keep a clipped
  label over its tab, S7; RFC 0004's fifth answer, script where CSS has no primitive.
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
- **The items answering with their colour alone**, as the menu's items do, which this proposal
  first chose for what each theme's choice would cost on every item: the review found the tabs, the
  headers and the links answering nothing as the pointer and the focus reached them.
- **The tabs' mark moved alone, under labels that change colour as the tab is chosen**: halfway
  across, a label is half on the mark, 1.00:1 to 2.64:1, S7.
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

1. **The prototypes, in rounds**, in [a folder of their own](0013-new-components-motion/README.md),
   where the review settles each taste: the components' own moments first, then the exits the
   components hold and the moments of the page on the platform's pseudo-elements.
2. **Each component's effects in a pull request of its own once it has landed**, RFC 0009's rule,
   building what this proposal settles, with the tokens and the tastes they read.
3. **Each enters ROADMAP.md with an issue of its own** once this proposal is accepted.

## Related

- [RFC 0004](0004-motion.md), the catalogue, the mechanism and the tastes this proposal extends.
- [RFC 0009](0009-new-components.md), the components, and the rule that their motion comes after
  them.
