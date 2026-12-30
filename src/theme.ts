import { tasteBlock, type Taste } from './motion.js';
import { derivedTokens, moreContrast, type DerivedToken, type Token } from './tokens.js';

export type { Taste } from './motion.js';

/** A name a theme may set: a ground, or a derived role it overrides. */
type Named = Token | DerivedToken;

/**
 * A named set of decisions, as data, for {@link themeStyleSheet} to render.
 *
 * **The object `defaults`, `darkScheme` and `moreContrast` already are**, for a palette other
 * than the default one — RFC 0003. Data first and CSS second, because a target that is not CSS
 * reads the source rather than parsing a stylesheet back into values, which is what #24 records
 * as the thing to avoid.
 *
 * A theme carries no `scheme`: no shipped theme declines one, and a theme that wanted one would
 * gain an optional field, additively.
 */
export interface Theme {
    /** What `data-ui-theme` says to select it. */
    readonly name: string;
    /**
     * What it sets, at its value in the light scheme or in both — as `defaults` is. A derived
     * role belongs here only where the theme needs a different mix than the formula gives,
     * and then the floors measure what it wrote.
     */
    readonly values: Readonly<Partial<Record<Named, string>>>;
    /** The values that differ in the dark scheme, as `darkScheme` is. Colours only. */
    readonly dark?: Readonly<Partial<Record<Named, string>>>;
    /**
     * Its answer to `prefers-contrast: more`, a light and a dark value per name, as
     * `moreContrast` is.
     */
    readonly more?: Readonly<Partial<Record<Named, readonly [light: string, dark: string]>>>;
    /**
     * What it makes translucent, in the shape `values` and `dark` take — set aside, because
     * a reader who asks for more contrast or for less transparency does not get it. Each name
     * then takes the theme's own value in `values`, opaque, or its default where the theme
     * gives none.
     */
    readonly translucent?: Pick<Theme, 'values' | 'dark'>;
    /** What it chooses where a consumer has chosen nothing, as {@link Taste} says. */
    readonly taste?: Taste;
}

/** One declaration, a value with its dark one where it has one. */
function declare(name: string, light: string, dark: string | undefined): string {
    return `  ${name}: ${dark === undefined ? light : `light-dark(${light}, ${dark})`};`;
}

/** Every declaration a set of values makes, each with its dark one. */
function declared(set: Pick<Theme, 'values' | 'dark'>): Map<string, string> {
    return new Map(
        Object.entries(set.values).map(([name, light]) => [
            name,
            declare(name, light, set.dark?.[name as Named]),
        ]),
    );
}

/**
 * A theme as CSS: its block under `[data-ui-theme='…']`, and its answer to
 * `prefers-contrast: more` after it.
 *
 * **Never emitted by `tokenStyleSheet()`**, so a host inserts the block for a theme it uses
 * and pays for no theme it never selects. Selecting one stays the attribute.
 *
 * **The answer resets the states the default palette's answer writes and the theme's leaves
 * out.** `tokenStyleSheet()` writes them under `more` at `:root`, and a value declared at
 * `:root` reaches every subtree — so under a theme it would paint the default palette's greys
 * over the theme's grounds. `initial` takes each back to its formula, which resolves against
 * the theme's own grounds where it is used. A ground needs no reset: one the theme declares
 * wins on its own element, and one it does not is the reader's setting, rightly inherited.
 *
 * **What it makes translucent stands down between the two**, under more contrast or reduced
 * transparency: each name goes back to the theme's opaque value, or with `initial` to its
 * default. A comma rather than a `not` around the translucent block, because a media feature
 * an engine does not know makes a `not` false there — and only Chromium knows reduced
 * transparency, so the glass would never show anywhere else. The answer to more contrast
 * comes after, so where it names one of these, it wins.
 *
 * **Its taste goes in a block of its own, under `:where()`**, which `tasteBlock()` in
 * `src/motion.ts` writes and says why. A theme with no taste writes no block.
 */
export function themeStyleSheet(theme: Theme): string {
    const selector = `[data-ui-theme='${theme.name}']`;
    const opaque = declared(theme);
    const translucent = declared(theme.translucent ?? { values: {} });
    // One declaration per name: a translucent one takes the place of the opaque one.
    const values = new Map([...opaque, ...translucent]);
    const quiet = [...translucent.keys()].map(
        (name) => `  ${opaque.get(name) ?? `  ${name}: initial;`}`,
    );

    const answered = theme.more ?? {};
    const resets = derivedTokens.filter(
        (name) => name in moreContrast && !(name in answered) && !(name in theme.values),
    );
    const answer = [
        ...Object.entries(answered).map(([name, [light, dark]]) => declare(name, light, dark)),
        ...resets.map((name) => `  ${name}: initial;`),
    ].map((line) => `  ${line}`);
    const taste = tasteBlock(selector, theme.taste);

    return [
        `${selector} {\n${[...values.values()].join('\n')}\n}`,
        ...(taste === '' ? [] : [taste]),
        ...(quiet.length === 0
            ? []
            : [
                  `@media (prefers-contrast: more), (prefers-reduced-transparency: reduce) {\n  ${selector} {\n${quiet.join('\n')}\n  }\n}`,
              ]),
        `@media (prefers-contrast: more) {\n  ${selector} {\n${answer.join('\n')}\n  }\n}`,
    ].join('\n\n');
}

/**
 * Matrix: a terminal's green on near-black in the dark scheme, and the same idea on white in
 * the light one — RFC 0003 built it in both and kept both.
 *
 * The dark scheme is the reference's wherever the floors allow it: its green on `#050505`,
 * a monospace face, an 8px corner. On white that green is 1.37:1, so the text goes to a dark
 * green and the accent to a middle one, which keeps the derived black label legible on it.
 * Success is the theme's own green, where the default palette's would sit beside it as a
 * second one, and info a terminal's brighter cyan; both clear the 4.5:1 every outcome does.
 *
 * **The raised surfaces' glow is the elevation step**: the card, the menu, the toast and the
 * tip already read `--ui-elevation-100`, and a glow is a shadow at no offset. A shadow is not
 * a colour, so `light-dark()` cannot carry two of them — but the part of a glow that follows
 * the scheme is its colour, and a colour inside a shadow can be `light-dark()`. The strength
 * the prototype settled on, 1.8, is folded into the alphas. **The controls wear the same
 * ring and glow through `--ui-elevation-control`.** Both are written in `currentColor`, so
 * each surface and control lights them in its own colour: the accent's green, the danger on
 * an invalid control, and a toast's edge.
 *
 * Under `prefers-contrast: more` the green stays on the accent, and the text and the edge of
 * what floats over the page go to the text's pole.
 *
 * **Its taste answers in light where the default theme's moves.** Under the pointer a button
 * takes a tint of the accent and glows, in the place of the ring and glow the theme lights it
 * to; at the focus it takes its hover colour and a burst of light, its ring glitches rather than
 * gliding, and it does not lift; and a press shatters it rather than squeezing it, brings no
 * colour of its own and sinks nothing. A field tints and glows under the pointer without darkening;
 * at the focus it takes the tint and a burst, its ring glitches and its label glows; and in error
 * its boundary splits into the danger and the info, its fill as it is. A drawn control tints and
 * glows under the pointer, its boundary at rest; at the focus it takes its hover colour and a burst,
 * its ring glitches and its label glows; and in error its boundary splits, its fill as it is. A card
 * glows under the pointer and takes a burst at a focus it holds, its fill as it is at both, so what
 * it holds keeps the tint it takes there; it is put together from pieces appearing at random as it
 * arrives, and broken into pieces vanishing at random as it leaves. A toast tints and glows under
 * the pointer, takes the tint and a burst at a focus in it, and comes and goes on a wind, blown
 * together from its pieces and away into them. A dialog's panel is put together and broken as a
 * card is, and code rains over its scrim. A tooltip's tip is typed out
 * behind a caret of the accent, and flickers out in bands, its text split.
 */
export const matrix: Theme = {
    name: 'matrix',
    values: {
        '--ui-color-surface': '#ffffff',
        '--ui-color-text': '#003b00',
        '--ui-color-accent': '#008f11',
        '--ui-color-focus': '#008f11',
        '--ui-color-success': '#00850f',
        '--ui-color-info': '#00778a',
        '--ui-font': "'Courier New', Courier, ui-monospace, monospace",
        '--ui-radius': '0.5rem',
        // 18% and 30% of the text rather than the formula's 16% and 26%: a green text is
        // far from neutral, and the formula's mix left the dark hover at 1.24:1 and the light
        // pressed 1.24 past the hover, under the 1.25 both owe. Written as values, so they
        // are data a target that is not CSS can read.
        '--ui-color-hover': '#cfd9ce',
        '--ui-color-pressed': '#b0c1ae',
        // A value in error written in the danger, inside its red edge: the default palette's
        // own danger, which this theme keeps, at 6.47:1 on the field's white and 7.37 on its
        // black.
        '--ui-color-text-invalid': '#b91c1c',
        '--ui-elevation-100':
            '0 0 0 1px light-dark(rgb(from currentColor r g b / 0.54), rgb(from currentColor r g b / 0.45)), 0 0 18px light-dark(rgb(from currentColor r g b / 0.45), rgb(from currentColor r g b / 0.54))',
        // The same ring and glow on every control, at the same strengths, so neither reads
        // weaker than the other. In the control's own colour, which is the accent's green
        // and the danger on an invalid one.
        '--ui-elevation-control':
            '0 0 0 1px light-dark(rgb(from currentColor r g b / 0.54), rgb(from currentColor r g b / 0.45)), 0 0 18px light-dark(rgb(from currentColor r g b / 0.45), rgb(from currentColor r g b / 0.54))',
        // Under the pointer the ring goes solid and the glow doubles, which stops at solid in
        // the dark: the fills' own hovers barely move in this green, so the glow says a
        // button is live.
        '--ui-elevation-control-hover':
            '0 0 0 1px currentColor, 0 0 18px light-dark(rgb(from currentColor r g b / 0.9), currentColor)',
    },
    dark: {
        '--ui-color-surface': '#050505',
        '--ui-color-text': '#00ff00',
        '--ui-color-accent': '#00ff00',
        '--ui-color-focus': '#ccffcc',
        '--ui-color-success': '#00ff00',
        '--ui-color-info': '#00e5ff',
        '--ui-color-hover': '#11280f',
        '--ui-color-pressed': '#174315',
        '--ui-color-text-invalid': '#f87171',
    },
    more: {
        '--ui-color-text': ['#000000', '#ffffff'],
        '--ui-color-border-overlay': ['#000000', '#ffffff'],
    },
    // The review's, read off each page under this theme — RFC 0004, but for the card's fills,
    // below. Each `none` takes back an effect that would otherwise run here too: the card's, the
    // page's tint here, and every other one an effect the default theme's taste names.
    taste: {
        page: {
            'hover-fill': 'tint',
            'hover-shadow': 'glow',
            'focus-move': 'none',
            'focus-fill': 'highlight',
            'focus-shadow': 'burst',
            'focus-ring': 'glitch',
            'focus-label': 'glow',
            'hover-border': 'none',
            'press-move': 'shatter',
            'press-fill': 'none',
            'press-shadow': 'none',
            'invalid-border': 'split',
            'invalid-fill': 'none',
        },
        // A field leaves the hover colour out, so at the focus it takes a little of the accent in
        // the highlight's place, as RFC 0004 chose for every component that leaves it out. The card
        // takes no fill, though RFC 0004's review gave it that tint at a focus it holds and the
        // page's under the pointer: the pointer over what it holds and a focus in it are the card's
        // too, and a field takes the same tint at both, as a drawn control does under the pointer,
        // so over a tinted card one stood at 1.01:1 at most from the card round it in both schemes,
        // where it stands at 1.05:1 or more in the light and 1.11:1 or more in the dark from one
        // left as it is. So it takes the page's highlight at the focus, which it leaves out as a
        // field does, and none under the pointer. And the card comes and goes in pieces.
        components: {
            input: { 'focus-fill': 'tint' },
            textarea: { 'focus-fill': 'tint' },
            select: { 'focus-fill': 'tint', enter: 'glitch', exit: 'glitch' },
            card: { 'hover-fill': 'none', enter: 'materialize', exit: 'erode' },
            toast: { 'focus-fill': 'tint', enter: 'wind', exit: 'wind' },
            tooltip: { enter: 'typing', exit: 'glitch' },
            menu: { enter: 'glitch', exit: 'glitch' },
            icon: { enter: 'pop', hover: 'glitch' },
            dialog: { enter: 'materialize', exit: 'erode', backdrop: 'char-rain' },
        },
    },
};

/**
 * Glass: the raised surfaces frosted over whatever page is behind them, in both schemes —
 * RFC 0003 chose it by eye over pages harder than a host's, and closed it at what that page
 * rendered.
 *
 * **The glass is the scheme's pole at 0.20**, white in the light scheme and black in the
 * dark, behind a 10px blur that saturates what it lets through. Black rather than the dark
 * surface's blue-black, because at the same opacity it takes a lighter page. The surface
 * itself stays opaque, so every derivation that mixes it stays where the floors measured it.
 * The text goes to its pole and the accent to slate, the focus ring with it: text over
 * frosted glass reads washed out long before it measures as failing, and a saturated accent
 * fights whatever colour the page throws through.
 *
 * **The floor is a page, not an opacity.** What rests on the glass — the error message
 * first in the light scheme, a secondary button's hover in the dark — holds its floor over a
 * page no darker than `#cecece` in the light scheme and no lighter than `#363636` in the
 * dark, and that is a condition on the host's page, which `docs/theme.md` states.
 *
 * Under more contrast or reduced transparency, glass stops being glass: what it makes
 * translucent stands down, and the edges and the toasts go to the text's pole.
 *
 * **Its taste holds the light inside the glass.** Under the pointer a button takes a light where
 * the pointer is and a band lit along its edge nearest it, its shadow as it rests. At the
 * focus it keeps a light along its inside, a sheen sweeps across it four times, its ring comes into
 * focus from a blur and blurs away as the focus leaves, and it does not lift. A press springs it
 * back, further in than the default theme's squeeze, and spreads a circle from where it landed in
 * the place of the pressed colour. A field keeps a light along its inside at the focus, a sheen
 * sweeps across it and its ring comes into focus from a blur, its label as it is; in error it holds
 * a light of the danger round it and flashes its fill. Under the pointer a field takes a light
 * where the pointer is, darker than it in the light scheme, and a band along its boundary nearest
 * it. A drawn control keeps a light along its inside at the focus, a sheen sweeps under its mark, a
 * switch's excepted, and its ring comes into focus from a blur; in error it holds a light of the
 * danger round it and flashes its fill. Under the pointer it takes its sheen where the pointer is, a
 * switch's excepted again, and a band along its boundary nearest it. A
 * card takes a band along its boundary nearest the pointer, its shadow as it rests and its fill
 * as it is, so what it holds keeps the light it takes there; at a focus it holds, a light sweeps
 * across it and another holds inside its boundary; and it comes out of a fine grain as it arrives,
 * and dissolves into one as it leaves. A toast takes a field's light where the pointer is, its
 * shadow and its edge as they rest; at a focus in it, that light sweeps across it and another holds
 * inside its boundary; and it comes into focus as it
 * arrives, and goes out of it as it leaves. A dialog's panel comes into focus and goes out of it,
 * as a toast's does, and the page behind it blurs, no scrim laid over the glass. A tooltip's tip
 * comes into focus and goes out of it too.
 */
export const glass: Theme = {
    name: 'glass',
    values: {
        '--ui-color-text': '#000000',
        '--ui-color-accent': '#334155',
        // The ring in the theme's slate, as the default palette draws it in its blue, and
        // opaque where a checked control's accent is not: it rests on the glass, and keeps
        // its floor there.
        '--ui-color-focus': '#334155',
        // 20% and 32% of the text rather than the formula's 16% and 26%: a menu's items and a
        // toast's dismiss hover on the glass, and over the light page Glass holds over the
        // formula's hover stood 1.15:1 from it, under the 1.25 it owes. Opaque, as a state's
        // fill is, and written as values, as Matrix's are.
        '--ui-color-hover': '#bebebe',
        '--ui-color-pressed': '#989898',
    },
    dark: {
        '--ui-color-text': '#ffffff',
        '--ui-color-accent': '#94a3b8',
        '--ui-color-focus': '#94a3b8',
        '--ui-color-hover': '#393f4d',
        '--ui-color-pressed': '#535965',
    },
    translucent: {
        values: {
            '--ui-color-surface-raised': 'rgb(255 255 255 / 0.2)',
            '--ui-backdrop-raised': 'blur(10px) saturate(1.7)',
            // White at 0.45 on the light glass, where a dark glass's 0.16 would vanish into
            // it; softer than a line, which is what the derived border drew.
            '--ui-color-border-raised': 'rgb(255 255 255 / 0.45)',
            '--ui-color-border-overlay': 'rgb(255 255 255 / 0.45)',
            // A highlight along the top edge, and a soft drop under it.
            '--ui-elevation-100':
                'inset 0 1px 0 light-dark(rgb(255 255 255 / 0.6), rgb(255 255 255 / 0.2)), 0 8px 24px light-dark(rgb(0 0 0 / 0.08), rgb(0 0 0 / 0.33))',
            // A toast edged all round in its variant's colour, at the opacity the glass's
            // filled controls take.
            '--ui-color-toast-edge': 'rgb(from currentColor r g b / 0.8)',
            // A control's fill and a table's stripe at the glass's own opacity, each its own
            // colour — the surface and the stripe's mix of the text into it — with only the
            // opacity given up. Every edge stays opaque, so a field keeps the 3:1 its
            // boundary was chosen for.
            '--ui-color-surface-control': 'rgb(255 255 255 / 0.2)',
            '--ui-color-surface-muted': 'rgb(238 238 238 / 0.2)',
            // A checked control filled with the accent at 0.80, its mark drawn whole in the
            // accent's label. Opaque in `values`, which is what it stands down to.
            '--ui-color-accent': 'rgb(51 65 85 / 0.8)',
            // The primary button inverted, a light slate under a black label in the light
            // scheme and a dark one under a white label in the dark. A translucent accent moves
            // toward its own label, and Glass's sits at the far pole from the glass, so its
            // label is the glass's own pole: under 4.5:1 below 0.72. Inverted, the fill moves
            // away from the label instead, and each state moves on away from it. Inverted
            // everywhere, a checked box fell under 3:1 against the glass even opaque, so the
            // button alone takes it — RFC 0003.
            '--ui-color-primary': 'rgb(148 163 184 / 0.8)',
            '--ui-color-primary-contrast': '#000000',
            '--ui-color-primary-hover': 'rgb(160 174 192 / 0.8)',
            '--ui-color-primary-pressed': 'rgb(171 183 199 / 0.8)',
            // The choice already made in a select's list tinted with the slate under the text,
            // where the other palettes fill it with the accent: the fill read heavier on the
            // glass, chosen by eye over RFC 0004's prototype — #303. 14% of the accent at its
            // 0.80, and 24% under the pointer, as the prototype drew them.
            '--ui-color-selected': 'rgb(51 65 85 / 0.112)',
            '--ui-color-selected-contrast': '#000000',
            '--ui-color-selected-hover': 'rgb(51 65 85 / 0.192)',
            // A button and the menu's trigger edged as the glass is, primary included: drawn in
            // the text's colour, a secondary button's was the hardest line on the glass. A
            // button's label identifies it, so its edge owes no 3:1, where a field's does and
            // keeps the derived border. Under the pointer the edge goes to the text, which is
            // the change a reader sees: a translucent fill's own hover barely moves.
            '--ui-color-border-button': 'rgb(255 255 255 / 0.45)',
            '--ui-color-border-button-hover': '#000000',
            // A shorter drop than a raised surface's, and no highlight along the top: a button's
            // lift is drawn inside its edge, not over it as a card's is, so the highlight was a
            // second line under the first and the top read as twice as thick as the sides.
            '--ui-elevation-button': '0 1px 3px light-dark(rgb(0 0 0 / 0.08), rgb(0 0 0 / 0.33))',
        },
        dark: {
            '--ui-color-surface-raised': 'rgb(0 0 0 / 0.2)',
            '--ui-color-border-raised': 'rgb(255 255 255 / 0.16)',
            '--ui-color-border-overlay': 'rgb(255 255 255 / 0.16)',
            '--ui-color-surface-control': 'rgb(17 24 39 / 0.2)',
            '--ui-color-surface-muted': 'rgb(26 33 48 / 0.2)',
            '--ui-color-accent': 'rgb(148 163 184 / 0.8)',
            '--ui-color-primary': 'rgb(51 65 85 / 0.8)',
            '--ui-color-primary-contrast': '#ffffff',
            '--ui-color-primary-hover': 'rgb(41 53 70 / 0.8)',
            '--ui-color-primary-pressed': 'rgb(34 44 59 / 0.8)',
            '--ui-color-selected': 'rgb(148 163 184 / 0.112)',
            '--ui-color-selected-contrast': '#ffffff',
            '--ui-color-selected-hover': 'rgb(148 163 184 / 0.192)',
            '--ui-color-border-button': 'rgb(255 255 255 / 0.16)',
            '--ui-color-border-button-hover': '#ffffff',
        },
    },
    more: {
        '--ui-color-border-overlay': ['#000000', '#ffffff'],
        '--ui-color-toast-edge': ['#000000', '#ffffff'],
        // The ring to the pole, as the default palette's goes: the slate the theme declares
        // would otherwise outrank the reader's setting.
        '--ui-color-focus': ['#000000', '#ffffff'],
        // The neutral states the default palette's answer writes, because under more contrast
        // Glass's text and surface are the default's, at their poles. Handed back to the
        // formula instead, the hover over pure black is 1.08:1 from it, under the 1.25 it owes.
        '--ui-color-hover': ['#d9d9d9', '#282828'],
        '--ui-color-pressed': ['#c1c1c1', '#3d3d3d'],
        '--ui-color-surface-muted': ['#f2f2f2', '#141414'],
    },
    // The review's, read off each page under this theme — RFC 0004, but for the shadow under the
    // pointer, here, and the card's lean and its fill under the pointer, below. Each `none` takes
    // back an effect that would otherwise run here too: the card's, the page's spotlight here, and
    // every other one an effect the default theme's taste names.
    taste: {
        page: {
            'hover-fill': 'spotlight',
            // No shadow, though RFC 0004 chose the cast: thrown away from the pointer, it swung
            // with every move the pointer made, on each control within 96px of it, and drew the eye
            // from what the pointer was on — judged by eye once it shipped.
            'hover-shadow': 'none',
            'hover-border': 'edge',
            'focus-move': 'none',
            'focus-fill': 'shimmer',
            'focus-shadow': 'inner',
            'focus-ring': 'refocus',
            'focus-label': 'none',
            'press-move': 'spring',
            'press-fill': 'ripple',
            'invalid-border': 'glow',
        },
        // The page's edge, for the drawn controls: the default theme's taste names their none,
        // and a component's own entry outweighs a page's, so without these the band would never
        // reach them under this theme. And the card comes and goes in a grain. It leans toward
        // nothing, though RFC 0004 chose the tilt for it: the tilt turns the card under its blur on
        // every frame the pointer moves, which on a page of nine cards cost 8% of the frames in
        // Chromium on a GPU, 13% in Chromium drawing in software and 23% in Firefox. Nor does it
        // take the page's spotlight, which RFC 0004 chose for it too: the pointer over a control
        // the card holds is over the card too, and the card round the control lit as the control
        // did, 1.17:1 to 1.19:1 from its rest in the light scheme where the control moved 1.11:1 to
        // 1.21:1 from its own, so the control's light was no longer its own.
        components: {
            checkbox: { 'hover-border': 'edge' },
            switch: { 'hover-border': 'edge' },
            radio: { 'hover-border': 'edge' },
            card: { 'hover-fill': 'none', enter: 'dissolve', exit: 'dissolve' },
            // The dialog's panel comes into focus and goes out of it, as the tip, the toast, the
            // open menu and a select's list do here, though RFC 0004 chose the card's grain for it
            // — chosen by eye once it shipped.
            dialog: { enter: 'refocus', exit: 'defocus', backdrop: 'blur' },
            tooltip: { enter: 'refocus', exit: 'defocus' },
            menu: { enter: 'refocus', exit: 'defocus' },
            select: { enter: 'refocus', exit: 'defocus' },
            icon: { enter: 'refocus', hover: 'pop' },
            table: { hover: 'frost' },
            // The toast's edge as it is at rest, as RFC 0004 chose apart from the page. Its shadow
            // takes the page's `none`, though RFC 0004 chose the raise for it: under this theme no
            // component takes a shadow under the pointer.
            toast: {
                'hover-border': 'none',
                enter: 'refocus',
                exit: 'defocus',
            },
        },
    },
};
