# RFC 0009 — New components

- **Scope**: library
- **Created**: 2026-11-11

## Motivation

The package registers nineteen tags, and a page built from them still writes some of its parts by
hand: the questions a help page folds away, the sections of a settings page behind tabs, how far an
upload has got, a warning that stays above a form, a status beside a row's name. Each of those is
then drawn without the tokens, the themes or the effects, and held to no accessibility bar, beside
components held to this package's.

Four were asked for — an accordion, tabs, a progress and a meter, an alert and a badge — and so was
a look past them. This proposal studies the four and a catalogue round them against the test the
package already applies, and decides which enter and in what order. What the components that exist
should learn to do is RFC 0010's.

## Study

**[The prototypes](0009-new-components/README.md) draw each step of the proposed design**, one page a
step, from the token layer and beside the package's own components, under every theme, scheme,
density and direction. Where the design leaves a question to a step's pull request, the page draws
each answer: the popover as a disclosure and as a dialog that is not modal.

### The test, as the package already states it

Nothing in it is new. Each candidate is read against rules ARCHITECTURE.md holds:

- **The platform owns what it is good at.** A component wraps the element wherever one exists, and
  where none does, what is left over is measured before anything is reached for. A roving tabindex
  and four keys is what `<ui-menu>` was left with, and it writes them itself; what would reopen the
  question of a state machine is a pattern — a combobox with inline autocomplete, a tree with
  typeahead, a grid with two-dimensional navigation.
- **A relationship needs one tree scope.** Both ends of an IDREF are in the host's tree, or both in
  the component's; containment is what crosses.
- **A category arrives with the component that consumes it.**
- **The accessibility bar**: WCAG 2.2 AA and the APG pattern, axe on every state, and a keyboard
  pass and a screen-reader pass by a person.
- **The browser floor**, Chrome 144, Firefox 148 and Safari 26.2. A feature newer than it leaves a
  component as it was where it is missing, or raises the floor.

### What the platform has for them, at the floor

Read from `@mdn/browser-compat-data` 8.1.8:

| Feature                                        | Chrome    | Firefox    | Safari                  | For              |
| ---------------------------------------------- | --------- | ---------- | ----------------------- | ---------------- |
| `<details name>`, an exclusive group           | 120       | 130        | 17.2                    | accordion        |
| `hidden="until-found"` and `beforematch`       | 102       | 148        | 26.2, scrolling wrongly | accordion, tabs  |
| `interpolate-size`, a height eased to `auto`   | 129       | no         | no                      | accordion        |
| `HTMLSlotElement.assign()`                     | 92        | 92         | 16.4                    | tabs, breadcrumb |
| `<progress>`, `<meter>`, their pseudo-elements | yes       | yes        | yes                     | progress, meter  |
| `content` with an alternative text             | 77        | 128        | 17.4                    | breadcrumb       |
| `showPopover({ source })`                      | 137       | 144        | 26                      | popover          |
| `::-webkit-slider-thumb`, `::-moz-range-thumb` | the first | the second | the first               | slider           |
| `::file-selector-button`                       | 89        | 82         | 14.1                    | file             |

**Everything the candidates need is at the floor but one thing**: a height eased to `auto`, which
only Chromium has, so an accordion eased that way would open at once in the other two. RFC 0013
opens and shuts the panel on a grid row instead, which the three engines all ease.

### Measured: an exclusive group is the tree's

A `name` groups the `<details>` of one tree, the way radios sharing a `name` are grouped by their
tree where there is no form. In Chromium 153, Firefox 155 and WebKit 26.5, each pair opened by a
click on one summary and then on the other, the three engines alike:

| The two `<details name>`                                     | The first, once the second opens |
| ------------------------------------------------------------ | -------------------------------- |
| in one tree                                                  | closed                           |
| each in a shadow root of its own                             | **still open**                   |
| both in one shadow root                                      | closed                           |
| in the host's tree, each slotted into a component of its own | closed                           |

**So an exclusive group is the host's `<details>` or the component's, never one each.** Items that
each render their own `<details>` are not a group, and an accordion that keeps one open either
leaves the `<details>` where the host wrote them, styled there as `<ui-table>` styles a table, or
keeps one open itself.

### Measured: a summary is not the APG's header

The APG's accordion puts a `button` with `aria-expanded` alone inside a heading, so a reader moves
from header to header by heading ([APG](https://www.w3.org/WAI/ARIA/apg/patterns/accordion/)). A
`<summary>` is the platform's disclosure, and ARIA in HTML allows it no role: Chromium's tree has it
as a `DisclosureTriangle` with its expanded state, and keeps a heading written inside it —
measured. What a reader hears is the pairing's: Scott O'Hara heard it as a disclosure triangle, a
button or a summary depending on the browser and the reader, the heading inside it exposed in some
and not others, and Firefox reading the marker into its name
([2022](https://www.scottohara.me/blog/2022/09/12/details-summary.html)). The suite can read no
other engine's tree.

### Tabs, and what is left over

There is no element. The APG's pattern is a `tablist` of `tab`s, each pointing at its `tabpanel` by
`aria-controls` and named back by its panel's `aria-labelledby`, with one tab stop: the arrows move
between the tabs and wrap, Home and End are optional, and the panel shows as its tab takes the focus
wherever it shows without delay. A panel with nothing focusable at its start is a tab stop of its
own ([APG](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/)).

**What is left over is the menu's**: a roving tabindex, four keys, and their mirror in a page that
reads right to left. Both references run between a tab and its panel, so both ends go in one tree:

- **the host's**, the component writing the roles and the ids onto the tabs and panels the host gave
  it, as `<ui-menu>` writes `role="menuitem"` onto its items;
- **or the component's**, the host's labels and panels slotted into tabs and panels it renders,
  which `assign()` makes possible at the floor.

**Radios drawn as tabs** keep the keyboard the platform's, as `<ui-radio-group>` does, and announce
radios: ARIA in HTML allows a radio no other role than `menuitemradio`, so the APG's pattern is out
of their reach.

**A panel hidden `until-found` is opened by the page's find**, which `beforematch` hands the
component so it selects the tab: in Chromium and Firefox at the floor, and in Safari without
scrolling to the match.

### Progress and meter

`<progress>` is a `progressbar` and `<meter>` a `meter`, and both are labelable, so a component
renders either beside its `<label for>` in one root, as every field here renders its control.

**Measured: each engine paints the value through its own pseudo-elements**, under
`appearance: none` — `::-webkit-progress-value` and `::-webkit-meter-optimum-value` in Chromium and
WebKit, `::-moz-progress-bar` and `::-moz-meter-bar` in Firefox, read off the pixels at a fifth of
the bar and at nine tenths. BCD records no `::-moz-meter-bar`. Taking the drawing over is the
checkbox's debt again, and the forced-colors block is this package's to write.

**An indeterminate progress is a loop whose motion is the message.** The token sheet takes every
loop to one round under reduced motion, and a bar that moves once and stops reads as stuck — which
WCAG's understanding of 2.2.2 names as the case where the motion is essential: a preload animation,
"if not indicating progress could confuse users or cause them to think that content was frozen or
broken" ([Understanding 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)).
What it draws with less motion is the component's to decide, and the sheet's one rule would decide
it otherwise.

**A spinner is the same element**, indeterminate and drawn round: a `progressbar` with a name says
_something is happening_ to a reader as a ring says it to the eye.

**A meter's regions are the outcomes.** `low`, `high` and `optimum` put its value in one of three,
which the success, the warning and the danger draw.

### Alert and badge

**An alert in the page's flow is read where it stands.** The APG notes that an alert present as the
page loads is not announced, that one added later is, by most readers, and that frequent
interruptions "inhibit usability for people with visual and cognitive disabilities"
([APG](https://www.w3.org/WAI/ARIA/apg/patterns/alert/)). The messages that must be heard as they
arrive already have a place here: the toaster's two regions, in the document before any message,
which is the structural half no role on an inserted element supplies. What a page lacks beside them
is the toast's drawing — the variant's edge and icon, the message — somewhere that stays.

**The four outcome colours need no new name.** Each is held at 4.5:1 as text on the surface, and at
3:1 as a toast's icon on the raised surface and under its tint, over every palette and scheme. An
alert's edge and icon, and a badge's word and edge, drawn in an outcome over the surface, are pairs
the floors already hold. **A badge filled with an outcome** needs a label on each fill, which no
palette has, and four pairs nothing measures yet.

### The rest of the catalogue

| Candidate  | What the platform has                                    | What is left                                                         | Cost   |
| ---------- | -------------------------------------------------------- | -------------------------------------------------------------------- | ------ |
| Breadcrumb | `<nav>`, `<ol>`, `aria-current="page"`                   | a list item for each link, separators no reader hears                | low    |
| Skeleton   | nothing to delegate                                      | shapes hidden from the tree; `aria-busy` is the host's region's      | low    |
| Stepper    | `<ol>`, `aria-current="step"`                            | each step's state written in words as well as drawn                  | low    |
| Avatar     | `<img>` and its `alt`                                    | initials where the picture fails, on a colour every palette measures | low    |
| Pagination | `<nav>`, links, `aria-current="page"`                    | the pages with their gaps, and links or events — an API to decide    | medium |
| Popover    | `popover`, anchor positioning, `showPopover({ source })` | the menu's trigger and the focus returned, any content in the panel  | medium |
| Slider     | `<input type="range">`                                   | a seventh form control, its thumb drawn for two engine families      | medium |
| File       | `<input type="file">`, `::file-selector-button`          | an eighth form control, the chosen files listed, a place to drop     | medium |
| Combobox   | `<datalist>`, drawn differently by each engine           | the pattern ARCHITECTURE.md names as reopening a state machine       | high   |
| Tree view  | nothing                                                  | the same                                                             | high   |

**Two candidates are components that exist, drawn otherwise**, and go elsewhere: a **segmented
control** is a radio group drawn as a row of buttons, which RFC 0010 drew as its cards, and a
**drawer** is a dialog against an edge, which RFC 0010 never built and RFC 0012 now proposes as a
placement on `<ui-dialog>`.

## Proposed design

### What enters, in this order

1. **`<ui-progress>` and `<ui-meter>`**, first because RFC 0010's busy button draws its ring with
   the indeterminate progress. Each renders its element beside its label; a progress with no `value`
   is indeterminate, and drawn round where the host asks for a spinner. How each draws its fill, and
   the indeterminate loop under less motion, are settled in RFC 0013's Decision. #522
2. **`<ui-accordion>`, in the APG's shape.** Each item renders its header — a `button` with
   `aria-expanded`, alone in a heading whose level the host sets — and its panel, both in its own
   root, with the host's header text and content slotted. An `exclusive` attribute keeps one item
   open, which the accordion writes itself, a few lines, since no `name` groups panels in roots of
   their own. A closed panel is hidden `until-found`, so the page's find opens it. It is drawn as a
   menu is: each header as the menu's item, the accordion bounded on every side as the menu's
   panel, and an open item's header in the accent, with the accent's label. #523
3. **`<ui-alert>` and `<ui-badge>`.** An alert is the toast's variants in the page's flow — the
   edge, the icon hidden from the tree, the message, room for a heading and for actions — and
   announces nothing. A badge is a word in an outcome colour, edged in it, on the surface. Neither
   claims a role, as `<ui-card>` claims none, and a message in either says what happened in words,
   as a toast's does. #524
4. **`<ui-tabs>`**, over the tabs and panels the host gives it: the roles, the ids and the roving
   tabindex written onto them, as the menu writes onto its items; the arrows and their mirror, Home,
   End and automatic activation; every panel but the selected one hidden `until-found`. The
   selected tab takes the accent and runs into the panel's edge, the accent too, as a browser's
   selected tab runs into its page. #525
5. **`<ui-breadcrumb>`**: a `<nav>` named by an attribute with a default, as `dismiss-label` is,
   and a list item for each link the host slots. The last link takes `aria-current="page"`, and the
   separators are drawn with an empty alternative text. #526
6. **`<ui-popover>`**, the menu's arrangement round any content. It renders its trigger and its
   panel in one root, so `aria-expanded` and `aria-controls` resolve, and slots the host's content
   into the panel, which `popover="auto"` lifts, dismisses on a click outside and closes on Escape,
   hung from its trigger by anchor positioning as the menu's is. What it is to a reader — a
   disclosure, or a dialog that is not modal — and where the focus goes as it opens, its pull
   request decides. #527
7. **`<ui-slider>`**, a seventh form control: an `<input type="range">` beside its label in one
   root, joined to the form as every field is, its thumb drawn under both engine families'
   pseudo-elements and floored at 24px, and the track filled up to the value — through
   `::-moz-range-progress` in Firefox, and a value the component writes in the other two. #528
8. **`<ui-file>`**, an eighth: an `<input type="file">` beside its label, its button drawn through
   `::file-selector-button` as a secondary `<ui-button>` is drawn, and the chosen files listed by
   name, each with a button that takes it out, in a box edged as a field's is, where the pointer
   drops files, the button staying the way in for everyone else. #529

9. **`<ui-skeleton>`**: the shape of what is loading — lines of text, a block, a circle — drawn on
   the muted surface and hidden from the tree. It announces nothing: `aria-busy` is the host's
   region's, which the docs page says. A shimmer is an effect, which reaches it in a pull request of
   its own. #530
10. **`<ui-avatar>`**: the host's picture, rendered as an `<img>` with the alternative text it is
    given, and the initials of a `name` where the picture fails, on a colour every palette is
    measured for in `tests/tokens.test.ts`, as the outcome colours are. #531
11. **`<ui-stepper>`**: an `<ol>` of the steps the host writes, the current one marked
    `aria-current="step"`, and each step's state — done, current, to come — written in words a
    reader hears as well as drawn. #532
12. **`<ui-pagination>`**: a `<nav>` named by an attribute with a default, as the breadcrumb's is, and
    the pages with their gaps, the current one marked `aria-current="page"`. Each page is the
    library's `<ui-button>`, the current page a primary one: a link where the host gives an address,
    for which `<ui-button>` takes an `href` ahead of the step, #533, and a button that announces the
    page asked for where it gives none. How the address is written and what the event carries are
    the API its pull request decides, last of the set for that reason. #534

**The combobox and the tree view** are the proposals of their own ARCHITECTURE.md says they would
be.

### What each component brings with it

- **Its tree scope, in its docblock**: which arrangement it takes, and why.
- **Its interaction states, and no effect.** RFC 0004's catalogue and each theme's taste reach a new
  component in a pull request of their own, once it has landed, so that it is judged on its shape
  before its motion. Which effects those are, and what the moments they answer are called, is
  RFC 0013's. The pagination's pages are `<ui-button>`s, and bring the button's effects with them.
- **No category of tokens** unless one is measured missing. The outcome colours, the surfaces, the
  border, the space and the type scale cover every component above.
- **Its density**: its height in a `compact` region, RFC 0008's, measured in `tests/tokens.test.ts`
  as every component's is.
- **Its passes**: axe on every state in the suite, and a page in `tests/manual/` for the keyboard
  and the screen reader a person runs, as `table-announcement.html` is for the table.
- **Its page in `docs/`**, its story, its place on the workbench's starter, and a paragraph in
  ARCHITECTURE.md wherever it decides something the package had not.

### Alternatives, and what retired each

- **The accordion on the host's `<details name>`**, styled where it is: no script, and the page's
  find for nothing, but a summary is not the APG's header, and what a reader hears depends on the
  pairing.
- **Tabs drawn from radios**: the keyboard for nothing, and a role the pattern does not allow.
- **An alert that announces itself**, `role="alert"` as it is inserted: a second way to be heard,
  beside the toaster's two regions, which were built to be the only one.
- **A filled badge**: four labels no palette has, for a fill the word in its colour already gives.
- **A spinner of its own**: the role and name of an indeterminate progress, drawn round.
- **Sixteen components at once**: each a docs page and a manual pass, in one window no review holds.

## Decision

**Accepted on 2026-11-29.** The twelve steps above enter, fourteen components among them, one pull
request a step in their order, the twelfth after one of its own that gives `<ui-button>` its `href`
and its `current`. The set is closed: the combobox and the tree view stay the proposals of their
own ARCHITECTURE.md says they would be. Two questions are left to their steps' pull requests by
design: what the popover is to a reader and where its focus goes as it opens, and how the
pagination's address is written and what its event carries. Each component's motion is RFC 0013's,
still in study, and reaches it in a pull request of its own once it has landed; the two questions
the progress's first step asked of it are settled there. The questions settled along the way, to
which the proposed design is written:

1. **The accordion takes the APG's shape**, over the host's `<details name>`.
2. **The popover, the slider and the file input join the five proposed.**
3. **The eight keep their order**, the progress first for the busy button RFC 0010 waits on.
4. **The skeleton, the avatar, the stepper and the pagination join the set**, after the eight, the
   pagination last, since its API is still to decide.
5. **The drawer is not a component of this set**: it is RFC 0012's placement on `<ui-dialog>`.
6. **The accordion is drawn as a menu**: its headers as the menu's items and its edge on every side
   as the menu's panel's, with a menu's separator between two items, and the open item's header in
   the accent, with the accent's label and its focus ring outside, as a primary button's, so a
   header stands apart from the content it opened. The first drawing, a bold header between lines
   with no edge at the sides, could not be told from the content an open item showed; lit with the
   hover colour, as an open submenu's trigger is, the open header was told apart, and the review
   took the accent instead.
7. **The selected tab takes the accent, and runs into the panel's edge**, as a browser's selected
   tab runs into its page: a mark of the component's own in the accent, under the tab and anchored
   to it, its foot flaring into a frame round the panels whose edge is the accent too, and the tab's
   label in the accent's label, its focus ring drawn inside in that label. It takes the accordion's
   reading of an open item, where the first drawing underlined the selected tab.
8. **The pagination's pages are the library's buttons**: a primary `<ui-button>` for the current
   page and a secondary one for every other, the previous and the next among them, so a page takes
   the button's look, its effects and every theme's taste, where the first drawing drew buttons of
   its own. **They are links where the host gives an address, and buttons where it gives none**, so
   `<ui-button>` takes an `href`, the feature RFC 0010's catalogue priced and left out: a link
   rendered in its `<button>`'s place, under the button's sheets. It takes a `current` beside it,
   which it writes on the link or the button as `aria-current`, the way it writes `pressed` as
   `aria-pressed`, so the current page is marked where a reader meets it and nowhere else. A page
   out of reach is a disabled button, since a link has no state for it. How the address is written
   and what the event carries are left to the step's pull request with the rest of its API.
9. **The file field is a box, and a file chosen can be taken out**: one edge, in a field's colour,
   round the button, the line under it and the files chosen, where the first drawing's dashed edge
   round the button alone was too faint to read as the field's and left the list outside it. Each
   file has a button of its own that takes it out, named by an attribute with a default and the
   file's name, and the focus goes on to the next file's. Where the field takes several, files
   chosen or dropped again join the list rather than take its place, a file already there once.

It was built in the design's order, each step an issue of its own and a pull request closing it:
the first in #536, the second in #539, the third in #541, the fourth to the seventh in #543 to #546,
the eighth to the eleventh in #548 to #551, the button's change ahead of the twelfth, #533, in
#556, and the twelfth, the pagination, last, in #557.

## Rollout

1. **One pull request for each step above**, in its order, each bringing its component whole — the
   element, its tests, its story, its page in `docs/` and in `tests/manual/` — and closing the issue
   named at its end. The twelfth follows #533, which gives `<ui-button>` its `href` and its
   `current`. The last pull request marks this proposal `Implemented`.
2. **Each step is in ROADMAP.md with its issue**, and the button's change with #533; the pull
   request that delivers each removes it.

## Related

- [RFC 0010](0010-component-features.md), the features the components that exist gain, written
  beside this one.
- [RFC 0012](0012-seeing-under-a-dialog.md), whose placement on `<ui-dialog>` is the drawer this set
  leaves out.
- [RFC 0004](0004-motion.md), whose catalogue reaches each new component once it lands.
- [RFC 0013](0013-new-components-motion.md), which studies what of it reaches each, and the moments
  of their own.
- [RFC 0008](0008-density.md), the density each new component is tested under.
