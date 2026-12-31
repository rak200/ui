# Themes

The themes this package ships, the shape a theme takes as data, and the function that renders one
to CSS. What a theme _is_ — a named set of decisions, selected with `data-ui-theme`, independent of
the scheme — is in [tokens.md](tokens.md#themes); this page is the shipped ones and the API.

## Contents

- [Using a shipped theme](#using-a-shipped-theme)
- [`matrix`](#matrix)
- [`glass`](#glass)
- [`Theme`](#theme)
  - [`Taste`](#taste)
- [`themeStyleSheet`](#themestylesheet)
- [Your own theme](#your-own-theme)

## Using a shipped theme

Insert the theme's block beside the token sheet, and put the attribute on whatever should wear it:

```js
import { matrix, themeStyleSheet, tokenStyleSheet } from '@rak200/ui';

const style = document.createElement('style');
style.textContent = tokenStyleSheet() + themeStyleSheet(matrix);
document.head.append(style);
```

```html
<body data-ui-theme="matrix">
  …
</body>
```

A page whose content security policy refuses that `<style>` hands the text to a stylesheet it
constructs, as [policy.md](policy.md#the-tokens-and-a-theme) shows.

**A theme is opt-in.** `tokenStyleSheet()` never emits one, so a page pays for no theme it does not
select. The attribute can sit on any element — a theme can be a region of a page rather than the
whole of it — and the scheme stays yours: a shipped theme renders in both, under whatever
`color-scheme` is in force. A region inside another theme inherits every name its own block leaves
out, which [tokens.md](tokens.md#themes) shows.

**A shipped theme is measured.** Every contrast floor the default palette clears runs again under
each shipped theme, in both schemes and when the reader asks for more contrast, and each one carries
a story the accessibility assertion runs over. A theme that stopped clearing a floor would block the
change that broke it.

## `matrix`

A terminal's green on near-black in the dark scheme, and the same idea on white in the light one.

|              | light                       | dark      |
| ------------ | --------------------------- | --------- |
| surface      | `#ffffff`                   | `#050505` |
| text         | `#003b00`                   | `#00ff00` |
| accent       | `#008f11`                   | `#00ff00` |
| focus ring   | `#008f11`                   | `#ccffcc` |
| success      | `#00850f`                   | `#00ff00` |
| info         | `#00778a`                   | `#00e5ff` |
| hover        | `#cfd9ce`                   | `#11280f` |
| pressed      | `#b0c1ae`                   | `#174315` |
| font, corner | a monospace stack, `0.5rem` | the same  |

**The raised surfaces glow**, through `--ui-elevation-100` — the step the card, the menu, the toast
and the tip already read, so no name is added for it. A glow is a shadow at no offset, and the part
of it that follows the scheme is its colour, which `light-dark()` can carry inside a shadow. It is
written in `currentColor`: the card, the open menu and a select's list light it in the accent's
green, a toast in its edge's colour, and a popover's panel and the tip, which is your own element, in
their text.

**The controls wear the same ring and glow**, through `--ui-elevation-control`, at the same
strengths. It is written in `currentColor`, so a control is lit in its own colour: the green of the
accent, and the danger when it is invalid. **A button lights up under the pointer**, because the
fills' own hovers barely move in this green: the theme's taste glows it there, and where you choose
`highlight` for the pointer's shadow its ring goes solid and its glow doubles instead, through
`--ui-elevation-control-hover`. **An invalid field writes its value in the danger**, inside its red
edge: 6.47:1 on the field's white and 7.37 on its black.

**Its taste answers in light where the default theme's moves.** Under the pointer a button takes a
tint of the accent and glows; at the focus it takes its hover colour and a burst of light, its ring
glitches rather than gliding, and it does not lift; and a press shatters it rather than squeezing
it, brings no colour of its own and sinks nothing. A field tints and glows under the pointer
without darkening; at the focus it takes the tint and a burst, its ring glitches and its label
glows; and in error its boundary splits into the danger and the info, its fill as it is. A field
leaves the hover colour out, so the theme names the tint for each field at the focus, over the
page's highlight. A drawn control tints and glows under the pointer, its boundary at rest; at the
focus it takes its hover colour and a burst, its ring glitches and its label glows; and in error
its boundary splits, its fill as it is. A card glows under the pointer and takes a burst at a focus
it holds, its fill as it is at both; and it comes and goes in pieces, appearing and vanishing at
random. **The card takes no tint**: the pointer over a field or a drawn control the card holds, and
a focus in a field, are the card's too, and the tint each takes there is the card's, so over a
tinted card one stood at 1.01:1 at most from the card round it in both schemes, where it stands at
1.05:1 or more in the light and 1.11:1 or more in the dark from a card left as it is. The card
leaves the hover colour out as a field does, so the page's highlight leaves it as it is at the
focus, and its entrance and its exit are its own moments. A toast tints and glows under the
pointer, and takes the tint and a burst at a focus in it, the tint named for it at the focus since
it leaves the hover colour out too. Each `none` in it takes back an effect that would otherwise run
under Matrix too: the card's, the page's tint, and every other one an effect the default theme's
taste names.

| Moment           | Effect      |
| ---------------- | ----------- |
| `hover-fill`     | `tint`      |
| `hover-shadow`   | `glow`      |
| `focus-move`     | `none`      |
| `focus-fill`     | `highlight` |
| `focus-shadow`   | `burst`     |
| `focus-ring`     | `glitch`    |
| `focus-label`    | `glow`      |
| `hover-border`   | `none`      |
| `press-move`     | `shatter`   |
| `press-fill`     | `none`      |
| `press-shadow`   | `none`      |
| `invalid-border` | `split`     |
| `invalid-fill`   | `none`      |

| Component                     | Moment       | Effect        |
| ----------------------------- | ------------ | ------------- |
| `input`, `textarea`, `select` | `focus-fill` | `tint`        |
| `card`                        | `hover-fill` | `none`        |
| `card`                        | `enter`      | `materialize` |
| `card`                        | `exit`       | `erode`       |
| `toast`                       | `focus-fill` | `tint`        |
| `toast`                       | `enter`      | `wind`        |
| `toast`                       | `exit`       | `wind`        |
| `dialog`                      | `enter`      | `materialize` |
| `dialog`                      | `exit`       | `erode`       |
| `dialog`                      | `backdrop`   | `char-rain`   |
| `tooltip`                     | `enter`      | `typing`      |
| `tooltip`                     | `exit`       | `glitch`      |
| `menu`                        | `enter`      | `glitch`      |
| `menu`                        | `exit`       | `glitch`      |
| `select`                      | `enter`      | `glitch`      |
| `select`                      | `exit`       | `glitch`      |
| `icon`                        | `enter`      | `pop`         |
| `icon`                        | `hover`      | `glitch`      |

**It sets its own hover and pressed.** A green text is far from neutral, and the shared formula's
mix left the dark hover at 1.24:1 and the light pressed 1.24 past the hover, under the 1.25 both
owe. The theme writes 18% and 30% of the text instead, as values.

**When the reader asks for more contrast**, the green stays on the accent, and the text and the edge
of what floats over the page go to the text's pole, black or white.

## `glass`

The raised surfaces frosted over whatever page is behind them, in both schemes: the card, the toast,
the tip, the dialog, the open menu and a select's drawn list.

|                                    | light                                                       | dark                                   |
| ---------------------------------- | ----------------------------------------------------------- | -------------------------------------- |
| text                               | `#000000`                                                   | `#ffffff`                              |
| accent                             | `#334155`                                                   | `#94a3b8`                              |
| focus ring                         | `#334155`                                                   | `#94a3b8`                              |
| hover                              | `#bebebe`                                                   | `#393f4d`                              |
| pressed                            | `#989898`                                                   | `#535965`                              |
| a raised surface                   | white at 0.20                                               | black at 0.20                          |
| behind it                          | `blur(10px) saturate(1.7)`                                  | the same                               |
| its edge                           | white at 0.45                                               | white at 0.16                          |
| its lift                           | a highlight along the top, white at 0.60, and a soft drop   | white at 0.20, the drop darker         |
| a toast's edge                     | its variant's colour at 0.80                                | the same                               |
| a control's fill                   | the surface at 0.20                                         | the same                               |
| a table's stripe                   | its mix at 0.20                                             | the same                               |
| a checked control                  | the accent at 0.80, its mark whole                          | the same                               |
| the primary button                 | `#94a3b8` at 0.80, under a black label                      | `#334155` at 0.80, under a white label |
| the choice made in a select's list | the accent at 0.112 under the text, 0.192 under the pointer | the same                               |
| a button's edge                    | white at 0.45                                               | white at 0.16                          |
| under the pointer                  | the text                                                    | the same                               |
| a button's lift                    | a short drop, and no highlight                              | the drop darker                        |

**The glass is the scheme's pole at an opacity**, white in the light scheme and black in the dark —
black rather than the dark surface, because at the same opacity it takes a lighter page. The surface
itself stays opaque, so every mix of it — the border, the muted text — stays where the floors measured it. The text goes to its
pole and the accent to slate, the focus ring with it: text over frosted glass reads washed out long
before it measures as failing, and a saturated accent fights whatever colour the page throws
through. A toast's icon stays
opaque in its variant's colour, being the one cue that tells a variant by more than its colour.

**The controls are glass too.** A field, a select, an empty box or radio, a switch that is off and a
table take their own fill at the glass's opacity, and a table's stripe its mix. Every edge stays
opaque, so a field keeps the 3:1 its boundary was chosen for, and what is written in it is measured
over the fill laid on the page and on the glass alike. Where the system draws a select's list, its
choices keep the opaque surface, because that list reads them.

**A checked control takes the accent at 0.80, and the primary button is inverted.** A translucent
fill moves toward its own label, and Glass's accent sits at the far pole from the glass, so its label
is the glass's own pole: a primary button at an opacity would lose it below 0.72. Inverted — a light
slate under a black label in the light scheme, a dark one under a white label in the dark — the fill
moves away from the label instead, and so does each of its states. A checked box keeps the accent,
because inverted it fell under 3:1 against the glass even when opaque; its mark is drawn whole.

**The choice already made in a select's list is tinted rather than filled.** The other palettes fill
it with the accent under the accent's label; here it takes the accent at 0.112 under the text, and at
0.192 under the pointer, chosen by eye over RFC 0004's prototype, where the fill read heavier on the
glass. The text keeps its floor over the tint on the page Glass holds over. A choice under the
pointer is grey too, so on the glass the check is what sets the chosen one apart from it.

**A button's edge softens to the glass's, and a field's does not.** Drawn in the text's colour, a
secondary button's edge was the hardest line on the glass, and a button's label already identifies
it, so its edge owes no 3:1. A field's edge is what shows where the field is, and keeps the derived
border. Every button, the primary and the menu's trigger included, takes the glass's edge and a
highlight with a short drop, and under the pointer its edge goes to the text: a translucent fill's own
hover is the least of what moves.

**It holds its floors over a page, and the page is yours.** What rests on the glass is read against
the glass and the page behind it, so the theme is measured over the page it can take: **no darker
than `#cecece` in the light scheme, and no lighter than `#363636` in the dark.** One step past
either, something on the glass falls under its floor — the error message in the light scheme, a
secondary button's hover against its own fill in the dark. A page between the scheme's own pole and that grey holds; one
past the grey, or a light page behind dark glass, does not, and nothing here measures it. The text
has the most room of anything on the glass, so a page that looks fine under it can still be past
the limit.

**Its taste holds the light inside the glass.** Under the pointer a button takes a light where the
pointer is and a band lit along its edge nearest it, its shadow as it rests. At the focus it
keeps a light along its inside, a sheen sweeps across it four times, its ring comes into focus from a
blur and blurs away as the focus leaves, and it does not lift. A press springs it back, further in
than the default theme's squeeze, and spreads a circle from where it landed in the place of the
pressed colour. A field keeps a light along its inside at the focus, a sheen sweeps across it and its
ring comes into focus from a blur, its label as it is; in error it holds a light of the danger round
it and flashes its fill. Each `none` takes back an effect the default theme's taste names, which
would otherwise run under Glass too. Under the pointer a field takes a light where the pointer is,
darker than the field in the light scheme and lighter in the dark, and a band along its boundary
nearest it, as a button takes its own. A drawn control keeps a light along its inside at the focus,
a sheen sweeps under its mark — a
switch's excepted, whose thumb a sheen could only pass over — and its ring comes into focus from a
blur; in error it holds a light of the danger round it and flashes its fill. Under the pointer it
takes its sheen where the pointer is, a switch's excepted again, and a
band along its boundary nearest it. A card takes a band along its boundary nearest the pointer, its
shadow as it rests and its fill as it is; at a focus it holds, a light
sweeps across it — weaker than a button's, which did not keep its muted text at 4.5:1 — and another
holds along its inside; and it comes out of a fine grain as it arrives, and
dissolves into one as it leaves. A toast takes a field's light where the pointer is, its shadow as
it rests and its edge too, which RFC 0004 chose for it apart from the page; at a focus in it, the
same light sweeps across it and another holds along its inside.

| Moment           | Effect      |
| ---------------- | ----------- |
| `hover-fill`     | `spotlight` |
| `hover-shadow`   | `none`      |
| `hover-border`   | `edge`      |
| `focus-move`     | `none`      |
| `focus-fill`     | `shimmer`   |
| `focus-shadow`   | `inner`     |
| `focus-ring`     | `refocus`   |
| `focus-label`    | `none`      |
| `press-move`     | `spring`    |
| `press-fill`     | `ripple`    |
| `invalid-border` | `glow`      |

**Nothing takes a shadow under the pointer**, though RFC 0004 chose the cast for every component:
thrown away from the pointer, the shadow swung with every move it made, on each control within 96px
of it, and drew the eye from what the pointer was on. The `none` takes the default theme's raise
back too, so a shadow stays as it rests — a toast's with the rest, though RFC 0004 chose the raise
for it apart from the page. `--ui-motion-hover-shadow: cast` brings the cast back, on a toast too,
and `--ui-motion-toast-hover-shadow: raise` brings a toast's raise back.

It names the edge again for each drawn control, `checkbox`, `switch` and `radio`, where the default
theme's taste names their `none`: a component's own entry outweighs a page's, so without its own
Glass's edge would never reach them. It leans no card toward the pointer, though RFC 0004 chose the
tilt for the card: turned under the blur on every frame the pointer moved, a card cost the page
frames in every engine, so a card leans only where you choose `tilt`, as
[the card says](card.md#motion). Nor does a card take the spotlight under the pointer, which RFC
0004 chose for it too: the pointer over a control the card holds is over the card too, and the card
round the control lit as the control did — 1.17:1 to 1.19:1 from its rest in the light scheme, where
the control moved 1.11:1 to 1.21:1 from its own — so the control's light was no longer its own.
A dialog's panel comes into focus as it opens and goes out of it as it closes, as the tip, the
toast, the open menu and a select's list do, though RFC 0004 chose the grain for it:
`--ui-motion-dialog-enter: dissolve` and `--ui-motion-dialog-exit: dissolve` bring the grain back.

| Component                     | Moment         | Effect     |
| ----------------------------- | -------------- | ---------- |
| `checkbox`, `switch`, `radio` | `hover-border` | `edge`     |
| `card`                        | `hover-fill`   | `none`     |
| `card`                        | `enter`        | `dissolve` |
| `card`                        | `exit`         | `dissolve` |
| `toast`                       | `hover-border` | `none`     |
| `toast`                       | `enter`        | `refocus`  |
| `toast`                       | `exit`         | `defocus`  |
| `dialog`                      | `enter`        | `refocus`  |
| `dialog`                      | `exit`         | `defocus`  |
| `dialog`                      | `backdrop`     | `blur`     |
| `tooltip`                     | `enter`        | `refocus`  |
| `tooltip`                     | `exit`         | `defocus`  |
| `menu`                        | `enter`        | `refocus`  |
| `menu`                        | `exit`         | `defocus`  |
| `select`                      | `enter`        | `refocus`  |
| `select`                      | `exit`         | `defocus`  |
| `icon`                        | `enter`        | `refocus`  |
| `icon`                        | `hover`        | `pop`      |
| `table`                       | `hover`        | `frost`    |

**It sets its own hover and pressed**, 20% and 32% of the text rather than the formula's 16% and
26%. A menu's items and a toast's dismiss hover on the glass with nothing else to show the pointer
by, and over the light page Glass holds over, the formula's hover stood 1.15:1 from the glass, under
the 1.25 a state owes.

**When the reader asks for more contrast or for less transparency, glass stops being glass**: every
raised surface goes back to the opaque surface with nothing behind it, its edge to the boundary and
its lift to the default palette's, every control's fill and every stripe goes opaque, a button
goes back to its variant's edge and no lift, and the choice in a select's list is filled with the
accent, as the other palettes fill it. More contrast also edges what floats over the page and a toast in
the text, takes the focus ring to the text's pole as the default palette's goes, and writes the
default palette's neutral states, because Glass's text and surface are the default's there.

## `Theme`

A theme as data, which is what `defaults`, `darkScheme` and `moreContrast` already are for the
default palette:

```ts
interface Theme {
  readonly name: string;
  readonly values: Readonly<Partial<Record<Token | DerivedToken, string>>>;
  readonly dark?: Readonly<Partial<Record<Token | DerivedToken, string>>>;
  readonly more?: Readonly<Partial<Record<Token | DerivedToken, readonly [string, string]>>>;
  readonly translucent?: Pick<Theme, 'values' | 'dark'>;
  readonly taste?: Taste;
}
```

| Field         | Holds                                                                                                                                    |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `name`        | what `data-ui-theme` says to select it                                                                                                   |
| `values`      | what it sets, at its light value or at the value it has in both, as `defaults`                                                           |
| `dark`        | the values that differ in the dark scheme — colours only, as `darkScheme`                                                                |
| `more`        | its answer to `prefers-contrast: more`, a light and a dark value per name                                                                |
| `translucent` | what it makes translucent, in the shape of `values` and `dark`, set aside for the reader who asks for more contrast or less transparency |
| `taste`       | which motion effect each moment runs where nobody chose one — [below](#taste)                                                            |

A derived role belongs in `values` only where the theme needs a different mix than the formula
gives; the floors then measure what it wrote. **A name in `translucent` may be in `values` too**, at
its opaque value: that is the value it goes back to when the translucency stands down. One that is
not goes back to its default — Glass gives its accent both, and its raised surfaces only the
translucent one. Data first, because a target that is not CSS reads the
values rather than parsing a stylesheet back into them.

### `Taste`

Which motion effect each moment runs where a consumer has chosen none — RFC 0004's taste. A moment
is something a component answers, such as the pointer arriving, named the way a component offers it:
`hover-fill` is the fill under the pointer.

```ts
interface Taste {
  readonly page?: Readonly<Record<string, string>>;
  readonly components?: Readonly<Record<string, Readonly<Record<string, string>>>>;
}
```

| Field        | Holds                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------- |
| `page`       | the effect each moment runs on every component that offers it, by moment                       |
| `components` | the effect a moment runs on one component, by its tag less `ui-`, over the page's for that one |

**A choice always runs instead.** A consumer chooses with `--ui-motion-<moment>`, at any scope, and
a component reads its theme's taste only where no choice is written. A name a component does not
offer runs nothing there, and the component does what it does today.

**A choice for one component goes under its own name**, `--ui-motion-<component>-<moment>`, by its
tag less `ui-`, as its taste does, and no other component reads it:

```css
/* Every card lit where the pointer is, and none of the buttons and fields a card holds. */
:root {
  --ui-motion-card-hover-fill: spotlight;
}
```

A choice is inherited, and a moment has one name on every component, so a rule on a component's type
reaches whatever the component holds: `ui-card { --ui-motion-hover-fill: spotlight; }` lights every
button and field in a card too, as a region's choice does. **The component's own outweighs the one
every component reads**, wherever each is written, as its own taste outweighs the page's — so a region
that chooses `none` for every component names a component's own too where one is chosen at the page.

**The default theme's taste stands under every theme**, as its values do: the token sheet carries
it, as [`taste`](tokens.md#taste), and a theme's own replaces it moment by moment where the theme
names one. So a theme that wants nothing where the default theme has an effect names `none` there,
which is nothing. The focus ring alone is otherwise: the plain one is `solid`, and `none` gives its
place to [another effect](button.md#motion). **A component's own entry outweighs a page's**,
whichever taste it is in, so where the default theme names a moment for one component, a theme
replaces it by naming that component's too. [Matrix](#matrix) and [Glass](#glass) carry tastes of
their own.

**A taste can name any effect a component offers**, and each component's page lists them under
_Motion_, as [the button's](button.md#motion) does. A name a component does not offer runs nothing
there, as a choice's does.

Components read the names through two internal helpers in `src/motion.ts`. `choices()` has a
component read each moment's choice once, into a property of its own, and writes the condition each
effect inside it is drawn under, which asks for that property alone. `query()` writes the condition
that asks for all four names, for an effect drawn on the component itself, since a query asks what
is round an element and never the element. The same module keeps `kinds`, the prefixes of the three
kinds of `--ui-` name that are not tokens: `--ui-motion-` for a choice, `--ui-taste-` for a taste,
and `--ui-fx-` for a property an effect animates or a component reads a choice into, which only this
package writes and a host never sets. It keeps `tasteBlock()`, which writes a taste as CSS for
`themeStyleSheet()` and `tokenStyleSheet()` alike, and `milliseconds()`, which reads a duration a
sheet hands a script in either unit CSS has, for the focus ring's flights and the shatter.

## `themeStyleSheet`

A theme as CSS: its block under `[data-ui-theme='…']`, where it makes something translucent the
rule that stands that down, and its answer to more contrast last.

```js
themeStyleSheet(matrix);
// "[data-ui-theme='matrix'] {
//   --ui-color-surface: light-dark(#ffffff, #050505);
//   … }
//
// @media (prefers-contrast: more) {
//   [data-ui-theme='matrix'] {
//     --ui-color-text: light-dark(#000000, #ffffff);
//     --ui-color-accent-hover: initial;
//     … } }"
```

**The answer resets the states the default palette's answer writes and the theme's leaves out.**
`tokenStyleSheet()` writes the hover, the pressed, the striped row and the accent's two states as
values under more contrast, at `:root`, and a value there reaches every subtree — so under a theme
they would be the default palette's greys over the theme's grounds. `initial` hands each back to its
formula, which resolves against the theme's own grounds. A ground needs no reset: one the theme
declares wins on its own element, and one it leaves alone is the reader's setting, rightly inherited.

**What a theme makes translucent stands down under either setting**, in a rule of its own:

```css
@media (prefers-contrast: more), (prefers-reduced-transparency: reduce) {
  [data-ui-theme='glass'] {
    --ui-color-surface-raised: initial;
    --ui-backdrop-raised: initial;
    … } }
```

Each name goes back to the theme's opaque value, or with `initial` to its default. The answer to more
contrast comes after it, so where it names one of these it wins. Reduced transparency is known to
Chromium only; elsewhere the translucency stands down for more contrast alone.

**A taste goes in a block of its own, under `:where()`**, after the values:

```css
:where([data-ui-theme='yours']) {
  --ui-taste-hover-fill: glow;
  --ui-taste-card-hover-move: tilt;
}
```

The page's moments come first, then each component's. Under `:where()` the block has no specificity,
so a rule you write for a taste outweighs the theme's whatever order the sheets are in. A theme with
no taste writes no block.

## Your own theme

Write it by hand, the way [tokens.md](tokens.md#themes) shows — a block under `data-ui-theme` with
the grounds you want — or hand `themeStyleSheet()` an object of the shape above for the same
rendering. Neither is measured by this package: the floors run over the themes it ships, and yours
is yours to check.

**If your theme lets the page through, put it in `translucent`**, so a reader who asks for more
contrast or less transparency gets it opaque — and measure it over the page you will put it on.

**If your theme should answer more contrast, write the answer.** The default palette's states are
declared at `:root` under that setting and reach under your theme; declare your own, or reset them
with `initial` to hand them back to their formulas. `themeStyleSheet()` does the reset for you.
