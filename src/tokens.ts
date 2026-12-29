/**
 * Design tokens — the single source of truth for the visual language.
 *
 * They exist from day one because they are the only thing that reaches every target the
 * roadmap has: the web components below consume them as CSS custom properties, and a
 * native shell (RFC 0016, M4) can read the same values without the components. A token
 * added later is a token some target already hardcoded.
 *
 * Every token is a CSS custom property under `--ui-`, so a host overrides one by
 * setting it anywhere above the component — no build step, no theme object, no fork.
 *
 * **The exported set splits in two, and the split is the shape of RFC 0002.** {@link tokens}
 * are *ground*: they carry a literal default and are emitted at `:root`.
 * {@link derivedTokens} are computed from the grounds by a {@link formulas | formula} and
 * are **never** emitted there — a derivation declared beside its grounds resolves once and
 * freezes, which is measured rather than feared.
 */

import { tasteBlock, type Taste } from './motion.js';

/**
 * The token names this package defines, as they appear in CSS — the *ground* half: the
 * names that have a default and are emitted at `:root`.
 *
 * It is not called `groundTokens`, and that is a cost rather than an oversight: renaming
 * an exported name is breaking, and Layer 1 would spend a major on it. So the pair reads
 * asymmetrically and this one carries the documented meaning *the names that have a
 * default*.
 *
 * **The set is open, and that is a promise rather than an accident.** It grows as
 * components arrive — a category enters with the pull request of the component that
 * consumes it — so asserting completeness over it asserts something this package does not
 * offer. Adding a name is a `feat`, never a break, and it costs nothing at runtime; what
 * it does break is code that **enumerates** the set, an exhaustive `Record<Token, string>`
 * above all. The supported shape is the partial map, which is what a theme is anyway.
 */
export const tokens = [
    '--ui-color-accent',
    '--ui-color-surface',
    '--ui-color-text',
    '--ui-color-focus',
    '--ui-color-danger',
    // The other two outcomes, arriving with `ui-toast` — the component `ROADMAP.md` said
    // would bring them. They complete a set `--ui-color-danger` has been half of since the
    // first field: a form told you what went wrong and had no way to say that anything
    // went right.
    //
    // Grounds rather than derivations, and for the reason `--ui-color-danger` is one: a
    // hue cannot be mixed out of the grounds that exist. Both are values a host is
    // expected to replace with their own brand's, which is what a ground is for.
    '--ui-color-success',
    '--ui-color-warning',
    // The fourth outcome, the one that is neither good nor bad news, arriving with the
    // toast that reads it. It read the accent before, which made a notice the buttons'
    // colour in the default palette and a second green beside success in a green one —
    // RFC 0003. A ground for the reason the other three are.
    '--ui-color-info',
    // The edge of a toast, arriving with the answer to more contrast, which edges a toast in
    // the text — RFC 0003. Its default is `currentColor`, and a toast's colour is its
    // variant's, so each variant is edged in its own outcome colour with no formula per
    // variant. Set, it edges every variant in that one colour, and a theme's glow on a toast
    // is lit in it too.
    '--ui-color-toast-edge',
    // The edge of a button and of the menu's trigger, arriving with Glass, which softens it to
    // the glass's own edge — RFC 0003. A button's label already identifies it, so WCAG 1.4.11
    // asks its edge for no 3:1 and the edge may soften, where a field's may not. Its default
    // is `currentColor`, and the layer it is drawn on is each variant's colour: the text for a
    // secondary button and the trigger, nothing for a primary — so each draws what it drew
    // before with no formula per variant.
    '--ui-color-border-button',
    // The dim behind a modal, and a *ground* rather than a derivation even though every
    // other neutral here is derived. A derived neutral mixes toward the text, which is
    // what makes one formula right in both schemes — and it is exactly wrong for this
    // one: on a dark page the text is the light pole, so the mix would *lighten* the
    // page behind the dialog instead of dimming it. A scrim dims in both schemes, so it
    // carries a literal and appears in neither `darkScheme` nor `formulas`.
    //
    // **This departs from RFC 0002**, whose survey of the queued components answered
    // *text at an alpha* for this role. That table asks whether a role needs a new hue,
    // and the answer to that question is still no — what it could not weigh, with no
    // overlay yet written to judge against, is which pole the mix should run toward. The
    // proposal says so in the same breath: read as a judgement, not a measurement.
    '--ui-color-scrim',
    '--ui-radius',
    '--ui-space',
    '--ui-font',
    // Motion, and it arrives with the component that consumes it rather than with the
    // twelve that might: `ui-button` accepts interaction and until now showed no feedback
    // for it, which is a defect rather than a gap.
    //
    // The duration is a *step* in a scale, named by an ordinal with gaps so that inserting
    // `--ui-duration-150` later is additive rather than a rename. No component reads it —
    // they read `--ui-duration-state`, which points in here. Easing has no scale under it,
    // because a curve is qualitative rather than relative, so its purpose name *is* the
    // ground and a component reads it directly.
    '--ui-duration-100',
    '--ui-easing-state',
    // The pair `--ui-easing-state` promised, arriving with the overlay that has an enter
    // and an exit to name — `ui-dialog`. A state change reverses mid-flight and wants a
    // symmetric curve; an overlay does not reverse, it arrives and it leaves, and the two
    // directions are asked to feel different on purpose.
    //
    // No duration steps come with them. The scale is ordinal with gaps precisely so a step
    // can be inserted when something needs one, and the dialog's fade needs no duration the state
    // step does not already give it — inventing `--ui-duration-200` before a component
    // judges it against something is a claim this package does not make.
    '--ui-easing-enter',
    '--ui-easing-exit',
    // The step and the curve RFC 0004's effects arrive with, beside the button that draws the
    // first of them. The step is the one the review judged those effects at in the prototypes,
    // longer than a state's, since an effect moves a component where a state only recolours it;
    // no component reads it — they read `--ui-duration-effect`, and an exit and an overlay read
    // the purposes that stand over it too. The curve runs past its end and settles back, which is
    // what a press let go of does.
    '--ui-duration-200',
    '--ui-easing-emphasis',
    // The step and the curve the focus ring's glide arrives with: a ring flown from one control
    // to the next crosses a distance, so it takes longer than an effect that stays put. No
    // component reads the step — they read `--ui-duration-travel`. The curve is a move's, quick
    // out of the gate and slowing into place, as anything travelling between two points does.
    '--ui-duration-300',
    '--ui-easing-move',
    // The step the burst at the focus arrives with: a light that plays out on its own once a
    // moment fires it, rather than holding as long as the moment does, and so longer than an
    // effect that holds. No component reads it — they read `--ui-duration-flourish`.
    '--ui-duration-400',
    // A loop's period, and how many rounds a loop runs where it settles: RFC 0004's, arriving
    // with the shimmer at the focus. The period is off the scale, the round of something that
    // comes round again rather than a step a moment fires, so it is a purpose with a value of its
    // own. The count is a category of its own, which the collapse takes to one round: with the
    // period alone collapsed, an infinite loop runs on in all three engines — measured for RFC
    // 0004.
    '--ui-duration-loop',
    '--ui-iteration-settle',
    // How many rounds a loop runs that goes on for as long as its moment does: without end, arriving
    // with what a button loops while the pointer rests on it, which the reader stops by moving the
    // pointer away. A token because the collapse takes a loop by its count, and one written on a
    // component would be out of its reach.
    '--ui-iteration-loop',
    // The step the card's lean arrives with: a movement that follows the pointer, caught up with
    // it in half a state's time, since it is moved again every frame the pointer moves and a
    // longer step leaves it trailing — RFC 0004's prototypes declared it beside the four. Under
    // the first step, in the gap the ordinals left for it. No component reads it — they read
    // `--ui-duration-follow`.
    '--ui-duration-50',
    // The step a dialog's effects arrive with: every effect a dialog draws takes it whole, since a
    // dialog is opened to be used and closed to get back to the page, so a reader waits on it both
    // ways — RFC 0004's prototypes declared it between the first two steps, in the gap the
    // ordinals left for it. No component reads it — they read `--ui-duration-modal`.
    '--ui-duration-150',
    // The icon category, arriving with `ui-icon` rather than with the twelve components
    // that will eventually hold one. Two names, because an adopted set has exactly two
    // knobs that decide whether it looks like it belongs: how big a glyph is drawn and
    // how heavy its stroke is.
    //
    // The size is in `em` rather than `rem` or pixels, so an icon beside a word is the
    // size of that word — the placement that dominates. A host who wants a fixed size
    // sets one; a host who wants it to follow the text gets that without asking.
    //
    // The stroke is unitless on purpose. It is a `stroke-width` against a 24-unit
    // viewBox, so it scales with the glyph rather than staying two device pixels at every
    // size, and 2 is the weight the adopted set is drawn at.
    '--ui-icon-size',
    '--ui-icon-stroke',
    // Elevation, arriving with `ui-card` — the category `ROADMAP.md` said would, after the
    // first overlay arrived and brought none.
    //
    // A step in a scale, named by an ordinal with gaps, for the reason the duration scale
    // gives above: elevation is *relative* by nature — a card sits above the page, a menu
    // above the card — so the names have to be able to grow between each other. No
    // component reads this one; they read `--ui-elevation-raised`, which points in here.
    // No second step comes with it: a tooltip and a menu are the components that would
    // judge one, and neither is written.
    //
    // **It carries no dark value, and cannot.** `darkScheme` is emitted through
    // `light-dark()`, which takes colours — and a shadow is not a colour. The colour inside
    // one is, and can be a `light-dark()` pair within the one value, which is how Matrix's
    // glow and Glass's lift follow the scheme. This default writes one colour, so on a dark
    // page it does almost nothing: black on charcoal is black. What separates a raised
    // surface there is the *boundary*, which is derived and therefore already
    // scheme-correct — which is why `src/card.ts` draws both and says so beside them.
    '--ui-elevation-100',
    // The glow a theme lights a control with, arriving with Matrix under RFC 0003's second
    // clause: a category a shipped theme brings whose default is the identity, so the
    // default palette renders as before. A ground rather than a purpose pointing into the
    // scale, because a control is not raised and `none` is no step of it.
    //
    // **A theme writes it in `currentColor`**, and the box that draws it sets its own colour
    // to the accent, or to the danger when the control is invalid — so one value lights
    // every control in its state's colour. `ARCHITECTURE.md` says why a named colour would not.
    '--ui-elevation-control',
    // The lift a theme gives a button and the menu's trigger, arriving with Glass's highlight
    // and short drop. A name apart from the control's glow, because fields and checks take
    // the glow and not this. `none` by default, on the layer the button's edge is drawn on.
    '--ui-elevation-button',
    // What a raised surface does to the page behind it, arriving with Glass under the same
    // clause: a backdrop filter is not a colour, so the glass's translucency rides on the
    // surface's colour and its blur needs a category of its own. `none` by default, so the
    // default palette renders as before. A ground for the reason the control's glow is one:
    // it points into no scale.
    '--ui-backdrop-raised',
    // The type scale, arriving with `ui-table` — the category `ROADMAP.md` said would, and
    // the last one the v0 surface expects. It arrives to fix a defect rather than to
    // anticipate one: `font-size: 0.875em` was written out in three places across the form
    // controls and `src/tooltip.ts`, all three agreeing and nothing comparing them — the shape
    // `src/reference.ts` records finding in thirteen hand-copied fallbacks, and the thing
    // `ARCHITECTURE.md` forbids in writing, since a hardcoded value is a decision a host
    // cannot override.
    //
    // A step in a scale, ordinal with gaps, for the reason the duration and elevation
    // scales give above: a size is *relative* by nature, so the names have to be able to
    // grow between each other. It follows the scale-and-purpose shape rather than easing's
    // purpose-is-the-ground shape, and that split is item 9's: a curve is qualitative, a
    // size is not. No component reads this one; they read `--ui-text-supporting`.
    //
    // The unit is `em` rather than `rem`, for the reason `--ui-icon-size` is: the role is
    // text set *beside* other text, so it should be a fraction of whatever that text is
    // rather than a fraction of the root. A host who wants a fixed size sets one.
    //
    // **The ordinal ascends with the size**, so `100` is the smallest step this package has
    // needed and a body or heading step later is `200` or `300`. Neither is invented here:
    // every component sets `font: inherit` and takes the page's own size, which is the
    // right default and not a step at all.
    '--ui-text-100',
    // The compact density's space and text, arriving with the density — RFC 0008: what a region
    // that says `data-ui-density="compact"` writes for everything under it. Each is a ground with
    // a value of its own, as `--ui-duration-loop` is, in the category of the name it stands in
    // for, so a host retunes compact as it retunes the default.
    //
    // The text is the type scale's first step written as a value rather than read through it: a
    // region's text and a field's supporting text are two roles, and a host who moves one leaves
    // the other where it was.
    '--ui-space-compact',
    '--ui-text-compact',
] as const;

/** A CSS custom property this package defines and gives a default. */
export type Token = (typeof tokens)[number];

/**
 * The roles computed from the grounds rather than declared beside them.
 *
 * **These are write-only.** A host may override one, and every component picks the
 * override up; nothing can read one back, because a derived name has no declared value —
 * only a {@link formulas | formula} that lives in the `var()` fallback at the point of
 * use. That is the one cost of the derivation that a consumer can be surprised by, and
 * what it buys is an override surface a host can hold in their head: change the accent and
 * the hover and pressed colours follow, rather than being one more name each.
 */
export const derivedTokens = [
    '--ui-duration-state',
    // How long an effect a moment fires takes — RFC 0004's: a component raised under the
    // pointer, lifted at the focus, pressed in. A purpose over the scale for the reason
    // `--ui-duration-state` is one, and apart from it because the two answer different things:
    // a host who wants livelier effects and the same colour changes moves this one.
    '--ui-duration-effect',
    // How long something takes to travel from one place to another — RFC 0004's: the focus ring
    // glided from the control the reader saw it on last. Apart from the effect's, since a
    // crossing is as long as its distance asks and an effect is not.
    '--ui-duration-travel',
    // How long a flourish takes — RFC 0004's: an effect a moment fires that plays out on its own
    // and is gone, the light bursting round a button the focus reached, its ring's glitch, and the
    // spring a press lets go on. Apart from the effect's, which holds for as long as its moment
    // does and moves back when it ends.
    '--ui-duration-flourish',
    // How long a movement that follows the pointer takes to catch up with it — RFC 0004's: the
    // card leaning toward the pointer. Apart from the effect's, since what follows the pointer is
    // moved again every frame the pointer moves, and an effect's time would leave it trailing.
    '--ui-duration-follow',
    // How long an entrance takes — RFC 0004's: a card fading in as it is put on the page. Apart
    // from the effect's, as `--ui-easing-enter` is apart from the state's curve: something that
    // arrives is new to the reader, where an effect changes what they were already looking at.
    '--ui-duration-enter',
    // How long an exit takes, a step quicker than the entrance, RFC 0004's prototypes say: slow to
    // arrive and quick to be gone, so a departure does not linger over a decision already made.
    '--ui-duration-exit',
    // How long a modal's effect takes — RFC 0004's: a dialog's panel put together from its pieces or
    // brought out of a grain, and broken or dissolved again, each whole in the one step. Apart from
    // the entrance's and the exit's, which a surface on the page takes at its own pace: a dialog
    // holds the page while it comes and goes, and the reader waits on it both ways.
    '--ui-duration-modal',
    // How long an overlay takes to come and go — RFC 0004's: a tooltip's tip, a menu's panel and a
    // select's list, each opened to be read or chosen from and gone once it is not. The
    // same step both ways, a step quicker than a surface's entrance, as the review judged all
    // three in the prototypes; apart from the effect's, so a host who wants livelier overlays
    // leaves the pointer's and the focus's effects as they were.
    '--ui-duration-overlay',
    // The boundary of a control, and the text inside one that is not a value yet. Both
    // arrive with `ui-input`, and both are the same mix at different strengths — which is
    // what makes them one category rather than two: a border and a placeholder are the
    // surface travelling toward the text, stopped at the contrast each one owes.
    //
    // The percentages are read off a measurement rather than chosen. A control's boundary
    // is what identifies the component, so WCAG 1.4.11 asks 3:1 against the surface, and
    // a placeholder is text, so 1.4.3 asks 4.5:1. `tests/tokens.test.ts` holds both.
    '--ui-color-border',
    '--ui-color-text-muted',
    // The edge of what floats over the page — the dialog, the tip and the open menu — apart
    // from a control's boundary, because the answer to `prefers-contrast: more` edges the
    // first in the text and leaves the second where its floor put it — RFC 0003. Its default
    // is the boundary's, so the default palette renders as before.
    '--ui-color-border-overlay',
    // The edge of a card, apart from the edge of what floats over the page, because the
    // answer to more contrast edges only the second in the text — RFC 0003. Glass softens
    // both to a translucent line; neither is a control's boundary, so neither owes 3:1.
    '--ui-color-border-raised',
    // The edge a button goes to under the pointer. Derived from the resting edge, so a theme
    // that softens the edge and writes nothing here keeps it steady, and the default palette's
    // buttons hover on their fill alone, as before.
    '--ui-color-border-button-hover',
    // The value written in a field that is in error, arriving with Matrix, which writes it in
    // the danger — RFC 0003. The text by default, so the default palette renders as before:
    // a field's boundary, its glow and its message already say it is wrong.
    '--ui-color-text-invalid',
    // `hover` matches the pseudo-class it answers to; `pressed` deliberately does not —
    // `--ui-color-active` would read as *the active item* as readily as *the pressed
    // control*, and the role this implements was named `accent hover / pressed`.
    '--ui-color-hover',
    '--ui-color-pressed',
    // The text on the accent, derived from it so a host who moves the accent moves the
    // label with it — RFC 0003. It was a ground until then, and a host's accent with the
    // default label beside it was a pair nothing measured.
    '--ui-color-accent-contrast',
    '--ui-color-accent-hover',
    '--ui-color-accent-pressed',
    // The primary button's fill, its label and its two states, arriving with Glass, which
    // fills the button apart from the checked controls — RFC 0003: a translucent fill moves
    // toward its own label, so Glass inverts the button alone. Each computes what the
    // accent's own does, from the accent, because a formula reads grounds only and the four
    // cannot point at one another: a host that moves the button apart from the accent sets
    // all four.
    '--ui-color-primary',
    '--ui-color-primary-contrast',
    '--ui-color-primary-hover',
    '--ui-color-primary-pressed',
    // The danger button's fill, its label and its two states, arriving with it — RFC 0010. Its
    // own, as the primary's are, rather than the danger's: the danger is an error's text, a
    // field's boundary and a toast's stripe as well, and a theme fills the button apart from them
    // the way Glass fills the primary apart from the checked controls. Each computes from the
    // danger what the primary's does from the accent: a host that moves the button apart from the
    // danger sets all four.
    '--ui-color-danger-button',
    '--ui-color-danger-button-contrast',
    '--ui-color-danger-button-hover',
    '--ui-color-danger-button-pressed',
    // The choice already made in a list the page draws, its text and its fill under the
    // pointer, arriving with `ui-select`'s list — #303. A fill apart from the checked
    // controls' for the reason the primary button has one: Glass marks the choice with a tint
    // of its slate under its text, where a checked box keeps the slate itself. Each computes
    // what the accent's own does, from the accent, because a formula reads grounds only: a host
    // that marks the choice apart from the accent sets all three.
    '--ui-color-selected',
    '--ui-color-selected-contrast',
    '--ui-color-selected-hover',
    // The purpose the elevation scale is read through, arriving with `ui-card`. `raised`
    // is a role rather than a component: a card is the first surface lifted off the page
    // and will not be the last, and the name a host retunes should not be the name of
    // whichever component happened to need it first.
    '--ui-elevation-raised',
    // The glow a button lights to under the pointer, arriving with Matrix beside the glow it
    // lights from. Derived from that one, so a theme that writes only the resting glow keeps
    // it under the pointer rather than losing it, and the default palette lights nothing.
    '--ui-elevation-control-hover',
    // The purpose the type scale is read through, and the only name a component writes.
    // `supporting` is a role rather than a size and rather than a component: the four
    // places that want it are a field's help text, a field's error, a tooltip's tip and a
    // table's caption, and what unites them is that each explains the thing beside it. A
    // `--ui-text-small` here would be `--ui-color-blue-600` for type, which item 9 rejects
    // in as many words.
    '--ui-text-supporting',
    // A second surface tone: the same plane, tinted only enough to group. A table stripes
    // its rows with it and rests its header on it.
    //
    // **Not `--ui-color-hover`, which is the same kind of value at a different strength.**
    // A token name says what it answers to, and a zebra row answers to nothing — reading
    // the hover colour for it is the reverse engineering item 9 names as the cost of value
    // names. It also sits deliberately *below* that value, so an interactive layer drawn
    // over a striped row is still a change rather than a coincidence.
    //
    // The pairing with `--ui-color-text-muted` is the point of the name: this package
    // already says `muted` for *the same role, one step back*, and a second vocabulary for
    // the surface half would be one more thing for a host to learn.
    '--ui-color-surface-muted',
    // The colour of a raised surface — the card, the toast, the tip, the dialog and the
    // open menu — arriving with Glass, which makes it translucent. **Not an alpha on
    // `--ui-color-surface`**: every derivation mixes the surface, so a translucent one would
    // take the muted text, the border and the hover translucent with it — RFC 0003. The
    // surface by default, so the default palette renders as before.
    '--ui-color-surface-raised',
    // The fill of a control — a field, a select, an empty box, a switch that is off — and of
    // a table, arriving with Glass, which makes it translucent. The surface by default. Not
    // the raised surface's name: a control rests on a raised surface and on the page alike,
    // and a theme fills it apart from whatever it rests on.
    '--ui-color-surface-control',
] as const;

/** A CSS custom property this package computes rather than declares. */
export type DerivedToken = (typeof derivedTokens)[number];

/**
 * The default value of every ground token, applied at `:root` by {@link tokenStyleSheet}.
 *
 * These are deliberately plain and low-contrast-safe rather than branded: a design
 * system's defaults are what a host sees before it has decided anything.
 */
export const defaults: Readonly<Record<Token, string>> = {
    '--ui-color-accent': '#2563eb',
    '--ui-color-surface': '#ffffff',
    '--ui-color-text': '#1f2937',
    // The accent's own blue, so the ring is drawn in the palette's colour, as each shipped
    // theme's is in its own. A ground rather than a derivation, so a host who moves the
    // accent and wants the ring to follow moves both.
    //
    // A focus ring is the visual information that identifies a component's state, so
    // WCAG 1.4.11 asks 3:1 against what it sits on — and `outline-offset` puts the surface
    // on both sides of the ring, so the surface is what it is measured against, not the
    // control underneath. This is 5.17:1 there, and the dark scheme's value 6.98:1 on its
    // surface. `tests/tokens.test.ts` holds the assertion, because no axe rule does.
    '--ui-color-focus': '#2563eb',
    '--ui-color-danger': '#b91c1c',
    // Green-700 and amber-700, each the darkest step of its hue that still reads as that
    // hue. Both clear **4.5:1** against the surface rather than the 3:1 a coloured edge
    // would owe, because the floor a value has to clear is the strictest use it is put to
    // and nothing stops a host using one as text — `--ui-color-danger` was chosen the same
    // way and is text in every control's message today.
    '--ui-color-success': '#15803d',
    '--ui-color-warning': '#b45309',
    // Cyan-700, the step the other outcomes take, and held to their floor: 5.36:1.
    '--ui-color-info': '#0e7490',
    // The colour of the toast it edges, which is its variant's.
    '--ui-color-toast-edge': 'currentColor',
    // The colour of the layer it edges, which is its variant's.
    '--ui-color-border-button': 'currentColor',
    // Half black. Enough to push the page behind a modal out of the reading order for the
    // eye as well as for the accessibility tree, and not so much that the context a modal
    // is *about* stops being visible. The alpha is the whole point, so this is the one
    // default that is not an opaque hex.
    '--ui-color-scrim': 'rgb(0 0 0 / 0.5)',
    '--ui-radius': '0.375rem',
    '--ui-space': '0.5rem',
    '--ui-font': 'system-ui, sans-serif',
    // The ordinal is a position, not a millisecond count, and the value is chosen so that
    // the two cannot be confused: `--ui-duration-100: 100ms` would teach a reader an
    // arithmetic that breaks the moment a second step is anything but 200ms.
    '--ui-duration-100': '150ms',
    // Symmetric, because a state transition reverses mid-flight: the pointer leaves a
    // button while the hover is still arriving, and an asymmetric curve makes the return
    // trip visibly different from the outbound one. The keyword rather than the
    // `cubic-bezier` it stands for — nothing here needs a curve the platform has no name
    // for. `enter` will want an ease-out and `exit` an ease-in, and they arrive with the
    // overlays that have an enter and an exit to name.
    '--ui-easing-state': 'ease-in-out',
    // Fast out of the gate and settling at the end, which is what makes an arriving
    // overlay feel like it was already on its way. The exit is its mirror: slow to let go
    // and quick to be gone, so a dismissal does not linger over a decision already made.
    '--ui-easing-enter': 'ease-out',
    '--ui-easing-exit': 'ease-in',
    // 240ms, the prototypes' step for the effects a moment fires, and the review's.
    '--ui-duration-200': '240ms',
    // Past the end by half again and back: a curve the platform has no keyword for, so the
    // one place this layer writes a `cubic-bezier`.
    '--ui-easing-emphasis': 'cubic-bezier(0.3, 1.5, 0.5, 1)',
    // 360ms, the prototypes' step for the ring's glide, and the review's.
    '--ui-duration-300': '360ms',
    // Fast out of the gate and slow into place, as the platform's own `ease` is, but settling
    // longer, which is what a ring landing on a control wants.
    '--ui-easing-move': 'cubic-bezier(0.4, 0, 0.2, 1)',
    // 520ms, the prototypes' step for the burst, and the review's.
    '--ui-duration-400': '520ms',
    // 1.2s, the prototypes' loop, and the review's.
    '--ui-duration-loop': '1.2s',
    // Four rounds: a focus can rest for minutes, and four of the loop's period stay inside the
    // five seconds WCAG 2.2.2 lets motion run before a reader must be able to stop it.
    '--ui-iteration-settle': '4',
    // Without end: what holds it is the pointer resting there, and what stops it is its leaving.
    '--ui-iteration-loop': 'infinite',
    // 75ms, the prototypes' step for a movement that follows the pointer, and the review's.
    '--ui-duration-50': '75ms',
    // 200ms, the prototypes' step for a dialog's effects, and the review's.
    '--ui-duration-150': '200ms',
    '--ui-icon-size': '1.25em',
    '--ui-icon-stroke': '2',
    // Two layers rather than one, which is what makes a shadow read as *lift* instead of
    // as a smudge: a tight, nearly opaque one draws the contact edge, and a wider, softer
    // one is the cast. Both are black at a low alpha, so the shadow darkens whatever it
    // falls on rather than tinting it — a coloured shadow is a decision this layer would
    // have to defend at every hue a host might set.
    '--ui-elevation-100': '0 1px 2px -1px rgb(0 0 0 / 0.1), 0 2px 6px -1px rgb(0 0 0 / 0.1)',
    '--ui-elevation-control': 'none',
    '--ui-elevation-button': 'none',
    '--ui-backdrop-raised': 'none',
    // The value the three hardcoded sites already carried, adopted rather than re-chosen:
    // this token exists to make an existing decision overridable, and changing it in the
    // same breath would hide whether the extraction was faithful. 87.5% is 14px against a
    // 16px page, which is the smallest size in wide use that is still ordinary body text
    // rather than fine print.
    '--ui-text-100': '0.875em',
    // Three quarters of the default: in the compact text, 33px controls, 32px rows and 25px menu
    // items, where 0.25rem took an item to 23px, under the 24px WCAG 2.2's 2.5.8 asks of a target
    // — measured for RFC 0008.
    '--ui-space-compact': '0.375rem',
    // A step under whatever text the region is in, so the page's own size sets compact's too.
    '--ui-text-compact': '0.875em',
};

/**
 * A ground as it is written inside a formula: the name, with its own default behind it.
 *
 * **The default is not decoration.** A formula only ever runs as the fallback of a name
 * nobody declared, which is precisely the page that inserted no `:root` block — and a bare
 * `var(--ui-color-text)` there is invalid at computed-value time, which takes the whole
 * `color-mix()` down with it and leaves the declaration unset. Measured, as a transparent
 * hover on a page that had declared nothing. So a derivation carries its grounds' defaults
 * exactly the way a component carries them.
 */
function ground(name: Token): string {
    return `var(${name}, ${defaults[name]})`;
}

/** `amount`% of `foreground` mixed into `background`, in a perceptual space. */
function mix(foreground: Token, amount: number, background: Token): string {
    return `color-mix(in oklab, ${ground(foreground)} ${String(amount)}%, ${ground(background)})`;
}

/**
 * A ground's relative luminance, as relative colour syntax reads it: the WCAG weights over
 * the linear channels. Written out wherever a formula needs it, because a CSS value has no
 * variable of its own.
 */
const luminance = '(0.2126 * r + 0.7152 * g + 0.0722 * b)';

/** 1 where `expression` is above zero and 0 where it is not — a step, as CSS can write one. */
function step(expression: string): string {
    return `clamp(0, (${expression}) * infinity, 1)`;
}

/**
 * White or black, read off `name` by `channel`: the one number written into all three linear
 * channels, so 1 is white and 0 is black, and nothing between is ever produced by a step.
 *
 * **Opaque, whatever the colour it is read off.** Relative colour syntax keeps the origin's
 * alpha unless it is given one, and a theme may write the accent at an opacity — Glass's checked
 * controls are at 0.80 — while the mark on them is still drawn whole.
 */
function pole(name: Token, channel: string): string {
    return `color(from ${ground(name)} srgb-linear ${channel} ${channel} ${channel} / 1)`;
}

/**
 * The luminance where white and black stand equally far from a colour, 1.05 / (Y + 0.05)
 * against (Y + 0.05) / 0.05. Under it white is the further pole, from it on black.
 */
const crossover = 0.1791;

/** 1 on a fill so dark its white label stands at 10:1 or more, 0 on any other. */
const deep = step(`0.055 - ${luminance}`);

/** 1 on a fill whose states lighten and 0 on one whose states darken: {@link room} says which. */
const lightens = `clamp(0, ${deep} + ${step(`${luminance} - ${String(crossover)}`)} * ${step(`0.45 - ${luminance}`)}, 1)`;

/**
 * The pole a fill's states move toward, the accent's or the danger's. Away from the label while
 * the label has little to spare, toward it once the label stands at 10:1 or more: lighten at or
 * under 0.055 (a white label at 10:1 and up) or between the crossover and 0.45 (a black label
 * under 10:1), darken otherwise.
 *
 * Away from the label always left a very light or a very dark accent no room to move, 697
 * of 4096 under the 1.05 the suite asks; toward it always took the label under 4.5:1 on
 * 1978. With the turn anywhere from 8.5:1 to 12:1 only black fails, its hover at 1.03 under
 * every shape — measured for RFC 0003, and 10 sits in the middle.
 */
function room(fill: Token): string {
    return pole(fill, lightens);
}

/** `amount`% of the way from `fill` toward the pole its states have room to move to. */
function shade(fill: Token, amount: number): string {
    return `color-mix(in oklab, ${room(fill)} ${String(amount)}%, ${ground(fill)})`;
}

/**
 * The pole, white or black, further from `colour`, a colour as CSS writes it: read off its
 * luminance as the accent's own label is, for what has to stand off a colour nobody here chose —
 * a sheen passing under a label, say. White under the luminance `turn` and black from it on, which
 * a caller moves where one of the two is wanted for as long as it shows at all.
 */
export function farPole(colour: string, turn = crossover): string {
    const towardWhite = step(`${String(turn)} - ${luminance}`);

    return `color(from ${colour} srgb-linear ${towardWhite} ${towardWhite} ${towardWhite} / 1)`;
}

/**
 * The light an effect draws over a fill of `fill`, where a light of the fill's own colour would not
 * show: the pole the fill's states move toward, so it goes where the hover colour goes.
 *
 * **As strong as the label can take.** 0.36 away from the label, which only gains contrast under it.
 * Toward it, where the label stands at 10:1 or more, 0.15 on a dark fill, and on a light one 0.18 and
 * more the lighter it is, since a black label's room grows with it. The label then keeps 4.97:1 or
 * more over the hover colour on any of 4096 accents, and 4.52 under two such lights at once; the
 * light stands 1.39:1 or more off every fill this package ships, and 1.20 off any accent.
 */
export function lightOn(fill: Token): string {
    const bright = step(`${luminance} - 0.45`);
    const strength = `0.36 - 0.21 * ${deep} - ${bright} * (0.18 - 0.25 * (${luminance} - 0.45))`;

    return `color(from ${ground(fill)} srgb-linear ${lightens} ${lightens} ${lightens} / calc(${strength}))`;
}

/** The pole of the accent, white or black, whichever stands further from it. */
const label = farPole(ground('--ui-color-accent'));

/**
 * How each derived role computes when the host has not set it.
 *
 * **Never emitted at `:root`, and this is the one measured failure of the whole design
 * rather than a caution:**
 *
 * ```css
 * :root {
 *   --ui-color-hover: color-mix(in oklab, var(--ui-color-text) 16%, var(--ui-color-surface));
 * }
 * ```
 *
 * That resolves *once*, against the grounds in force at `:root`, and freezes. A dark
 * subtree then inherits the light mix — a near-white hover on charcoal — with nothing to
 * read anywhere. The formula belongs in the `var()` fallback at the point of use, where it
 * resolves against the grounds in force *there*, which is what makes a derived role follow
 * a theme and a scheme without being restated in either. `src/reference.ts` is what writes
 * it, and `tests/tokens.test.ts` gates the rule rather than trusting this comment.
 *
 * Composed rather than written out, because a formula is data about *which* grounds a role
 * mixes and in what proportion — and a hand-written string can name a token that does not
 * exist, or forget the default above, and CSS reports either by rendering nothing.
 *
 * Exported because a target that is not CSS cannot evaluate `color-mix()` and has to
 * resolve these itself, frozen per theme, from the same source the components read.
 */
export const formulas: Readonly<Record<DerivedToken, string>> = {
    // A formula may be a plain reference. A purpose points into the scale; the scale is
    // where the number lives, and a host who wants slower state changes moves the step.
    '--ui-duration-state': ground('--ui-duration-100'),
    // A plain reference, as the state's is: the scale is where the value lives.
    '--ui-duration-effect': ground('--ui-duration-200'),
    '--ui-duration-travel': ground('--ui-duration-300'),
    '--ui-duration-flourish': ground('--ui-duration-400'),
    '--ui-duration-follow': ground('--ui-duration-50'),
    '--ui-duration-enter': ground('--ui-duration-300'),
    '--ui-duration-exit': ground('--ui-duration-200'),
    '--ui-duration-modal': ground('--ui-duration-150'),
    '--ui-duration-overlay': ground('--ui-duration-200'),
    // Mixing toward the text rather than toward black or white is what makes one formula
    // right in both schemes: text is always the far pole from surface, so the mix darkens
    // on a light page and lightens on a dark one, without either being named. The contrast
    // against whatever sits on top rises either way rather than falling.
    //
    // 1.41:1 against the resting surface in light and 1.42 in dark, and the pressed 1.27 and
    // 1.34 past the hover, against a floor of 1.25 for each. The 8% and 14% before these
    // were 1.18 and 1.17: rendered as a difference, and reported on a dark menu as a hover
    // nobody could see. The step below, 12% and 22%, clears with the pressed at 1.26 in
    // light, which is passing by rounding.
    '--ui-color-hover': mix('--ui-color-text', 16, '--ui-color-surface'),
    '--ui-color-pressed': mix('--ui-color-text', 26, '--ui-color-surface'),
    // The pole of the accent, white or black, whichever stands further from it: the label
    // that reads on any accent a host picks, 0 of 4096 under 4.5:1. Black on the dark
    // scheme's blue-400 at 8.26:1, where the ground it replaced was `#111827` at 6.98.
    '--ui-color-accent-contrast': label,
    // Toward whichever pole has room rather than toward the text, which ran out of room on
    // an accent already near it: the docblock on `room` carries the measurement. The light
    // scheme's hover moves from `#255cd4` to `#1d52c6`, the pole being black there.
    '--ui-color-accent-hover': shade('--ui-color-accent', 12),
    '--ui-color-accent-pressed': shade('--ui-color-accent', 22),
    // The accent's own, until a theme fills the primary button apart from it.
    '--ui-color-primary': ground('--ui-color-accent'),
    '--ui-color-primary-contrast': label,
    '--ui-color-primary-hover': shade('--ui-color-accent', 12),
    '--ui-color-primary-pressed': shade('--ui-color-accent', 22),
    // The danger's own, as the primary's are the accent's, until a theme fills the danger button
    // apart from the danger: the label its far pole, the states toward whichever pole has room.
    '--ui-color-danger-button': ground('--ui-color-danger'),
    '--ui-color-danger-button-contrast': farPole(ground('--ui-color-danger')),
    '--ui-color-danger-button-hover': shade('--ui-color-danger', 12),
    '--ui-color-danger-button-pressed': shade('--ui-color-danger', 22),
    // The accent's own, until a theme marks the choice already made apart from it.
    '--ui-color-selected': ground('--ui-color-accent'),
    '--ui-color-selected-contrast': label,
    '--ui-color-selected-hover': shade('--ui-color-accent', 12),
    // 3.39:1 on the light surface and 3.96:1 on the dark one, against a floor of 3. The
    // step below clears neither — 45% is 2.94 in light, which is what a value chosen by
    // eye would have shipped.
    '--ui-color-border': mix('--ui-color-text', 50, '--ui-color-surface'),
    // The boundary's own mix, written from the grounds rather than through
    // `--ui-color-border`, since a formula reads grounds only. So a host who retunes the
    // boundary retunes this name beside it.
    '--ui-color-border-overlay': mix('--ui-color-text', 50, '--ui-color-surface'),
    // The same mix again, for the same reason, and the edge a card has always drawn.
    '--ui-color-border-raised': mix('--ui-color-text', 50, '--ui-color-surface'),
    // A plain reference: the resting edge, until a theme gives the pointer one of its own.
    '--ui-color-border-button-hover': ground('--ui-color-border-button'),
    // A plain reference: the text, until a theme writes a value in error in another colour.
    '--ui-color-text-invalid': ground('--ui-color-text'),
    // 5.24:1 and 6.07:1, against a floor of 4.5. Not the 60% that first cleared it: that
    // is 4.52 in light, a rounding error from failing, and a default nobody could then
    // retune without breaking a floor they were not thinking about.
    '--ui-color-text-muted': mix('--ui-color-text', 65, '--ui-color-surface'),
    // A plain reference, like the duration purpose above: the scale is where the value
    // lives, and a host who wants flatter cards moves the role rather than reverse
    // engineering which step a card happens to read.
    '--ui-elevation-raised': ground('--ui-elevation-100'),
    // A plain reference: the resting glow, until a theme lights a brighter one.
    '--ui-elevation-control-hover': ground('--ui-elevation-control'),
    // A plain reference, like the two purposes above: the scale is where the value lives,
    // and a host who wants larger supporting text moves the role rather than working out
    // which step a tooltip happens to read.
    '--ui-text-supporting': ground('--ui-text-100'),
    // 5% rather than the hover colour's 16%, and the gap is the whole design: a stripe has
    // to be visible without reading as a different surface, and it has to leave room above
    // itself for a state that is not a stripe. Mixing toward the text is what makes one
    // formula right in both schemes, for the reason the neutrals above give — the tint
    // darkens a light page and lightens a dark one without either being named.
    //
    // `tests/tokens.test.ts` holds the floor that matters here: text on a striped row is
    // still text, so 4.5:1 is owed against this surface and not only against the plain one.
    '--ui-color-surface-muted': mix('--ui-color-text', 5, '--ui-color-surface'),
    // A plain reference: the surface, until a theme raises something translucent off it.
    '--ui-color-surface-raised': ground('--ui-color-surface'),
    // A plain reference: the surface, until a theme fills its controls with something else.
    '--ui-color-surface-control': ground('--ui-color-surface'),
};

/**
 * The grounds whose value differs when the page is rendered dark.
 *
 * **A scheme is not a theme, and conflating them is the mistake this shape exists to
 * avoid.** A theme is a named set of decisions, selected with `data-ui-theme`; a scheme is
 * the light or dark rendering of whichever theme is in force, selected with
 * `color-scheme`. The two axes are independent, and a token carries both of its schemes in
 * one value through `light-dark()`, so a theme is a handful of grounds rather than a
 * parallel block per scheme plus a media query nobody writes correctly the first time.
 *
 * `Partial` is the type doing the work: it answers *which grounds vary by scheme* in the
 * type system. `--ui-radius` does not vary and `--ui-color-surface` does, and folding both
 * schemes into {@link defaults} as a single expression would make those two
 * indistinguishable — and would hand a native emitter a CSS function to parse instead of a
 * value to read.
 *
 * Only colours appear here, and that is a rule rather than a coincidence: `light-dark()`
 * takes colours, so a dark value for `--ui-radius` would emit CSS the browser discards.
 */
export const darkScheme: Readonly<Partial<Record<Token, string>>> = {
    // Blue-400 over the dark surface rather than blue-600, which is legible on white and
    // muddy on charcoal. Its label needs no dark value: it is derived from the accent, so
    // it goes to black at this end on its own.
    '--ui-color-accent': '#60a5fa',
    // The ring follows the accent here too: 6.98:1 on the dark surface.
    '--ui-color-focus': '#60a5fa',
    '--ui-color-surface': '#111827',
    '--ui-color-text': '#e5e7eb',
    // Red-700 is 2.74:1 on the dark surface — under the 4.5:1 floor for text, and error
    // text is the one thing in this set that must never be hard to read. Red-400 is 6.41.
    '--ui-color-danger': '#f87171',
    // The same inversion, for the same reason: green-700 is 3.54:1 on the dark surface and
    // amber-700 is 3.53, so both would clear a coloured edge and fail as text — which is
    // the half of the pair a reader is most likely to need.
    '--ui-color-success': '#4ade80',
    '--ui-color-warning': '#fbbf24',
    // Cyan-400, inverted with the other three for the same reason: 9.82:1.
    '--ui-color-info': '#22d3ee',
};

/**
 * The default palette's answer to `prefers-contrast: more`: each name it moves, with its
 * light value and its dark one.
 *
 * **The reader's setting, answered in the token layer as reduced motion is, and not a
 * theme** — RFC 0003. A host chooses a theme; a reader's system asks for contrast, and a
 * reader who needs it should not depend on a host having shipped a picker.
 *
 * The text, the surface, the accent and the focus ring go to the poles, the dark scheme on
 * pure black. The accent's label follows on its own, being the accent's pole, and so do the
 * border and the muted text, which mix toward the text. The outcome colours stay where they
 * were chosen, at 4.5:1: an error that turned grey would stop saying it is an error.
 *
 * **The states are written out, as values rather than formulas.** Over pure black a mix
 * toward the text barely moves — 8% of white is 1.01:1 — and a black or white accent has
 * no room to shade toward, so a palette this fully known gives its states. Each is set at
 * the step the default palette's own states take: the hover 1.41:1 from the surface in
 * light and 1.42 in dark, the pressed 1.28 and 1.36 past it. They are derived names, and a
 * value declared at `:root` reaches every subtree below it, which a formula must never do
 * and a value may.
 *
 * A pair rather than two maps, so a name cannot be given one scheme and forgotten in the
 * other, and so an emitter that is not CSS reads two values rather than parsing a function.
 */
export const moreContrast: Readonly<
    Partial<Record<Token | DerivedToken, readonly [light: string, dark: string]>>
> = {
    '--ui-color-accent': ['#000000', '#ffffff'],
    '--ui-color-surface': ['#ffffff', '#000000'],
    '--ui-color-text': ['#000000', '#ffffff'],
    '--ui-color-focus': ['#000000', '#ffffff'],
    '--ui-color-hover': ['#d9d9d9', '#282828'],
    '--ui-color-pressed': ['#c1c1c1', '#3d3d3d'],
    '--ui-color-accent-hover': ['#333333', '#d6d6d6'],
    '--ui-color-accent-pressed': ['#4d4d4d', '#b3b3b3'],
    // The primary button's, which are the accent's: a black or white accent has no room to
    // shade toward, and the formula's hover on black is 1.04:1 from it.
    '--ui-color-primary-hover': ['#333333', '#d6d6d6'],
    '--ui-color-primary-pressed': ['#4d4d4d', '#b3b3b3'],
    // And the choice already made under the pointer, which is the accent's for the same reason.
    '--ui-color-selected-hover': ['#333333', '#d6d6d6'],
    // Under the hover, so a row under the pointer is still a change rather than a stripe.
    '--ui-color-surface-muted': ['#f2f2f2', '#141414'],
    // What floats over the page edged in the text, which the mix toward it falls short of.
    '--ui-color-border-overlay': ['#000000', '#ffffff'],
    // And a toast, whichever its variant: black and white, its icon with it.
    '--ui-color-toast-edge': ['#000000', '#ffffff'],
};

/**
 * The default theme's taste — RFC 0004's: the effect each moment runs where nobody chose one.
 *
 * **It stands under every theme, as {@link defaults} does**, so {@link tokenStyleSheet} writes
 * it at `:root` and a shipped theme's own taste replaces it moment by moment where the theme
 * names one. **It is the package's motion**: each entry changes what a component does on every
 * page that inserts the sheet and chooses nothing, which RFC 0004's Decision names as a cost,
 * and a host keeps a component as it was by choosing `none` for the moment.
 *
 * An entry arrives with the first component that draws the effect it names, as a token
 * arrives with the first component that reads it — `tests/tokens.test.ts` refuses one no
 * component draws. Each is the button's today: a drop shadow under the pointer and at the
 * focus, two pixels up at the focus, the focus ring glided over from the control the reader saw
 * it on last, and a press that squeezes the button and sinks its shadow inside.
 */
export const taste: Taste = {
    page: {
        'hover-fill': 'highlight',
        'hover-shadow': 'raise',
        'focus-move': 'lift',
        'focus-shadow': 'raise',
        'focus-ring': 'glide',
        'focus-label': 'accent',
        'press-move': 'squish',
        'press-shadow': 'sink',
        'invalid-border': 'pulse',
        'invalid-fill': 'flash',
    },
    // A check is each drawn control's own moment, so it is named for each: the tick drawn on, the
    // thumb sprung over, the dot popped in. A drawn control's darkening under the pointer gives way
    // to the hover colour in its fill, so its none is named for it too: on the page it would take
    // a field's darkening, its one answer to the pointer beside the raise — RFC 0004. A card's
    // entrance and its exit are its own moments too: it fades in as it is put on the page, and out
    // as `leave()` takes it off. A toast slides in from the page's edge, springing past where it
    // lands and back, and slides out toward it; the time it has left is a ring round its dismiss
    // button; and the toasts a toaster holds spring into their place as one arrives or leaves. A
    // tooltip's tip rises toward where it sits as it shows, and sinks back toward its trigger as it
    // goes, and one opened as another closes glides over from where the other was.
    components: {
        checkbox: { check: 'draw', 'hover-border': 'none' },
        switch: { check: 'spring', 'hover-border': 'none' },
        radio: { check: 'pop', 'hover-border': 'none' },
        card: { enter: 'fade', exit: 'fade' },
        toast: { enter: 'slide-elastic', exit: 'slide', dwell: 'ring' },
        toaster: { stack: 'spring' },
        tooltip: { enter: 'rise', exit: 'sink', next: 'glide' },
        menu: { enter: 'cascade', exit: 'fold', caret: 'flip' },
        select: { enter: 'cascade', exit: 'fold', caret: 'flip' },
        icon: { enter: 'draw', hover: 'glow' },
        table: { hover: 'highlight', enter: 'glow' },
    },
};

/**
 * What reduced motion collapses, by category: every duration to `0.01ms`, and every loop's count
 * to one round, since with its period alone collapsed an infinite loop runs on.
 */
const collapse: Readonly<Record<string, string>> = {
    '--ui-duration-': '0.01ms',
    '--ui-iteration-': '1',
};

/**
 * What says a region is compact — RFC 0008's: the attribute, on any element, and everything under
 * it answers. There is one level, so the attribute takes one value.
 */
const compact = "[data-ui-density='compact']";

/**
 * Where a compact region's space and text are written: on the element that says so, or on `<body>`
 * where that element is the root. **The root itself is passed over**, because its size is what
 * `rem` measures, and the space token is written in `rem`: a smaller text on the root took every
 * control to 31.5px and every length a host wrote in `rem` with it — measured for RFC 0008.
 */
const regions = [`${compact}:not(:root)`, `:root${compact} > body`];

/**
 * The regions whose text goes a step smaller: those inside no other. A size in `em` is a fraction
 * of the text around it, so a region inside another written again would be two steps down, as a
 * button in a card was where RFC 0008 wrote the size on every component. The space is written on
 * every region instead, since a length in `rem` does not compound: a region inside one a host
 * spaced apart is compact again.
 */
const outermost = [`${compact}:not(:root, ${compact} *)`, `:root${compact} > body`];

/**
 * The token defaults as a CSS rule, for a host that wants them without importing a
 * component. Returns the text of a `:root` block, the reduced-motion rule beside it, the
 * answer to `prefers-contrast: more` after both, the default theme's taste and the compact
 * density; a host inserts them however it prefers.
 *
 * **It declares `color-scheme` as well as the tokens, and that is deliberate.**
 * `color-scheme` is a real property rather than a custom one, so it can never be a token —
 * and leaving it to the host is a silent failure at the highest possible frequency: every
 * host would have to remember, and forgetting means dark mode simply never happens, with
 * no error anywhere to read. A host who wants something else — `only light`, say — governs
 * the order this sheet is inserted in, which is a knob they already hold.
 *
 * **Reduced motion is honoured here, once, rather than in each component.** A component
 * reads `--ui-duration-state` and never learns why it changed, which is the argument for
 * motion being tokens rather than literals: a hardcoded `150ms` is not merely
 * un-overridable, it is an accessibility defect every component would have to fix on its
 * own. The block declares the *derived* duration names as well as the ground ones — the
 * only place either may appear at `:root`, and legal there precisely because what it
 * declares is a literal rather than a formula — and takes every loop's count to one round. Without it, a host who tuned
 * `--ui-duration-state` would keep their motion through the collapse, and the setting
 * would be honoured for everyone except the people who had touched it.
 *
 * **More contrast is answered here too**, from {@link moreContrast} and for the same
 * reason: it is the reader's setting, so no component should have to learn it exists.
 *
 * **The default theme's {@link taste} comes after them**, under `:where(:root)`, so a host's rule
 * for a taste outweighs it wherever that rule is written.
 *
 * **The compact density comes last, as two rules under `:where()`** — RFC 0008 — so a host's own
 * rule outweighs either in the same way. The first writes the compact space on every region that
 * says `data-ui-density="compact"`, and the second the text a step smaller on the outermost of
 * them; both are written on `<body>` where the region is the root.
 */
export function tokenStyleSheet(): string {
    const grounds = tokens
        .map((token) => {
            const dark = darkScheme[token];

            return `  ${token}: ${dark === undefined ? defaults[token] : `light-dark(${defaults[token]}, ${dark})`};`;
        })
        .join('\n');

    // Not zero, and the difference is not cosmetic: a zero-length transition fires no
    // `transitionstart` and no `transitionend`, measured, so a component that awaits the
    // end of one before removing itself waits forever — and only for the people who asked
    // for less motion. At `0.01ms` the lifecycle still runs; the time is what goes.
    const collapsed = [...tokens, ...derivedTokens]
        .flatMap((token) =>
            Object.entries(collapse)
                .filter(([category]) => token.startsWith(category))
                .map(([, value]) => `    ${token}: ${value};`),
        )
        .join('\n');

    const contrasted = Object.entries(moreContrast)
        .map(([token, [light, dark]]) => `    ${token}: light-dark(${light}, ${dark});`)
        .join('\n');

    return [
        `:root {\n  color-scheme: light dark;\n${grounds}\n}`,
        `@media (prefers-reduced-motion: reduce) {\n  :root {\n${collapsed}\n  }\n}`,
        `@media (prefers-contrast: more) {\n  :root {\n${contrasted}\n  }\n}`,
        tasteBlock(':root', taste),
        `:where(${regions.join(', ')}) {\n  --ui-space: ${ground('--ui-space-compact')};\n}`,
        `:where(${outermost.join(', ')}) {\n  font-size: ${ground('--ui-text-compact')};\n}`,
    ].join('\n\n');
}
