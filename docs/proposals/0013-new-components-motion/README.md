# RFC 0013 — prototypes

[← RFC 0013](../0013-new-components-motion.md)

One page for each new component with a moment of its own, each drawing the shipped component from
`src/` with the sheet the proposal would have it carry. They are a sketch to judge the proposal
against, not a product: nothing here is published, tested or imported by the package.

```sh
npx vite docs/proposals/0013-new-components-motion
```

Then open the address Vite prints. The dev server compiles `src/` directly, so no build runs first.

| Page             | Moments                            | The table's tastes                      |
| ---------------- | ---------------------------------- | --------------------------------------- |
| `progress.html`  | the progress's and meter's `value` | `glide` in every theme                  |
| `accordion.html` | the item's `caret`                 | `flip` in every theme                   |
| `tabs.html`      | `select`                           | `glide` in every theme                  |
| `file.html`      | a file's `enter`, and `drop`       | `glow`; `drop` none                     |
| `skeleton.html`  | `busy`                             | `shimmer`, Matrix's `scan`              |
| `avatar.html`    | `enter`                            | `fade`, Matrix's `pop`, Glass's refocus |
| `stepper.html`   | a step's `check`                   | `draw` in every theme                   |

The popover's and the alert's entrances and exits, and the accordion's panel, are the next round's:
each is an exit the component holds until it has played, which a stand-in has to hold as well. So
are the moments of the page the slider and the file input take on their pseudo-elements.

**The components are the shipped ones, and the proposal is drawn on them.** RFC 0009's components
have landed, so a page draws each from the package, and `frame.ts` adopts the sheet the page
proposes into every instance's shadow root, after the component's own sheets, as a shipped component
adopts its effects: a stand-in for the component shipping it there, as RFC 0004's prototypes stood
in. Each effect is written under `query()`, the condition a shipped component draws under, so a
choice and a taste reach it as they reach one.

**Every page makes the choice the same way.** The frame's second row has a control for each moment
the page offers. Its first choice, `taste`, writes nothing, so the theme's taste runs — RFC 0013's
table, written as a shipped theme writes its own, the default theme's under the other two — and each
other writes the effect on the root, as a consumer choosing for the whole page writes it, under
`--ui-motion-<component>-<moment>`, which a component's own query reads first. The choices are kept
in the browser, so they follow the reader from page to page.

**Less motion is the token sheet's collapse, written out**, since a page cannot set the media
feature: the frame's control writes the rules the sheet keeps for a reader who asked for less,
read out of the sheet. A loop that waits — the skeleton's — reads a count the token layer has not
got, `--ui-iteration-wait`, which the frame declares at the value it would enter at, `infinite`, and
collapses to one with the rest, by the reader's setting and by the control.

## What each page measured

Each in Chromium 153, Firefox 155 and WebKit 26.5.

- **A proposed sheet reaches a shipped component from outside.** Adopted into the shadow root after
  the component's own sheets, it drew every page's moment under the theme's taste, the theme that
  differs drew its own, a choice of `none` drew nothing, and under the frame's less motion every
  effect was over before it was read — in the three engines.
- **A mark that travels under the labels takes their contrast with it.** With the labels changing
  colour at once, the tabs' mark halfway across leaves the label it left in the muted text on the
  accent and the label chosen in the accent's label on the page: 1.00:1 to 2.64:1 across the three
  themes and both schemes, where the two pairs the glide keeps apart hold 4.74:1 to 15.30:1. So the
  glide draws the labels through the mark: a copy of the mark over the tabs, its labels in the
  accent's label and each over its own tab, which keeps every label in one pair or the other at
  every frame, and the tab chosen's ring on the copy.
- **A label clipped to a box that travels cannot be anchored to its tab.** An anchor is found only
  inside the containing block of what it places, and the box that clips the labels becomes that
  block: every label of the copy piled where the copy was. So the glide is a script's, as the ring's
  flight is: the copy moved by Web Animations from the box of the tab left to the box of the tab
  chosen, and the row of labels inside it the other way. By their `left`, both, since a `translate`
  alone ran on the compositor in Chromium and left the row a frame from the copy. The script glides
  in Firefox too, where the shipped mark's anchored edges, transitioned, jump.
- **A step's tick plays on the host's write, and never as the stepper renders.** A step becomes done
  when the host moves `current` on, which no event says, so the stand-in hears the attribute and
  plays the tick of each step left behind once the stepper has drawn it, reading the effect, its
  time and its curve off the step's mark as `src/check.ts` reads a drawn control's. A page that
  loads with steps done ran no animation, in the three.
- **A line the list gains enters from its starting style**, and the lines a list is drawn with have
  no style before their first frame, so only a file added plays.
- **A loop that waits stops under the reader's setting as under the frame's.** With reduced motion
  emulated before the page loads, the skeleton's sheen ran one round of 0.01ms and nothing was left
  running, in the three engines.
