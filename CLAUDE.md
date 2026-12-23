# CLAUDE.md

Guidance for Claude Code when working in this repository.

@.rak200/CONVENTIONS.md
@node_modules/@rak200/coding-standard-ts/CONVENTIONS.md

> If `.rak200/` is empty, the clone skipped its submodule:
> `git submodule update --init --recursive`. If the second import is missing, run
> `npm ci` — TypeScript development needs it anyway.

## What this repository is

**@rak200/ui** is a library of host-agnostic custom elements: components that work in any page and
any framework, or none. It is the ecosystem's first non-PHP artifact and its first npm package.
RFC 0016 decided the shape — a thin runtime, how behaviour is acquired, design tokens as the
single source of truth for the visual language. What each of those became, and what was reversed
along the way, is [ARCHITECTURE.md](ARCHITECTURE.md), which is the consumer-facing half.

## Architecture

```
src/
├── tokens.ts        # the tokens: the two arrays, their values, and the emitted stylesheet
├── reference.ts     # how a component writes a token — internal, and the only importer of Lit here
├── accordion.ts     # <ui-accordion> and <ui-accordion-item> — the APG's accordion, drawn as a menu
├── alert.ts         # <ui-alert> and <ui-badge> — the toast's variants in the page's flow, and a word
├── avatar.ts        # <ui-avatar> — the host's picture, and the initials of a name where it fails
├── breadcrumb.ts    # <ui-breadcrumb> — the host's links in a list, and separators no reader hears
├── button.ts        # <ui-button>
├── card.ts          # <ui-card> — a surface, three regions, and the elevation category
├── check.ts         # the check's mark — internal, the tick and the dot played on a reader's change
├── checkbox.ts      # <ui-checkbox> and <ui-switch> — the drawing the platform has no element for
├── console.ts       # the console manager — internal, every line the package says, once a cause
├── description.ts   # the sentence a tooltip hands over — internal, shared by every control that takes one
├── diagnose.ts      # diagnose() — the diagnose.js entry, what a page is told when it asks
├── dialog.ts        # <ui-dialog> — a modal, and the scroll lock the platform leaves out
├── effects.ts       # the effects a component draws — internal, one sheet for each kind: a button's, a field's
├── file.ts          # <ui-file> — the platform's file input, and the files it holds, each taken out
├── group.ts         # <ui-button-group> — buttons joined from outside, and a toolbar's one tab stop
├── held.ts          # a focus a surface holds — internal, the mark a card's sheet draws its focus from
├── icon.ts          # <ui-icon> — the wrapper, and the registry a plain page writes into
├── icons/           # 2048 generated glyph modules, plus all.ts and the ISC notice
├── input.ts         # <ui-input> and <ui-textarea> — the control, its label and its message
├── lines.ts         # what each line that speaks always says — internal, shared with the diagnosis
├── menu.ts          # <ui-menu> — a menu button, and both ends of one ARIA relationship
├── motion.ts        # which effect runs: the names that are not tokens, and the query — internal
├── next.ts          # the next tip — internal, a tip glided over from the one closed just before
├── pagination.ts    # <ui-pagination> — the pages as the library's buttons, and the page asked for
├── passage.ts       # a surface's passage in script — internal, its pieces and its grain, one filter
├── pointer.ts       # the pointer engine — internal, where the pointer is for the lights that follow it
├── popover.ts       # <ui-popover> — the menu's arrangement round any content, a disclosure or a dialog
├── progress.ts      # <ui-progress> and <ui-meter> — the platform's element, and a fill of their own
├── radio.ts         # <ui-radio-group> and <ui-radio> — the drawing, over a group the platform runs
├── rain.ts          # the scrim's rain — internal, falling code drawn on a canvas in the accent
├── reach.ts         # whether the keys reach an element — internal, read off its kind
├── ring.ts          # the focus ring the page flies — internal, the one popover laid in the page
├── ripple.ts        # the press's ripple — internal, a circle the sheet draws and a press starts
├── shatter.ts       # the press's shatter — internal, a filter over the button it breaks
├── stack.ts         # the toaster's stack — internal, how its toasts spring into their place
├── start.ts         # where the focus starts — internal, in a dialog or a popover that takes it in
├── state.ts         # what a field saves to be restored — internal, marked so it knows its own
├── submit.ts        # a form's implicit submission — internal, Enter handed on from a field's control
├── select.ts        # <ui-select>, <ui-option>, <ui-optgroup> — the box, the caret, and choices
│                   #   the platform could not take slotted
├── skeleton.ts      # <ui-skeleton> — the shape of what is loading, hidden by its internals
├── slider.ts        # <ui-slider> — the platform's range, its value settled before it is drawn
├── stepper.ts       # <ui-stepper> — the host's steps in a list, each step's state in words
├── table.ts        # <ui-table> — a surface around your table, in the tree your table is in
├── tabs.ts         # <ui-tabs> — the APG's tabs over the host's, each panel in a room of its own
├── theme.ts         # the shipped themes, as data, and the function that renders one
├── toast.ts         # <ui-toaster> and <ui-toast> — two live regions, and a clock that is not a token
├── tooltip.ts       # <ui-tooltip> — a popover the platform lifts, placed by hand
├── typing.ts        # the tip's typing — internal, its text typed out through highlights
└── index.ts         # the public barrel
tests/               # mirrors src/, one test file per unit
├── tokens.test.ts
├── reference.test.ts
├── accordion.test.ts
├── alert.test.ts
├── avatar.test.ts
├── breadcrumb.test.ts
├── button.test.ts
├── card.test.ts
├── check.test.ts
├── checkbox.test.ts
├── console.test.ts
├── description.test.ts
├── diagnose.test.ts
├── dialog.test.ts
├── effects.test.ts
├── file.test.ts
├── group.test.ts
├── held.test.ts
├── icon.test.ts
├── input.test.ts
├── lines.test.ts
├── menu.test.ts
├── motion.test.ts
├── next.test.ts
├── pagination.test.ts
├── passage.test.ts
├── pointer.test.ts
├── popover.test.ts
├── progress.test.ts
├── radio.test.ts
├── rain.test.ts
├── reach.test.ts
├── ring.test.ts
├── ripple.test.ts
├── shatter.test.ts
├── stack.test.ts
├── start.test.ts
├── state.test.ts
├── submit.test.ts
├── select.test.ts
├── skeleton.test.ts
├── slider.test.ts
├── stepper.test.ts
├── table.test.ts
├── tabs.test.ts
├── theme.test.ts
├── toast.test.ts
├── tooltip.test.ts
├── typing.test.ts
├── a11y.ts          # the axe assertion the component suite is built on
├── a11y-ruleset.ts  # the axe ruleset, free of the test runner so a second reader can have it
├── contrast.ts      # the WCAG ratio, for the floor axe has no rule for
├── escaped.ts       # the errors a listener or a timer threw, which a test turns into a failure
├── pointing.ts      # the pointer where the engine hears it, once its observer has seen the element
├── silence.ts       # a console call no test expected, which fails the test it was made in
├── stories.ts       # mounts a composed story, which is what puts the playground behind the gate
├── manual/          # steps a person runs, collected by nothing — see each file's own header
├── workbench/       # the page the components are used on while they are built — see its README
├── docs.test.ts     # every html example in docs/, mounted, and nothing said as it mounts
└── a11y.test.ts
stories/             # mirrors src/ too — what the playground shows
├── accordion.stories.ts
├── alert.stories.ts
├── avatar.stories.ts
├── breadcrumb.stories.ts
├── button.stories.ts
├── card.stories.ts
├── checkbox.stories.ts
├── dialog.stories.ts
├── file.stories.ts
├── group.stories.ts
├── icon.stories.ts
├── input.stories.ts
├── menu.stories.ts
├── pagination.stories.ts
├── popover.stories.ts
├── progress.stories.ts
├── radio.stories.ts
├── select.stories.ts
├── skeleton.stories.ts
├── slider.stories.ts
├── stepper.stories.ts
├── table.stories.ts
├── tabs.stories.ts
├── theme.stories.ts
├── toast.stories.ts
├── tooltip.stories.ts
└── tokens.stories.ts
.storybook/          # main.ts (the build), preview.ts (the sheet, its three controls), manager.ts (the stamp)
docs/                # one page per unit, indexed by docs/README.md
```

`tests/` mirrors `src/`, one test file per unit — the Layer 2 layout, and what `/tests/
export-ignore` in the seeded `.gitattributes` has always been written for. The two `a11y` modules,
`contrast.ts`, `escaped.ts`, `pointing.ts`, `silence.ts` and `stories.ts` are the exception the
mirror does not cover: they are the suite's own scaffolding rather than units, so none has a
counterpart in `src/`. `docs.test.ts`, like `a11y.test.ts`, checks across components rather than
one of them.

**`tests/manual/` is a second kind of exception**, and it is not the suite at all: it holds scripts
rather than units — the steps a person runs, collected by nothing and gating nothing. It sits here
because `/tests/` is already `export-ignore`d, so a development script does not ride along in a
consumer's `git archive`, and the alternative was editing a seed the conformance check compares byte
for byte — `.gitattributes` is `form: exact` in `scaffold/seeds.tsv`, so it cannot grow a line for a
new path. `eslint.config.js` ignores it and says why.

**`tests/tooling/` was the other half of that exception and is gone**: the `mutation` verb's binding
moved into `@rak200/coding-standard-ts`, which now ships `rak200-mutate`.

**`tests/workbench/` is a third kind of exception**: a page a person opens rather than a unit. Only
`analyse` reads it, so a rename in `src/` fails it rather than leaving it dead, and nothing runs it.
It sits here for `tests/manual/`'s reason. Its scratch is `reports/workbench/`, which every tool but
ESLint already ignores and `eslint.config.js` names beside the harnesses: a nested `.gitignore` hides
a folder from git and not from Prettier, which RFC 0007 measured.

Each component lives in one file and registers itself with `customElements.define` at import — so
a host imports the package and writes the tag.

**The playground runs outside the eight verbs**, the way `build` already does: `npm run storybook`
opens it on port 6006, `npm run build-storybook` writes the static site. Neither is a verb and CI
asserts neither — what the pipeline runs against the stories is `test`, which composes each one and
mounts it, so a story that stops compiling or stops rendering reds `ci / gate`.

**The workbench runs outside them as well**: `npm run workbench` serves the scratch on port 5180 and
reloads it on every save. `tests/workbench/README.md` says how to use it.

**`@rak200/ui` resolves to `src/index.ts` in four places**, because four tools resolve module names
themselves: `.storybook/main.ts` for the bundler, `tsconfig.json`'s `paths` for the compiler,
`vitest.config.js` for the suite, `tests/workbench/vite.config.ts` for the workbench. Adding a fifth
reader means a fifth mapping; leaving one out means that tool silently loading `dist/` instead.

## Where the rules are

In the two imports above, in [ARCHITECTURE.md](ARCHITECTURE.md), and in each file beside the line it
explains. This file restates none of them.

- **Delegate to the platform**, **every visual decision is a token**, and **the accessibility bar** —
  [ARCHITECTURE.md](ARCHITECTURE.md), which is the consumer-facing half of RFC 0016.
- **How to write the accessibility assertion**, and how often —
  `expectAccessible('<ui-thing>…</ui-thing>')` from `tests/a11y.ts`, which carries the
  serious-and-critical bar and the per-state obligation with their reasons. **The ruleset is one
  file over**, in `tests/a11y-ruleset.ts`, which says why it was moved out.
- **Why `accessor` and decorators are off** — the comment beside both flags in `tsconfig.json`.
  Turning either on makes the suite unable to load the code that uses it.
- **Why a mutant on a module-level side effect cannot be killed** — the `Stryker disable next-line`
  comments in `src/button.ts` and `src/tooltip.ts`, each carrying its reason. Exclude at the
  narrowest node; never widen to the file.
- **Why a derived token's formula must never be declared at `:root`** — the docblock on `formulas`
  in `src/tokens.ts`, which shows the broken placement rather than only naming it, and the gate in
  `tests/tokens.test.ts` that makes it fail rather than be remembered.
- **Why a component never writes `var(--ui-*, …)` by hand** — `src/reference.ts`, which also says
  why the helper cannot live in `tokens.ts` and why a formula carries its grounds' own fallbacks.
- **Why no component here brings a state machine, and what would change that** —
  [ARCHITECTURE.md](ARCHITECTURE.md), _Behaviour is delegated_, which carries the whole of it.
  `src/dialog.ts` has only its own half beside the lines it explains: why `showModal()` and never
  the `open` attribute, why the accessible name is a copied string rather than an IDREF, why a
  button's command reaches it only by a name of its own, and why its form closes it a task after the
  `submit`.
- **Why a relationship needs one tree scope, and which of the two arrangements a component
  takes** — [ARCHITECTURE.md](ARCHITECTURE.md), _A relationship needs one tree scope_, which also
  records why the rule used to be stated as _light-DOM only_, what that read too broadly, and what
  it costs a **second** component reaching in from outside, which is what RFC 0006 answered by
  handing the text over. `src/checkbox.ts` is the arrangement every control moved to and
  `docs/checkbox.md` is the consumer-facing half; the docblock on `field` in `src/input.ts` says
  why those rules were once written with `::slotted()`.
- **Why a drawn control paints its own mark, and why the mark is a mask** — `src/checkbox.ts`,
  beside the mask constant. A `data:` URI would freeze the mark's colour in a package whose rule is
  that a host overrides every visual decision, which a mask avoids by carrying the shape and no
  colour: the mark is the accent's label, painted on the control's `::before` and cut to that shape.
  The target-size floor and the forced-colors block beside it are
  the other two things `appearance: none` made this component's to own — and **the mixed state's
  forced-colors override lives in `UiCheckbox`'s own sheet rather than the shared one**, because a
  later sheet at equal specificity wins; the comment there carries the measurement.
- **Why `ui-tooltip` and `ui-menu` are placed by CSS anchor positioning, why each still reads its
  side off the boxes, why a tip in a direction island and the menu hang from the trigger's edges,
  and why a tip's arrow is placed by script** — [ARCHITECTURE.md](ARCHITECTURE.md), _The platform
  owns what the platform is good at_, and the docblock on `UiTooltip` in `src/tooltip.ts` and the
  comments beside each component's anchor rules. The CSS writes nowhere the side `data-side`
  reports, so `#side()` reads it from the two middles as the overlay shows and on every scroll and
  resize, and the menu's `#predict()` foretells it in `beforetoggle` by the panel's last height and
  its gap, since `toggle` comes a task late; Firefox mirrors an area's inline alignment where an
  overlay's direction is not the page's (Mozilla 2019601), so the menu takes anchored insets
  everywhere and a tip takes them in an island, which `#island()` marks as the tip shows. A tip's
  own `side` takes `position-area` and the fallback that turns it, and in an island anchored insets
  read in the tip's direction, which `#side()` reads back by `:dir()` as the sheet places it. A
  tip's arrow is its `::before`, which takes by `translate` the place `#side()` writes from the same
  boxes, since Firefox lost the tip's anchor when an inset of the arrow's moved, and each `#reflow`
  reads in a task once the frame a scroll came in is laid out, since Chromium and Firefox move the
  overlay after the scroll event; the comments beside the arrow's rules and on `#reflow` carry both,
  and `tests/manual/tooltip-arrow.html` and `menu-side.html` are where a person sees them. The floor
  rose to Chrome 144, Firefox 148 and Safari 26.2 for the tooltip's `position-area`, which
  `tests/manual/browser-floor.mjs` carries in `mended`, past the releases BCD dates. #300 holds the
  measurements. `popover="manual"` and the Escape handler carry their reasons beside them, and
  `#complain()` carries the one a reader hits first: a reference written from out here reaches no
  control drawn inside a shadow root, which #156 measured and RFC 0006 answered — so what the
  warning is left pointing at is a trigger **someone else** wrote that does not take the handoff.
- **Why a tooltip written inside a button or a link describes it, hides its tip from the name and
  keeps a click on the tip from it** — [ARCHITECTURE.md](ARCHITECTURE.md), _A relationship needs one
  tree scope_, the docblock on `UiTooltip` in `src/tooltip.ts`, and `docs/tooltip.md`'s _Inside a
  button or a link_. A menu takes an item only as its own child or in a section of its own, so a tooltip on an item is
  written
  inside it; the tip is shown from its trigger, `showPopover({ source })`, which anchors it with no
  name, inside the button or round a child alike.
- **Why every line the package says goes through `src/console.ts`, said once a page for each code
  and cause, and quieted with `data-ui-quiet` on any region** — [ARCHITECTURE.md](ARCHITECTURE.md), _One place
  speaks to the console_, the docblock on `src/console.ts`, `docs/console.md`, and RFC 0011.
  `eslint.config.js` turns `no-console` on over `src/` and says why beside it, and the manager's four
  calls are the lines set aside, each level a call of its own so no path there can throw. **Its
  memory outlives a test**, being module state in a page the suite and the mutation runner keep, so
  `tests/silence.ts` forgets it before each test through the manager's `forget()`, which nothing in
  the package calls, and fails a test on any console call it did not expect.
- **Why a tooltip says a trigger the keys cannot reach at the pointer, and which triggers they
  reach** — the docblocks on `#reach()` in `src/tooltip.ts` and on `src/reach.ts`, and RFC 0011's
  _Measured: which triggers the keys reach_. An element is read by its kind, and asked one
  selector, `:disabled`, which a `<ui-button disabled>` matches; one with `tabindex="-1"` is reached
  inside a widget the arrows move through, by its `role` on what it is drawn in, which is how a
  `<ui-menu>`'s slotted item is reached. Each walk that climbs a tree, here, in `src/console.ts`
  and in `src/pointer.ts`, steps in the loop's header, so a body a slip empties still ends.
- **Why `diagnose()` is an entry of its own that reads each element by its tag, and why every story
  and docs example is diagnosed as it mounts** — the docblock on `src/diagnose.ts`,
  `docs/diagnose.md` and RFC 0011. Nothing in the package imports it, so a page that never asks
  loads none of it, and what it shares with a component is imported rather than written twice: the
  four lines that speak always are `src/lines.ts`, the takers a `Description` was built for are its
  registry in `src/description.ts`, which `stranded()` reads without handing a sentence over, and a
  glyph is asked of `registered()` in `src/icon.ts`. `tests/stories.ts` and `tests/docs.test.ts` log
  a diagnosis of what they mount, so `tests/silence.ts` fails on a finding, and a region that quiets
  a code on purpose, as the theme's specimen toasts do, is left out as the console leaves it out.
- **Which browsers the package supports, and how that moves** — [ARCHITECTURE.md](ARCHITECTURE.md),
  _The browser floor_, which says what sets it, what a feature newer than it has to do, and why a
  raise is an ordinary change. `tests/manual/browser-floor.mjs` recounts it from `src/`, and its
  `heard`, `carried` and `mended` lists keep each reading's reasons beside the keys they excuse, add
  or date later.
- **Why `ui-card` draws a boundary as well as a shadow, and claims no role** — the docblock on
  `UiCard` in `src/card.ts`, beside each. Only a shadow's colour can follow the scheme, and the
  default shadow writes one colour that all but vanishes on a dark page, so the derived boundary is
  what both schemes have; the missing role is the same rule `ui-button` states from the other
  side — there is no card element to delegate to, so what a card _means_ stays the host's.
- **Why a card opens where it is clicked by a link the host marks, spread over it by rules it
  adopts, and why a card that holds one is isolated** — the docblocks on `rules` and `UiCard` in
  `src/card.ts`, and `docs/card.md`'s _Opened where it is clicked_. RFC 0010 chose the stretched
  link over a click redirected from script, and the link is the host's `<a>` inside what it slots,
  marked `data-ui-card-link`, where `::slotted()` does not reach, so the rules go into the tree the
  card is in, as the table's and the group's do. What the card holds that takes a click is lifted
  over the link at no weight, and only in a card that holds one, which is a stacking context so the
  lift stays inside it.
- **Why `ui-radio-group` hand-rolls no roving tabindex** — the docblock on `UiRadioGroup` in
  `src/radio.ts`, and `tests/radio.test.ts`'s _the behaviour, which the platform already had_,
  which measures the APG pattern rather than citing it — in the arrangement the controls are
  actually in, a shadow root with no form owner, where a radio group is scoped by its tree. The
  internal `name` the rendered controls share rides on that and says so beside itself.
- **Why a choice is `<ui-radio>` rather than an `<input type="radio">` you wrote** — the docblock on
  `UiRadio` in `src/radio.ts`, and `docs/radio.md`. The `role="radiogroup"`, the name pointing at it
  and the controls it contains have to share one tree scope, and a control the host wrote cannot be
  rendered by the component. **`.checked` is a property binding and `?checked` would be wrong**: on
  a radio the content attribute is `defaultChecked`, so once anything has set the property the
  attribute stops driving the live state — measured, as a reset that left the control where the
  reader had put it.
- **Why a choice's `description` is drawn hidden inside its label and named by `aria-describedby`,
  and why `variant="cards"` joins the choices as a group's buttons are** — the docblock on `#draw`
  and the comments beside the cards' rules in `src/radio.ts`, and `docs/radio.md`'s _`<ui-radio>`_
  and _Cards_. In the label, a click on the description chooses the choice; hidden there, the
  control's name stays the choice's text; the card chosen takes the selected names, which
  `tests/tokens.test.ts` holds at 4.5:1 over a card's fill in every palette.
- **Why `ui-select` writes the box out instead of sharing `ui-input`'s** — the docblock on
  `src/select.ts`, and `tests/select.test.ts`'s _the box, against the input it has to match_, which
  is the mechanism that answers `src/input.ts`'s objection to duplication on its own terms. The same
  file records why `appearance: none` is set at all. **Why the list is drawn under
  `appearance: base-select` in two engines of three, and only under a pointer that hovers and is
  fine** — [ARCHITECTURE.md](ARCHITECTURE.md), _The platform owns what the platform is good at_, and
  the comment beside the `@supports` block in `src/select.ts`; **why the choice already made has
  names of its own** is the comment beside `--ui-color-selected` in `src/tokens.ts`.
- **Why a choice is `<ui-option>` rather than `<option>`** — the docblock on `UiSelect` and on
  `UiDeclaration` in `src/select.ts`, and `docs/select.md`'s _Why the choices are not `<option>`_. A
  `<slot>` inside a `<select>` assigns the nodes and the select sees none of them, measured; and a
  mirrored `<option>` the host owns cannot report `option.selected = true`, because a property write
  is not something a `MutationObserver` reports. **The two halves of change detection are split on
  purpose**: `slotchange` reports structure and each declaration carries its own slot — the select's
  own sees nothing when a choice moves inside an `<ui-optgroup>` — while a property change is
  announced by the declaration itself, an event from `disconnectedCallback` having no path left to
  bubble along.
- **Why a `<ui-button>` acts on its form a task after the click, reports no submitter and is
  disabled by `:disabled`, and why a field hands <kbd>Enter</kbd> on from its `keypress`** —
  [ARCHITECTURE.md](ARCHITECTURE.md), _A relationship needs one tree scope_, the docblocks on
  `UiButton` and its `willUpdate()` in `src/button.ts` and on `src/submit.ts`, and
  `docs/button.md`'s _In a form_. A control in a shadow root has no form owner, so the element acts
  on the form itself, and #379 measured the platform's own controls in three engines for the rules.
  **No element here writes a fieldset's state into its `disabled`**: the attribute a fieldset left
  would keep it disabled once the fieldset was enabled again, which every field did until #382, and
  ARCHITECTURE.md's paragraph on a `<fieldset disabled>` says how each reads `:disabled` instead.
  Each field's `willUpdate()` points at the button's for the reason. `tests/escaped.ts` is what
  turns a throw in the task a click or a key schedules into a failure, which the tooltip's suite
  captured through first.
- **Why a busy `<ui-button>` refuses a press without `disabled`, is drawn as it rests, and draws its
  ring and its word after a second** — the docblock on `UiButton` and the comments beside its busy
  rules in `src/button.ts`, [ARCHITECTURE.md](ARCHITECTURE.md)'s paragraph on a button that cannot
  be used now, and `docs/button.md`'s _`busy`_. RFC 0010 measured `disabled` taking the focus to
  `<body>`. The second is a CSS animation's delay, `settling`, which the collapse leaves alone, and
  the fades leave a busy button out inside `:where()`, so forced colours' GrayText still wins.
  `tests/manual/button-busy.html` is where a person measures what a reader hears.
- **Why a `<ui-button>` given an `href` renders an `<a>` under sheets that name both, why a disabled
  one is a button and a refused one a link without its address, and why `current` is written on
  what it renders** — the docblock on `UiButton` in `src/button.ts`,
  [ARCHITECTURE.md](ARCHITECTURE.md)'s paragraph on it, and `docs/button.md`'s _`href` and
  `current`_. `buttonEffects()` in `src/effects.ts` takes the selector the control answers to, and
  `pressed()` there presses no link by Space.
- **Why an icon sits on the middle of its line by a baseline of its own, and how a control fits it
  to its label's line** — [ARCHITECTURE.md](ARCHITECTURE.md), _Glyphs are adopted, the delivery is
  owned_, the comments beside `:host` and `:host::before` in `src/icon.ts`, beside
  `::slotted(ui-icon)` in `src/button.ts` and beside `::slotted([slot='trigger'])` and the items in
  `src/menu.ts`, and `docs/icon.md`'s _In a line of text_. The icon centres on a line of its text
  drawn before the glyph, where `vertical-align: top` lost its text in a line something taller had
  opened, and takes no margin of its own, where one written for every icon drew a larger icon over
  the lines beside it (#395). A control hands it `--ui-fx-line`, which fits it to the line with the
  margins #393 measured for the button: the button writes it on an icon written in it, so a layout
  of the host's inside it is left alone, and the menu hands it on through its label and items, which
  are the host's elements. No flex row lays it out: the line keeps its strut, so an icon alone keeps
  a labelled button's height and baseline. `tests/icon.test.ts`'s _in a line of text_,
  `tests/button.test.ts`'s _an icon beside the label_ and `tests/menu.test.ts`'s _an icon in the
  trigger's label or in an item_ compare each against the same line without an icon. The menu's
  caret takes the same margin, beside its own rule in `src/menu.ts`, so a face whose line is shorter
  than an icon leaves the trigger as tall as the button it is measured against.
- **Why a field saves a state of its own for the browser to restore, and refuses one it did not
  write** — the docblock on `src/state.ts`, and [ARCHITECTURE.md](ARCHITECTURE.md)'s paragraph on
  a restored form. Firefox hands a form-associated element the state another saved where the two
  joined the form out of tree order, measured with two plain elements (#380). The suite runs in
  Chromium and cannot reload its own page, so each field's tests call `formStateRestoreCallback`
  themselves, with a state another element would have saved, and read the state the field saved
  off a spy on `ElementInternals.prototype.setFormValue`.
- **Why a form control renders its own label, and what that costs** —
  [ARCHITECTURE.md](ARCHITECTURE.md), _A relationship needs one tree scope_, and the docblock on
  each element. `src/input.ts`'s `attribute()` carries the rule an empty attribute breaks:
  `pattern=""` is the empty expression and matches only the empty string, so an optional attribute
  is omitted rather than written blank. The `updated()` loop beside it says why the control is
  iterated rather than asserted — a null branch there is a coverage hole and an immortal mutant at
  once, and there is exactly one control to iterate.
- **Why `ui-alert` announces nothing and claims no role, why its edge is the toast's token, and why
  a badge is not filled** — the docblocks on `UiAlert` and `UiBadge` in `src/alert.ts`,
  [ARCHITECTURE.md](ARCHITECTURE.md)'s paragraph on them, and `docs/alert.md`. The messages that
  must be heard have the toaster's two regions; the alert draws the toast's glyphs, exported from
  `src/toast.ts`, and its edge in `--ui-color-toast-edge`, so more contrast and Glass reach it as
  they reach a toast; and its pairs are the ones `tests/tokens.test.ts` already floors.
- **Why `ui-accordion` takes the APG's shape over the host's `<details name>`, keeps one item open
  itself, and moves the keys only from a header** — the docblocks on `UiAccordionItem` and
  `UiAccordion` in `src/accordion.ts`, [ARCHITECTURE.md](ARCHITECTURE.md)'s paragraph on it, and
  `docs/accordion.md`. RFC 0009 measured a `<summary>` heard differently in every pairing and a
  `name` grouping only the `<details>` of one tree. An item announces `ui-toggle` on every change
  after its first drawing, as `<details>` announces `toggle`, and the accordion closes only its own
  items by it, so an accordion in a panel is left to its own.
- **Why `ui-tabs` writes onto the host's tabs and panels, and hides a room of its own rather than a
  panel** — the docblock on `UiTabs` in `src/tabs.ts`, [ARCHITECTURE.md](ARCHITECTURE.md)'s
  paragraph on it, and `docs/tabs.md`'s _Found by the page's find_. A panel hidden `until-found`
  itself kept its padding, its border and its stop in the tab order, so each panel is slotted by hand
  into a room the shadow root hides, and two observers on the host draw the tabs again as a child is
  added, removed or moved to another slot. The mark under the selected tab is anchored to it by a
  `::slotted()` rule, and that tab's ring is `HighlightText` under forced colours, since the tab
  keeps the colours it is given there.
- **Why `ui-breadcrumb` draws its separators as generated content no reader hears, lays each beside
  its link, and holds a link at 24px** — the docblock on `UiBreadcrumb` in `src/breadcrumb.ts`,
  [ARCHITECTURE.md](ARCHITECTURE.md)'s paragraph on it, and `docs/breadcrumb.md`. Each separator's
  alternative text is empty, which `tests/breadcrumb.test.ts` reads off Chromium's accessibility
  tree through the protocol, in the test's own frame; axe failed the links of a wrapped trail under
  2.5.8 until each was 24px tall, as a menu's item is.
- **Why `ui-popover` is a disclosure or a dialog by `kind`, moves the focus into a dialog itself,
  and reads whether to give the focus back as the panel starts to close** — the docblock on
  `UiPopover` in `src/popover.ts`, [ARCHITECTURE.md](ARCHITECTURE.md)'s paragraph on it, and
  `docs/popover.md`. It is the menu's arrangement, and its trigger is a secondary button's box
  written out and measured against one, as the menu's is; the panel is as wide as what it holds, so
  it turns at the screen's edge. `enter()` in `src/start.ts` asks the platform what takes the focus
  by focusing, and a `beforetoggle` reading of `:focus-within` replaces the menu's Escape flag,
  which a menu in the panel would have left set.
- **Why `ui-slider` settles its value on a range the page never draws, and writes what its thumb
  and track are drawn in on the range it draws** — the docblocks on `UiSlider`, `share()` and the
  sheet in `src/slider.ts`, [ARCHITECTURE.md](ARCHITECTURE.md)'s paragraph on it, and
  `docs/slider.md`. The value is needed as the element draws, for its reading, its form value and
  the run up to it; each engine family draws a range under pseudo-elements of its own, which a rule
  naming both loses, so a state writes custom properties once, and the run is Firefox's own
  `::-moz-range-progress` and an image sized by `--ui-fx-share` in the other two.
- **Why `ui-file` keeps the platform's button, writes the files it holds back onto it, and saves
  them in a `FormData` only Firefox restores** — the docblocks on `UiFile` and the sheet in
  `src/file.ts` and on `src/state.ts`, [ARCHITECTURE.md](ARCHITECTURE.md)'s paragraph on it, and
  `docs/file.md`. `::file-selector-button` takes no layer, so the field's box takes the glow; the
  input judges `required` from the files written back onto it; its `change` is handed on only where
  it stopped at the root; and a drag over the box is counted in and out, as an element inside it is
  entered before the one it came from is left.
- **Why `ui-skeleton` is hidden by its internals, leaves `aria-busy` to the page, and is sized as a
  box rather than by a property** — the docblocks on `UiSkeleton` and its sheet in
  `src/skeleton.ts`, [ARCHITECTURE.md](ARCHITECTURE.md)'s paragraph on it, and `docs/skeleton.md`.
  `tests/skeleton.test.ts` reads the host's own node off Chromium's accessibility tree through the
  protocol, and measures three lines against three lines of text.
- **Why `ui-avatar` is heard by its name as a picture and as initials, cuts the initials by
  grapheme, and sizes its initials off the circle** — the docblocks on `UiAvatar`, `initials()` and
  the sheet in `src/avatar.ts`, [ARCHITECTURE.md](ARCHITECTURE.md)'s paragraph on it, and
  `docs/avatar.md`. Their pair is the one `tests/tokens.test.ts` floors for a checked control's
  mark.
- **Why `ui-stepper` writes `aria-current="step"` onto the host's step, says the other states in
  hidden words, and draws the current number in the text** — the docblock on `UiStepper` in
  `src/stepper.ts`, [ARCHITECTURE.md](ARCHITECTURE.md)'s paragraph on it, and `docs/stepper.md`.
  The steps are slotted by hand, as the breadcrumb's links are, and the words are attributes.
- **Why `ui-pagination` draws its pages as `<ui-button>`s in its own root, moves a task after the
  click, and keeps its list seven pages long and its numbers one width** — the docblock on
  `UiPagination` and on `shown()` in `src/pagination.ts`, [ARCHITECTURE.md](ARCHITECTURE.md)'s
  paragraph on it, and `docs/pagination.md`. A move made in the click drew the next page's address
  on the link the platform was about to follow, which `tests/pagination.test.ts` follows by a
  fragment.
- **Why a progress and a meter draw their fill on an element of their own, why the meter reads its
  region itself, why the track is edged, and why the indeterminate loop slows rather than stops
  under reduced motion** — the docblocks in `src/progress.ts`, [ARCHITECTURE.md](ARCHITECTURE.md)'s
  _The platform owns what the platform is good at_ and _Motion is tokens, and reduced motion is one
  rule_, and `docs/progress.md`. RFC 0013 settled the fill and the loop: an engine's pseudo-element
  fill jumps in Firefox, and a loop whose motion is the message keeps a period that is no token, as
  the toast's dwell does. The track's edge and the fill are floored in `tests/tokens.test.ts`, which
  measured the muted track at 1.03 to 1.52:1 beside the page.
- **Why `ui-toaster` renders two live regions into its shadow root, when every other ARIA
  relationship here is light-DOM only** — the docblock on `UiToaster` in `src/toast.ts`, and
  [ARCHITECTURE.md](ARCHITECTURE.md), _Containment is the one relationship that does cross_. A
  reference is resolved in a tree scope and a region holds what is inside it, so a slotted toast
  really is in the region. The same docblock carries why neither region takes `role="alert"` —
  the implied `aria-atomic` re-reads the whole stack — and why the popover is shown once and never
  re-promoted. **The dwell is deliberately not a token**: `tokenStyleSheet()` collapses every
  `--ui-duration-*` under reduced motion, so a dwell that was one would take the notice away from
  the reader who asked for less movement; the constant in `src/toast.ts` says so beside itself.
- **Why `ui-menu` renders its own trigger, when every other component slots one** — the docblock
  on `UiMenu` in `src/menu.ts`, and `docs/menu.md`. Both ends of the `aria-controls` reference
  are rendered into one shadow root, so the IDREF resolves and a consumer has nothing to
  miswire; the items stay slotted, because containment crosses and a reference does not. The
  same docblock carries what `popover="auto"` gives — the layer, light dismissal, Escape — and
  the one thing it measurably does not: **the focus does not come back** across the shadow
  boundary, so `#give()` writes the return trip and only for the two ways out that leave the
  reader inside the menu. **Why the trigger answers the button's effects, and under the menu's
  taste name** — the comment beside its box in `src/menu.ts` and the docblock on
  `src/effects.ts`: it adopts `buttonEffects('menu')` after its own sheet, takes the `secondary`
  class and the band, and binds the four scripts as `ui-button` binds them. `tests/menu.test.ts`
  measures it against a secondary `ui-button` state by state, with every duration the sheet moves
  over taken out — and never a script's, whose time of nothing is the collapse's, under which
  nothing runs.
- **Why a menu keeps the role of an item that ticks and turns its `aria-checked`, why the space bar
  ticks without closing, and why a section's items are drawn by rules the menu adopts** — the
  docblocks on `UiMenu`, `#tick` and `rules` in `src/menu.ts`, the comments beside the tick's rules,
  and `docs/menu.md`'s _Items that tick, and sections_. The tick turns in capture on the panel, so a
  listener on the item reads the state its click set, and the item announces `change`, which a
  press of the space bar needs, firing no click. `::slotted()` reaches a section and nothing in it,
  so its items take the menu's item rules from the host's tree, at no weight, as the table's rows
  take theirs; `src/diagnose.ts` takes a section for no mistake.
- **Why an item's shortcut floats to its end and its description is hidden in it and named by
  `aria-describedby`, and why both take the item's own text under the pointer** — the docblocks on
  `rules` and `#describe` in `src/menu.ts`, and `docs/menu.md`'s _A shortcut and a description_. A
  grid would lay an icon and the label apart; the description in the item would join its name; and
  the muted text fell to 3.28:1 on an item under the pointer, which `tests/tokens.test.ts` floors.
- **Why a menu written in another is a submenu, drawn as an item with the button's effects stood
  down, and why the pointer opens it after resting and it waits for the pointer on its way across**
  — the docblock on `UiMenu`, the comments beside the submenu's rules and on `#onRest`, `#onDepart`
  and `resting` in `src/menu.ts`, and `docs/menu.md`'s _Submenus_. RFC 0010 measured the layer and its
  dismissal as the platform's; the two times are Radix's, a reading of the pointer and so no token,
  and a submenu opened by the pointer leaves the focus where it was, so it can close behind it.
- **Why a context menu reads the menu key and Shift+F10 itself, hangs from a point of its own, and
  opens once the secondary button is up where it came down** — the docblocks on `#serve`,
  `#onContext` and `#onContextKey` in `src/menu.ts`, the comment beside `.point`, `docs/menu.md`'s
  _Opened at the pointer_, and `tests/manual/menu-context.html`. Only Chromium sends `contextmenu` for
  the keys, and the key kept from its default keeps that away, measured for RFC 0010; a zero-size
  element anchors the panel and is turned back inside the screen in the three engines, shown in the
  top layer from the menu's first opening and kept there, since a card's lift as the focus entered it
  moved the point with the card, and a point hidden as the menu closed sent its exit to the screen's
  corner; Linux sends `contextmenu` with the button down, and the platform dismissed the menu as
  the press ended.
- **Why a tooltip's sentence crosses as text rather than as a reference, and where that text
  lives** — [ARCHITECTURE.md](ARCHITECTURE.md), _A relationship needs one tree scope_, and
  `src/description.ts`, the carrier every control that accepts the handoff shares. RFC 0006 decided
  the shape; the module says why the clip travels **inline on the node** rather than in a stylesheet
  each component has to remember to adopt — measured, as 363px of text nobody asked to see on the
  first host that consumed it without one. **The `aria-describedby` list is composed there too**,
  so _the handed sentence goes last_ is one decision rather than six components' to remember —
  `src/checkbox.ts` is what asked for it, having had the attribute and no composer at all, and
  `src/input.ts`, `src/select.ts` and `src/radio.ts` each carried a copy of that composition before
  the handoff gave them a second thing to compose; all three now call the one.
- **Why `src/icons/` is generated, excluded from mutation and excluded from coverage** —
  `tests/manual/vendor-icons.mjs` emits it from a pinned Lucide, and the two exclusions carry their
  reasons at `stryker.config.js` and `vitest.config.js`. **The mutation half is written in three
  places for one reason**: a pull request runs `--mutate` over the changed files and that argument
  replaces the config's list, so each generated module carries its own `// Stryker disable all`
  (emitted by the script), and the `mutation` verb passes `--drop-prefix src/icons/` to
  `rak200-mutate`, which drops the generated tree from the list before Stryker creates the mutants it
  would then ignore. **The coverage half is written in two**, and for the mirror-image reason: the
  floor checks the report against `src/` on disk, so the `coverage` verb passes it the same
  `--drop-prefix src/icons/` the `mutation` verb passes. `tsc` is what covers the generated half:
  `tsconfig.json` includes `src`, so all two thousand modules and the barrel are typechecked by
  `analyse`. **Never hand-edit a file under `src/icons/`** — re-run the script.
- **Why the build is two `tsc` passes, and why the order matters** — `tsconfig.icons.json` runs
  first and emits the glyphs without source maps; `tsconfig.build.json` runs second and re-emits
  everything else with them. Reversing it strips the maps from the whole package.
- **Why `@rak200/ui/icons/*` and `@rak200/ui/diagnose.js` need their own alias entries in four
  resolvers** — an alias matches by prefix, so a lone `@rak200/ui` entry rewrites
  `@rak200/ui/icons/x.js` into `src/index.ts/icons/x.js`. The specific entries come first in
  `.storybook/main.ts`, `vitest.config.js`, `tsconfig.json` and `tests/workbench/vite.config.ts`.
- **Why `ui-button-group` squares its buttons' corners from the host's tree, and why `ui-button`
  delegates its focus** — the docblocks on `rules` and `UiButtonGroup` in `src/group.ts` and on
  `shadowRootOptions` in `src/button.ts`, and `docs/group.md`. `::slotted()` takes no `::part()`
  after it, so the rules are adopted into the tree the buttons are in, as the table's are; and a
  toolbar's roving tabindex lands on the buttons' elements, which only a host that delegates its
  focus turns into its button's stop, measured for RFC 0010. The group is a role its root draws
  round the slotted buttons, named by a copied string, since containment crosses a root where a
  reference does not.
- **Why `ui-table` adopts a stylesheet into the host's tree instead of styling with
  `::slotted()`, why a numeric column is marked cell by cell, and why the header sticks to a box
  given a height where the first column sticks only under `sticky-column`** — the docblocks on
  `rules` and `UiTable` in `src/table.ts`, the comments beside the sticky rules, and
  `docs/table.md`'s _Where the styles actually live_, _What it styles_ and _A header and a first
  column that stick_. `::slotted()` matches the top level of what a slot was given and nothing
  below it, and every part of a table worth styling is a descendant — so the rules go where the
  table is, found with `getRootNode()` rather than `document`, because a `<ui-table>` inside another
  component's shadow root would be bare otherwise. The tab stop beside it carries WCAG 2.1.1 and
  says why it is taken only while the table overflows, and what watching for that costs; **the box
  asks for no name**, because a focusable `generic` passes 4.1.2 and ARIA prohibits naming one.
  `docs/table.md`'s _The scroll, and when it takes a tab stop_ is the consumer-facing half. What a
  screen reader says at that stop no engine the suite drives can tell, so a person measures it on
  `tests/manual/table-announcement.html`, whose header holds the pairs and the steps (#309).
- **Why the type scale arrived to fix something rather than to enable something** —
  [ARCHITECTURE.md](ARCHITECTURE.md), _A category arrives with the component that consumes it_, and
  the comment beside `--ui-text-100` in `src/tokens.ts`. Three hardcoded `font-size: 0.875em`
  declarations were already shipping across the form wrapper of the day and `src/tooltip.ts`, and
  waiting for the
  component that judged them is what made the extraction a correction. `--ui-color-surface-muted`
  arrived beside it and says at its formula why it is not `--ui-color-hover`.
- **Why the playground inserts the token sheet into each story rather than into the document
  head** — the docblock on `sheet()` in `.storybook/preview.ts`. `tests/stories.ts` composes those
  annotations, so a sheet appended to the head would outlive the story that carried it and re-tune
  every test that ran after; a rule reaches `:root` from wherever the `<style>` sits. The scheme
  control beside it is one `color-scheme` write and no class swap, which is RFC 0002 item 2 being
  spent rather than a mechanism of its own — and it is written on the root element because the
  preview's background is the canvas's, not the story's. **The reduced-motion control is the
  sheet's own collapse, written out**, since a page cannot set the media feature: the docblock on
  `reduced()` says why the rule is read out of the sheet rather than restated, and it goes into the
  story as the sheet does.
- **Which token categories exist, and when a new one may enter** — [ARCHITECTURE.md](ARCHITECTURE.md),
  _A category arrives with the component that consumes it_. A name in no declared category fails
  `tests/tokens.test.ts`, so the scheme is checked rather than described.
- **Which `--ui-` names are not tokens, and how a component asks for an effect** — the docblock on
  `src/motion.ts`, which keeps the three kinds RFC 0004 added (a consumer's choice, a theme's taste,
  and a property an effect animates under `--ui-fx-`, which a host never sets), the `query()` each
  effect is drawn under, and the `Taste` shape with `tasteBlock()`, which writes one. **Why a
  component reads a choice of its own first, `--ui-motion-<component>-<moment>`** — the same docblock
  and ARCHITECTURE.md's _Which effect runs is the consumer's_: a rule on a component's type reaches
  what it holds (#404), and the workbench writes a choice for one component under that name. It imports
  nothing, for `src/reference.ts`'s reason, because `src/tokens.ts` and `src/theme.ts` read from it.
  The gate in `tests/tokens.test.ts` lets a component's sheet name a token or one of the three
  kinds, and nothing else, and refuses a taste that names an effect no component draws.
- **Who owns a component's motion, and what the default theme's taste is** —
  [ARCHITECTURE.md](ARCHITECTURE.md), _Which effect runs is the consumer's_, and the docblock on
  `taste` in `src/tokens.ts`, which says why it stands under every theme. **Why the button draws its
  effects on the real `<button>`, transitions them only once one is chosen, and lets the focus win
  and a press win over both** — the comments beside the rules in `src/effects.ts`, and
  `docs/button.md`'s _Motion_. **Why those rules are one sheet built for each component that is a
  button, and what a component that adopts it gives it** — the docblock on `src/effects.ts`.
  `buttonEffects()` is a function where the note on `drawn` beside it keeps helpers out of the
  sheet, and its docblock says why this one is safe: emptied, it hands Lit no sheet, so the component
  fails as it renders rather than the import failing, which the runner grades as a survivor. **Why a
  field's effects are a sheet of their own, and why it moves the box rather than the control** — the
  docblock on `fieldEffects()` in `src/effects.ts`. It names the control by the component, and takes
  the guard the pointer's effects carry from each, so the select's sheet names no read-only guard, as
  `tests/select.test.ts` asks. Each field's `watch()` call is set aside from mutation for the warm
  runner's reason, which the comment beside it gives. **Why the label's accent has a fifth of the
  text in it, and why the flash mixes the danger in rather than laying it over** — the comments
  beside those rules there, which carry RFC 0004's measurements; **why a field's text takes a halo
  while the flash or the shimmer plays, and why it is played rather than held** — the comment beside
  `ui-halo` there, [ARCHITECTURE.md](ARCHITECTURE.md)'s _Which effect runs is the consumer's_, and
  the floors in `tests/tokens.test.ts` that measure the placeholder against it. **Why a field's control reads one list of
  animations from a property per kind** — the comment beside that rule in `src/effects.ts`: the
  focus's burst and an error's flash both animate the control, and two rules writing `animation`
  leave one unplayed. **Why a field's pointer engine is handed the box round the control rather
  than the control** — the comment beside the hand-off there: the box's own layer draws the
  band, and it reads where the pointer is only from an ancestor. **Why `none` takes the pressed colour away where it keeps the lift
  as it was** — the docblock on `query()` in `src/motion.ts`, which states it once for every
  component. `tests/manual/browser-floor.mjs` counts each call to `query()` as a
  container style query, which it sets aside: an engine without one keeps today's motion.
- **Why the focus ring's glide, glitch and refocus are a popover the page owns, and why the script
  only reads what the sheet decided** — the docblock on `src/ring.ts`, and
  [ARCHITECTURE.md](ARCHITECTURE.md), _Which effect runs is the consumer's_. A component hands the
  ring `--ui-fx-ring: glide`, `glitch` or `refocus` and the flight's time and curve on its control —
  the glitch's two colours and the refocus's curve out too — under that effect's query and
  `:focus-visible`, and binds `arrive()` to its focus. **The module keeps no guard a mutant can turn into a throw on an unasserted path**:
  the departure from nowhere is a sentinel rather than `undefined`, and where the focus went is read
  off the arrival's composed path rather than walked to `null` — a throw no test fails on is graded
  as an error, which fails the floor.
- **Why the shimmer's sheen is the accent moved off the label rather than the prototype's, why the
  layer it sweeps lies under the label, and why its property is registered in script** — the
  docblock on the sheens in `src/effects.ts`, which carries the measurement, the comment beside
  `button::after` in `src/button.ts`, and the comment beside `CSS.registerProperty` in
  `src/effects.ts`: a registration is one per page, so it is set aside from mutation for
  `customElements.define`'s reason. The sheen's floor runs
  over every palette in `tests/tokens.test.ts`, read off a button rather than a token, as the tint's
  is.
- **Why the pointer's lights are handed their point by one engine, why the edge's band is an
  element of its own, and why its mask is written twice** — the docblock on `src/pointer.ts`, and the
  comments beside `.edge` in `src/effects.ts`. **Why a light comes in as the pointer nears, and
  why the engine keeps what each sheet chose for a second** — the same docblock: an element is
  followed from `reach` pixels out, and only the elements that draw a light are measured, since
  nothing says when a sheet chooses otherwise. `tests/pointer.test.ts` dispatches its points, waits
  for the engine's observer through `tests/pointing.ts` and parks the real pointer at the far
  corner first, since a move of the real pointer would hand the engine its own point.
- **Why the shatter is a filter over the button, what of the button it breaks, and when it lets
  go** — the docblock on `src/shatter.ts`. A component hands it `--ui-fx-press: shatter` and the
  pieces' return time and curve on its control while it can be used, and binds `press()` to its
  `pointerdown` and `keydown`. **`tests/shatter.test.ts` dispatches its pointer events rather than
  driving the pointer**: a driven pointer lands where the frame the suite runs in is drawn, which the
  runner scales, and the cut depends on the exact point struck. It pins `Math.random` for the same
  reason, so each cut plan is one a test can state in full.
- **Why a card's pieces and its grain are a filter over it rather than copies of it, and how long
  they take** — the docblock on `src/passage.ts`, and ARCHITECTURE.md's _Which effect runs is the
  consumer's_. A surface hands `--ui-fx-enter` and `--ui-fx-exit` the effect each moment chose —
  materialize, erode, wind or dissolve — with that moment's time and curve; the card, the toast and
  the dialog's panel call `enter()` once drawn, `exit()` as they leave and `mend()` once gone, and a
  passage runs on clocks that are the surface's own animations, which `leave()`, `dismiss()` and a
  dialog's close wait out. One module for both, so whichever is running is the one the next ends.
  **Why a dialog's panel takes every passage whole in one step**, where a card's run at the pace the
  review judged — the comment beside its hand-offs in `src/dialog.ts`: it hands `--ui-fx-fit: whole`
  beside them, and every other surface writes `pace` for itself, so a card held in a dialog keeps
  its own. `tests/passage.test.ts` pins `Math.random`, as the shatter's does, and mends every
  surface it mounted after each test: a clock in a shadow root is no animation of the document's.
- **Why Glass's blur lays no scrim colour over the page, and how a dialog knows the theme is glass**
  — the comments beside `--ui-fx-glass` and the blur in `src/dialog.ts`. A theme's name does not
  reach a shadow root and its glass does, as `--ui-backdrop-raised` read through the token's
  fallback: the stand-down leaves the token with no value at all, which the fallback reads as none
  and a query on the token itself took for glass. **Why the scrim always leaves over the panel's
  step** — the comment beside the exit's rule there: `#exit` waits on the panel alone, so a scrim
  that came in slower would be cut short as the dialog closed.
- **Why Matrix's rain over a dialog's scrim is a picture drawn on a canvas, handed over by a blob
  URL, with one blur a tile, and drawn ahead of the opening** — the docblocks on `src/rain.ts` and
  on its `tile()`, and on `#ahead()` and `#rain()` in `src/dialog.ts`. A picture cannot read a
  token, so the accent is read off the scrim, where the sheet writes it, and the tiles are drawn in
  it; a blob URL keeps the property the scrim reads under a kilobyte where data URLs came to over a
  megabyte; the characters are drawn sharp on a layer that reaches a glow past each edge, in whole
  device pixels, and laid on the tile once with the glow as its shadow, where a shadow a character
  was thousands of blurs; and the drawing holds the page, so a dialog draws it in an idle moment
  once it is on one, and the opening only where it was not, after its first frame.
  `requestIdleCallback` is newer than the floor, which `tests/manual/browser-floor.mjs` sets aside
  in `heard`: WebKit draws a second after the dialog joins the page. **The module remembers nothing
  and the dialog keeps what it drew**, by colour and density: a cache in the module would live
  across the warm runner's mutants; and what the rain is drawn in is a list, empty where it is not
  chosen, so no mutant turns the idle callback into a throw. **Why its loops walk `upTo()` and its
  tiles are whole numbers written down** — the docblocks beside both: a slip could otherwise loop
  forever drawing, or make a canvas thousands of columns wide, either holding the page's memory
  while the runner waits it out. **`#lay()` is async for the floor's sake**: an `undefined` a mutant
  hands it is awaited rather than thrown from a timer, which the runner grades as an error.
  `tests/rain.test.ts` records every character a canvas is asked to draw and every picture laid on a
  tile, in place of drawing them, and pins `Math.random`; the canvas keeps a transform and a blur in
  single precision, so it compares them rounded. `tests/dialog.test.ts` holds every idle moment a
  dialog asks for, so no test finds the rain drawn or not by when the page happened to be idle.
- **Why a tooltip's tip comes and goes by transitions, never scales, and plays its exit in Chromium
  alone** — the comments beside its rules in `src/tooltip.ts`, and `docs/tooltip.md`'s _Motion_: RFC
  0004 settled no scale while a script placed the tip by its box; an exit is held by transitioning
  display and overlay, which Firefox and WebKit do not honour for a popover; and the side the tip
  comes from is `--ui-fx-toward`, written from `data-side` after the tip's first style.
  `tests/tooltip.test.ts` leaves a trigger by `parkPointer()` rather than `unhover()`, which
  scrolled the page under the tip and moved where it lands.
- **Why Matrix's tip is typed through highlights rather than by writing its text, and why the typing
  is handed over only under `@supports`** — the docblock on `src/typing.ts`: the tooltip hands its
  trigger the tip's sentence again whenever its text changes, so what is not typed yet is a
  highlight in no colour, whose rules are adopted into the tree the text is in, since Firefox drew
  none written in the tooltip's shadow root; and the Highlight API is newer than the floor, so an
  engine without it never reaches the drawing, which `tests/manual/browser-floor.mjs` sets aside in
  `heard`. **Why nothing on the path every tip takes can throw** — the same docblock: `ready()`,
  `write()` and `halt()` run as any tip shows and goes, from listeners, where a throw reaches no
  test and is graded as an error, so a tip nobody types reads no state that could be missing and
  never touches the page's highlights. The clock is an animation of the tip's own, which
  `tests/typing.test.ts` holds where it likes, and the tests that type wrap the pointer in
  `escaped()`.
- **Why the next tip glides from a record the page keeps, and why that record starts as a sentinel**
  — the docblock on `src/next.ts`: a tip notes where it was and when as it closes, and one opened
  within 300ms of it, a reading of the pointer rather than motion and so no token, ends both their
  effects and glides from there; `left()` and `arrived()` run as every tip goes and shows, so the
  tip before the first is on no page and closed before any time, and the tooltip's sheet hands every
  tip a time of nothing where the glide is not chosen, so no guard a mutant turns makes either
  throw. `tests/next.test.ts` pins `performance.now`, and so does the tooltip's own test of the
  glide, so the second tip opens inside the window however long the pointer takes.
- **Why a menu's panel and a select's list are one sheet of effects, and why each one's parts are
  set aside from mutation** — the docblock on `panelEffects()` in `src/effects.ts`: a menu and a
  list open alike, so the component hands the sheet the selectors its shadow root keeps its panel,
  items and caret under; nothing scales the panel, which the menu measures to foretell its side; every time
  is a part of the overlay's step. Each component's `parts` are read once, at import, into its
  static styles, so they carry the warm runner's annotation; the select's list hangs where the
  platform puts it, so its side above is a selector that matches nothing, and its own animations are
  not among the control's in Chromium, so `tests/select.test.ts` reads what the sheet hands it; and
  `tests/effects.test.ts` grades the sheet by building it at test time for a panel of its own, every
  glitch keyframe read at its offset.
- **Why the ripple is started by a script and drawn by the sheet, and why it takes the layer under
  the label from the shimmer while it spreads** — the docblock on `src/ripple.ts`, and the comment
  beside the ripple's rules in `src/effects.ts`. A component hands it `--ui-fx-ripple-time` and
  `-curve` on its control while it can be used, draws the circle under `[data-ripple]`, and binds
  `spread()` to its `pointerdown` and `keydown` — a button through `pressed()` in `src/effects.ts`,
  one listener that calls the shatter's too. `tests/ripple.test.ts` holds a circle's `finished` before cancelling it: a
  cancelled animation hands out a new promise, which never settles.
- **Why an icon's glow is drawn on the icon and its other effects on the glyph, and why `draw`
  reaches no mark you slot** — the comments beside those rules in `src/icon.ts`, and
  `docs/icon.md`'s _Motion_: the glow is a drop shadow on the host, which leaves the glyph's filter
  to an entrance and puts the glow out of reach of a choice written on the one icon, RFC 0004's S8;
  the dash `draw` hides each stroke behind is held only while it is drawn, so no stroke is cut by
  the gap after it; and `::slotted()` reaches a slotted `<svg>` and nothing inside it.
- **Why a drawn control's mark is played from its `change` rather than drawn under `:checked`, and
  why the control takes its colour at once while it plays** — the docblock on `src/check.ts`. The
  sheet's half is `controlEffects()` in `src/effects.ts`: the hand-offs, the `data-check` rule and
  the switch's spring, scoped to `input[role='switch']`, the one control with a thumb. A check is
  each control's own moment, so the default taste names it per component, and `ui-radio-group`
  builds the sheet under the radio's name, since the controls it draws are radios. **Why the
  default taste names a drawn control's `hover-border: none` per component rather than on the
  page, and why Glass names the edge back for each** — the comments beside both tastes, in
  `src/tokens.ts` and `src/theme.ts`: a component's own entry outweighs a page's, and on the page
  the `none` would take a field's darkening. **Why the full control's rule under the pointer names
  a checkbox's mixed state by its type** — the comment beside it in `src/effects.ts`: a radio is
  indeterminate wherever its group has no choice. **Why a drawn control's pulse is added to its own
  shadow, and why its flash is the field's though it takes most of a full control's mark** — the
  comments beside the control's animation list and the flash there, and
  [ARCHITECTURE.md](ARCHITECTURE.md)'s _Which effect runs is the consumer's_, which carries the
  measurement and the choice. **Why an error's red is drawn after every effect on the boundary or
  the fill** — the comment beside the pointer's rules there: a full control's boundary goes with its
  fill, and the red outlasts that. **Why a drawn control's sheen is swept under its mark, and none
  on a switch** — the comment beside the shimmer there, and ARCHITECTURE.md's same section. **Why a
  drawn control sits in a `.frame`** — the docblock on `controlEffects()` and the comment beside the
  edge: the pointer engine follows the frame, so the control and every layer read where the pointer
  is, and the band is drawn on the frame's own layer.
- **Why a card's effects are drawn on layers of their own, how it knows a focus it holds is one the
  reader sees, and what a choice written on one card cannot reach** — the docblocks on
  `surfaceEffects()` in `src/effects.ts` and on `src/held.ts`, and `docs/card.md`'s _Motion_. Each
  moment fades a layer in by its opacity, since a theme's glow in currentColor went dark through a
  transition in Chromium; `:host(:has(:focus-visible))` matched nothing in Chromium, so the card is
  marked in script; and the lift is drawn on the host, which RFC 0004's S8 leaves out of reach of a
  choice made on the one card. **Why a card is isolated only where something under its content is
  chosen** — the same docblock: a fill or a light held inside the boundary, under the content, needs
  a stacking context, which keeps what a card holds with a `z-index` from stacking over what follows
  it, so the default theme, which puts nothing there, leaves the card as it was. **Why a card's sheen
  is its tint rather than a button's** — the docblock on `surfaceSheen` there, ARCHITECTURE.md's
  _Which effect runs is the consumer's_, and the floor in `tests/tokens.test.ts`: the accent's sheen
  took the muted text to 1.97:1, and the halo a field's text takes would be inherited by everything a
  card holds. **How the lights that follow the pointer reach a card** — the same docblock: the card
  is handed to `follow()` and its time on the host, so S8 reaches them as it reaches the lift and
  the tilt. **Why a card leaves through `leave()` and removes itself** — the docblock on
  `UiCard` in `src/card.ts`, and `docs/card.md`'s _Taking a card away_: no element can hold off a
  removal it did not ask for, so the exit is the card's own way out, as `close()` is the dialog's,
  and `ui-leave` fires while the card is still in the tree, as the toast's `ui-dismiss` does. **Why
  a surface sets its passage to none before any entrance writes one** — the comment beside it in
  `src/effects.ts`: a custom property is inherited, and a card held in a leaving card played its
  exit.
- **Why a toast answers the pointer and a focus as a card does, and why what moves it goes on its
  transform** — the docblocks on `UiToast` in `src/toast.ts` and on `surfaceEffects()` in
  `src/effects.ts`: its own rise holds its translate, so the sheet lifts it on its transform and
  leaves the transition to the toast's own list, which one rule of the sheet's would take the rise's
  out of. Its layers cover its edge, the wider stripe included, which its border leaves transparent.
  **Why its own rise and sink stand down for an entrance or an exit the sheet animates** — the comment
  beside them in `src/toast.ts`: a transition outranks an animation in the cascade, and Firefox started
  the rise's beside a slide, so under one the toast transitions only its transform; they stay what it
  does under `none` and in an engine without style queries, and its exit is the `leaving` state the
  card's is; under an exit drawn through a filter it stands at rest, since its sink's values would
  have left the filter nothing to draw. **Why the time left is a ring the toast's own dwell runs,
  and why it stands down under reduced motion** — the comment beside the ring in `src/toast.ts`: the
  dwell is no token, for the reason the constant gives, so the toast writes it on itself as
  `--ui-fx-dwell` and marks itself `timed`; a ring that does not collapse would move for the whole
  of it, so it is read off the count the collapse takes to one. Its angle is registered in script,
  for the shimmer's reason. **Why the stack is measured as a toast announces `ui-dismiss`, and why a
  toast hands it the spring under its toaster's query** — the docblock on `src/stack.ts`: a layout
  move is animated from where each toast stood, and `ui-dismiss` is the last moment the toast going
  holds its place, while a newcomer is measured out of the layout and moved at the next frame; a
  toast's `:host` rule reads where its toaster stands, so a choice written on the toaster reaches
  the stack, which S8 would have kept a rule on the toaster's own host from. `tests/stack.test.ts`
  stacks undefined `ui-toast` elements of its own, so only the stack moves them.
- **Why a table's row effects are drawn in the adopted rules rather than a shadow root, why the
  highlight is a veil, and why a row glows only once its table is settled** — the docblocks on
  `rules` and `veils` in `src/table.ts`, the comments beside the row's rules there,
  ARCHITECTURE.md's _Which effect runs is the consumer's_, and `docs/table.md`'s _Motion_. The hover
  colour stood under 1.25:1 from a stripe in the dark scheme, which the row floors in
  `tests/tokens.test.ts` now measure for the veils instead; the veil and the arriving tint are
  layers of registered properties, one `background-image` and one `transition` for both, so neither
  effect drops the other; and `settled` is a custom state the table adds two frames after it
  connects, which `@starting-style` waits on. The token gate reads the table's adopted `rules` as it
  reads every component's styles.
- **Why the package ships themes, why a theme is data, and why its stylesheet resets states** —
  [ARCHITECTURE.md](ARCHITECTURE.md), _A theme and a scheme are two axes_ and _More contrast is the
  reader's setting_, and the docblocks on `Theme`, `themeStyleSheet`, `matrix` and `glass` in
  `src/theme.ts`. **The contrast floors run over every shipped palette**, in each scheme and under
  emulated `prefers-contrast: more`: a theme joins them by an entry in `palettes` in
  `tests/tokens.test.ts`, and the derived accent label is swept over a grid of accents there too.
- **Why density is an attribute on a region, why its text is written once and on `<body>` at the
  root, and why a menu's item has a floor of its own** — [ARCHITECTURE.md](ARCHITECTURE.md),
  _Density is a third axis, chosen on a region_, the docblocks on `regions` and `outermost` in
  `src/tokens.ts`, and the comment beside the item's floor in `src/menu.ts`. `tests/tokens.test.ts`
  measures each component in a compact region against one with the two values written by hand, and
  compares rather than writes down a height, since a control's height is its font's line.
