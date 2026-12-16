# RFC 0013 — prototypes

[← RFC 0013](../0013-new-components-motion.md)

One page for each new component with a moment to draw, each drawing the shipped component from
`src/` with the sheet the proposal would have it carry. They are a sketch to judge the proposal
against, not a product: nothing here is published, tested or imported by the package.

```sh
npx vite docs/proposals/0013-new-components-motion
```

Then open the address Vite prints. The dev server compiles `src/` directly, so no build runs first.

| Page              | Moments                             | The table's tastes                     |
| ----------------- | ----------------------------------- | -------------------------------------- |
| `progress.html`   | the progress's and meter's `value`  | `glide` in every theme                 |
| `accordion.html`  | `caret`, the panel's, its headers   | `flip`; the panel the review's         |
| `alert.html`      | `enter` and `exit`                  | the card's: fade, Matrix's and Glass's |
| `tabs.html`       | `select`, and the page's, on a tab  | `glide` in every theme; the page's     |
| `breadcrumb.html` | the page's, on its links            | the page's                             |
| `popover.html`    | `enter` and `exit`, and its trigger | the menu's, but no default entrance    |
| `slider.html`     | the page's moments, on the thumb    | the page's                             |
| `file.html`       | `enter`, `drop`, and its buttons    | `glow`; `drop` none; the page's        |
| `skeleton.html`   | `busy`                              | `shimmer`, Matrix's `scan`             |
| `avatar.html`     | `enter`                             | the icon's: `fade`, `pop`, `refocus`   |
| `stepper.html`    | a step's `check`                    | `draw` in every theme                  |

**The slider's page has a switch of its own**, for a question that is no consumer's choice: where
the slider's ring lands, round its thumb as shipped or round the whole control.

**The components are the shipped ones, and the proposal is drawn on them.** RFC 0009's components
have landed, so a page draws each from the package, and `frame.ts` adopts the sheet the page
proposes into every instance's shadow root, after the component's own sheets, as a shipped component
adopts its effects: a stand-in for the component shipping it there, as RFC 0004's prototypes stood
in. Each effect is written under `query()`, the condition a shipped component draws under, so a
choice and a taste reach it as they reach one.

**Every page makes the choice the same way.** Under the frame's controls, each moment the page
offers has a control of its own, in a row with the others of its kind: a row for a component's own
moments, then one for each moment of the page, hover, focus and press. A control's first choice,
`taste`, writes nothing, so the theme's taste runs — RFC 0013's table, written as a shipped theme
writes its own, the default theme's under the other two — and each other writes the effect on the
root, as a consumer choosing for the whole page writes it, under `--ui-motion-<component>-<moment>`,
which a component's own query reads first. The choices are kept in the browser, so they follow the
reader from page to page.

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
- **The menu's panel sheet and the button's reach the popover**, built for its own parts, once
  its trigger is given what the menu gives its own: the class, the band and the scripts. **Its exit
  plays in Chromium alone**: Firefox took the panel away at once, and WebKit kept its display
  through the fold and the glitch but drew nothing, photographed 80ms in.
- **A card's passage reaches a surface in the page's flow**: the alert faded, came together from
  its pieces and out of its grain, and went the same ways. The page's button stands in for the way
  out the component has not got, as the card's `leave()` is.
- **The accordion's panel shuts over its row while `until-found` waits**: held back, the panel
  shut from 31px to 27px in the first 80ms in Chromium and Firefox and to 22px in WebKit, and the
  attribute was written once it had shut.
- **What reaches the platform's pseudo-elements is what is drawn on their own properties**: the
  raise, the glow, the inner light, the burst, the highlight, the tint, the lift, the squish, the
  spring and the sink drew on the slider's thumb and on the file input's button, the slider's
  through the thumb's properties it writes once for both engines' thumbs, and each label took the
  accent at the focus.
- **The slider's ring lands round the whole control or not at all.** The page's ring reads the box
  of the element the focus reached, the range: ringed round the thumb, the slider flew no ring;
  ringed round the whole control, the page's ring landed there and flew.
- **A label in the muted text cannot stand over the hover colour.** The link to the current page
  stood at 3.27:1 to 4.35:1 there, in every palette but Glass's light one, so an item's label takes
  the text's colour over a fill, as a menu item's shortcut does. Every label then stood at 8.90:1 to
  19.86:1 over the hover colour and the tint, across the three themes and both schemes.
- **The page's ring hears no focus that moves inside one shadow root.** It glided from one tab,
  header and link to the next, and into a file's button from outside the field, once the page was
  watched for where the focus leaves from; between two of one field's buttons it was there at once,
  as it is today between a pagination's pages and between a radio group's radios.
- **A loop that waits stops under the reader's setting as under the frame's.** With reduced motion
  emulated before the page loads, the skeleton's sheen ran one round of 0.01ms and nothing was left
  running, in the three engines.
