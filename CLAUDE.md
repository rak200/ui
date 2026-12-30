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
├── reference.ts     # how a component writes a token — internal, apart since tokens.ts imports no Lit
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
├── effects.ts       # the effects a component draws — internal, one sheet for each kind of component
├── file.ts          # <ui-file> — the platform's file input, and the files it holds, each taken out
├── flood.ts         # where the flood starts — internal, the pointer's way in and out, or the middle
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
├── particles.ts     # what a press throws — internal, a flock flown from the button in the top layer
├── passage.ts       # a surface's passage in script — internal, its pieces and its grain, one filter
├── play.ts          # what plays once, or loops at the focus — internal, its mark on the button
├── pointer.ts       # the pointer engine — internal, where the pointer is for the lights that follow it
├── popover.ts       # <ui-popover> — the menu's arrangement round any content, a disclosure or a dialog
├── progress.ts      # <ui-progress> and <ui-meter> — the platform's element, and a fill of their own
├── radio.ts         # <ui-radio-group> and <ui-radio> — the drawing, over a group the platform runs
├── rain.ts          # the scrim's rain — internal, falling code drawn on a canvas in the accent
├── reach.ts         # whether the keys reach an element — internal, read off its kind
├── ring.ts          # the focus ring the page flies — internal, the one popover laid in the page
├── ripple.ts        # the ripple — internal, a circle the sheet draws, from a press or an arrival
├── shatter.ts       # the press's shatter and split — internal, a filter over the button it breaks
├── stack.ts         # the toaster's stack — internal, how its toasts spring into their place
├── start.ts         # where the focus starts — internal, in a dialog or a popover that takes it in
├── state.ts         # what a field saves to be restored — internal, marked so it knows its own
├── styled.ts        # the inline styles a template writes — internal, as the property, not refused
├── submit.ts        # a form's implicit submission — internal, Enter handed on from a field's control
├── select.ts        # <ui-select>, <ui-option>, <ui-optgroup> — the box, the caret, and choices
│                   #   the platform could not take slotted
├── skeleton.ts      # <ui-skeleton> — the shape of what is loading, hidden by its internals
├── slider.ts        # <ui-slider> — the platform's range, its value settled before it is drawn
├── stepper.ts       # <ui-stepper> — the host's steps in a list, each step's state in words
├── table.ts         # <ui-table> — a surface around your table, in the tree your table is in
├── tabs.ts          # <ui-tabs> — the APG's tabs over the host's, each panel in a room of its own
├── theme.ts         # the shipped themes, as data, and the function that renders one
├── toast.ts         # <ui-toaster> and <ui-toast> — two live regions, and a clock that is not a token
├── tooltip.ts       # <ui-tooltip> — a popover the platform lifts and places beside its trigger
├── typing.ts        # the tip's typing — internal, its text typed out through highlights
└── index.ts         # the public barrel
tests/               # mirrors src/, one test file per unit, and holds what mirrors nothing:
├── a11y.ts          # the axe assertion the component suite is built on
├── a11y.test.ts     # that assertion, held to an element broken on purpose
├── a11y-ruleset.ts  # the axe ruleset, free of the test runner so a second reader can have it
├── contrast.ts      # the WCAG ratio, for the floor axe has no rule for
├── docs.test.ts     # every html example in docs/, mounted, and nothing said as it mounts
├── escaped.ts       # the errors a listener or a timer threw, which a test turns into a failure
├── examples.ts      # every html example in docs/, for the checks that mount them all
├── pointing.ts      # the pointer where the engine hears it, once its observer has seen the element
├── policy.test.ts   # those examples on a page whose policy refuses inline styles
├── silence.ts       # a console call no test expected, which fails the test it was made in
├── stories.ts       # mounts a composed story, which is what puts the playground behind the gate
├── manual/          # steps a person runs, collected by nothing — see each file's own header
└── workbench/       # the page the components are used on while they are built — see its README
stories/             # mirrors src/ too — what the playground shows
.storybook/          # main.ts (the build), preview.ts (the sheet, its controls), manager.ts (the stamp)
docs/                # one page per unit, indexed by docs/README.md, and the proposals
```

**Outside the eight verbs**, so `ci / gate` runs none of these:

- `npm run storybook` opens the playground on port 6006, and `npm run build-storybook` writes the
  static site, which `pages.yml` publishes from `master`. What the gate runs of the stories is
  `test`, which composes and mounts each one.
- `npm run workbench` serves `reports/workbench/`, a scratch that git leaves alone, on port 5180, and
  reloads it on every save. `tests/workbench/README.md` says how to use it.
- `src/icons/` is generated. Re-run `tests/manual/vendor-icons.mjs` rather than edit a file there.

**`@rak200/ui` is mapped to `src/` in four files**, because four tools resolve module names
themselves: `.storybook/main.ts`, `tsconfig.json`, `vitest.config.js` and
`tests/workbench/vite.config.ts`. A fifth tool needs a mapping of its own, or it silently loads
`dist/`, and in an alias array the specific entries come before the barrel's.

## Where the rules are

In the two imports above, and where each kind of decision is written:

- a component's decisions, in the docblock on its class and beside the rules they explain, in
  `src/<unit>.ts`, and how a test reaches one, in `tests/<unit>.test.ts`;
- what a consumer needs, in `docs/<unit>.md`;
- a configured value's reason, at the configuration;
- what spans components, in [ARCHITECTURE.md](ARCHITECTURE.md);
- what a proposal measured, in `docs/proposals/`.

This file restates none of them. The ones this repository is asked to break most often:

- **Every visual decision is a token, and behaviour is the platform's wherever an element has it** —
  [ARCHITECTURE.md](ARCHITECTURE.md), _Every visual decision is a token_ and _The platform owns what
  the platform is good at_.
- **A component reads a token through `reference()`**, never as a `var(--ui-*, …)` written by hand,
  and a derived token's formula is never declared at `:root` — `src/reference.ts`, and the docblock
  on `formulas` in `src/tokens.ts`.
- **Every end of an ARIA relationship is in one tree** — [ARCHITECTURE.md](ARCHITECTURE.md), _A
  relationship needs one tree scope_.
- **Every state that changes a component's markup is asserted with `expectAccessible`** —
  `tests/a11y.ts`.
- **`accessor` and decorators stay off** — the comment beside both flags in `tsconfig.json`.
