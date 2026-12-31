/**
 * The effects a component draws — RFC 0004's: one sheet for each kind of control, which a
 * component of that kind adopts. A button's, for what the pointer, the focus and a press do to it;
 * a field's, for what the pointer and the focus do to a control a reader types or chooses in,
 * {@link fieldEffects}; a drawn control's, {@link controlEffects}; a surface's, for what the pointer
 * and a focus on something it holds do to a card, {@link surfaceEffects}; and a panel's, for how a
 * panel hung from a trigger opens and closes and what its caret does, {@link panelEffects}. The
 * rest of this docblock is the button's, and each of the others says its own.
 *
 * **Built for a component, under its own taste name.** A theme's taste reaches a component by its
 * tag — the button's is `--ui-taste-button-<moment>`, the menu's `--ui-taste-menu-<moment>` — so
 * {@link buttonEffects} builds the sheet for the component it is given. `ui-button` adopts it, and
 * so does the menu's trigger, a secondary button the menu writes out, as RFC 0004's prototype drew
 * it: one sheet rather than one in each, which would stay in step only by being compared.
 *
 * **What it asks of the component.** Its control is the `button` in its shadow root, with a class
 * of `primary` or `secondary` — a danger button's carries the primary's, beside one of its own that
 * hands the primary's rules the danger's names — laid out against itself and a stacking context of its own, with the
 * `::before` a theme's glow is drawn on and an `::after` under the label that carries the edge; a
 * `<span class="edge">` in the control, for the edge's band, the flood and the light round the
 * control, with an empty `<span>` in it, for what a press that draws the control smaller, or a
 * pointer that moves it, leaves it answering over; an empty `<span class="focal">` after it, for what
 * the focus draws on the edge, under the label and round the control; and the scripts bound as
 * `ui-button` binds them —
 * {@link focused} to its `focus`, {@link entered} to its `pointerenter`, {@link pressed} to its
 * `pointerdown` and `keydown` and {@link clicked} to its `click`, the control handed to `follow()` as
 * it is drawn — with `watch()` called as it connects. The sheet comes after the component's own,
 * which it is drawn over where the two weigh the same.
 *
 * Internal — it is not re-exported from `src/index.ts`.
 */

import { css, unsafeCSS, type CSSResult } from 'lit';
import { flood } from './flood.js';
import { choices, query } from './motion.js';
import { scatter } from './particles.js';
import { landed, play, stay } from './play.js';
import { reference } from './reference.js';
import { arrive } from './ring.js';
import { spread } from './ripple.js';
import { press } from './shatter.js';
import { farPole, lightOn } from './tokens.js';

/**
 * The effects that move the button's shadow, its place or its size, or blur the page behind it, each
 * by the moment it answers. Its fill always moves on the state's own transition, and the burst is an
 * animation, which needs none.
 */
const moves = [
    ['hover-fill', 'blur'],
    ['hover-shadow', 'raise'],
    ['hover-shadow', 'sink'],
    ['hover-shadow', 'halo'],
    ['hover-shadow', 'glow'],
    ['hover-shadow', 'inner'],
    ['hover-move', 'lift'],
    ['hover-move', 'zoom'],
    ['hover-move', 'magnetic'],
    ['hover-move', 'tilt'],
    ['hover-move', 'breathe'],
    ['focus-fill', 'blur'],
    ['focus-shadow', 'raise'],
    ['focus-shadow', 'sink'],
    ['focus-shadow', 'halo'],
    ['focus-shadow', 'glow'],
    ['focus-shadow', 'inner'],
    ['focus-move', 'lift'],
    ['focus-move', 'zoom'],
    ['focus-move', 'breathe'],
    ['press-move', 'squish'],
    ['press-move', 'spring'],
    ['press-shadow', 'raise'],
    ['press-shadow', 'sink'],
] as const;

/**
 * The raise: a drop under the button, two layers as the elevation step's are. On a dark page, where
 * a shadow barely shows, both are a light of the accent, as strong together as the drop is on a
 * light page: with the near one left a shadow and the wide one at 0.45, the default theme's raise
 * changed a third as much there as in the light scheme — measured, on every control that draws it.
 */
const raise = css`0 2px 4px -1px
        light-dark(rgb(0 0 0 / 0.25), rgb(from ${reference('--ui-color-accent')} r g b / 0.4)),
    0 6px 14px -4px
        light-dark(rgb(0 0 0 / 0.35), rgb(from ${reference('--ui-color-accent')} r g b / 0.6))`;

/**
 * The sink: the shadow gone inside, as if the button were pressed into the page. It falls from the
 * upper edge and is black in both schemes, since a light there raises the button instead of sinking
 * it.
 *
 * **On a dark page two more things make a hollow of it, where a theme leaves them to the button.**
 * An edge in the label's colour is lighter than the fill there, so whole along the top it was the
 * light a raised button has, and the shadow falls on it too: 55% of its colour, which is still 3:1
 * off the page under the default theme and Matrix. And a secondary filled with the surface itself
 * is near black under both, where the shadow did not show, so a sunk one lies on the hover colour,
 * with the shadow whole. Glass softens the edge and lets the page through the fill, where the
 * shadow shows by itself.
 */
const sink = css`
    --ui-fx-floor: light-dark(
        ${reference('--ui-color-surface-control')},
        var(--ui-fx-bed, ${reference('--ui-color-surface-control')})
    );
    --ui-fx-lip: 55%;
    box-shadow: inset 0 2px 5px light-dark(rgb(0 0 0 / 0.35), rgb(0 0 0 / var(--ui-fx-sunk, 0.7)));
`;

/** A secondary's fill where nothing gives it another: as it rests, or what a sunk one lies on. */
const restFill = css`var(--ui-fx-floor, ${reference('--ui-color-surface-control')})`;

/** The colour a button's edge is in, whatever moment chose it. */
const rim = css`var(--ui-fx-rim, ${reference('--ui-color-border-button')})`;

/** The accent moved toward a primary's label, which stands off the fill the accent is. */
const offPrimary = css`color-mix(
    in oklab,
    ${reference('--ui-color-accent')},
    ${reference('--ui-color-primary-contrast')} 40%
)`;

/**
 * The accent three fifths of the way to a pole, white where it is darker than `turn`. Text rather
 * than a sheet, so one a mutant empties draws a colour no engine knows, which a test notices, where
 * the `css` tag would refuse it and take the import down.
 */
const farFrom = (turn: number): string => {
    const accent = String(reference('--ui-color-accent'));

    return `color-mix(in oklab, ${accent}, ${farPole(accent, turn)} 60%)`;
};

/**
 * What a line on the edge of a filled button is drawn in: the accent moved away from the page, as a
 * secondary button's is and further, since the fill is the accent already — to black on a light
 * page and to white on a dark one. It lies between the fill and what is round the button, so it has
 * to stand off both. Toward the label, which stands off the fill best, it came to the colour of the
 * ring a glowing theme lights there, and the glow seemed to run into the button: 1.14:1 off
 * Matrix's ring on a dark primary, 1.05 on the danger button beside it and 1.03 on the light
 * scheme's. An accent with no room that way goes the other: one near black on a light page or near
 * white on a dark one, as the default theme's is for a reader who asks for more contrast.
 */
const offPage = unsafeCSS(`light-dark(${farFrom(0.03)}, ${farFrom(0.75)})`);

/**
 * What the light on the edge of a filled button or a full control is drawn in: away from the page as
 * a line there is, and on a dark one all the way, to white itself, since a fill is bright there and
 * has half as far to go. Toward the label or the mark, a danger button's on a light page went to a
 * pink that hardly showed on its red, and not at all on the edge Glass gives it, and on a dark page
 * the light came to the colour of the ring a glowing theme lights.
 */
const lightOffPage = unsafeCSS(
    `light-dark(${farFrom(0.03)}, ${farPole(String(reference('--ui-color-accent')), 0.75)})`,
);

/** What the inner light is lit in: the accent, unless what draws it names another. */
const innerLight = css`var(--ui-fx-inner, ${reference('--ui-color-accent')})`;

/**
 * The inner light: a line of the accent along the inside of the boundary, and its light from it.
 * Over the primary's fill, which is the accent already, the accent is moved toward the label: in
 * the accent itself, over a fill that is the accent, none of it showed — measured for RFC 0004.
 */
const inner = css`inset 0 0 0 1px ${innerLight},
    inset 0 0 0.75rem 0.125rem rgb(from ${innerLight} r g b / 0.5)`;

/** The halo: a soft band of the accent round the button. */
const halo = css`0 0 0 0.5rem rgb(from ${reference('--ui-color-accent')} r g b / 0.16)`;

/**
 * The reference's spring, which a press lets go on: a `linear()` curve, which passes its rest and
 * comes back as no `cubic-bezier()` can, settled by four fifths of the way.
 */
const spring = css`linear(0, 0.38 8%, 0.83 17%, 1.06 24%, 1.13 30%, 1.08 39%, 0.99 51%, 0.97 62%, 1 82%, 1)`;

/**
 * The sheen a shimmer sweeps across a button, over the label it passes under: the accent with a
 * fifth of the pole further from that label mixed in, at half its strength. The accent alone, or
 * the primary's fill lightened as the prototype drew it, took the label under its 4.5:1 at the
 * sheen's peak — 2.42:1 on the default palette's primary, 3.65 on Matrix's dark secondary and 4.48
 * on Glass's dark primary, measured for this button. A fifth of the far pole keeps every label at
 * 5.64:1 or more, and leaves the band 1.48:1 or more from the fill under Glass, whose taste sweeps
 * it.
 */
const sheenOnPrimary = css`rgb(
    from color-mix(
            in oklab,
            ${reference('--ui-color-accent')},
            ${unsafeCSS(farPole(String(reference('--ui-color-primary-contrast'))))} 20%
        )
        r g b / 0.5
)`;

/**
 * The sheen over a button whose fill is the accent itself, as a primary's, a danger button's and a
 * pressed toggle's are until a theme fills them apart: `lightOn()` in src/tokens.ts. The accent and
 * a fifth of a pole do not show there, however strong: at the ripple's 0.32 they stood 1.15:1 off
 * the default palette's primary, 1.07 in the dark, and 1.01 off Matrix's.
 */
const sheenOnItself = unsafeCSS(lightOn('--ui-color-accent'));

/**
 * The shimmer's picture: a sheen of `--ui-fx-glint` ten degrees off upright and three quarters as wide
 * as the button, where `--ui-fx-shimmer` has it, from before the button's start to past its end.
 */
const shimmer = css`
    background-image: linear-gradient(
        100deg,
        transparent 35%,
        var(--ui-fx-glint) 50%,
        transparent 65%
    );
    background-size: 250% 100%;
    background-repeat: no-repeat;
    background-position: var(--ui-fx-shimmer) 0;
`;

/**
 * The flood: a circle of the button's ink from where the pointer came in — src/flood.ts writes where
 * — out toward the farthest corner as far as `--ui-fx-flood` has it.
 */
const flooded = css`radial-gradient(
    circle farthest-corner at var(--ui-fx-flood-x) var(--ui-fx-flood-y),
    var(--ui-fx-ink) calc(var(--ui-fx-flood) * (100% + 2px) - 1px),
    transparent calc(var(--ui-fx-flood) * (100% + 2px))
)`;

/**
 * What the flood brings a primary: its hover colour, and where a theme lets the page through that, the
 * same moved toward the label by three quarters of what it lets through. The flood lies over the fill
 * rather than in its place, so the two add up: over Glass's the page shows less, which goes toward the
 * label, and the hover colour goes away from it, and they came to what was there — 1.00 to 1.11:1 off
 * the fill, which nobody would see, against 1.26 to 1.48 moved. The way the lights under the label go
 * there too, and what the flood brings a secondary.
 */
const floodOnPrimary = css`oklab(
    from ${reference('--ui-color-primary-hover')}
        calc(l + (clamp(0, (0.56 - l) * 1000, 1) - l) * (1 - alpha) * 0.75) a b / alpha
)`;

/**
 * The swell a breath and the neon run on: out over a loop's period and back over another, for as long
 * as the pointer rests there. Held where it is rather than taken away as the pointer leaves, so what
 * it draws lets go from there; and while a press holds, so the button keeps under the pointer that
 * pressed it the size it had.
 */
const swell = css`ui-swell ${reference('--ui-duration-loop')} ${reference('--ui-easing-state')}
    ${reference('--ui-iteration-loop')} alternate var(--ui-fx-stir, paused)`;

/**
 * How many rounds a loop runs at the focus, where it settles: a host's count, and one more where that
 * is odd, so a swell always comes back to where it started, and a hue to its own.
 */
const rounds = css`round(up, ${reference('--ui-iteration-settle')}, 2)`;

/** The time they take together. */
const settling = css`calc(${reference('--ui-duration-loop')} * ${rounds})`;

/**
 * How far what goes round the edge has to go yet, in turns, below nothing: what its animation says,
 * times the turns that animation is for, which is one for the pointer and all of them for the focus. A
 * product rather than keyframes that count them, since Firefox takes a registered number from one
 * keyframe to the next in a single step where either is written with a `var()` — measured.
 */
const going = 'var(--ui-fx-turn) * var(--ui-fx-laps, 1)';

/**
 * How strong a light that goes round is: whole until the last eighth of a turn before it settles, out
 * over that, and nothing at no turn at all, so one the collapse took is not left standing at the top of
 * the button. What goes round without end never comes to it.
 */
const strength = `min(1, ${going} * -8)`;

/**
 * The neon: a lit line of the accent round the button, as a tube is, and a glow from it that swells
 * from close round it to a wide halo and back, `light` of its strength. Written out from the one
 * number that swells, rather than as the two shadows an engine would go between, so another number
 * brings it in and out: as it leaves, Chromium starts a transition of the shadow from what it would be
 * without the animation, so one left to the shadow's own transition was out at once — measured.
 *
 * Text rather than a sheet, for the reason {@link farFrom} gives.
 */
const neon = (light: string): string => {
    const lit = (alpha: string): string =>
        `rgb(from ${String(reference('--ui-color-accent'))} r g b / calc((${alpha}) * ${light}))`;

    return [
        `0 0 0 1px ${lit('1')}`,
        `0 0 calc(4px + 4px * var(--ui-fx-swell)) calc(1px + 1px * var(--ui-fx-swell)) ${lit('0.7 + 0.3 * var(--ui-fx-swell)')}`,
        `0 0 calc(10px + 14px * var(--ui-fx-swell)) calc(2px + 4px * var(--ui-fx-swell)) ${lit('0.35 + 0.15 * var(--ui-fx-swell)')}`,
    ].join(', ');
};

/** The breath: a light of the accent that comes and goes round the button, wider as it strengthens. */
const breath = css`0 0 calc(15px * var(--ui-fx-swell))
    rgb(from ${reference('--ui-color-accent')} r g b / calc(var(--ui-fx-swell) * var(--ui-fx-lit)))`;

/**
 * How much larger the focus's breath draws the button. By numbers of its own, so the pointer's lets go
 * from where it was while this one comes in; and beside whatever the pointer turns or swells the
 * button by, since an element has one transform.
 */
const heaved = css`scale(calc(1 + 0.06 * var(--ui-fx-swell-focus) * var(--ui-fx-held-focus)))`;

/**
 * A colour of what goes round the edge, `by` degrees round the hue wheel from the accent's own: as
 * strong as `alpha` says whatever the accent lets through, at one lightness on each page, and at a
 * chroma past what a screen shows, which the three engines clip alike — measured for RFC 0004.
 *
 * Text rather than a sheet, for the reason {@link farFrom} gives.
 */
const hued = (by: string, alpha: string): string =>
    `light-dark(${['0.66', '0.8']
        .map(
            (light) =>
                `oklch(from ${String(reference('--ui-color-accent'))} ${light} 0.25 calc(h + ${by}) / ${alpha})`,
        )
        .join(', ')})`;

/**
 * The light that runs round the edge, the orbit's and the comet's: a tail in the accent's own hue,
 * fading to nothing behind it, and a head that goes on round the hue wheel from there. Over a fill of
 * the accent the hues nearest the fill's are at the light's two ends, and the hue opposite it in the
 * middle of the head. Mixed round the wheel rather than across it, so the colours between two hues
 * are as strong as the two.
 */
const running = unsafeCSS(
    `conic-gradient(in oklch from calc(${going} * 1turn), transparent 0 55%, ${hued('0', strength)} 75%, ${[
        '30',
        '90',
        '150',
        '210',
        '270',
        '330',
    ]
        .map((by, at) => `${hued(by, strength)} ${String(78.5 + 3.5 * at)}%`)
        .join(', ')}, transparent)`,
);

/** The band whole, its hue as far round the wheel from the accent's own as it has turned. */
const rainbowed = unsafeCSS(`linear-gradient(${hued(`${going} * 360`, '1')} 0 0)`);

/**
 * The focus ring's colour, as far round the wheel from its own as it has turned: half a turn a round,
 * as the band's at the focus. As strong as the band's, and darker on a light page, where the band's
 * colours stand as little as 2.38:1 off white and a ring owes 3:1 in every one of them; darker still
 * where a theme's own ring is, as Glass's is for the darker pages it holds over. A ring of no colour
 * has none to turn and stays as it is, as the black and the white one do that a palette gives a reader
 * who asks for more contrast.
 */
const ringed = unsafeCSS(
    `light-dark(${['min(l + 0.1, 0.55)', '0.8']
        .map(
            (light) =>
                `oklch(from ${String(reference('--ui-color-focus'))} calc(l + (${light} - l) * min(1, c * 100)) calc(0.25 * min(1, c * 100)) calc(h + var(--ui-fx-turn) * ${String(rounds)} * 180))`,
        )
        .join(', ')})`,
);

/** The sheen over a secondary button, whose label is the text. */
const sheenOverSurface = css`rgb(
    from color-mix(
            in oklab,
            ${reference('--ui-color-accent')},
            ${unsafeCSS(farPole(String(reference('--ui-color-text'))))} 20%
        )
        r g b / 0.5
)`;

// Stryker disable all: these properties are registered once, at import, in the page's one registry —
// so in the warm process Stryker switches mutants in, the original registration stands before any
// mutant is active, and none of them changes what a test can see. Outside the runner's reach, not an
// equivalent mutant.
for (const [name, syntax, initialValue, inherits = false] of [
    // What the shimmer moves its sheen through, its own, so a picture the layer already paints stays
    // where it is; and how far round the edge the trace is drawn. Registered, so each moves rather
    // than jumps.
    ['--ui-fx-shimmer', '<percentage>', '150%'],
    ['--ui-fx-trace', '<angle>', '0deg'],
    // How far a breath has swelled; how far round the edge a light or its hue has gone, in turns;
    // and how much there is of what the pointer does to the button's shape, and of a light held
    // there, which bring each in and let it go. The focus's own, where both are the button's.
    ['--ui-fx-swell', '<number>', '0'],
    ['--ui-fx-swell-focus', '<number>', '0'],
    ['--ui-fx-turn', '<number>', '0'],
    ['--ui-fx-held', '<number>', '0'],
    ['--ui-fx-held-focus', '<number>', '0'],
    ['--ui-fx-lit', '<number>', '0'],
    // How strongly the pointer tilts the button, and how far each way.
    ['--ui-fx-tilt', '<number>', '0'],
    ['--ui-fx-tilt-x', '<number>', '0'],
    ['--ui-fx-tilt-y', '<number>', '0'],
    // How far the flood has spread, in what colour, and where from; the colour is a spotlight's too.
    // The point is written on the button and moves on the layer the circle is drawn on, so it is
    // handed down.
    ['--ui-fx-flood', '<number>', '0'],
    ['--ui-fx-ink', '<color>', 'transparent'],
    ['--ui-fx-flood-x', '<percentage>', '50%', true],
    ['--ui-fx-flood-y', '<percentage>', '50%', true],
] as const) {
    try {
        CSS.registerProperty({ name, syntax, inherits, initialValue });
    } catch {
        // Registered already, by another copy of this package on the page, which stands.
    }
}
// Stryker restore all

/**
 * The cast: the pointer as a light, the shadow falling away from it the further the further the
 * pointer is from the middle, and on a dark page, where a shadow barely shows, the light spilling
 * round the side the pointer is on — as strong as the pointer is near, at half the card's size.
 */
const cast = css`calc(var(--ui-fx-pointer-nx, 0) * -0.5rem)
        calc(var(--ui-fx-pointer-ny, 0) * -0.5rem + 0.25rem) 0.875rem -0.125rem
        light-dark(
            rgb(0 0 0 / calc(0.3 * var(--ui-fx-pointer-near, 0))),
            rgb(0 0 0 / calc(0.85 * var(--ui-fx-pointer-near, 0)))
        ),
    calc(var(--ui-fx-pointer-nx, 0) * 0.75rem) calc(var(--ui-fx-pointer-ny, 0) * 0.75rem) 1.5rem
        0.125rem
        light-dark(
            transparent,
            rgb(from ${reference('--ui-color-accent')} r g b / calc(0.35 * var(--ui-fx-pointer-near, 0)))
        )`;

/**
 * The spotlight: the sheen's light where the pointer is, at 0.24 at most, fading out over 4rem and as
 * strong as the pointer is near.
 */
const spotlight = css`radial-gradient(
    circle 4rem at var(--ui-fx-pointer-x, -999px) var(--ui-fx-pointer-y, -999px),
    rgb(from var(--ui-fx-sheen) r g b / calc(var(--ui-fx-pointer-near, 0) * min(alpha, 0.24))),
    transparent
)`;

/**
 * The scan's band, lit along its middle: the sheen's light at 0.45 at most, a tenth under the
 * sheen's own over a surface, since the band crosses the hover colour too, where that strength took
 * a secondary button's label on Matrix's dark page to 4.42:1 and this leaves it 4.84.
 */
const beam = css`linear-gradient(
    transparent,
    rgb(from var(--ui-fx-sheen) r g b / min(alpha, 0.45)),
    transparent
)`;

/**
 * The ripple: a circle of the sheen's light from where the press landed, as far out toward the
 * farthest corner as it has spread — src/ripple.ts spreads it — and faded to nothing as it gets
 * there. How strong it starts is the button's to say: 0.32 over a surface, as RFC 0004's prototype
 * drew it, and the whole of the light over a fill, where 0.32 stood no more than 1.30:1 off Glass's
 * primary and read as too little.
 */
const ripple = css`radial-gradient(
    circle farthest-corner at var(--ui-fx-ripple-x) var(--ui-fx-ripple-y),
    rgb(
            from var(--ui-fx-sheen) r g b /
                calc((1 - var(--ui-fx-ripple)) * min(alpha, var(--ui-fx-ripple-light)))
        )
        calc(var(--ui-fx-ripple) * 100%),
    transparent calc(var(--ui-fx-ripple) * 100% + 1px)
)`;

/**
 * How long each effect that plays once plays, and along which curve: what follows its name in an
 * animation, whichever moment plays it.
 */
const runs = {
    heartbeat: css`calc(${reference('--ui-duration-effect')} * 1.5) ${reference('--ui-easing-state')}`,
    rubber: css`
        ${reference('--ui-duration-flourish')} linear
    `,
    flip: css`calc(${reference('--ui-duration-flourish')} * 1.5) ${reference('--ui-easing-enter')}`,
    glitch: css`
        ${reference('--ui-duration-effect')} linear
    `,
    /** What crosses the button, or leaves it slowly. */
    crossing: css`
        ${reference('--ui-duration-flourish')} ${reference('--ui-easing-state')}
    `,
    /** What leaves the button at speed. */
    leaving: css`
        ${reference('--ui-duration-flourish')} ${reference('--ui-easing-enter')}
    `,
} as const;

/**
 * The frames of a pulse: a ring of `colour` leaving the edge and fading. Text rather than a sheet, for
 * the reason {@link farFrom} gives.
 */
const pulsed = (colour: string): string => `
    from {
        box-shadow: 0 0 0 0 rgb(from ${colour} r g b / 0.5);
    }

    to {
        box-shadow: 0 0 0 12px rgb(from ${colour} r g b / 0);
    }
`;

/**
 * The frames of what plays once on the button itself or on a layer of it, each for every moment that
 * plays it, under a name of that moment's own: an element matches an animation by its name, so under
 * one name a press that starts what the pointer's arrival is still playing goes on from where that
 * was, rather than from its start — measured for RFC 0004.
 */
const frames = {
    /** heartbeat: two beats outward, the second smaller, from the size the button has and back to it.
     *  Down to the zoom's size between them where the pointer chose it, since a press can land that far
     *  out, and one let go there while the button was smaller would be no click. */
    heartbeat: css`
        28%,
        70% {
            scale: var(--ui-fx-zoom, 1);
        }

        14% {
            scale: 1.24;
        }

        42% {
            scale: 1.18;
        }
    `,
    /** rubber: stretched and squashed by turns, each less than the last, like something soft that was
     *  hit. */
    rubber: css`
        30% {
            scale: 1.25 0.75;
        }

        40% {
            scale: 0.75 1.25;
        }

        50% {
            scale: 1.15 0.85;
        }

        65% {
            scale: 0.95 1.05;
        }

        75% {
            scale: 1.05 0.95;
        }
    `,
    /**
     * flip-vertical and flip-horizontal: turned in from edge-on, top over bottom or side over side,
     * swinging past its face and back, less each time, until it settles. The ring, a theme's glow and
     * the edge are the button's, so they turn with it. As deep as ten times the side that turns, which
     * src/play.ts hands over: at one depth for every button, a wide one turning side over side came at
     * the reader three times its own height — measured for RFC 0004.
     */
    vertical: css`
        from {
            transform: perspective(calc(var(--ui-fx-height) * 10)) rotateX(90deg);
        }

        40% {
            transform: perspective(calc(var(--ui-fx-height) * 10)) rotateX(-20deg);
        }

        70% {
            transform: perspective(calc(var(--ui-fx-height) * 10)) rotateX(10deg);
        }

        90% {
            transform: perspective(calc(var(--ui-fx-height) * 10)) rotateX(-5deg);
        }

        to {
            transform: perspective(calc(var(--ui-fx-height) * 10)) rotateX(0deg);
        }
    `,
    horizontal: css`
        from {
            transform: perspective(calc(var(--ui-fx-width) * 10)) rotateY(90deg);
        }

        40% {
            transform: perspective(calc(var(--ui-fx-width) * 10)) rotateY(-20deg);
        }

        70% {
            transform: perspective(calc(var(--ui-fx-width) * 10)) rotateY(10deg);
        }

        90% {
            transform: perspective(calc(var(--ui-fx-width) * 10)) rotateY(-5deg);
        }

        to {
            transform: perspective(calc(var(--ui-fx-width) * 10)) rotateY(0deg);
        }
    `,
    /** glitch: the button jumps, and its label splits into the danger and the info, RFC 0004's glitch
     *  colours, as an icon's does. */
    glitch: css`
        0%,
        100% {
            transform: none;
        }

        20% {
            transform: translate(-4px, 2px) skewX(-5deg);
            text-shadow: 2px -2px ${reference('--ui-color-danger')};
        }

        40% {
            transform: translate(4px, -2px) skewX(5deg);
            text-shadow: -2px 2px ${reference('--ui-color-info')};
        }

        60% {
            transform: translate(-2px, -2px) skewX(0deg);
        }

        80% {
            transform: translate(2px, 2px) skewX(3deg);
        }
    `,
    /** scan: a thin band of light across the button from above it to below it, two fifths of its height
     *  and never more than a rem. */
    scan: css`
        from {
            background: ${beam} 0 -1rem / 100% min(40%, 1rem) no-repeat;
        }

        to {
            background: ${beam} 0 calc(100% + 1rem) / 100% min(40%, 1rem) no-repeat;
        }
    `,
    /** burst: the focus's light, thrown twice as far. */
    burst: css`
        from {
            box-shadow: 0 0 0 0 rgb(from ${reference('--ui-color-accent')} r g b / 0.8);
        }

        to {
            box-shadow: 0 0 30px 20px rgb(from ${reference('--ui-color-accent')} r g b / 0);
        }
    `,
    /** pulse: in the accent, for the pointer and a press. */
    pulse: unsafeCSS(pulsed(String(reference('--ui-color-accent')))),
    /** And in the focus ring's own colour for the focus: out across the ring, which is there at once,
     *  and past it, so it adds to the ring and never stands in for it. */
    ringed: unsafeCSS(pulsed(String(reference('--ui-color-focus')))),
    /** explode: a ring from the edge out to 3rem, blurring further as it goes. Gone by nine tenths: the
     *  last tenth only brings the blur back down. */
    explode: css`
        from {
            outline-offset: -4px;
            opacity: 1;
            filter: blur(4px);
        }

        40% {
            opacity: 0.85;
        }

        90% {
            opacity: 0;
            filter: blur(16px);
        }

        to {
            outline-offset: 3rem;
            opacity: 0;
            filter: blur(0);
        }
    `,
} as const;

/**
 * The focus ring asked for `none` while a light the focus throws, or sends round, says where the
 * focus is: out of sight, and back over the last quarter of the time it is given.
 */
const aside = {
    frames: css`
        from,
        75% {
            outline-color: transparent;
        }
    `,
    /** Beside what the focus throws: two thirds of a flourish, when that has left the control. */
    thrown: css`ui-ring-aside calc(${reference('--ui-duration-flourish')} * 2 / 3) linear`,
} as const;

/**
 * The explode's ring as it is drawn on the edge's layer, whose band is put away while it flies, back
 * on the button's own edge where the comet's stood off it. One list for every moment: with a rule for
 * each, a press's ring cancelled the arrival's, which started over once the press's was gone; and what
 * the pointer turns round the edge is first in it, so it goes on underneath.
 */
const ring = css`
    content: '';
    inset: -1px;
    border-radius: inherit;
    background: none;
    box-shadow: none;
    -webkit-mask: none;
    mask: none;
    outline: 8px solid ${reference('--ui-color-accent')};
    opacity: 0;
    animation:
        var(--ui-fx-run-hover-band, none), var(--ui-fx-run-hover-ring, none),
        var(--ui-fx-run-focus-ring, none), var(--ui-fx-run-press-ring, none);
`;

/**
 * A line drawn round the edge: the band whole, from the top, clockwise, as far round as
 * `--ui-fx-trace` has it. There at rest too, drawn no way round, so it goes on from wherever it is.
 */
const traced = css`
    content: '';
    background: conic-gradient(var(--ui-fx-line) var(--ui-fx-trace), transparent 0);
    opacity: 1;
    transition: --ui-fx-trace calc(${reference('--ui-duration-flourish')} * 1.5)
        ${reference('--ui-easing-move')};
`;

/**
 * The light on the edge where the edge is the button's own colour, faded by `--ui-fx-fade`; and on a
 * dark page, along its inside, a line of what `--ui-fx-shade` names. A button the accent fills names
 * the accent in shade: the fill is bright there, and white itself stood 2.5:1 off the default theme's
 * and 1.4:1 off Matrix's, where it stands 6.2:1 off that line at the least. 3px of the band rather
 * than 2, the light the outer two, and a mask that fades both alike. The line is a picture, which
 * forced colours drop: a colour they would force to the canvas's.
 */
const shaded = css`
    padding: 3px;
    background: linear-gradient(light-dark(transparent, var(--ui-fx-shade, transparent)) 0 0);
    box-shadow: inset 0 0 0 2px var(--ui-fx-band);
    -webkit-mask:
        var(--ui-fx-fade),
        linear-gradient(#000 0 0) content-box,
        linear-gradient(#000 0 0);
    -webkit-mask-composite: source-in, xor;
    mask:
        var(--ui-fx-fade) intersect,
        linear-gradient(#000 0 0) content-box exclude,
        linear-gradient(#000 0 0);
`;

/**
 * The comet's track, 3px wide and 2px clear of the button, over where the focus ring is drawn, so it
 * reads apart from any ring a theme draws on the edge.
 */
const track = css`
    inset: -6px;
    padding: 3px;
    border-radius: calc(${reference('--ui-radius')} + 5px);
    background: ${running};
`;

/**
 * A line of 2px along the bottom edge, of no length at rest. A picture on the band's layer rather than
 * a box of its own, so the button's corners cut it, whatever their radius, and the explode's ring,
 * drawn on the pointer's, is still round the button.
 */
const underlined = css`
    content: '';
    background: linear-gradient(var(--ui-fx-line) 0 0) bottom / 0 2px no-repeat;
    opacity: 1;
    transition: background-size ${reference('--ui-duration-effect')}
        ${reference('--ui-easing-enter')};
`;

/**
 * What plays on the button itself, one list for all of it, since an element plays one: the burst of
 * the focus first, whose light takes the place of the button's shadow; then the pointer's, then the
 * rest of the focus's, whose move wins over the pointer's, then the press's, which is drawn over both;
 * then the swells the pointer and the focus hold, which draw nothing themselves; and last the focus
 * ring's, on an outline no other moves. Each goes on from where it was as the others come and go. The
 * other lights are added to the shadow the button has rather than written over it, so what the pointer,
 * the focus or the press itself gave it stays under them; and they are the button's, so they are drawn
 * at the size a press holds it at.
 */
const playing = css`
    animation:
        var(--ui-fx-run-focus-shadow, none), var(--ui-fx-run-hover-move, none),
        var(--ui-fx-run-hover-shadow, none), var(--ui-fx-run-hover-border, none),
        var(--ui-fx-run-focus-move, none), var(--ui-fx-run-focus-border, none),
        var(--ui-fx-run-press-move, none), var(--ui-fx-run-press-shadow, none),
        var(--ui-fx-run-press-border, none), var(--ui-fx-run-hover-swell, none),
        var(--ui-fx-run-focus-swell, none), var(--ui-fx-run-focus-outline, none);
    animation-composition:
        replace, replace, add, add, replace, add, replace, add, add, replace, replace, replace;
`;

/**
 * The shockwave's line, on the dot laid under the button. Cut out where the button stands, so the
 * line comes from behind a fill that lets the page through as from behind any other. Uncut, it took
 * the label of a toggle pressed on Glass to 2.87:1, where the bloom's disc, less than half as strong,
 * leaves it 5.49 or more.
 */
const shockwave = css`
    clip-path: polygon(
        evenodd,
        -100vmax -100vmax,
        100vmax -100vmax,
        100vmax 100vmax,
        -100vmax 100vmax,
        -100vmax -100vmax,
        calc(50% - var(--ui-fx-width) / 2) calc(50% - var(--ui-fx-height) / 2),
        calc(50% + var(--ui-fx-width) / 2) calc(50% - var(--ui-fx-height) / 2),
        calc(50% + var(--ui-fx-width) / 2) calc(50% + var(--ui-fx-height) / 2),
        calc(50% - var(--ui-fx-width) / 2) calc(50% + var(--ui-fx-height) / 2),
        calc(50% - var(--ui-fx-width) / 2) calc(50% - var(--ui-fx-height) / 2)
    );
    outline: 2px solid ${reference('--ui-color-accent')};
    animation: ui-shockwave ${runs.leaving};
`;

/**
 * The span a button goes on answering over while a move takes the button from under the pointer: the
 * whole of its box, and that move undone, whichever moment plays it. Longer at its foot by twice the
 * pointer's lift, which a turn begun edge-on takes the span that far up by.
 */
const still = css`
    inset: -1px -1px calc(-1px - 2 * var(--ui-fx-lift, 0px));
    clip-path: none;
    animation:
        var(--ui-fx-run-hover-still, none), var(--ui-fx-run-focus-still, none),
        var(--ui-fx-run-press-still, none);
`;

/**
 * The spotlight over a field: the button's over a surface, as strong as `--ui-fx-light` says, which
 * comes with the pointer. What the field writes in the muted text takes some of the text in under it.
 */
const spotlitField = css`radial-gradient(
    circle 4rem at var(--ui-fx-pointer-x, -999px) var(--ui-fx-pointer-y, -999px),
    rgb(from ${sheenOverSurface} r g b / calc(var(--ui-fx-light, 0) * 0.24)),
    transparent
)`;

/**
 * The accent pushed toward the pole further from the page — darker on a light one, lighter on a
 * dark one — which the edge's band is drawn in over a surface, so it stands apart from an edge
 * that is the accent already, as a glowing theme's is.
 */
const far = css`light-dark(
    oklch(from ${reference('--ui-color-accent')} calc(l - 0.1) c h),
    oklch(from ${reference('--ui-color-accent')} calc(l + 0.2) c h)
)`;

/** The glow: a light of the accent, blurred round the button's boundary. */
const glow = css`0 0 0.75rem 0.125rem rgb(from ${reference('--ui-color-accent')} r g b / 0.5)`;

/**
 * The tint: a little of the accent in a secondary button's own fill. Held light in the light
 * scheme, which keeps the label's contrast where the hover colour's darkening would have spent
 * it, and at least 0.6 opaque over a fill a theme lets the page through, as Glass's is.
 */
const tint = css`light-dark(
    oklch(
        from color-mix(in oklab, ${restFill} 88%, ${reference('--ui-color-accent')})
            max(l, 0.98) c h / max(alpha, 0.6)
    ),
    oklch(
        from color-mix(in oklab, ${restFill} 90%, ${reference('--ui-color-accent')})
            l c h / max(alpha, 0.6)
    )
)`;

/**
 * The effects that move a field's shadow, its fill or its place, each by the moment it answers:
 * what a field's boundary transitions with once one of them is chosen. The burst, the flash and the
 * split are animations, which need none.
 */
const fieldMoves = [
    ['hover-fill', 'tint'],
    ['hover-shadow', 'raise'],
    ['hover-shadow', 'glow'],
    ['focus-fill', 'tint'],
    ['focus-shadow', 'raise'],
    ['focus-move', 'lift'],
] as const;

/**
 * The pointer arriving on a button: has its flood spread from there, spreads its ripple and plays what
 * the arrival starts, wherever its sheet chose any of them. Bound to the button's `pointerenter`,
 * which each engine sends once as the pointer arrives, whatever the button holds — measured. A finger
 * arrives only to press, and a pointer that comes in pressed is in the middle of a press or of a drag,
 * so neither plays anything, while the flood is there for any pointer the button answers as under it.
 */
export function entered(event: PointerEvent): void {
    flood(event, 'enter');

    if (event.pointerType !== 'touch' && event.buttons === 0) {
        spread(event, 'enter');
        play(event.currentTarget as HTMLElement, 'enter');
    }
}

/**
 * The focus arriving on a button: flies the page's ring there, has its flood spread from the middle,
 * spreads its ripple, plays what the arrival starts and begins what loops while the focus stays,
 * wherever its sheet chose any of them. Bound to the button's `focus`, and the sheet chooses them only
 * while the reader can see the focus, so a click's focus plays nothing.
 */
export function focused(event: FocusEvent): void {
    const control = event.currentTarget as HTMLElement;

    arrive(event);
    flood(event, 'focus');
    spread(event, 'focus');
    play(control, 'focus');
    stay(control);
}

/**
 * A press on a button: breaks it, spreads its ripple, plays what a press's landing starts and
 * throws what it throws, wherever its sheet chose any of them. One listener for them all, bound to
 * the button's `pointerdown` and `keydown`, since a template binds one listener to an event.
 * <kbd>Space</kbd> presses no link the button renders, since the platform follows a link on
 * <kbd>Enter</kbd> alone and scrolls the page on <kbd>Space</kbd>.
 */
export function pressed(event: PointerEvent | KeyboardEvent): void {
    if (event.currentTarget instanceof HTMLAnchorElement && (event as KeyboardEvent).key === ' ') {
        return;
    }

    press(event);

    if (landed(event)) {
        const control = event.currentTarget as HTMLElement;

        spread(event, 'press');
        play(control, 'press');
        scatter(control);
    }
}

/**
 * A press on a button let go, on the click it made: plays what its sheet starts there, which is what
 * takes the button from under the pointer. Bound to the button's `click`.
 */
export function clicked(event: MouseEvent): void {
    play(event.currentTarget as HTMLElement, 'click');
}

/**
 * The guard every rule a button answers the reader with carries: a button that can be used, which
 * is neither disabled nor marked `aria-disabled` by the page, RFC 0010's. The second keeps its tab
 * stop, so a rule written for the focus carries the guard too, where a disabled button, which no
 * focus reaches, never needed it there. One selector list in one `:not()`, so it weighs what
 * `:not(:disabled)` did where it takes that guard's place; a rule for the focus takes it inside
 * `:where()`, which weighs nothing, so no rule's place in the cascade moves — measured, as the
 * shimmer's sweep drawn over the ripple it gives way to once the guard had weighed on it.
 */
export const usable = unsafeCSS(":not(:disabled, [aria-disabled='true'])");

/**
 * The sheet of a button's effects, for the component whose tag less `ui-` is `component`: each
 * effect drawn under that component's query, so its own taste reaches it.
 *
 * Built once for each component, as the component is defined. A function, where the note on
 * `drawn` below keeps helpers out of the sheet, and safe where that helper was not: emptied by a
 * mutant, it hands Lit no sheet rather than handing the `css` tag an undefined, so the import stands
 * and the component fails as it renders, which every test that renders one notices.
 *
 * `control` is the selector the component's control answers to: a `<button>`, unless the component
 * renders a link in its place too, as `<ui-button>` does where it is given an address, and names
 * `:is(button, a)`, which weighs what the type does, so no rule's place in the cascade moves.
 */
export function buttonEffects(
    component: string,
    control: CSSResult = unsafeCSS('button'),
): CSSResult {
    /**
     * The condition one of the effects is drawn under, by moment and effect, and what the host
     * reads each moment's choice in, once for all of them.
     *
     * Each rule below wraps a condition in `unsafeCSS` where it uses it, rather than through a
     * helper of its own: a helper whose body a mutant empties hands the `css` tag an undefined,
     * which it refuses, and the import goes down with it, which the runner grades as a survivor —
     * measured, on `src/button.ts`'s first run.
     */
    const { drawn, reads, chosen } = choices(component, [
        'hover-fill',
        'hover-move',
        'hover-shadow',
        'hover-border',
        'focus-ring',
        'focus-fill',
        'focus-shadow',
        'focus-move',
        'focus-border',
        'press-fill',
        'press-move',
        'press-shadow',
        'press-border',
    ]);

    /** True wherever any of those is chosen, by a consumer or a taste. */
    const moving = unsafeCSS(moves.map(([moment, effect]) => drawn(moment, effect)).join(' or '));

    /** Where any of them sinks the button. */
    const sinking = unsafeCSS(
        (['hover-shadow', 'focus-shadow', 'press-shadow'] as const)
            .map((moment) => drawn(moment, 'sink'))
            .join(' or '),
    );

    /** Where the fill under the pointer is the tint. */
    const pointerTint = unsafeCSS(drawn('hover-fill', 'tint'));

    /**
     * Where the pointer leaves the fill as it rests: `none`, and the spotlight, the ripple, the scan,
     * the blur and the shimmer, whose light or glass is the pointer's answer in the hover colour's
     * place, and the flood, which brings that colour itself. Parenthesised whole, so it can be joined
     * to another condition by `and`.
     */
    const pointerRest = unsafeCSS(
        `(${['none', 'spotlight', 'ripple', 'scan', 'blur', 'shimmer', 'flood']
            .map((effect) => drawn('hover-fill', effect))
            .join(' or ')})`,
    );

    /** Where the fill at the focus is the hover colour. */
    const focusHighlight = unsafeCSS(drawn('focus-fill', 'highlight'));

    /** Where it is the tint. */
    const focusTint = unsafeCSS(drawn('focus-fill', 'tint'));

    /** Where it floods. */
    const focusFlood = unsafeCSS(drawn('focus-fill', 'flood'));

    /**
     * Where the focus leaves the fill as it rests, whatever the pointer gave it: the spotlight, whose
     * light takes the hover colour's place there as the pointer's does, and the flood, which brings
     * that colour itself. Parenthesised whole, so it can be joined to another condition by `and`.
     */
    const focusRest = unsafeCSS(
        `(${['spotlight', 'flood'].map((effect) => drawn('focus-fill', effect)).join(' or ')})`,
    );

    /** Where the pointer or the focus does. Parenthesised whole, so it can be joined by `and`. */
    const flooding = unsafeCSS(`(${drawn('hover-fill', 'flood')} or ${String(focusFlood)})`);

    /**
     * Where a press brings no colour of its own: `none`, and the ripple and the scan, whose circle
     * and band are the press's answer in the pressed colour's place. Parenthesised whole, so it can
     * be joined to another condition by `and`.
     */
    const pressRest = unsafeCSS(
        `(${['none', 'ripple', 'scan'].map((effect) => drawn('press-fill', effect)).join(' or ')})`,
    );

    /**
     * Where a press goes to the pressed colour, with the band or the circle an arrival left perhaps
     * still there, the pointer's or the focus's.
     */
    const outshone = unsafeCSS(
        `(${(['hover-fill', 'focus-fill'] as const)
            .flatMap((moment) => ['scan', 'ripple'].map((effect) => drawn(moment, effect)))
            .join(' or ')}) and (not ${String(pressRest)})`,
    );

    /** Where the pointer or the focus holds the inner light. */
    const lining = unsafeCSS(
        (['hover-shadow', 'focus-shadow'] as const)
            .map((moment) => drawn(moment, 'inner'))
            .join(' or '),
    );

    /**
     * Where a theme gives a button a lift, which another shadow can be written over: at `none`, as it is
     * until a theme does, the list it stands in is no shadow at all.
     */
    const lifted = unsafeCSS(
        'style(--ui-elevation-button) and (not style(--ui-elevation-button: none))',
    );

    /**
     * Where a choice for the pointer's shadow takes the place of the glow a theme lights a button
     * with under the pointer, which is that moment's answer from before effects existed: `none`
     * among them, since `none` is nothing.
     */
    const pointerShadow = unsafeCSS(
        ['none', 'raise', 'sink', 'halo', 'glow', 'inner', 'cast', 'burst', 'neon', 'breathe']
            .map((effect) => drawn('hover-shadow', effect))
            .join(' or '),
    );

    /**
     * Where the edge under the pointer is left as it rests: `none`, and each of the others, whose
     * line, band or light is the pointer's answer in the place of the edge a theme gives the pointer.
     */
    const pointerBorder = unsafeCSS(
        [
            'none',
            'accent',
            'edge',
            'trace',
            'underline',
            'sweep',
            'rainbow',
            'orbit',
            'comet',
            'pulse',
            'explode',
            'shockwave',
            'bloom',
        ]
            .map((effect) => drawn('hover-border', effect))
            .join(' or '),
    );

    /** Where a button's edge is its own colour, the fill's or the text's, for no theme softens it. */
    const unsoftened = unsafeCSS(
        '((not style(--ui-color-border-button)) or style(--ui-color-border-button: currentColor))',
    );

    /** Where the pointer or the focus draws a line along the button's bottom edge. */
    const lined = (moment: 'hover-border' | 'focus-border'): string =>
        ['underline', 'sweep'].map((effect) => drawn(moment, effect)).join(' or ');

    /** Where both draw the same one of those, or both the line round the edge. */
    const shared = (effect: 'trace' | 'underline' | 'sweep'): string =>
        `(${drawn('hover-border', effect)} and ${drawn('focus-border', effect)})`;

    /** The button under a pointer resting on it, unless the reader can see the focus on it, which wins. */
    const pointed = unsafeCSS(
        `${String(control)}${String(usable)}:hover:where(:not(:focus-visible))`,
    );

    /** The same, weighing no more than the button that can be used, so what comes after it is drawn over it. */
    const rested = unsafeCSS(
        `${String(control)}${String(usable)}:where(:hover:not(:focus-visible))`,
    );

    /** Where the pointer turns something round the edge for as long as it rests: a hue, or a light. */
    const turning = unsafeCSS(
        ['rainbow', 'orbit', 'comet'].map((effect) => drawn('hover-border', effect)).join(' or '),
    );

    /** Where it keeps something going round the edge, or across the fill. */
    const rolling = unsafeCSS(`${String(turning)} or ${drawn('hover-fill', 'shimmer')}`);

    /** Where the pointer lights the button from round it by a number that swells and settles. */
    const lighting = unsafeCSS(
        ['neon', 'breathe'].map((effect) => drawn('hover-shadow', effect)).join(' or '),
    );

    /** Where that number runs, for those lights or for the button's own size. */
    const swelling = unsafeCSS(`${String(lighting)} or ${drawn('hover-move', 'breathe')}`);

    /** Where the focus turns something round the edge, and where it lights it. */
    const focusTurning = unsafeCSS(
        ['rainbow', 'orbit', 'comet'].map((effect) => drawn('focus-border', effect)).join(' or '),
    );
    const focusBand = unsafeCSS(`${String(focusTurning)} or ${drawn('focus-border', 'edge')}`);

    /** Where it lights the button from round it by a number that swells and settles. */
    const focusLighting = unsafeCSS(
        ['neon', 'breathe'].map((effect) => drawn('focus-shadow', effect)).join(' or '),
    );

    /** Where that number runs, for those lights or for the button's own size. */
    const focusSwelling = unsafeCSS(
        `${String(focusLighting)} or ${drawn('focus-move', 'breathe')}`,
    );

    /** Where the focus ring is drawn inside the button. */
    const ringInset = unsafeCSS(drawn('focus-ring', 'inset'));

    /** Where a press draws the button smaller. */
    const squeezed = unsafeCSS(
        ['squish', 'spring'].map((effect) => drawn('press-move', effect)).join(' or '),
    );

    /** Where that takes an edge of the button from under the pointer, or the pointer's own move does. */
    const withdrawn = unsafeCSS(
        `${String(squeezed)} or ${drawn('hover-move', 'lift')} or ${drawn('hover-move', 'magnetic')}`,
    );

    /**
     * Where a circle spreads from where a press lands, from where the pointer comes in or from the
     * middle as the focus arrives.
     */
    const rippling = unsafeCSS(
        (['press-fill', 'hover-fill', 'focus-fill'] as const)
            .map((moment) => drawn(moment, 'ripple'))
            .join(' or '),
    );

    /** Where a move that takes the button from under the pointer is chosen for `moment`. */
    const taken = (moment: 'hover-move' | 'focus-move' | 'press-move'): string =>
        ['rubber', 'flip-vertical', 'flip-horizontal', 'glitch']
            .map((effect) => drawn(moment, effect))
            .join(' or ');

    /** Where one of them is a turn in depth. */
    const turned = (moment: 'hover-move' | 'focus-move' | 'press-move'): string =>
        ['flip-vertical', 'flip-horizontal'].map((effect) => drawn(moment, effect)).join(' or ');

    /**
     * Where what plays once writes the button's transform, which the pointer's tilt and its breath do
     * too, and the focus's breath.
     */
    const twisted = (moment: 'hover-move' | 'focus-move' | 'press-move'): string =>
        ['flip-vertical', 'flip-horizontal', 'glitch']
            .map((effect) => drawn(moment, effect))
            .join(' or ');

    /**
     * Where an arrival, the pointer's or the focus's, plays once — but for the rings below, for the
     * ripple, and for the bursts: the focus's plays by the sheet alone.
     */
    const arriving = (arrival: 'hover' | 'focus'): string =>
        [
            drawn(`${arrival}-fill`, 'scan'),
            drawn(`${arrival}-move`, 'heartbeat'),
            taken(`${arrival}-move`),
            drawn(`${arrival}-border`, 'pulse'),
        ].join(' or ');

    /** Where an arrival throws a ring out past the button. */
    const ringing = (arrival: 'hover' | 'focus'): string =>
        ['explode', 'shockwave', 'bloom']
            .map((effect) => drawn(`${arrival}-border`, effect))
            .join(' or ');

    /** Where the focus ring is to give its place to something else the focus draws. */
    const ringless = drawn('focus-ring', 'none');

    /**
     * Where the focus holds a light, a drop or a line that stays on the button in its place. A sunk
     * shadow and the accent's edge are not among them: on their own, the one hardly shows on a
     * filled button in the light scheme, and the other on a secondary in the dark.
     */
    const instead = unsafeCSS(
        `${ringless} and (${[
            drawn('focus-shadow', 'halo'),
            drawn('focus-shadow', 'glow'),
            drawn('focus-shadow', 'inner'),
            drawn('focus-shadow', 'raise'),
            drawn('focus-border', 'trace'),
            drawn('focus-border', 'edge'),
            drawn('focus-border', 'underline'),
            drawn('focus-border', 'sweep'),
        ].join(' or ')})`,
    );

    /** Where it throws one that goes at once, by src/play.ts. */
    const thrownInstead = unsafeCSS(
        `${ringless} and (${drawn('focus-border', 'pulse')} or ${ringing('focus')})`,
    );

    /** Where it sends one round, or swells one, until it settles. */
    const loopedInstead = unsafeCSS(
        `${ringless} and (${[
            drawn('focus-shadow', 'neon'),
            drawn('focus-border', 'orbit'),
            drawn('focus-border', 'comet'),
        ].join(' or ')})`,
    );

    /** Where a press brings a shadow of its own. */
    const shadowed = unsafeCSS(
        ['raise', 'sink'].map((effect) => drawn('press-shadow', effect)).join(' or '),
    );

    /** Where a press throws a circle out from under the button. */
    const circled = unsafeCSS(
        ['shockwave', 'bloom'].map((effect) => drawn('press-border', effect)).join(' or '),
    );

    /** Where a press does, or an arrival. */
    const circling = unsafeCSS(
        (['hover-border', 'focus-border', 'press-border'] as const)
            .flatMap((moment) => ['shockwave', 'bloom'].map((effect) => drawn(moment, effect)))
            .join(' or '),
    );

    /** Where a press breaks the button, and puts it back together once let go. */
    const broken = unsafeCSS(
        ['shatter', 'split'].map((effect) => drawn('press-move', effect)).join(' or '),
    );

    /** Where a press throws particles out from the button's edge. */
    const thrown = unsafeCSS(
        ['sparks', 'beams', 'confetti', 'fragments']
            .map((effect) => drawn('press-shadow', effect))
            .join(' or '),
    );

    /** Where a light or a move that follows the pointer is chosen, which the pointer engine follows it for. */
    const following = unsafeCSS(
        [
            drawn('hover-fill', 'spotlight'),
            drawn('hover-move', 'magnetic'),
            drawn('hover-move', 'tilt'),
            drawn('hover-shadow', 'cast'),
            drawn('hover-border', 'edge'),
        ].join(' or '),
    );

    /** Where a choice for the focus's shadow does the same at the focus, which wins over the pointer. */
    const focusShadow = unsafeCSS(
        ['none', 'raise', 'sink', 'halo', 'glow', 'inner', 'burst', 'neon', 'breathe']
            .map((effect) => drawn('focus-shadow', effect))
            .join(' or '),
    );

    /**
     * And where one for the focus's edge does it to the edge a theme gives the pointer. Not the accent
     * or the highlight, which bring a colour of their own there.
     */
    const focusBorder = unsafeCSS(
        [
            'none',
            'edge',
            'trace',
            'underline',
            'sweep',
            'rainbow',
            'orbit',
            'comet',
            'pulse',
            'explode',
            'shockwave',
            'bloom',
        ]
            .map((effect) => drawn('focus-border', effect))
            .join(' or '),
    );

    return css`
        :host {
            ${unsafeCSS(reads)}
        }

        /* RFC 0004's effects. Which one runs is a consumer's choice, or a theme's taste where
           nobody chose: src/motion.ts says how, and the button draws each under its query. All
           of them are drawn on the real button, where the pointer, the focus and the press are
           the platform's own states — a press by Space included, which the host never sees.

           What they move transitions only once one of them is chosen, so with none the colour
           is still the only thing that moves. A press lands at once, since the two rules above
           take every duration to 0s while it holds, and letting go runs each property back on
           its own length and curve: the squeeze springs past its rest on the emphasis curve. */
        @container ${moving} {
            ${control} {
                transition-property:
                    background-color, box-shadow, translate, scale, backdrop-filter, --ui-fx-tilt,
                    --ui-fx-tilt-x, --ui-fx-tilt-y, --ui-fx-held, --ui-fx-held-focus;
                /* One list, in which an effect gives the place or the size a time and a curve of its
                   own by name, so no two of them write the list over each other. Never the transform,
                   which is written frame by frame out of numbers, some of them an animation's: a
                   transition begun at each would trail it, and Chromium begins one from what the
                   button would be without the animations that run, so the pointer's tilt coming back
                   as the focus left cut the focus's breath off — measured. */
                transition-duration:
                    ${reference('--ui-duration-state')}, ${reference('--ui-duration-effect')},
                    var(--ui-fx-place-time, ${reference('--ui-duration-effect')}),
                    var(--ui-fx-size-time, ${reference('--ui-duration-effect')}),
                    ${reference('--ui-duration-state')}, ${reference('--ui-duration-follow')},
                    ${reference('--ui-duration-follow')}, ${reference('--ui-duration-follow')},
                    ${reference('--ui-duration-effect')}, ${reference('--ui-duration-effect')};
                transition-timing-function:
                    ${reference('--ui-easing-state')}, ${reference('--ui-easing-enter')},
                    var(--ui-fx-place-curve, ${reference('--ui-easing-enter')}),
                    var(--ui-fx-size-curve, ${reference('--ui-easing-emphasis')}),
                    ${reference('--ui-easing-state')}, linear, linear, linear,
                    ${reference('--ui-easing-enter')}, ${reference('--ui-easing-enter')};
            }
        }

        /* What a sunk secondary lies on, while the pointer, the focus or a press sinks it. Its fill
           is the surface itself until a theme or a host names it apart, which is what the query
           asks. The shimmer and the flood keep the fill as it rests: across the hover colour the
           one takes a label under its 4.5:1, and the other brings that colour itself. */
        @container (${sinking}) and (not style(--ui-color-surface-control)) {
            ${control}.secondary {
                --ui-fx-bed: ${reference('--ui-color-hover')};
                --ui-fx-sunk: 1;
                background: ${restFill};
            }
        }

        @container ${unsafeCSS(
            (['hover-fill', 'focus-fill'] as const)
                .flatMap((moment) => ['shimmer', 'flood'].map((effect) => drawn(moment, effect)))
                .join(' or '),
        )} {
            ${control}.secondary {
                --ui-fx-bed: ${reference('--ui-color-surface-control')};
            }
        }

        /* The fill, where a choice changed it. The colours above stay what every moment nobody
           chose draws, and what an engine without style queries draws. The pointer's and the
           focus's rules here stand out of a press, so the press, which is drawn over both, keeps
           its own; the focus's come after the pointer's, which it wins over.

           tint: a little of the accent in the secondary's fill. The primary's fill is the accent
           already, and a little more of it left the fill as it was — measured for RFC 0004 on
           Matrix's primary — so its tint is the hover colour it already goes to. */
        @container ${pointerTint} {
            ${control}.secondary${usable}:hover:not(:active) {
                background: ${tint};
            }
        }

        /* none under the pointer: nothing, so the fill stays as it rests. */
        @container ${pointerRest} {
            ${control}.primary${usable}:hover:not(:active) {
                background: ${reference('--ui-color-primary')};
            }

            ${control}.secondary${usable}:hover:not(:active) {
                background: ${restFill};
            }
        }

        /* highlight at the focus: the hover colour, for as long as the focus stays. tint: the
           pointer's, a little of the accent on a secondary button and the hover colour on a primary. */
        @container ${focusHighlight} or ${focusTint} {
            ${control}.primary${usable}:focus-visible:not(:active) {
                background: ${reference('--ui-color-primary-hover')};
            }
        }

        @container ${focusHighlight} {
            ${control}.secondary${usable}:focus-visible:not(:active) {
                background: ${reference('--ui-color-hover')};
            }
        }

        @container ${focusTint} {
            ${control}.secondary${usable}:focus-visible:not(:active) {
                background: ${tint};
            }
        }

        /* spotlight and flood at the focus: the fill as it rests, whatever the pointer gave it. Over
           the pointer's, the spotlight was lost where that colour goes the way the light does: on
           Matrix's light page a primary goes lighter under the pointer, and its light is white. */
        @container ${focusRest} {
            ${control}.primary${usable}:focus-visible:not(:active) {
                background: ${reference('--ui-color-primary')};
            }

            ${control}.secondary${usable}:focus-visible:not(:active) {
                background: ${restFill};
            }
        }

        /* none under a press, and the ripple and the scan, whose circle and band take the pressed
           colour's place: no colour of its own, so the fill stays as the pointer and the focus left
           it — at rest, then under the pointer, then at the focus, each over the last, as the
           colours above are. */
        @container ${pressRest} {
            ${control}.primary${usable}:active {
                background: ${reference('--ui-color-primary')};
            }

            ${control}.secondary${usable}:active {
                background: ${restFill};
            }

            ${control}.primary${usable}:hover:active {
                background: ${reference('--ui-color-primary-hover')};
            }

            ${control}.secondary${usable}:hover:active {
                background: ${reference('--ui-color-hover')};
            }
        }

        @container ${pressRest} and ${pointerTint} {
            ${control}.secondary${usable}:hover:active {
                background: ${tint};
            }
        }

        @container ${pressRest} and ${pointerRest} {
            ${control}.primary${usable}:hover:active {
                background: ${reference('--ui-color-primary')};
            }

            ${control}.secondary${usable}:hover:active {
                background: ${restFill};
            }
        }

        @container ${pressRest} and (${focusHighlight} or ${focusTint}) {
            ${control}.primary${usable}:focus-visible:active {
                background: ${reference('--ui-color-primary-hover')};
            }
        }

        @container ${pressRest} and ${focusHighlight} {
            ${control}.secondary${usable}:focus-visible:active {
                background: ${reference('--ui-color-hover')};
            }
        }

        @container ${pressRest} and ${focusTint} {
            ${control}.secondary${usable}:focus-visible:active {
                background: ${tint};
            }
        }

        @container ${pressRest} and ${focusRest} {
            ${control}.primary${usable}:focus-visible:active {
                background: ${reference('--ui-color-primary')};
            }

            ${control}.secondary${usable}:focus-visible:active {
                background: ${restFill};
            }
        }

        /* The light drawn under the label, by the shimmer, the spotlight, the scan and the ripple,
           how strong the ripple starts, what a line or a band on the edge is drawn in, and what the
           flood brings, in each variant's own; and what a primary's inner light is lit in. */
        ${control}.primary {
            --ui-fx-sheen: ${sheenOnPrimary};
            --ui-fx-ripple-light: 0.5;
            --ui-fx-band: ${lightOffPage};
            --ui-fx-shade: color-mix(in oklab, ${reference('--ui-color-accent')}, black 45%);
            --ui-fx-line: ${offPage};
            --ui-fx-inner: ${offPrimary};
            --ui-fx-flood-ink: ${floodOnPrimary};
        }

        /* A pressed toggle's hover colour is more of the tint it is filled with, so over that it
           shows as it is. */
        ${control}.primary[aria-pressed='true'] {
            --ui-fx-flood-ink: ${reference('--ui-color-primary-hover')};
        }

        ${control}.secondary {
            --ui-fx-sheen: ${sheenOverSurface};
            --ui-fx-ripple-light: 0.32;
            --ui-fx-band: ${far};
            --ui-fx-line: ${far};
            --ui-fx-flood-ink: ${reference('--ui-color-hover')};
        }

        /* A filled button's fill is the accent itself until a theme or a host names it apart, which
           is what each query asks: whether that button's own name for it is declared at all. */
        @container (not style(--ui-color-primary)) {
            ${control}.primary:not(.danger, [aria-pressed='true']) {
                --ui-fx-sheen: ${sheenOnItself};
            }
        }

        @container (not style(--ui-color-danger-button)) {
            ${control}.danger {
                --ui-fx-sheen: ${sheenOnItself};
            }
        }

        @container (not style(--ui-color-selected)) {
            ${control}.primary[aria-pressed='true'] {
                --ui-fx-sheen: ${sheenOnItself};
            }
        }

        /* The lights that follow the pointer, which the pointer engine follows for — src/
           pointer.ts — where the sheet chose one, the pointer can hover and the button can be
           used. The sheet decides and the script reads: it is handed a duration it reads no other
           way, so the collapse takes it to nothing and nothing follows. */
        @media (hover: hover) {
            @container ${following} {
                ${control}${usable} {
                    --ui-fx-follow: ${reference('--ui-duration-effect')};
                }
            }
        }

        /* spotlight: a light where the pointer is, a quarter as strong as the sheen and fading out
           over 4rem, as strong as the pointer is near. On the layer under the label, in the light
           the sheen is drawn in, so the label keeps its 4.5:1 under it as under the sheen. The
           focus wins. */
        @container ${unsafeCSS(drawn('hover-fill', 'spotlight'))} {
            ${control}${usable}:where(:not(:focus-visible))::after {
                background-image: ${spotlight};
            }
        }

        /* cast: the pointer's shadow, on the button's own, at rest as under the pointer, since it
           is as strong as the pointer is near. The focus wins, and a press is drawn over it. */
        @container ${unsafeCSS(drawn('hover-shadow', 'cast'))} {
            ${control}${usable}:where(:not(:focus-visible)) {
                box-shadow: ${cast};
            }
        }

        /* The span three of the button's layers hang from: the band's, over the label; the flood's
           and the light's round the button, under it; and further down the one a press that draws the
           button smaller goes on answering over. With no box of its own, so it takes no pointer from
           the label, and what it hands down is the button's: a button the page took the pointer from
           answers it nowhere. And the span what the focus draws hangs from, each layer of it over the
           pointer's own. */
        .edge,
        .focal {
            display: contents;
            border-radius: inherit;
            transition: inherit;
        }

        /* The second of them, out of the button's layout and with nothing to answer over until an
           effect gives it a size. An element rather than the span's ::after: Firefox hands a touch
           to no element that has no box, and generated content's touches are its element's. */
        .edge > span {
            position: absolute;
            border-radius: inherit;
            transition: inherit;
        }

        /* edge: a band on the edge from its outer side in, lit where the pointer is nearest and as
           strong as the pointer is near — on a layer of its own, since the band is cut to the edge
           and the layer under the label carries the lights cut to nothing. The focus wins. */
        :is(.edge, .focal)::before {
            position: absolute;
            inset: -1px;
            padding: 2px;
            border-radius: inherit;
            background: radial-gradient(
                ellipse 100% 100% at var(--ui-fx-pointer-x, -999px) var(--ui-fx-pointer-y, -999px),
                var(--ui-fx-band),
                transparent
            );
            /* Cut to the band: the box less its content box. Safari reads no content-box in the
               mask, prefixed or not, but its own prefixed mask's, so that one comes first and the
               standard one after it, which the other engines take and Safari drops. */
            -webkit-mask:
                linear-gradient(#000 0 0) content-box,
                linear-gradient(#000 0 0);
            -webkit-mask-composite: xor;
            mask:
                linear-gradient(#000 0 0) content-box exclude,
                linear-gradient(#000 0 0);
            opacity: 0;
            pointer-events: none;
        }

        @container ${unsafeCSS(drawn('hover-border', 'edge'))} {
            ${control}${usable}:where(:not(:focus-visible)) .edge::before {
                content: '';
                opacity: var(--ui-fx-pointer-near, 0);
            }
        }

        @container ${unsafeCSS(drawn('hover-border', 'edge'))} and ${unsoftened} {
            ${control}${usable} .edge::before {
                ${shaded}
                --ui-fx-fade: radial-gradient(
                    ellipse 100% 100% at var(--ui-fx-pointer-x, -999px)
                        var(--ui-fx-pointer-y, -999px),
                    #000,
                    transparent
                );
            }
        }

        /* trace: a line drawn round the edge once, and undrawn the same way as the pointer leaves or
           the focus arrives. */
        @container ${unsafeCSS(drawn('hover-border', 'trace'))} {
            ${control}${usable} .edge::before {
                ${traced}
            }
        }

        /* rainbow, orbit and comet: what the pointer turns round the edge for as long as it rests, a
           turn in twice a loop's period where the effect gives no time of its own. Held where it is
           rather than taken away as the pointer leaves, so it goes out from there, and goes on from
           there as the pointer comes back. */
        @container ${turning} {
            ${control}${usable} .edge::before {
                content: '';
                --ui-fx-run-hover-band: ui-turn
                    var(--ui-fx-lap, calc(${reference('--ui-duration-loop')} * 2)) linear
                    ${reference('--ui-iteration-loop')} var(--ui-fx-roll, paused);
                animation: var(--ui-fx-run-hover-band);
                transition: opacity ${reference('--ui-duration-effect')}
                    ${reference('--ui-easing-state')};
            }
        }

        /* Up to one turn short of nothing rather than from nothing up, which is the same way round:
           nearing nothing the light it turns goes out, and at nothing it is not there. */
        @keyframes ui-turn {
            from {
                --ui-fx-turn: -2;
            }

            to {
                --ui-fx-turn: -1;
            }
        }

        /* rainbow: the band whole, its colour turned round the hue wheel from the accent's own, in the
           colours the running light goes through. Turned from the colour a line is drawn in, which on
           a filled button is most of the way to black or to white, it read as a dark line on a light
           page. Never the fill, whose label would lose its contrast. */
        @container ${unsafeCSS(drawn('hover-border', 'rainbow'))} {
            ${control}${usable} .edge::before {
                background: ${rainbowed};
            }
        }

        /* orbit: the running light on the edge itself, a turn in four thirds of a loop's period. */
        @container ${unsafeCSS(drawn('hover-border', 'orbit'))} {
            ${control}${usable} .edge::before {
                --ui-fx-lap: calc(${reference('--ui-duration-loop')} * 4 / 3);
                background: ${running};
            }
        }

        /* comet: the running light on a track of its own, clear of the button. */
        @container ${unsafeCSS(drawn('hover-border', 'comet'))} {
            ${control}${usable} .edge::before {
                ${track}
            }
        }

        /* underline and sweep: a line along the bottom edge, drawn out from its middle, or from where
           the text starts, and back again. */
        @container ${unsafeCSS(lined('hover-border'))} {
            ${control}${usable} .edge::before {
                ${underlined}
            }
        }

        @container ${unsafeCSS(drawn('hover-border', 'sweep'))} {
            ${control}${usable} .edge::before {
                background-position: 0 100%;
            }

            :host(:dir(rtl)) ${control}${usable} .edge::before {
                background-position: 100% 100%;
            }
        }

        /* The focus's trace, underline and sweep, on a layer of its own. On the pointer's, a line the
           focus drew would be gone at once as it left wherever the pointer draws something else there,
           since the layer goes back to that, rather than be undrawn. Where both draw the same line it
           is the pointer's, so it is drawn once and holds from one to the other. */
        @container ${unsafeCSS(drawn('focus-border', 'trace'))} {
            ${control}${usable} .focal::before {
                ${traced}
            }
        }

        @container ${unsafeCSS(lined('focus-border'))} {
            ${control}${usable} .focal::before {
                ${underlined}
            }
        }

        @container ${unsafeCSS(drawn('focus-border', 'sweep'))} {
            ${control}${usable} .focal::before {
                background-position: 0 100%;
            }

            :host(:dir(rtl)) ${control}${usable} .focal::before {
                background-position: 100% 100%;
            }
        }

        @container ${unsafeCSS(shared('trace'))} or ${unsafeCSS(shared('underline'))} or ${unsafeCSS(shared('sweep'))} {
            ${control}${usable} .focal::before {
                content: none;
            }
        }

        /* The focus's edge, rainbow, orbit and comet, on that layer: the band lit from the middle of
           the button, since the focus is nowhere on it, and what goes round as it goes for the
           pointer. It turns for as long as a loop that settles does: three quarters of a turn a round
           for the orbit and half of one for the others, which is the pace they keep under the pointer.
           The orbit and the comet are out by the end of it, and the rainbow is back on the accent's own
           hue, where it rests while the focus stays. Begun again by src/play.ts at each arrival, and
           held where it is as the focus leaves, so it goes out from there. */
        ${control}${usable} .focal {
            --ui-fx-laps: calc(${rounds} / 2);
        }

        @container ${focusBand} {
            ${control}${usable} .focal::before {
                content: '';
                transition: opacity ${reference('--ui-duration-effect')}
                    ${reference('--ui-easing-state')};
            }
        }

        /* Whole for a third of the way out, so three quarters as strong where the edge is nearest,
           half as strong again as a pointer in the middle lights it: under the pointer the light
           moves, and here it lies still. On a dark page it is whole there too, where the edge is the
           button's own colour. */
        @container ${unsafeCSS(drawn('focus-border', 'edge'))} {
            ${control}${usable} .focal::before {
                background: radial-gradient(
                    ellipse 100% 100%,
                    var(--ui-fx-band) calc(100% / 3),
                    transparent
                );
            }
        }

        @container ${unsafeCSS(drawn('focus-border', 'edge'))} and ${unsoftened} {
            ${control}${usable} .focal::before {
                ${shaded}
                --ui-fx-fade: radial-gradient(
                    ellipse 100% 100%,
                    #000 calc(100% / 3),
                    light-dark(rgb(0 0 0 / 0.75), #000) 50%,
                    transparent
                );
            }
        }

        @container ${focusTurning} {
            ${control}[data-stay] .focal::before {
                animation: ui-focus-turn ${settling} linear var(--ui-fx-roll-focus, paused);
            }
        }

        @keyframes ui-focus-turn {
            from {
                --ui-fx-turn: -1;
            }

            to {
                --ui-fx-turn: 0;
            }
        }

        @container ${unsafeCSS(drawn('focus-border', 'rainbow'))} {
            ${control}${usable} .focal::before {
                background: ${rainbowed};
            }
        }

        @container ${unsafeCSS(drawn('focus-border', 'orbit'))} {
            ${control}${usable} .focal::before {
                --ui-fx-laps: calc(${rounds} * 3 / 4);
                background: ${running};
            }
        }

        @container ${unsafeCSS(drawn('focus-border', 'comet'))} {
            ${control}${usable} .focal::before {
                ${track}
            }
        }

        /* The layers over the button's fill and under its other lights: the first for the flood's
           circle and the light the pointer holds round the button, the second for the light the focus
           holds there and its spotlight, so neither moment's is cut off as the other takes over. On
           the button's own box to the pixel, by a border as wide as the button's and laid by its
           middle: an engine draws a border in whole pixels of the screen and an inset in parts of
           one, so on a page zoomed by a quarter a layer drawn out by the border's width lay past the
           fill, or short of it — measured in WebKit. The inset is what lays it in an engine that
           aligns no such box, where the two come to the same on a screen of whole pixels. */
        :is(.edge, .focal)::after {
            position: absolute;
            z-index: -1;
            inset: -1px;
            box-sizing: content-box;
            width: 100%;
            height: 100%;
            border: 1px solid transparent;
            border-radius: inherit;
            place-self: unsafe center;
            pointer-events: none;
            transition-property:
                --ui-fx-flood, --ui-fx-flood-x, --ui-fx-flood-y, --ui-fx-ink, --ui-fx-lit;
            transition-duration:
                var(--ui-fx-flood-time, 0s), var(--ui-fx-glide, 0s), var(--ui-fx-glide, 0s),
                ${reference('--ui-duration-state')}, ${reference('--ui-duration-effect')};
            transition-timing-function:
                ${reference('--ui-easing-move')}, ${reference('--ui-easing-move')},
                ${reference('--ui-easing-move')}, ${reference('--ui-easing-state')},
                ${reference('--ui-easing-enter')};
        }

        /* A press takes its colour at once, as the button's fill does, and the circle goes on
           spreading at its own pace. */
        ${control}${usable}:active .edge::after {
            transition-duration:
                var(--ui-fx-flood-time, 0s), var(--ui-fx-glide, 0s), var(--ui-fx-glide, 0s), 0s,
                ${reference('--ui-duration-effect')};
        }

        /* flood: the hover colour spread from where the pointer came in, and drained toward where it
           leaves, or from the middle and back to it for the focus, over the fill as it rests, so the
           label stands on an opaque one as it stands without it. One circle for the two, so a button
           both flood is full from one to the other. Over the time src/flood.ts reads under the name
           of the moment that chose it, which moves the circle's middle as well while the circle
           shows. */
        @container ${unsafeCSS(drawn('hover-fill', 'flood'))} {
            ${control}${usable} {
                --ui-fx-flood-enter: ${reference('--ui-duration-flourish')};
            }
        }

        @container ${focusFlood} {
            ${control}:where(${usable}):focus-visible {
                --ui-fx-flood-focus: ${reference('--ui-duration-flourish')};
            }
        }

        @container ${flooding} {
            ${control}${usable} {
                --ui-fx-flood-time: ${reference('--ui-duration-flourish')};
            }

            ${control}${usable} .edge::after {
                content: '';
                --ui-fx-ink: var(--ui-fx-flood-ink);
                background: ${flooded} border-box;
            }

            ${control}[data-gliding] {
                --ui-fx-glide: ${reference('--ui-duration-flourish')};
            }
        }

        /* And the pressed colour while it is held, where the press brings one. */
        @container ${flooding} and (not ${pressRest}) {
            ${control}.primary${usable}:active {
                --ui-fx-flood-ink: ${reference('--ui-color-primary-pressed')};
            }

            ${control}.secondary${usable}:active {
                --ui-fx-flood-ink: ${reference('--ui-color-pressed')};
            }
        }

        /* neon and breathe: a light round the button that swells and settles, there at rest too, at
           nothing. On a layer of its own rather than the button's shadow, so it comes in and goes out
           by its own number while the focus's shadow, or a press's, keeps the time it takes there. */
        @container ${lighting} {
            ${control}${usable} .edge::after {
                content: '';
                animation: ${swell};
            }
        }

        @container ${unsafeCSS(drawn('hover-shadow', 'neon'))} {
            ${control}${usable} .edge::after {
                box-shadow: ${unsafeCSS(neon('var(--ui-fx-lit)'))};
            }
        }

        @container ${unsafeCSS(drawn('hover-shadow', 'breathe'))} {
            ${control}${usable} .edge::after {
                box-shadow: ${breath};
            }
        }

        /* The focus's, for the rounds of a loop that settles. */
        @container ${focusLighting} {
            ${control}${usable} .focal::after {
                content: '';
            }
        }

        /* Its line goes out as what goes round the edge does. */
        @container ${unsafeCSS(drawn('focus-shadow', 'neon'))} {
            ${control}${usable} .focal::after {
                box-shadow: ${unsafeCSS(neon(`var(--ui-fx-lit) * ${strength}`))};
            }

            ${control}[data-stay] .focal::after {
                animation:
                    ui-swell ${reference('--ui-duration-loop')} ${reference('--ui-easing-state')}
                        ${rounds} alternate var(--ui-fx-stir-focus, paused),
                    ui-focus-turn ${settling} linear var(--ui-fx-stir-focus, paused);
            }
        }

        /* In at its strongest and out from there, or the light would take a whole period to say that
           the focus had come. A round fewer, so it still ends at nothing. */
        @container ${unsafeCSS(drawn('focus-shadow', 'breathe'))} {
            ${control}${usable} .focal::after {
                box-shadow: ${breath};
            }

            ${control}[data-stay] .focal::after {
                animation: ui-swell ${reference('--ui-duration-loop')}
                    ${reference('--ui-easing-state')} calc(${rounds} - 1) alternate-reverse
                    var(--ui-fx-stir-focus, paused);
            }
        }

        /* spotlight at the focus: the pointer's light from the middle, for as long as the focus stays,
           and half as strong again, since under the pointer it moves and here it lies still: at the
           pointer's 0.24 it was hard to see on Matrix's light page, in the glow round the button.
           0.36 is the whole of the light on a button filled with the accent, and leaves the label
           4.64:1 at the least, over the pressed colour on Matrix's dark page. */
        @container ${unsafeCSS(drawn('focus-fill', 'spotlight'))} {
            ${control}${usable} .focal::after {
                content: '';
                background: radial-gradient(circle 4rem at 50% 50%, var(--ui-fx-ink), transparent)
                    border-box;
            }
        }

        /* breathe: the button swelling and settling, a seventeenth larger at most. Never smaller than
           it rests, so the pointer resting on it stays on it. The focus's first, which is the whole of
           the transform where the pointer chose nothing that turns or swells the button. */
        @container ${unsafeCSS(drawn('focus-move', 'breathe'))} {
            ${control}${usable} {
                transform: ${heaved};
            }

            ${control}[data-stay] {
                --ui-fx-run-focus-swell: ui-focus-swell ${reference('--ui-duration-loop')}
                    ${reference('--ui-easing-state')} ${rounds} alternate
                    var(--ui-fx-stir-focus, paused);
            }
        }

        @container ${unsafeCSS(drawn('hover-move', 'breathe'))} {
            ${control}${usable} {
                --ui-fx-run-hover-swell: ${swell};
                transform: scale(calc(1 + 0.06 * var(--ui-fx-swell) * var(--ui-fx-held))) ${heaved};
                ${playing}
            }
        }

        @keyframes ui-swell {
            from {
                --ui-fx-swell: 0;
            }

            to {
                --ui-fx-swell: 1;
            }
        }

        @keyframes ui-focus-swell {
            from {
                --ui-fx-swell-focus: 0;
            }

            to {
                --ui-fx-swell-focus: 1;
            }
        }

        /* The edge a theme gives the pointer is that moment's answer from before effects existed,
           so the band, or none, takes its place: the edge stays as it rests. */
        @container ${pointerBorder} {
            ${control}${usable}:hover::after {
                --ui-fx-rim: ${reference('--ui-color-border-button')};
                border-color: var(--ui-fx-rim);
            }
        }

        /* shimmer: a sheen swept across the button, ten degrees off upright and three quarters as
           wide as the button, from before its start to past its end, on the layer under the label,
           through a property of its own.

           Under the pointer a quarter slower than at the focus, come round again for as long as the
           pointer rests, held where it is as the pointer leaves and gone from there. A press that
           goes to the pressed colour puts it out, since across that colour the light takes a label
           under its 4.5:1. */
        @container ${unsafeCSS(drawn('hover-fill', 'shimmer'))} {
            ${control}${usable}::after {
                --ui-fx-glint: rgb(from var(--ui-fx-sheen) r g b / calc(alpha * var(--ui-fx-lit)));
                ${shimmer}
                --ui-fx-run-hover-fill: ui-hover-shimmer
                    calc(${reference('--ui-duration-loop')} * 1.25) linear
                    ${reference('--ui-iteration-loop')} var(--ui-fx-roll, paused);
                animation: var(--ui-fx-run-hover-fill);
                transition:
                    border-color ${reference('--ui-duration-state')}
                        ${reference('--ui-easing-state')},
                    --ui-fx-lit ${reference('--ui-duration-effect')}
                        ${reference('--ui-easing-enter')};
            }
        }

        @container ${unsafeCSS(drawn('hover-fill', 'shimmer'))} and (not ${pressRest}) {
            ${control}${usable}:active::after {
                background-image: none;
            }
        }

        /* Under a name of its own, since an element matches an animation by its name: under the
           focus's, the focus arriving would go on with the pointer's sweep from where it was. */
        @keyframes ui-hover-shimmer {
            from {
                --ui-fx-shimmer: 150%;
            }

            to {
                --ui-fx-shimmer: -50%;
            }
        }

        /* At the focus four rounds of the loop's period, and then at rest before the start: a focus
           can rest for minutes, and four rounds stay inside the five seconds a loop that settles
           keeps to. */
        @container ${unsafeCSS(drawn('focus-fill', 'shimmer'))} {
            ${control}:where(${usable}):focus-visible::after {
                --ui-fx-glint: var(--ui-fx-sheen);
                ${shimmer}
                --ui-fx-run-focus-fill: ui-shimmer ${reference('--ui-duration-loop')} linear
                    ${reference('--ui-iteration-settle')};
                animation: var(--ui-fx-run-focus-fill);
            }
        }

        @keyframes ui-shimmer {
            from {
                --ui-fx-shimmer: 150%;
            }

            to {
                --ui-fx-shimmer: -50%;
            }
        }

        /* inner: the light the pointer or the focus holds inside the boundary, on the edge's layer,
           over what lights the fill and over the lift a theme gives the button. On the button's own box
           it lay under both: a light a theme's lift draws along the top took the line away there, and
           the flood hid the whole of it. Its place rests on inset shadows, so beside a lift it comes in
           rather than jumping, on the effect's time; and a press whose shadow takes its place takes it
           at once. */
        @container ${lining} {
            ${control}${usable}::after {
                box-shadow: var(--ui-fx-lit-inner, none);
                transition-property: border-color, --ui-fx-lit, box-shadow;
                transition-duration:
                    ${reference('--ui-duration-state')}, ${reference('--ui-duration-effect')},
                    ${reference('--ui-duration-effect')};
                transition-timing-function:
                    ${reference('--ui-easing-state')}, ${reference('--ui-easing-enter')},
                    ${reference('--ui-easing-enter')};
            }

            ${control}${usable}:active::after {
                transition-duration:
                    ${reference('--ui-duration-state')}, ${reference('--ui-duration-effect')}, 0s;
            }
        }

        @container (${lining}) and ${lifted} {
            ${control}${usable}::after {
                box-shadow:
                    var(--ui-fx-lit-inner, inset 0 0 #0000, inset 0 0 #0000),
                    ${reference('--ui-elevation-button')};
            }
        }

        /* ripple: a circle spread once from where the press landed, from where the pointer came
           in, or from the middle as the focus arrives, which src/ripple.ts starts there and then.
           The sheet decides and the script only reads: the time and curve on a button that can be
           used, so a host's own time reaches the circle and the collapse takes it to nothing — a
           flourish's, on the curve an arrival takes. While the circle spreads it is the picture on
           the layer under the label, in the place of the shimmer's sweep, which runs on underneath
           and shows again once it is over; and over the spotlight, and the label keeps its 4.5:1
           under the two at once. After the shimmer and the spotlight, which it outranks there. */
        @container ${unsafeCSS(drawn('press-fill', 'ripple'))} {
            ${control}${usable} {
                --ui-fx-ripple-press: ${reference('--ui-duration-flourish')};
            }
        }

        @container ${unsafeCSS(drawn('hover-fill', 'ripple'))} {
            ${control}${usable}:where(:not(:focus-visible)) {
                --ui-fx-ripple-enter: ${reference('--ui-duration-flourish')};
            }
        }

        @container ${unsafeCSS(drawn('focus-fill', 'ripple'))} {
            ${control}:where(${usable}):focus-visible {
                --ui-fx-ripple-focus: ${reference('--ui-duration-flourish')};
            }
        }

        @container ${rippling} {
            ${control}${usable} {
                --ui-fx-ripple-curve: ${reference('--ui-easing-enter')};
            }

            ${control}[data-ripple]::after {
                background: ${ripple} no-repeat;
            }
        }

        @container ${unsafeCSS(drawn('press-fill', 'ripple'))} and ${unsafeCSS(drawn('hover-fill', 'spotlight'))} {
            ${control}[data-ripple]:where(:not(:focus-visible))::after {
                background:
                    ${ripple} no-repeat,
                    ${spotlight};
            }
        }

        /* The glow a theme lights a button with under the pointer is that moment's answer from
           before effects existed, so a choice for the pointer's shadow takes its place, and the
           glow the button rests with stays under it. At the focus a choice for the focus's
           shadow does, since the focus wins. */
        @container ${pointerShadow} {
            ${control}${usable}:hover::before {
                box-shadow: ${reference('--ui-elevation-control')};
            }
        }

        @container ${focusShadow} {
            ${control}${usable}:focus-visible::before {
                box-shadow: ${reference('--ui-elevation-control')};
            }
        }

        /* What holds while the pointer rests on the button, which only a pointer that hovers can ask
           for: a tap on a touch screen leaves the hover behind, and the shadow would stay with
           it. The focus wins — a button the reader can see the focus on is drawn as the focus
           chose, and a pointer resting there changes nothing — and the :where() keeps these
           rules at a press's weight, so a press, written after them, is drawn over them. */
        @media (hover: hover) {
            @container ${unsafeCSS(drawn('hover-shadow', 'raise'))} {
                ${pointed} {
                    box-shadow: ${raise};
                }
            }

            @container ${unsafeCSS(drawn('hover-shadow', 'sink'))} {
                ${pointed} {
                    ${sink}
                }
            }

            @container ${unsafeCSS(drawn('hover-shadow', 'halo'))} {
                ${pointed} {
                    box-shadow: ${halo};
                }
            }

            @container ${unsafeCSS(drawn('hover-shadow', 'glow'))} {
                ${pointed} {
                    box-shadow: ${glow};
                }
            }

            @container ${unsafeCSS(drawn('hover-shadow', 'inner'))} {
                ${pointed} {
                    --ui-fx-lit-inner: ${inner};
                }
            }

            /* lift: two pixels up. The span that answers over the button's box at rest, further
               down, goes as far the other way: without it a pointer resting on the last two pixels
               is left by the button it lifted, which comes back down to it, and up again. */
            @container ${unsafeCSS(drawn('hover-move', 'lift'))} {
                ${control}${usable} {
                    --ui-fx-lift: 2px;
                }

                ${pointed} {
                    translate: 0 calc(-1 * var(--ui-fx-lift));
                }

                ${pointed} .edge > span {
                    translate: 0 var(--ui-fx-lift);
                }
            }

            /* zoom: a twentieth larger, away from the pointer on every side, so it stays on it. */
            @container ${unsafeCSS(drawn('hover-move', 'zoom'))} {
                ${control}${usable} {
                    --ui-fx-zoom: 1.05;
                }

                ${pointed} {
                    scale: var(--ui-fx-zoom);
                }
            }

            /* magnetic: the button drawn toward the pointer as it nears, six pixels along and four down
               at most, caught up with it as what follows the pointer is. The span that answers over
               the button's box at rest goes as far the other way, so a pointer that crosses the button
               faster than it follows is never left beside it. */
            @container ${unsafeCSS(drawn('hover-move', 'magnetic'))} {
                ${control}${usable}:where(:not(:focus-visible)) {
                    --ui-fx-lean: 6px;
                    --ui-fx-lean-x: calc(
                        var(--ui-fx-pointer-nx, 0) * var(--ui-fx-pointer-near, 0) * 6px
                    );
                    --ui-fx-lean-y: calc(
                        var(--ui-fx-pointer-ny, 0) * var(--ui-fx-pointer-near, 0) * 4px
                    );
                    --ui-fx-place-time: ${reference('--ui-duration-follow')};
                    --ui-fx-place-curve: linear;
                    translate: var(--ui-fx-lean-x) var(--ui-fx-lean-y);
                }

                ${control}${usable}:where(:not(:focus-visible)) .edge > span {
                    translate: calc(-1 * var(--ui-fx-lean-x)) calc(-1 * var(--ui-fx-lean-y));
                }
            }

            /* tilt: the button turned toward the pointer, twelve degrees at most each way, as far as
               the pointer is from the middle and as strong as it is near, and grown by it. Seen from
               five times the longer side off, which src/pointer.ts hands over: at one distance for
               every button, a wide one drew the end under the pointer in from under it. At this one,
               with what it grows by, the button lies over the whole of its box at rest however it is
               turned, so the pointer that turned it is always on it — worked out over every place in
               six sizes from 36px square to 1200px by 44. From far off until the size is handed over,
               since on the way to a turn from no distance at all the button was left by the pointer
               that turned it — measured in Firefox. */
            @container ${unsafeCSS(drawn('hover-move', 'tilt'))} {
                ${control}${usable} {
                    --ui-fx-tilt: var(--ui-fx-pointer-near, 0);
                    --ui-fx-tilt-x: calc(var(--ui-fx-pointer-nx, 0) * var(--ui-fx-pointer-near, 0));
                    --ui-fx-tilt-y: calc(var(--ui-fx-pointer-ny, 0) * var(--ui-fx-pointer-near, 0));
                    transform: perspective(
                            calc(max(var(--ui-fx-width, 100vw), var(--ui-fx-height, 0px)) * 5)
                        )
                        rotateY(calc(var(--ui-fx-tilt-x) * var(--ui-fx-held) * 12deg))
                        rotateX(calc(var(--ui-fx-tilt-y) * var(--ui-fx-held) * -12deg))
                        scale(calc(1 + 0.06 * var(--ui-fx-tilt) * var(--ui-fx-held))) ${heaved};
                }

                ${control}${usable}:where(:not(:focus-visible)) {
                    --ui-fx-held: 1;
                }
            }

            /* What the pointer keeps going runs while it rests there: the swell until a press holds
               it, and what goes round the edge or across the fill under a press too. */
            @container ${swelling} {
                ${rested}:not(:active) {
                    --ui-fx-stir: running;
                }
            }

            @container ${rolling} {
                ${rested} {
                    --ui-fx-roll: running;
                }
            }

            @container ${unsafeCSS(drawn('hover-move', 'breathe'))} {
                ${rested} {
                    --ui-fx-held: 1;
                }
            }

            @container ${lighting} {
                ${rested} .edge::after {
                    --ui-fx-lit: 1;
                }
            }

            @container ${unsafeCSS(drawn('hover-fill', 'shimmer'))} {
                ${rested}::after {
                    --ui-fx-lit: 1;
                }
            }

            /* flood: as far as it goes, the whole of the button. */
            @container ${unsafeCSS(drawn('hover-fill', 'flood'))} {
                ${rested} .edge::after {
                    --ui-fx-flood: 1;
                }
            }

            @container ${turning} {
                ${rested} .edge::before {
                    opacity: 1;
                }
            }

            /* blur: the page behind the button, through the glass a theme frosts its raised surfaces
               with. Only a fill that lets the page through has anything to blur, and only a theme
               that gives the glass blurs it, so elsewhere the button stays as it rests. */
            @container ${unsafeCSS(drawn('hover-fill', 'blur'))} {
                ${pointed} {
                    backdrop-filter: ${reference('--ui-backdrop-raised')};
                }
            }

            /* accent: the edge in the accent, away from the page as the lines are, since a glowing
               theme's edge is the accent already. */
            @container ${unsafeCSS(drawn('hover-border', 'accent'))} {
                ${pointed}::after {
                    --ui-fx-rim: var(--ui-fx-line);
                    border-color: var(--ui-fx-rim);
                }
            }

            @container ${unsafeCSS(drawn('hover-border', 'trace'))} {
                ${pointed} .edge::before {
                    --ui-fx-trace: 360deg;
                }
            }

            @container ${unsafeCSS(lined('hover-border'))} {
                ${pointed} .edge::before {
                    background-size: 100% 2px;
                }
            }
        }

        /* What holds while the focus stays, each what the pointer holds under the same name. */
        @container ${unsafeCSS(drawn('focus-fill', 'blur'))} {
            ${control}:where(${usable}):focus-visible {
                backdrop-filter: ${reference('--ui-backdrop-raised')};
            }
        }

        /* highlight: the glow a theme gives the pointer. */
        @container ${unsafeCSS(drawn('focus-shadow', 'highlight'))} {
            ${control}${usable}:focus-visible::before {
                box-shadow: ${reference('--ui-elevation-control-hover')};
            }
        }

        @container ${unsafeCSS(drawn('focus-shadow', 'raise'))} {
            ${control}:where(${usable}):focus-visible {
                box-shadow: ${raise};
            }
        }

        @container ${unsafeCSS(drawn('focus-shadow', 'sink'))} {
            ${control}:where(${usable}):focus-visible {
                ${sink}
            }
        }

        @container ${unsafeCSS(drawn('focus-shadow', 'halo'))} {
            ${control}:where(${usable}):focus-visible {
                box-shadow: ${halo};
            }
        }

        @container ${unsafeCSS(drawn('focus-shadow', 'glow'))} {
            ${control}:where(${usable}):focus-visible {
                box-shadow: ${glow};
            }
        }

        @container ${unsafeCSS(drawn('focus-shadow', 'inner'))} {
            ${control}:where(${usable}):focus-visible {
                --ui-fx-lit-inner: ${inner};
            }
        }

        /* The edge a theme gives the pointer steps aside for what the focus chose, none among it, as
           its glow does. highlight is that edge, and accent the accent's, as under the pointer. */
        @container ${focusBorder} {
            ${control}${usable}:focus-visible::after {
                --ui-fx-rim: ${reference('--ui-color-border-button')};
                border-color: var(--ui-fx-rim);
            }
        }

        @container ${unsafeCSS(drawn('focus-border', 'highlight'))} {
            ${control}${usable}:focus-visible::after {
                --ui-fx-rim: ${reference('--ui-color-border-button-hover')};
                border-color: var(--ui-fx-rim);
            }
        }

        @container ${unsafeCSS(drawn('focus-border', 'accent'))} {
            ${control}${usable}:focus-visible::after {
                --ui-fx-rim: var(--ui-fx-line);
                border-color: var(--ui-fx-rim);
            }
        }

        /* The shade a sunk button's shadow lays along the top of an edge no theme softens, on a
           dark page alone. A reader who asks for more contrast keeps the edge whole. */
        @media (not (prefers-contrast: more)) {
            @container (${sinking}) and ${unsoftened} {
                ${control}${usable}:is(:hover, :focus-visible, :active)::after {
                    border-top-color: light-dark(
                        ${rim},
                        color-mix(in oklab, ${rim} var(--ui-fx-lip, 100%), black)
                    );
                }
            }
        }

        /* What loops there runs while the focus stays, what swells until a press holds it, as under the
           pointer; and src/play.ts begins it again at each arrival, wherever a loop is chosen. */
        @container ${focusTurning} or ${focusSwelling} {
            ${control}:where(${usable}):focus-visible {
                --ui-fx-play-stay: ${reference('--ui-duration-loop')};
                --ui-fx-roll-focus: running;
            }

            ${control}:where(${usable}):focus-visible:not(:active) {
                --ui-fx-stir-focus: running;
            }
        }

        @container ${unsafeCSS(drawn('focus-move', 'breathe'))} {
            ${control}:where(${usable}):focus-visible {
                --ui-fx-held-focus: 1;
            }
        }

        @container ${focusLighting} {
            ${control}:where(${usable}):focus-visible .focal::after {
                --ui-fx-lit: 1;
            }
        }

        @container ${focusBand} {
            ${control}:where(${usable}):focus-visible .focal::before {
                opacity: 1;
            }
        }

        @container ${focusFlood} {
            ${control}:where(${usable}):focus-visible .edge::after {
                --ui-fx-flood: 1;
            }
        }

        /* The spotlight goes out while a band of light crosses the button, as the pointer's does: two
           lights at once would take the label under its 4.5:1. */
        @container ${unsafeCSS(drawn('focus-fill', 'spotlight'))} {
            ${control}:where(${usable}):focus-visible .focal::after {
                --ui-fx-ink: rgb(from var(--ui-fx-sheen) r g b / min(alpha, 0.36));
            }
        }

        @container ${unsafeCSS(drawn('focus-fill', 'spotlight'))} and ${unsafeCSS(drawn('hover-fill', 'scan'))} {
            ${control}[data-enter] .focal::after {
                --ui-fx-ink: transparent;
            }
        }

        @container ${unsafeCSS(drawn('focus-fill', 'spotlight'))} and ${unsafeCSS(drawn('press-fill', 'scan'))} {
            ${control}[data-press] .focal::after {
                --ui-fx-ink: transparent;
            }
        }

        /* The lines, drawn whole on whichever layer the focus's is on. */
        @container ${unsafeCSS(drawn('focus-border', 'trace'))} {
            ${control}:where(${usable}):focus-visible .focal::before {
                --ui-fx-trace: 360deg;
            }
        }

        @container ${unsafeCSS(shared('trace'))} {
            ${control}:where(${usable}):focus-visible .edge::before {
                --ui-fx-trace: 360deg;
            }
        }

        @container ${unsafeCSS(lined('focus-border'))} {
            ${control}:where(${usable}):focus-visible .focal::before {
                background-size: 100% 2px;
            }
        }

        @container ${unsafeCSS(shared('underline'))} or ${unsafeCSS(shared('sweep'))} {
            ${control}:where(${usable}):focus-visible .edge::before {
                background-size: 100% 2px;
            }
        }

        /* burst: light bursting out round the button as the reader sees the focus arrive, and
           gone. An animation, so it starts each time the focus is seen arriving and plays out
           on its own; nothing holds once it is over. Only the light round the button moves: the
           reference brightens the button itself at the peak too, and on the light scheme's
           primary that took the white label from 5.17:1 to 2.32:1 — measured for RFC 0004. */
        @container ${unsafeCSS(drawn('focus-shadow', 'burst'))} {
            ${control}:where(${usable}):focus-visible {
                --ui-fx-run-focus-shadow: ui-burst ${reference('--ui-duration-flourish')}
                    ${reference('--ui-easing-enter')};
                ${playing}
            }
        }

        @keyframes ui-burst {
            from {
                box-shadow: 0 0 0 0 rgb(from ${reference('--ui-color-accent')} r g b / 0.8);
            }

            to {
                box-shadow: 0 0 15px 10px rgb(from ${reference('--ui-color-accent')} r g b / 0);
            }
        }

        /* Two pixels up, or a twentieth larger, the ring with it, for as long as the focus stays. */
        @container ${unsafeCSS(drawn('focus-move', 'lift'))} {
            ${control}:where(${usable}):focus-visible {
                translate: 0 -2px;
            }
        }

        @container ${unsafeCSS(drawn('focus-move', 'zoom'))} {
            ${control}:where(${usable}):focus-visible {
                --ui-fx-zoom: 1.05;
                scale: var(--ui-fx-zoom);
            }
        }

        /* The press: transitions rather than animations, so letting go runs them back where an
           animation would be cut short the moment the press ended — RFC 0004's S7. */
        @container ${unsafeCSS(drawn('press-move', 'squish'))} {
            ${control}${usable} {
                --ui-fx-squeeze: 0.96;
            }
        }

        /* spring: pressed in further than the squish, and let go on the reference's spring over
           a flourish's time, which plays out on its own once the press ends. In at once, as the
           squish is: a press takes every duration to 0s while it holds. */
        @container ${unsafeCSS(drawn('press-move', 'spring'))} {
            ${control} {
                --ui-fx-size-time: ${reference('--ui-duration-flourish')};
                --ui-fx-size-curve: ${spring};
            }

            ${control}${usable} {
                --ui-fx-squeeze: 0.9;
            }
        }

        /* Drawn smaller, the button goes on answering over its box at rest until it is back to its
           size: a frame over what the squeeze takes from each side, as much larger than the button
           as the press draws it smaller, so it stays where it is on the page. Without it, a pointer
           that pressed near the edge lets go over the element round the button, from where no
           browser follows a link or opens the panel a trigger names: 2% in from each side for the
           squish and 5% for the spring, measured in the three engines. A frame rather than a cover,
           so what the button holds keeps the pointer; and there at rest too, since WebKit ends a
           press that puts something new under the pointer, measured. A sliver wider than what the
           squeeze takes, so no gap opens between the two; than what it takes from the zoom's size,
           where the pointer chose one, since a press can land that far out; and wider by what the
           lift leaves under the button, or by how far the pointer draws it.

           It comes back as the button does, on the transition it inherits from it: WebKit ends a
           tap's press before it says where the finger was lifted, so a frame that came back at once
           left the button smaller than it, and the click went to the element round them. */
        @container ${squeezed} {
            ${control}${usable}:active {
                scale: var(--ui-fx-squeeze);
            }

            ${control}${usable}:active .edge > span {
                scale: calc(var(--ui-fx-zoom, 1) / var(--ui-fx-squeeze));
            }
        }

        @container ${withdrawn} {
            ${control}${usable} .edge > span {
                --ui-fx-strip: calc(
                    50.5% + var(--ui-fx-lift, 0px) + var(--ui-fx-lean, 0px) - 50% *
                        var(--ui-fx-squeeze, 1) / var(--ui-fx-zoom, 1)
                );

                inset: -1px;
                clip-path: polygon(
                    evenodd,
                    0 0,
                    100% 0,
                    100% 100%,
                    0 100%,
                    0 0,
                    var(--ui-fx-strip) var(--ui-fx-strip),
                    calc(100% - var(--ui-fx-strip)) var(--ui-fx-strip),
                    calc(100% - var(--ui-fx-strip)) calc(100% - var(--ui-fx-strip)),
                    var(--ui-fx-strip) calc(100% - var(--ui-fx-strip)),
                    var(--ui-fx-strip) var(--ui-fx-strip)
                );
            }
        }

        @container ${unsafeCSS(drawn('press-shadow', 'raise'))} {
            ${control}${usable}:active {
                --ui-fx-lit-inner: initial;
                --ui-fx-floor: initial;
                --ui-fx-lip: initial;
                box-shadow: ${raise};
            }
        }

        @container ${unsafeCSS(drawn('press-shadow', 'sink'))} {
            ${control}${usable}:active {
                --ui-fx-lit-inner: initial;
                ${sink}
            }
        }

        /* A shadow the press brings takes the place of the light the pointer or the focus holds round
           the button too, each on a layer of its own. */
        @container ${shadowed} {
            ${control}${usable}:active :is(.edge, .focal)::after {
                --ui-fx-lit: 0;
            }
        }

        /* What plays once, to its own end whatever comes after it: src/play.ts marks the button as
           the pointer arrives, as the focus does, as a press lands and as it is let go, and takes
           each mark off once what it started is over. Each effect hands the script a duration it
           reads no other way, under the moment that starts it, while the button can be used: the
           choice, and the collapse, which takes it to nothing.

           One list for all of them, playing above, and for the swell the focus holds. */
        ${control}:is([data-enter], [data-focus], [data-stay], [data-press], [data-click]) {
            ${playing}
        }

        /* On the layer under the label, drawn by the frames alone, so what that layer draws
           otherwise — the shimmer's sweep, which runs on underneath, and the spotlight — steps aside
           while a band crosses and is there again once it has: two lights at once would take the
           label under its 4.5:1. */
        ${control}:is([data-enter], [data-focus], [data-press])::after {
            animation:
                var(--ui-fx-run-hover-fill, none), var(--ui-fx-run-focus-fill, none),
                var(--ui-fx-run-press-fill, none);
        }

        /* The span src/play.ts lays before the button while a moment plays, for what is drawn under
           the button's own fill. Out of the flow, so a host laid out as a row or a grid gives it no
           place and no gap. */
        .wave {
            position: absolute;
            pointer-events: none;
        }

        /* The pointer's arrival: what a press plays, played as the pointer comes in. The focus wins,
           so nothing plays on a button the reader can see the focus on. */
        @container ${unsafeCSS(arriving('hover'))} or ${unsafeCSS(drawn('hover-shadow', 'burst'))} {
            ${control}${usable}:where(:not(:focus-visible)) {
                --ui-fx-play-enter: ${reference('--ui-duration-effect')};
            }
        }

        @container ${unsafeCSS(drawn('hover-move', 'heartbeat'))} {
            ${control}[data-enter] {
                --ui-fx-run-hover-move: ui-hover-heartbeat ${runs.heartbeat};
            }
        }

        @container ${unsafeCSS(drawn('hover-move', 'rubber'))} {
            ${control}[data-enter] {
                --ui-fx-run-hover-move: ui-hover-rubber ${runs.rubber};
                --ui-fx-run-hover-still: ui-still-rubber ${runs.rubber};
            }
        }

        @container ${unsafeCSS(drawn('hover-move', 'flip-vertical'))} {
            ${control}[data-enter] {
                --ui-fx-run-hover-move: ui-hover-flip-vertical ${runs.flip};
                --ui-fx-run-hover-still: ui-still-flip-vertical ${runs.flip};
            }
        }

        @container ${unsafeCSS(drawn('hover-move', 'flip-horizontal'))} {
            ${control}[data-enter] {
                --ui-fx-run-hover-move: ui-hover-flip-horizontal ${runs.flip};
                --ui-fx-run-hover-still: ui-still-flip-horizontal ${runs.flip};
            }
        }

        @container ${unsafeCSS(drawn('hover-move', 'glitch'))} {
            ${control}[data-enter] {
                --ui-fx-run-hover-move: ui-hover-glitch ${runs.glitch};
                --ui-fx-run-hover-still: ui-still-glitch ${runs.glitch};
            }
        }

        @container ${unsafeCSS(drawn('hover-fill', 'scan'))} {
            ${control}[data-enter]::after {
                --ui-fx-run-hover-fill: ui-hover-scan ${runs.crossing};
            }
        }

        @container ${unsafeCSS(drawn('hover-shadow', 'burst'))} {
            ${control}[data-enter] {
                --ui-fx-run-hover-shadow: ui-hover-burst ${runs.leaving};
            }
        }

        @container ${unsafeCSS(drawn('hover-border', 'pulse'))} {
            ${control}[data-enter] {
                --ui-fx-run-hover-border: ui-hover-pulse ${runs.leaving};
            }
        }

        @keyframes ui-hover-heartbeat {
            ${frames.heartbeat}
        }

        @keyframes ui-hover-rubber {
            ${frames.rubber}
        }

        @keyframes ui-hover-flip-vertical {
            ${frames.vertical}
        }

        @keyframes ui-hover-flip-horizontal {
            ${frames.horizontal}
        }

        @keyframes ui-hover-glitch {
            ${frames.glitch}
        }

        @keyframes ui-hover-scan {
            ${frames.scan}
        }

        @keyframes ui-hover-burst {
            ${frames.burst}
        }

        @keyframes ui-hover-pulse {
            ${frames.pulse}
        }

        /* The focus's arrival: the same, played as the reader sees the focus come in, by a key or by a
           script. Under names of their own, as the pointer's are, so one still playing as the focus
           arrives is not gone on with. */
        @container ${unsafeCSS(arriving('focus'))} {
            ${control}:where(${usable}):focus-visible {
                --ui-fx-play-focus: ${reference('--ui-duration-effect')};
            }
        }

        @container ${unsafeCSS(drawn('focus-move', 'heartbeat'))} {
            ${control}[data-focus] {
                --ui-fx-run-focus-move: ui-focus-heartbeat ${runs.heartbeat};
            }
        }

        @container ${unsafeCSS(drawn('focus-move', 'rubber'))} {
            ${control}[data-focus] {
                --ui-fx-run-focus-move: ui-focus-rubber ${runs.rubber};
                --ui-fx-run-focus-still: ui-still-rubber ${runs.rubber};
            }
        }

        @container ${unsafeCSS(drawn('focus-move', 'flip-vertical'))} {
            ${control}[data-focus] {
                --ui-fx-run-focus-move: ui-focus-flip-vertical ${runs.flip};
                --ui-fx-run-focus-still: ui-still-flip-vertical ${runs.flip};
            }
        }

        @container ${unsafeCSS(drawn('focus-move', 'flip-horizontal'))} {
            ${control}[data-focus] {
                --ui-fx-run-focus-move: ui-focus-flip-horizontal ${runs.flip};
                --ui-fx-run-focus-still: ui-still-flip-horizontal ${runs.flip};
            }
        }

        @container ${unsafeCSS(drawn('focus-move', 'glitch'))} {
            ${control}[data-focus] {
                --ui-fx-run-focus-move: ui-focus-glitch ${runs.glitch};
                --ui-fx-run-focus-still: ui-still-glitch ${runs.glitch};
            }
        }

        @container ${unsafeCSS(drawn('focus-fill', 'scan'))} {
            ${control}[data-focus]::after {
                --ui-fx-run-focus-fill: ui-focus-scan ${runs.crossing};
            }
        }

        @container ${unsafeCSS(drawn('focus-border', 'pulse'))} {
            ${control}[data-focus] {
                --ui-fx-run-focus-border: ui-focus-pulse ${runs.leaving};
            }
        }

        @keyframes ui-focus-heartbeat {
            ${frames.heartbeat}
        }

        @keyframes ui-focus-rubber {
            ${frames.rubber}
        }

        @keyframes ui-focus-flip-vertical {
            ${frames.vertical}
        }

        @keyframes ui-focus-flip-horizontal {
            ${frames.horizontal}
        }

        @keyframes ui-focus-glitch {
            ${frames.glitch}
        }

        @keyframes ui-focus-scan {
            ${frames.scan}
        }

        @keyframes ui-focus-pulse {
            ${frames.ringed}
        }

        /* heartbeat, as the press lands: the button only grows, so it stays under the pointer that
           pressed it. */
        @container ${unsafeCSS(drawn('press-move', 'heartbeat'))} {
            ${control}${usable} {
                --ui-fx-play-press: ${reference('--ui-duration-effect')};
            }

            ${control}[data-press] {
                --ui-fx-run-press-move: ui-heartbeat ${runs.heartbeat};
            }
        }

        @keyframes ui-heartbeat {
            ${frames.heartbeat}
        }

        /* rubber, the flips and the glitch take the button from under the pointer, so each starts
           on the click, once the press is let go: before it, the pointer that pressed near an edge,
           or anywhere on a button turned edge-on, would let go over the element round the button. */
        @container ${unsafeCSS(taken('press-move'))} {
            ${control}${usable} {
                --ui-fx-play-click: ${reference('--ui-duration-effect')};
            }
        }

        @container ${unsafeCSS(drawn('press-move', 'rubber'))} {
            ${control}[data-click] {
                --ui-fx-run-press-move: ui-rubber ${runs.rubber};
                --ui-fx-run-press-still: ui-still-rubber ${runs.rubber};
            }
        }

        @keyframes ui-rubber {
            ${frames.rubber}
        }

        @container ${unsafeCSS(drawn('press-move', 'flip-vertical'))} {
            ${control}[data-click] {
                --ui-fx-run-press-move: ui-flip-vertical ${runs.flip};
                --ui-fx-run-press-still: ui-still-flip-vertical ${runs.flip};
            }
        }

        @keyframes ui-flip-vertical {
            ${frames.vertical}
        }

        @container ${unsafeCSS(drawn('press-move', 'flip-horizontal'))} {
            ${control}[data-click] {
                --ui-fx-run-press-move: ui-flip-horizontal ${runs.flip};
                --ui-fx-run-press-still: ui-still-flip-horizontal ${runs.flip};
            }
        }

        @keyframes ui-flip-horizontal {
            ${frames.horizontal}
        }

        @container ${unsafeCSS(drawn('press-move', 'glitch'))} {
            ${control}[data-click] {
                --ui-fx-run-press-move: ui-glitch ${runs.glitch};
                --ui-fx-run-press-still: ui-still-glitch ${runs.glitch};
            }
        }

        @keyframes ui-glitch {
            ${frames.glitch}
        }

        /* While one of those four plays, the button goes on answering over its box at rest: the span
           the squeeze's frame is drawn on covers the whole of it, moved the other way about inside
           the button, so it stays where it is on the page. Without it the button left the pointer
           resting on it and came back, so the arrival that had started the move started it over, and
           a click near an edge, or anywhere on a button turned edge-on, fell on the element round
           the button — measured in the three engines. After the frame, whose place it takes. */
        @container ${unsafeCSS(taken('hover-move'))} {
            ${control}[data-enter] .edge > span {
                ${still}
            }
        }

        @container ${unsafeCSS(taken('focus-move'))} {
            ${control}[data-focus] .edge > span {
                ${still}
            }
        }

        @container ${unsafeCSS(taken('press-move'))} {
            ${control}[data-click] .edge > span {
                ${still}
            }
        }

        /* A turn in depth is undone in depth: what is inside the button is laid flat on it, and
           edge-on with it, unless the button keeps the depth of what it holds, which an isolation
           refuses. The turn makes a stacking context of its own meanwhile. */
        @container ${unsafeCSS(turned('hover-move'))} {
            ${control}[data-enter] {
                isolation: auto;
                transform-style: preserve-3d;
            }
        }

        @container ${unsafeCSS(turned('focus-move'))} {
            ${control}[data-focus] {
                isolation: auto;
                transform-style: preserve-3d;
            }
        }

        @container ${unsafeCSS(turned('press-move'))} {
            ${control}[data-click] {
                isolation: auto;
                transform-style: preserve-3d;
            }
        }

        /* The flips and the glitch write the button's turn themselves, so what the pointer or the focus
           holds there lets go as one starts and comes back once it is over, rather than all at once. */
        @container ${unsafeCSS(twisted('hover-move'))} {
            ${control}[data-enter] {
                --ui-fx-held-focus: 0;
            }
        }

        @container ${unsafeCSS(twisted('focus-move'))} {
            ${control}[data-focus] {
                --ui-fx-held: 0;
            }
        }

        @container ${unsafeCSS(twisted('press-move'))} {
            ${control}[data-click] {
                --ui-fx-held: 0;
                --ui-fx-held-focus: 0;
            }
        }

        @keyframes ui-still-rubber {
            30% {
                scale: calc(1 / 1.25) calc(1 / 0.75);
            }

            40% {
                scale: calc(1 / 0.75) calc(1 / 1.25);
            }

            50% {
                scale: calc(1 / 1.15) calc(1 / 0.85);
            }

            65% {
                scale: calc(1 / 0.95) calc(1 / 1.05);
            }

            75% {
                scale: calc(1 / 1.05) calc(1 / 0.95);
            }
        }

        @keyframes ui-still-flip-vertical {
            from {
                rotate: x -90deg;
            }

            40% {
                rotate: x 20deg;
            }

            70% {
                rotate: x -10deg;
            }

            90% {
                rotate: x 5deg;
            }

            to {
                rotate: x 0deg;
            }
        }

        @keyframes ui-still-flip-horizontal {
            from {
                rotate: y -90deg;
            }

            40% {
                rotate: y 20deg;
            }

            70% {
                rotate: y -10deg;
            }

            90% {
                rotate: y 5deg;
            }

            to {
                rotate: y 0deg;
            }
        }

        @keyframes ui-still-glitch {
            0%,
            100% {
                transform: none;
            }

            20% {
                transform: skewX(5deg) translate(4px, -2px);
            }

            40% {
                transform: skewX(-5deg) translate(-4px, 2px);
            }

            60% {
                transform: skewX(0deg) translate(2px, 2px);
            }

            80% {
                transform: skewX(-3deg) translate(-2px, -2px);
            }
        }

        @container ${unsafeCSS(drawn('press-fill', 'scan'))} {
            ${control}${usable} {
                --ui-fx-play-press: ${reference('--ui-duration-effect')};
            }

            ${control}[data-press]::after {
                --ui-fx-run-press-fill: ui-scan ${runs.crossing};
            }
        }

        @keyframes ui-scan {
            ${frames.scan}
        }

        /* A press is drawn over the light an arrival left there. Its circle outranks what an
           animation draws. And the pressed colour comes with a run of its own that leaves the layer
           empty for as long as a band or a circle takes, so the one it found there is over first:
           across that colour the band took a secondary button's label on Matrix's dark page to
           4.02:1, and the circle can take a filled button's to 3.78. */
        @container ${unsafeCSS(drawn('press-fill', 'ripple'))} and (${unsafeCSS(drawn('hover-fill', 'scan'))} or ${unsafeCSS(drawn('focus-fill', 'scan'))}) {
            ${control}[data-ripple]::after {
                background: ${ripple} no-repeat !important;
            }
        }

        @container ${outshone} {
            ${control}${usable} {
                --ui-fx-play-press: ${reference('--ui-duration-effect')};
            }

            ${control}[data-press]::after {
                --ui-fx-run-press-fill: ui-unlit ${runs.crossing};
            }
        }

        @keyframes ui-unlit {
            from,
            to {
                background: none;
            }
        }

        @container ${unsafeCSS(drawn('press-shadow', 'burst'))} {
            ${control}${usable} {
                --ui-fx-play-press: ${reference('--ui-duration-effect')};
            }

            ${control}[data-press] {
                --ui-fx-run-press-shadow: ui-press-burst ${runs.leaving};
            }
        }

        @keyframes ui-press-burst {
            ${frames.burst}
        }

        @container ${unsafeCSS(drawn('press-border', 'pulse'))} {
            ${control}${usable} {
                --ui-fx-play-press: ${reference('--ui-duration-effect')};
            }

            ${control}[data-press] {
                --ui-fx-run-press-border: ui-pulse ${runs.leaving};
            }
        }

        @keyframes ui-pulse {
            ${frames.pulse}
        }

        /* explode, shockwave and bloom: rings of the accent thrown out past the button. Each is
           drawn as an outline or as a shadow, which is ink: it reaches as far round a full-width
           button as round a small one, and never widens the page. Never in forced colours, which
           would draw a ring in one solid colour and take the shadow away. */
        @media (forced-colors: none) {
            @container ${unsafeCSS(ringing('hover'))} {
                ${control}${usable}:where(:not(:focus-visible)) {
                    --ui-fx-play-enter: ${reference('--ui-duration-effect')};
                }
            }

            @container ${unsafeCSS(ringing('focus'))} {
                ${control}:where(${usable}):focus-visible {
                    --ui-fx-play-focus: ${reference('--ui-duration-effect')};
                }
            }

            /* explode: one ring, 8px thick and soft from the start, from the edge out to 3rem,
               blurring further as it goes, while the button stays. On the curve that starts slowly,
               so the ring is seen at the edge before it flies; and centred on it, since begun just
               outside, its blur left it at half strength where the button ends — both measured for
               RFC 0004. On the band's layer, which gives it up while the ring flies. */
            @container ${unsafeCSS(drawn('hover-border', 'explode'))} {
                ${control}[data-enter] .edge::before {
                    ${ring}
                    --ui-fx-run-hover-ring: ui-hover-explode ${runs.crossing};
                }
            }

            @container ${unsafeCSS(drawn('focus-border', 'explode'))} {
                ${control}[data-focus] .edge::before {
                    ${ring}
                    --ui-fx-run-focus-ring: ui-focus-explode ${runs.crossing};
                }
            }

            @container ${unsafeCSS(drawn('press-border', 'explode'))} {
                ${control}${usable} {
                    --ui-fx-play-press: ${reference('--ui-duration-effect')};
                }

                ${control}[data-press] .edge::before {
                    ${ring}
                    --ui-fx-run-press-ring: ui-explode ${runs.crossing};
                }
            }

            /* shockwave, a line of 2px, and bloom, a disc of the accent: circles from the button's
               middle, half as far again past its corner as the explode's ring goes past its edge.
               Under the button, so they come out from behind it and never cross its label, on a span
               src/play.ts lays before it: what the button holds is drawn over the button's own fill.
               Round a dot of 2px, whose rounded corner the outline and the shadow both grow with; a
               corner of nothing stays square. */
            @container ${circled} {
                ${control}${usable} {
                    --ui-fx-play-press: ${reference('--ui-duration-effect')};
                }
            }

            @container ${circling} {
                ${control} {
                    anchor-name: --button;
                }

                .wave {
                    position-anchor: --button;
                    top: calc(anchor(50%) - 1px);
                    left: calc(anchor(50%) - 1px);
                    width: 2px;
                    height: 2px;
                    border-radius: 1px;
                    opacity: 0;
                }
            }

            @container ${unsafeCSS(drawn('hover-border', 'shockwave'))} {
                .wave[data-enter] {
                    ${shockwave}
                }
            }

            @container ${unsafeCSS(drawn('focus-border', 'shockwave'))} {
                .wave[data-focus] {
                    ${shockwave}
                }
            }

            @container ${unsafeCSS(drawn('press-border', 'shockwave'))} {
                .wave[data-press] {
                    ${shockwave}
                }
            }

            @container ${unsafeCSS(drawn('hover-border', 'bloom'))} {
                .wave[data-enter] {
                    animation: ui-bloom ${runs.leaving};
                }
            }

            @container ${unsafeCSS(drawn('focus-border', 'bloom'))} {
                .wave[data-focus] {
                    animation: ui-bloom ${runs.leaving};
                }
            }

            @container ${unsafeCSS(drawn('press-border', 'bloom'))} {
                .wave[data-press] {
                    animation: ui-bloom ${runs.leaving};
                }
            }
        }

        @keyframes ui-hover-explode {
            ${frames.explode}
        }

        @keyframes ui-focus-explode {
            ${frames.explode}
        }

        @keyframes ui-explode {
            ${frames.explode}
        }

        @keyframes ui-shockwave {
            from {
                outline-offset: calc(var(--ui-fx-height) / 2);
                opacity: 1;
            }

            50% {
                opacity: 0.7;
            }

            to {
                outline-offset: calc(hypot(var(--ui-fx-width), var(--ui-fx-height)) / 2 + 4.5rem);
                opacity: 0;
            }
        }

        @keyframes ui-bloom {
            from {
                box-shadow: 0 0 0 calc(var(--ui-fx-height) / 2) ${reference('--ui-color-accent')};
                opacity: 0.45;
            }

            to {
                box-shadow: 0 0 0 calc(hypot(var(--ui-fx-width), var(--ui-fx-height)) / 2 + 4.5rem)
                    ${reference('--ui-color-accent')};
                opacity: 0;
            }
        }

        /* The shatter and the split, which a filter draws as the press lands — src/shatter.ts. The
           sheet decides and the script only reads what it decided: the choice on a button that can
           be used, and the time and curve its pieces go back together on, so a host's own time
           reaches them and the collapse takes it to nothing. Before the press, which the script
           reads as it lands. A move's curve, which does not pass its end: on one that does, the
           pieces settled a pixel either way of where they came to rest, and the cracks flickered —
           measured for RFC 0004. */
        @container ${broken} {
            ${control}${usable} {
                --ui-fx-press: ${unsafeCSS(chosen('press-move'))};
                --ui-fx-press-time: ${reference('--ui-duration-effect')};
                --ui-fx-press-curve: ${reference('--ui-easing-move')};
            }
        }

        /* sparks, beams, confetti and fragments: what a press throws out from the edge as it lands,
           flown by src/particles.ts, which reads what is decided here — the choice on a button that
           can be used, and the time a flight lasts, about, so a host's own time reaches it and the
           collapse takes it to nothing. Never in forced colours, which would draw every particle in
           the one colour a surface takes. */
        @media (forced-colors: none) {
            @container ${thrown} {
                ${control} {
                    anchor-name: --button;
                }

                ${control}${usable} {
                    --ui-fx-throw: ${unsafeCSS(chosen('press-shadow'))};
                    --ui-fx-throw-time: ${reference('--ui-duration-flourish')};
                }
            }
        }

        /* The flock a throw lays in the top layer: a box of nothing held on the button's middle,
           wherever a scroll takes it, with all the user agent gives a popover undone. */
        .flock {
            position: fixed;
            position-anchor: --button;
            inset: anchor(50%) auto auto anchor(50%);
            width: 0;
            height: 0;
            margin: 0;
            padding: 0;
            overflow: visible;
            border: 0;
            background: none;
            pointer-events: none;
        }

        /* A particle, of the size it is handed, its middle on the flock's and seen only as it flies. */
        .flock span {
            --ui-fx-tone: ${reference('--ui-color-accent')};
            position: absolute;
            inset: 0 auto auto 0;
            width: var(--ui-fx-size);
            height: var(--ui-fx-size);
            translate: -50% -50%;
            background: var(--ui-fx-tone);
            opacity: 0;
        }

        /* One in three of the sparks and of the beams is the info's. */
        :is([data-thrown='sparks'], [data-thrown='beams']) span:nth-child(3n + 1) {
            --ui-fx-tone: ${reference('--ui-color-info')};
        }

        [data-thrown='sparks'] span {
            border-radius: 50%;
            box-shadow: 0 0 6px 1px var(--ui-fx-tone);
        }

        /* A ray as long as its size, faded in from its tail, which is the end it turns about. */
        [data-thrown='beams'] span {
            height: 2px;
            translate: 0 -50%;
            transform-origin: 0 50%;
            border-radius: 1px;
            background: linear-gradient(to right, transparent, var(--ui-fx-tone) 40%);
            box-shadow: 0 0 4px var(--ui-fx-tone);
        }

        /* Five colours and four cuts — a strip, a square, a disc and a triangle — each taken in its
           turn, so a flock of two dozen holds every cut in every colour. */
        [data-thrown='confetti'] span:nth-child(5n + 2) {
            --ui-fx-tone: ${reference('--ui-color-info')};
        }

        [data-thrown='confetti'] span:nth-child(5n + 3) {
            --ui-fx-tone: ${reference('--ui-color-success')};
        }

        [data-thrown='confetti'] span:nth-child(5n + 4) {
            --ui-fx-tone: ${reference('--ui-color-warning')};
        }

        [data-thrown='confetti'] span:nth-child(5n) {
            --ui-fx-tone: ${reference('--ui-color-danger')};
        }

        [data-thrown='confetti'] span:nth-child(4n + 1) {
            width: calc(var(--ui-fx-size) * 1.4);
            height: calc(var(--ui-fx-size) * 0.6);
            border-radius: 1px;
        }

        [data-thrown='confetti'] span:nth-child(4n + 3) {
            border-radius: 50%;
        }

        [data-thrown='confetti'] span:nth-child(4n) {
            clip-path: polygon(50% 0, 100% 100%, 0 100%);
        }

        /* Cut to the outline it is handed, a little lighter or darker than the one beside it, so
           chips that cross are told apart. */
        [data-thrown='fragments'] span {
            clip-path: var(--ui-fx-outline);
        }

        [data-thrown='fragments'] span:nth-child(3n + 1) {
            --ui-fx-tone: oklch(from ${reference('--ui-color-accent')} calc(l + 0.08) c h);
        }

        [data-thrown='fragments'] span:nth-child(3n + 2) {
            --ui-fx-tone: oklch(from ${reference('--ui-color-accent')} calc(l - 0.08) c h);
        }

        /* The focus ring drawn otherwise, on the outline the button draws it in and at once, since the
           ring says where the reader is. slim: half as thick, and twice as far off. bold: half as
           thick again. tight: on the button's edge, with no gap. dashed; and double, which needs the
           width for its two lines and the gap between them. */
        @container ${unsafeCSS(drawn('focus-ring', 'slim'))} {
            ${control}:where(${usable}):focus-visible {
                outline-width: 1px;
                outline-offset: 4px;
            }
        }

        @container ${unsafeCSS(drawn('focus-ring', 'bold'))} {
            ${control}:where(${usable}):focus-visible {
                outline-width: 3px;
            }
        }

        @container ${unsafeCSS(drawn('focus-ring', 'tight'))} {
            ${control}:where(${usable}):focus-visible {
                outline-offset: 0;
            }
        }

        /* Against a fill of its own colour, which is what a primary's is until a theme names them apart,
           that ring is the button drawn two pixels larger. So where no theme draws a primary an edge,
           its edge is its label's colour between the two, which stands off the fill in every theme.
           But where the focus parts them itself, with an edge in the accent, or lit all round. */
        @container ${unsafeCSS(drawn('focus-ring', 'tight'))} and ${unsoftened} and (not (${unsafeCSS(drawn('focus-border', 'accent'))} or ${unsafeCSS(drawn('focus-border', 'edge'))})) {
            ${control}.primary:where(${usable}):focus-visible::after {
                border-color: ${reference('--ui-color-primary-contrast')};
            }
        }

        @container ${unsafeCSS(drawn('focus-ring', 'dashed'))} {
            ${control}:where(${usable}):focus-visible {
                outline-style: dashed;
            }
        }

        @container ${unsafeCSS(drawn('focus-ring', 'double'))} {
            ${control}:where(${usable}):focus-visible {
                outline-width: 4px;
                outline-style: double;
            }
        }

        /* inset: the ring two pixels inside the edge, in the label's colour, which stands off the fill
           and the edge both. */
        @container ${ringInset} {
            ${control}:where(${usable}):focus-visible {
                outline-color: currentColor;
                outline-offset: -5px;
            }
        }

        /* Where a button's edge is its own colour, a primary has none a reader sees, so its ring
           stands two pixels inside the end of the fill; and a secondary's is its label's, so its ring
           takes the focus's colour: an edge and a ring of one colour, two pixels apart, read as one
           heavier line. Forced colours draw an edge on both, and the ring in the system's colour. */
        @media (forced-colors: none) {
            @container ${ringInset} and ${unsoftened} {
                ${control}.primary:where(${usable}):focus-visible {
                    outline-offset: -4px;
                }

                ${control}.secondary:where(${usable}):focus-visible {
                    outline-color: ${reference('--ui-color-focus')};
                }
            }
        }

        /* A pressed toggle and a current button are filled there with the highlight, which is the
           colour Chromium draws a ring in, so theirs is in the text the system pairs with it. */
        @media (forced-colors: active) {
            @container ${ringInset} {
                ${control}:is(
                        [aria-pressed='true'],
                        [aria-current]:not([aria-current='false'])
                    ):where(${usable}):focus-visible {
                    outline-color: HighlightText;
                }
            }
        }

        /* And the ring that moves on that outline, there from the first frame. breathe: in at its
           widest, as the light that breathes round the button is in at its strongest, then closed and
           opened again, once a round, until the loop settles on the ring at rest. An engine draws an
           outline on whole pixels, so its way is four of them in half a round: slower, or shorter, it
           would be seen to jump from one to the next. implode: closed in from further out, faint.
           rainbow: its colour gone round the wheel and back to its own hue. */
        @container ${unsafeCSS(drawn('focus-ring', 'breathe'))} {
            ${control}:where(${usable}):focus-visible {
                --ui-fx-run-focus-outline: ui-ring-breathe
                    calc(${reference('--ui-duration-loop')} / 2) ${reference('--ui-easing-move')}
                    calc(${rounds} * 2 - 1) alternate-reverse;
                ${playing}
            }
        }

        @container ${unsafeCSS(drawn('focus-ring', 'implode'))} {
            ${control}:where(${usable}):focus-visible {
                --ui-fx-run-focus-outline: ui-ring-implode ${runs.leaving};
                ${playing}
            }
        }

        @container ${unsafeCSS(drawn('focus-ring', 'rainbow'))} {
            ${control}:where(${usable}):focus-visible {
                outline-color: ${ringed};
                --ui-fx-run-focus-outline: ui-focus-turn ${settling} linear;
                ${playing}
            }
        }

        @keyframes ui-ring-breathe {
            to {
                outline-offset: 6px;
            }
        }

        @keyframes ui-ring-implode {
            from {
                outline-offset: 14px;
                outline-color: color-mix(
                    in srgb,
                    ${reference('--ui-color-focus')} 40%,
                    transparent
                );
            }
        }

        /* none: no ring where a light, a drop or a line the focus holds stays on the button and
           says as much, a halo with nothing drawn over it among them. Everywhere else the ring
           stays, so the focus is never left unseen: with nothing beside it, with what leaves little
           to see on one button or another, in forced colours, where no light is drawn, and for a
           reader who asks for more contrast, since none of them holds a ring's 3:1 on every
           button. */
        @media (forced-colors: none) and (not (prefers-contrast: more)) {
            @container ${instead} {
                ${control}:where(${usable}):focus-visible {
                    outline-style: none;
                }
            }

            /* And out of sight while one that goes is there. Each under the mark its light starts
               under, and a loop's held where the focus left it, as the loop is, so where the light
               did not start the ring is there. The longest last, since the ring has one place in
               the list. */
            @container ${unsafeCSS(ringless)} and ${unsafeCSS(drawn('focus-shadow', 'burst'))} {
                ${control}:where(${usable}):focus-visible {
                    --ui-fx-run-focus-outline: ${aside.thrown};
                    ${playing}
                }
            }

            @container ${thrownInstead} {
                ${control}[data-focus]:where(${usable}) {
                    --ui-fx-run-focus-outline: ${aside.thrown};
                    ${playing}
                }
            }

            @container ${unsafeCSS(ringless)} and ${unsafeCSS(drawn('focus-shadow', 'breathe'))} {
                ${control}[data-stay]:where(${usable}) {
                    --ui-fx-run-focus-outline: ui-ring-aside
                        calc(${reference('--ui-duration-loop')} * (${rounds} - 1)) linear
                        var(--ui-fx-roll-focus, paused);
                    ${playing}
                }
            }

            @container ${loopedInstead} {
                ${control}[data-stay]:where(${usable}) {
                    --ui-fx-run-focus-outline: ui-ring-aside ${settling} linear
                        var(--ui-fx-roll-focus, paused);
                    ${playing}
                }
            }
        }

        @keyframes ui-ring-aside {
            ${aside.frames}
        }

        /* The focus ring glided over from the control the reader saw it on last, which the
           page's ring flies — src/ring.ts. The sheet decides and the script only reads what it
           decided: the choice while the reader can see the focus, and the flight's time and curve
           resolved on the button, so a host's own time reaches the flight and the collapse takes
           it to nothing. Never in forced colours, where the ring is the system's and nothing
           flies. */
        @media (forced-colors: none) {
            @container ${unsafeCSS(drawn('focus-ring', 'glide'))} {
                ${control}:where(${usable}):focus-visible {
                    --ui-fx-ring: glide;
                    --ui-fx-ring-time: ${reference('--ui-duration-travel')};
                    --ui-fx-ring-curve: ${reference('--ui-easing-move')};
                }
            }

            /* The glitch, which the page's ring plays over the button's own: shaken, and split
               into two lines thrown either way in the danger and the info, RFC 0004's glitch
               colours. A flourish, on a straight clock, since its steps are counted along it. */
            @container ${unsafeCSS(drawn('focus-ring', 'glitch'))} {
                ${control}:where(${usable}):focus-visible {
                    --ui-fx-ring: glitch;
                    --ui-fx-ring-time: ${reference('--ui-duration-flourish')};
                    --ui-fx-ring-curve: linear;
                    --ui-fx-ring-left: ${reference('--ui-color-danger')};
                    --ui-fx-ring-right: ${reference('--ui-color-info')};
                }
            }

            /* The refocus, which the page's ring plays over the button's own: brought into focus
               from a blur as the focus arrives, and blurred away as it leaves — as a surface comes
               into focus and goes out of it, on the curves an arrival and a departure take, over a
               quarter again an effect's time. */
            @container ${unsafeCSS(drawn('focus-ring', 'refocus'))} {
                ${control}:where(${usable}):focus-visible {
                    --ui-fx-ring: refocus;
                    --ui-fx-ring-time: ${reference('--ui-duration-effect')};
                    --ui-fx-ring-curve: ${reference('--ui-easing-enter')};
                    --ui-fx-ring-exit: ${reference('--ui-easing-exit')};
                }
            }

            /* The trace, the button's own ring drawn round once by the page's, from the top and
               clockwise, in the time and on the curve a line round the edge is drawn on. */
            @container ${unsafeCSS(drawn('focus-ring', 'trace'))} {
                ${control}:where(${usable}):focus-visible {
                    --ui-fx-ring: trace;
                    --ui-fx-ring-time: ${reference('--ui-duration-flourish')};
                    --ui-fx-ring-curve: ${reference('--ui-easing-move')};
                }
            }
        }
    `;
}

/**
 * The sheet of a field's effects, for the component whose tag less `ui-` is `component`: each
 * effect drawn under that component's query, so its own taste reaches it — the input's, the
 * textarea's and the select's. `able` is what the control is when the pointer can change it,
 * besides under it: not disabled, and where the reader types, not read-only — a select has no
 * read-only to guard against, so its sheet names none.
 *
 * **What it asks of the component.** Its control is the element `component` names — an `<input>`,
 * a `<textarea>` or a `<select>` — and the child of a `.glow` box in its shadow root, the box a
 * theme's glow is drawn on, with the control's size and corner; and `arrive()` is bound to the
 * control's focus, with `watch()` called as the component connects. The sheet comes after the
 * component's own. What the box holds beside the control, an `.affix` laid over its padding as
 * `<ui-input>`'s prefix and suffix are, takes what the control's placeholder takes under a light,
 * wherever in the box it is drawn; and the pointer's light gives way to a button in the box, a
 * `.tool` of the component's or one of the page's in the `action` slot.
 *
 * **Nothing moves the control on its own.** A field is where the reference measured motion getting in the way
 * of the reader, who is typing or choosing there: an effect changes what is round the control, or
 * moves the box it sits in, the ring with it. The pointer's effects are drawn on a field the
 * pointer can change and yield to the focus, which in a field is where the reader is acting.
 *
 * Built once for each component, as it is defined: a function, and safe as one, for the reason
 * {@link buttonEffects} gives.
 *
 * **A field is a form's control, so it answers what a form's control does**: its label at the
 * focus, and an error — the border and the fill of a field whose control reads
 * `aria-invalid="true"`, which is what a screen reader reads too. The message comes as it did.
 */
export function fieldEffects(component: string, able: string): CSSResult {
    /** The condition of each effect, and what the host reads the choices in — see `drawn` above. */
    const { drawn, reads } = choices(component, [
        'hover-fill',
        'hover-shadow',
        'hover-border',
        'focus-ring',
        'focus-label',
        'focus-fill',
        'focus-shadow',
        'focus-move',
        'invalid-border',
        'invalid-fill',
    ]);

    /** The control, the element the component's name names. */
    const control = unsafeCSS(component);

    /** What the control is when the pointer can change it. */
    const pointable = unsafeCSS(able);

    /** Where the focus ring is to give its place to something else the focus draws. */
    const ringless = unsafeCSS(drawn('focus-ring', 'none'));

    /** Where the focus holds a light or a drop that stays on the control in its place. */
    const instead = unsafeCSS(
        `${drawn('focus-shadow', 'inner')} or ${drawn('focus-shadow', 'raise')}`,
    );

    /** True wherever any of the effects that move a field is chosen, by a consumer or a taste. */
    const moving = unsafeCSS(
        fieldMoves.map(([moment, effect]) => drawn(moment, effect)).join(' or '),
    );

    /** True wherever a light that follows the pointer is chosen, which the engine follows for. */
    const following = unsafeCSS(
        [
            drawn('hover-fill', 'spotlight'),
            drawn('hover-shadow', 'cast'),
            drawn('hover-border', 'edge'),
        ].join(' or '),
    );

    /**
     * True wherever the boundary under the pointer is left as it rests: `none`, and the edge, whose
     * band is the pointer's answer in the darkening's place.
     */
    const resting = unsafeCSS(
        ['none', 'edge'].map((effect) => drawn('hover-border', effect)).join(' or '),
    );

    return css`
        :host {
            ${unsafeCSS(reads)}
        }

        /* What they move transitions only once one of them is chosen, so with none the boundary
           is still the only thing that moves: the shadow and the fill on the control's own, and
           the place on the box round it, each over an effect's time on the curve an arrival
           takes. */
        @container ${moving} {
            ${control} {
                transition-property: border-color, box-shadow, background-color;
                transition-duration:
                    ${reference('--ui-duration-state')}, ${reference('--ui-duration-effect')},
                    ${reference('--ui-duration-effect')};
                transition-timing-function:
                    ${reference('--ui-easing-state')}, ${reference('--ui-easing-enter')},
                    ${reference('--ui-easing-enter')};
            }

            .glow {
                transition: translate ${reference('--ui-duration-effect')}
                    ${reference('--ui-easing-enter')};
            }
        }

        /* The control's one list of animations, read from the kinds that animate it: its shadow's,
           which the focus's burst writes; the focus's fill's, which the shimmer writes; an error's
           fill's, which the flash writes; and the ring's. One list, since an element has one, and
           two rules writing it leave one effect unplayed; a kind that plays nothing reads as
           none. */
        ${control} {
            animation:
                var(--ui-fx-run-shadow, none), var(--ui-fx-run-fill, none),
                var(--ui-fx-run-error, none), var(--ui-fx-run-outline, none);
        }

        /* The pointer's, on a field the pointer can change — not one that cannot be used or written
           in — which only a pointer that hovers can ask for: a tap leaves the hover behind, and
           what it drew would stay with it. The focus wins.

           raise: the button's drop, under the control. glow: the button's light of the accent,
           blurred round the control. tint: the button's, a little of the accent in the fill, which
           every component's lights are drawn in and over which every shipped palette's text and
           placeholder hold 4.5:1 — measured for RFC 0004. none, for the boundary: today's
           darkening taken away, so it stays as it rests, and a field in error keeps its red, which
           the darkening covers. The edge takes it away too, its band the pointer's answer in its
           place, as a button's and a drawn control's is: under the darkening the whole boundary
           went to the text, and the band was lost in it. */
        @media (hover: hover) {
            @container ${unsafeCSS(drawn('hover-shadow', 'raise'))} {
                ${control}:hover${pointable}:not(:focus-visible) {
                    box-shadow: ${raise};
                }
            }

            @container ${unsafeCSS(drawn('hover-shadow', 'glow'))} {
                ${control}:hover${pointable}:not(:focus-visible) {
                    box-shadow: ${glow};
                }
            }

            @container ${unsafeCSS(drawn('hover-fill', 'tint'))} {
                ${control}:hover${pointable}:not(:focus-visible) {
                    background-color: ${tint};
                }
            }

            @container ${resting} {
                ${control}:hover${pointable}:not(:focus-visible) {
                    border-color: ${reference('--ui-color-border')};
                }

                ${control}[aria-invalid='true']:hover${pointable}:not(:focus-visible) {
                    border-color: ${reference('--ui-color-danger')};
                }
            }
        }

        @container ${unsafeCSS(drawn('focus-shadow', 'raise'))} {
            ${control}:focus-visible {
                box-shadow: ${raise};
            }
        }

        /* The lights that follow the pointer, which the pointer engine follows for — src/pointer.ts
           — handed the box round the control, so the control and the box's own layer both read
           where the pointer is. Handed a duration it reads no other way, where the sheet chose a
           light, the pointer can hover and can change the field, so the collapse takes it to
           nothing and nothing follows. */
        @media (hover: hover) {
            @container ${following} {
                .glow:has(> ${control}${pointable}) {
                    --ui-fx-follow: ${reference('--ui-duration-effect')};
                }
            }
        }

        /* spotlight: a light where the pointer is, as strong as it is near, at rest as under the
           pointer, as the button's light is. In front of what the control hands over as behind it.
           The focus wins.

           It brings the ground nearer the placeholder and what the box holds beside the control,
           which are in the muted text: that clears 4.5:1 at rest and little more, and fell to 3.73:1
           on Matrix's light page and to 4.03:1 on its dark one. So they take a quarter of the text in
           as the light comes, and every shipped palette's hold 4.5:1 over it. Not the halo below:
           this light stays for as long as the pointer does, and a halo held that long over a fill a
           theme lets the page through is a white line round every letter.

           It gives way to a button the box holds while the pointer is on it. The field's own has
           nothing but the fill it takes there to be read by, which the light took from 1.29:1 to
           1.06:1 from the field over the darkest page Glass holds over; and the page's, in the
           action slot, is lit as a button is, where the field's light came through its fill and
           round it. */
        @container ${unsafeCSS(drawn('hover-fill', 'spotlight'))} {
            .glow {
                --ui-fx-light: var(--ui-fx-pointer-near, 0);
            }

            .glow:has(:is(.tool, slot[name='action']):hover) {
                --ui-fx-light: 0;
            }

            ${control}${pointable}:not(:focus-visible) {
                background-image: ${spotlitField}, var(--ui-fx-behind, none);
                background-size: auto, var(--ui-fx-behind-size, auto);
                background-position:
                    0 0,
                    var(--ui-fx-behind-position, 0 0);
                background-repeat: no-repeat;
            }

            ${control}${pointable}:not(:focus-visible)::placeholder,
            .glow:has(> ${control}${pointable}:not(:focus-visible)) .affix {
                color: color-mix(
                    in oklab,
                    ${reference('--ui-color-text-muted')},
                    ${reference('--ui-color-text')} calc(var(--ui-fx-light, 0) * 25%)
                );
            }
        }

        /* cast: the button's, on the control's own shadow, as strong as the pointer is near,
           whether it is over the field or not. The focus wins. */
        @container ${unsafeCSS(drawn('hover-shadow', 'cast'))} {
            ${control}${pointable}:not(:focus-visible) {
                box-shadow: ${cast};
            }
        }

        /* edge: a band in the accent pushed off the page, lit along the boundary nearest the
           pointer and as strong as it is near, on the layer round the box — the one an error's
           border draws on, which the band leaves to a field in error. Cut to the band as the
           button's is, Safari's prefixed mask first and the standard one after, for the reason the
           button's gives. The focus wins. */
        @container ${unsafeCSS(drawn('hover-border', 'edge'))} {
            .glow:not(:has(> [aria-invalid='true']))::after {
                padding: 2px;
                background: radial-gradient(
                    ellipse 100% 100% at var(--ui-fx-pointer-x, -999px)
                        var(--ui-fx-pointer-y, -999px),
                    ${far},
                    transparent
                );
                -webkit-mask:
                    linear-gradient(#000 0 0) content-box,
                    linear-gradient(#000 0 0);
                -webkit-mask-composite: xor;
                mask:
                    linear-gradient(#000 0 0) content-box exclude,
                    linear-gradient(#000 0 0);
                opacity: 0;
            }

            .glow:has(
                    > ${control}${pointable}:not(:focus-visible):not([aria-invalid='true'])
                )::after {
                opacity: var(--ui-fx-pointer-near, 0);
            }
        }

        /* inner: the button's light held inside the boundary, for as long as the focus stays. */
        @container ${unsafeCSS(drawn('focus-shadow', 'inner'))} {
            ${control}:focus-visible {
                box-shadow: ${inner};
            }
        }

        /* shimmer: the button's sheen swept across the control at the focus, under the text it
           passes beneath, four rounds of the loop's period and then at rest, through the property
           the button's moves through. In the light a button sweeps over a surface, as a field's
           text is a surface's, the text and the placeholder taking the halo below while it sweeps.
           In front of whatever the control paints in its background, which a component hands over
           as --ui-fx-behind, its size and its place — the select's caret — and which reads as
           nothing where it hands none over. */
        @container ${unsafeCSS(drawn('focus-fill', 'shimmer'))} {
            ${control}:focus-visible {
                background-image:
                    linear-gradient(
                        100deg,
                        transparent 35%,
                        ${sheenOverSurface} 50%,
                        transparent 65%
                    ),
                    var(--ui-fx-behind, none);
                background-size:
                    250% 100%,
                    var(--ui-fx-behind-size, auto);
                background-position:
                    var(--ui-fx-shimmer) 0,
                    var(--ui-fx-behind-position, 0 0);
                background-repeat: no-repeat;
                --ui-fx-run-fill:
                    ui-shimmer ${reference('--ui-duration-loop')} linear
                        ${reference('--ui-iteration-settle')},
                    ui-halo ${reference('--ui-duration-loop')} linear
                        ${reference('--ui-iteration-settle')};
            }

            /* What a field carries beside its control, laid over the same fill, takes the halo its
               text takes while the sheen passes under both. */
            .glow:has(> ${control}:focus-visible) .affix {
                animation: ui-halo ${reference('--ui-duration-loop')} linear
                    ${reference('--ui-iteration-settle')};
            }
        }

        /* The halo a field's text and placeholder take for as long as a light passes under them —
           the shimmer's sheen, the flash's danger — in the fill made opaque. The sheen took a
           field's placeholder to 2.8:1 at its peak in every theme and scheme, and the flash to
           3.49:1 at its start on Matrix's light page, since its colour clears 4.5:1 at rest and no
           more. A halo that fills the letters' inner details is the text's background, WCAG says,
           so the text keeps the contrast it has at rest, and the light still shows round it.
           Played beside the light rather than held, since over a fill a theme lets the page
           through the opaque halo shows round the text. The placeholder inherits it. */
        @keyframes ui-halo {
            from,
            to {
                text-shadow:
                    0 0 1px rgb(from ${reference('--ui-color-surface-control')} r g b / 1),
                    0 0 2px rgb(from ${reference('--ui-color-surface-control')} r g b / 1),
                    0 0 3px rgb(from ${reference('--ui-color-surface-control')} r g b / 1),
                    0 0 4px rgb(from ${reference('--ui-color-surface-control')} r g b / 1);
            }
        }

        @keyframes ui-shimmer {
            from {
                --ui-fx-shimmer: 150%;
            }

            to {
                --ui-fx-shimmer: -50%;
            }
        }

        /* tint at the focus: the pointer's, for as long as the focus stays. */
        @container ${unsafeCSS(drawn('focus-fill', 'tint'))} {
            ${control}:focus-visible {
                background-color: ${tint};
            }
        }

        /* burst: the button's light bursting out round the control as the reader sees the focus
           arrive, and gone, on the shadow's place in the control's list. */
        @container ${unsafeCSS(drawn('focus-shadow', 'burst'))} {
            ${control}:focus-visible {
                --ui-fx-run-shadow: ui-burst ${reference('--ui-duration-flourish')}
                    ${reference('--ui-easing-enter')};
            }
        }

        @keyframes ui-burst {
            from {
                box-shadow: 0 0 0 0 rgb(from ${reference('--ui-color-accent')} r g b / 0.8);
            }

            to {
                box-shadow: 0 0 15px 10px rgb(from ${reference('--ui-color-accent')} r g b / 0);
            }
        }

        /* lift: the box round the control two pixels up, the control and its ring with it, for as
           long as the focus stays. */
        @container ${unsafeCSS(drawn('focus-move', 'lift'))} {
            .glow:has(> :focus-visible) {
                translate: 0 -2px;
            }
        }

        /* accent: the label in the accent with a fifth of the text's colour mixed in, so it still
           reads as a label, while the focus stays: the accent alone was 4.31:1 on Matrix's light
           page and on Glass's dark one, under the 4.5:1 text clears, and a fifth of the text took
           every theme and scheme to 5.4:1 or more — measured for RFC 0004. On the label's own
           transition, over an effect's time on the state's curve. */
        @container ${unsafeCSS(drawn('focus-label', 'accent'))} {
            label {
                transition: color ${reference('--ui-duration-effect')}
                    ${reference('--ui-easing-state')};
            }

            label:has(+ .glow > :focus-visible) {
                color: color-mix(
                    in oklab,
                    ${reference('--ui-color-accent')} 80%,
                    ${reference('--ui-color-text')}
                );
            }
        }

        /* glow: a light of the accent behind the label, which leaves its colour as it is, while
           the focus stays. */
        @container ${unsafeCSS(drawn('focus-label', 'glow'))} {
            label {
                transition: text-shadow ${reference('--ui-duration-effect')}
                    ${reference('--ui-easing-state')};
            }

            label:has(+ .glow > :focus-visible) {
                text-shadow: 0 0 0.5rem rgb(from ${reference('--ui-color-accent')} r g b / 0.7);
            }
        }

        /* The layer an error's border draws on, and the pointer's band on a field with no error:
           round the box, which it is laid out against, and taking no pointer, so the field itself
           never moves. After the control, since the two are drawn in the order of the tree where
           both are positioned: a select under the base appearance is, and drew over the band while
           the layer came before it. */
        @container ${unsafeCSS(drawn('invalid-border', 'pulse'))} or ${unsafeCSS(drawn('invalid-border', 'split'))} or ${unsafeCSS(drawn('invalid-border', 'glow'))} or ${unsafeCSS(drawn('hover-border', 'edge'))} {
            .glow {
                position: relative;
            }

            .glow::after {
                content: '';
                position: absolute;
                inset: 0;
                border-radius: inherit;
                pointer-events: none;
            }
        }

        /* pulse: a band of the danger sent out from a field in error and fading, four rounds of a
           flourish and then at rest, as a loop does for a state that stands for as long as the
           reader leaves it. */
        @container ${unsafeCSS(drawn('invalid-border', 'pulse'))} {
            .glow:has(> [aria-invalid='true'])::after {
                animation: ui-pulse-danger ${reference('--ui-duration-flourish')}
                    ${reference('--ui-easing-enter')} ${reference('--ui-iteration-settle')};
            }
        }

        /* split: the boundary split into the danger and the info where it is, thrown a few pixels
           either way and back, as the glitch splits the ring. Its rounds are an effect's, about
           half the pulse's, so it plays twice as many and ends close to it, then rests. */
        @container ${unsafeCSS(drawn('invalid-border', 'split'))} {
            .glow:has(> [aria-invalid='true'])::after {
                animation: ui-split ${reference('--ui-duration-effect')} linear
                    calc(${reference('--ui-iteration-settle')} * 2);
            }
        }

        /* glow: a light of the danger held round a field in error, as the button's glow is held
           round it in the accent, for as long as the error stands; not round one that cannot be
           used, which lights nothing. */
        @container ${unsafeCSS(drawn('invalid-border', 'glow'))} {
            .glow:has(> [aria-invalid='true']:not(:disabled))::after {
                box-shadow: 0 0 0.75rem 0.125rem
                    rgb(from ${reference('--ui-color-danger')} r g b / 0.5);
            }
        }

        @keyframes ui-split {
            20% {
                box-shadow:
                    -3px 0 0 0 ${reference('--ui-color-danger')},
                    3px 0 0 0 ${reference('--ui-color-info')};
            }

            40% {
                box-shadow:
                    3px 0 0 0 ${reference('--ui-color-danger')},
                    -3px 0 0 0 ${reference('--ui-color-info')};
            }

            60% {
                box-shadow:
                    -2px 1px 0 0 ${reference('--ui-color-danger')},
                    2px -1px 0 0 ${reference('--ui-color-info')};
            }

            80% {
                box-shadow:
                    1px 0 0 0 ${reference('--ui-color-danger')},
                    -1px 0 0 0 ${reference('--ui-color-info')};
            }
        }

        @keyframes ui-pulse-danger {
            from {
                box-shadow: 0 0 0 0 rgb(from ${reference('--ui-color-danger')} r g b / 0.5);
            }

            to {
                box-shadow: 0 0 0 12px rgb(from ${reference('--ui-color-danger')} r g b / 0);
            }
        }

        /* flash: a field in error tinted from a fifth of the danger back to its fill, four rounds of
           a flourish on the curve a departure takes. Mixed into the fill rather than laid over it,
           since a field has text in it to read: laid over, the text of a field in error fell to
           3.14:1 at each round's start on Matrix's light page, and mixed in it holds 4.74:1 at the
           least, in every theme and scheme — measured for RFC 0004. The placeholder takes the halo
           below for as long as the flash plays. */
        @container ${unsafeCSS(drawn('invalid-fill', 'flash'))} {
            ${control}[aria-invalid='true'] {
                --ui-fx-run-error:
                    ui-flash ${reference('--ui-duration-flourish')} ${reference('--ui-easing-exit')}
                        ${reference('--ui-iteration-settle')},
                    ui-halo ${reference('--ui-duration-flourish')} linear
                        ${reference('--ui-iteration-settle')};
            }

            .glow:has(> ${control}[aria-invalid='true']) .affix {
                animation: ui-halo ${reference('--ui-duration-flourish')} linear
                    ${reference('--ui-iteration-settle')};
            }
        }

        @keyframes ui-flash {
            from {
                background-color: color-mix(
                    in oklab,
                    ${reference('--ui-color-danger')} 20%,
                    ${reference('--ui-color-surface-control')}
                );
            }
        }

        /* none: no ring where an inner light or a raise stays in its place, and none in sight while
           a burst plays round the control, as a button's gives way, and never in forced colours,
           nor for a reader who asks for more contrast. */
        @media (forced-colors: none) and (not (prefers-contrast: more)) {
            @container ${ringless} and (${instead}) {
                ${control}:focus-visible {
                    outline-style: none;
                }
            }

            @container ${ringless} and ${unsafeCSS(drawn('focus-shadow', 'burst'))} {
                ${control}:focus-visible {
                    --ui-fx-run-outline: ${aside.thrown};
                }
            }
        }

        @keyframes ui-ring-aside {
            ${aside.frames}
        }

        /* The focus ring glided over from the control the reader saw it on last, which the page's
           ring flies — src/ring.ts — as the button hands it the flight: the choice while the
           reader can see the focus, and its time and curve, never in forced colours. */
        @media (forced-colors: none) {
            @container ${unsafeCSS(drawn('focus-ring', 'glide'))} {
                ${control}:focus-visible {
                    --ui-fx-ring: glide;
                    --ui-fx-ring-time: ${reference('--ui-duration-travel')};
                    --ui-fx-ring-curve: ${reference('--ui-easing-move')};
                }
            }

            /* The refocus, as the button hands it: brought into focus from a blur as the focus
               arrives, and blurred away as it leaves, over a quarter again an effect's time. */
            @container ${unsafeCSS(drawn('focus-ring', 'refocus'))} {
                ${control}:focus-visible {
                    --ui-fx-ring: refocus;
                    --ui-fx-ring-time: ${reference('--ui-duration-effect')};
                    --ui-fx-ring-curve: ${reference('--ui-easing-enter')};
                    --ui-fx-ring-exit: ${reference('--ui-easing-exit')};
                }
            }

            /* The glitch, as the button hands it: shaken, and split into two lines thrown either
               way in the danger and the info, a flourish on a straight clock. */
            @container ${unsafeCSS(drawn('focus-ring', 'glitch'))} {
                ${control}:focus-visible {
                    --ui-fx-ring: glitch;
                    --ui-fx-ring-time: ${reference('--ui-duration-flourish')};
                    --ui-fx-ring-curve: linear;
                    --ui-fx-ring-left: ${reference('--ui-color-danger')};
                    --ui-fx-ring-right: ${reference('--ui-color-info')};
                }
            }
        }
    `;
}

/**
 * The lights a drawn control draws round itself, each on its `::after` from a property of its
 * own: what lays that layer out once one is chosen.
 */
const controlLights = [
    ['hover-shadow', 'raise'],
    ['hover-shadow', 'glow'],
    ['hover-shadow', 'cast'],
    ['focus-shadow', 'raise'],
    ['focus-shadow', 'inner'],
    ['invalid-border', 'glow'],
] as const;

/**
 * The cast at a drawn control's scale, a quarter of the card's where the button's is half: the
 * pointer as a light, the shadow falling away from it, and on a dark page the light spilling round
 * the side the pointer is on, as strong as the pointer is near.
 */
const controlCast = css`calc(var(--ui-fx-pointer-nx, 0) * -0.25rem)
        calc(var(--ui-fx-pointer-ny, 0) * -0.25rem + 0.125rem) 0.4375rem -0.0625rem
        light-dark(
            rgb(0 0 0 / calc(0.3 * var(--ui-fx-pointer-near, 0))),
            rgb(0 0 0 / calc(0.85 * var(--ui-fx-pointer-near, 0)))
        ),
    calc(var(--ui-fx-pointer-nx, 0) * 0.375rem) calc(var(--ui-fx-pointer-ny, 0) * 0.375rem) 0.75rem
        0.0625rem
        light-dark(
            transparent,
            rgb(from ${reference('--ui-color-accent')} r g b / calc(0.35 * var(--ui-fx-pointer-near, 0)))
        )`;

/**
 * The effects that draw in the sheen a drawn control is handed, in its own light: the shimmer at
 * the focus and the spotlight under the pointer.
 */
const controlSheened = [
    ['focus-fill', 'shimmer'],
    ['hover-fill', 'spotlight'],
] as const;

/** The lights that follow the pointer, which the pointer engine follows a drawn control for. */
const controlFollowing = [
    ['hover-fill', 'spotlight'],
    ['hover-shadow', 'cast'],
    ['hover-border', 'edge'],
] as const;

/**
 * The effects that leave a drawn control's boundary as it rests under the pointer: none, and the
 * edge, whose band is the pointer's answer in the darkening's place.
 */
const controlResting = [
    ['hover-border', 'none'],
    ['hover-border', 'edge'],
] as const;

/** The accent moved toward a full control's mark, which stands off the fill the accent is. */
const offAccent = css`color-mix(
    in oklab,
    ${reference('--ui-color-accent')},
    ${reference('--ui-color-accent-contrast')} 40%
)`;

/**
 * The inner light at a drawn control's scale, a quarter of the button's: a line of the accent along
 * the inside of the boundary, and its light from it.
 */
const controlInner = css`inset 0 0 0 1px ${reference('--ui-color-accent')},
    inset 0 0 0.375rem 0.0625rem rgb(from ${reference('--ui-color-accent')} r g b / 0.5)`;

/** The inner light over a full control, in the accent moved toward its mark. */
const controlInnerOnAccent = css`inset 0 0 0 1px ${offAccent},
    inset 0 0 0.375rem 0.0625rem rgb(from ${offAccent} r g b / 0.5)`;

/**
 * The sheen a shimmer sweeps across a full control, under its mark: the accent with a fifth of the
 * pole further from the mark mixed in, at half its strength, as a primary button's is from its
 * label.
 */
const sheenOnAccent = css`rgb(
    from color-mix(
            in oklab,
            ${reference('--ui-color-accent')},
            ${unsafeCSS(farPole(String(reference('--ui-color-accent-contrast'))))} 20%
        )
        r g b / 0.5
)`;

/**
 * The effects that draw a drawn control's boundary or its fill under the pointer, which an error's
 * red outlasts: what the red is drawn after once one is chosen.
 */
const controlPointing = [
    ['hover-border', 'none'],
    ['hover-border', 'edge'],
    ['hover-fill', 'highlight'],
    ['hover-fill', 'tint'],
] as const;

/**
 * The reference's spring for a switch's thumb: a `linear()` curve that carries it a fifth of its
 * way past its place, back a little short of it, and to rest by four fifths of the time.
 */
const bounce = css`linear(0, 0.45 7%, 0.98 15%, 1.18 22%, 1.22 26%, 1.15 32%, 0.97 44%, 0.94 52%, 1.01 66%, 1 78%, 1)`;

/**
 * The sheet of a drawn control's effects, for the component whose tag less `ui-` is `component`:
 * each effect drawn under that component's query, so its own taste reaches it — the checkbox's,
 * the switch's, and the radio's, which `ui-radio-group` draws the radios of.
 *
 * **What it asks of the component.** Its control is the `<input>` in its shadow root, drawn with
 * `appearance: none`, its mark on its `::before` — the tick, the dot — and its lights on its
 * `::after`, alone in a `<span class="frame">` that is its size and has its corners, with the text
 * that labels it the frame's next sibling; a switch's carries `role="switch"` and draws its thumb as
 * a background layer, whose `background-position` is the third of its transitions. `checked()` from
 * `src/check.ts` is called from the control's `change` listener, `arrive()` is bound to its focus
 * and the frame handed to `follow()` as it is drawn, with `watch()` called as the component
 * connects. The
 * sheet comes after the component's own.
 *
 * Built once for each component, as it is defined: a function, and safe as one, for the reason
 * {@link buttonEffects} gives.
 */
export function controlEffects(component: string): CSSResult {
    /** The condition of each effect, and what the host reads the choices in — see `drawn` above. */
    const { drawn, reads } = choices(component, [
        'hover-fill',
        'hover-shadow',
        'hover-border',
        'focus-ring',
        'focus-label',
        'focus-fill',
        'focus-shadow',
        'focus-move',
        'check',
        'invalid-border',
        'invalid-fill',
    ]);

    /** True wherever any of the lights round the control is chosen. */
    const lit = unsafeCSS(
        controlLights.map(([moment, effect]) => drawn(moment, effect)).join(' or '),
    );

    /** True wherever an effect draws the boundary or the fill under the pointer. */
    const pointing = unsafeCSS(
        controlPointing.map(([moment, effect]) => drawn(moment, effect)).join(' or '),
    );

    /** Where the focus ring is to give its place to something else the focus draws. */
    const ringless = unsafeCSS(drawn('focus-ring', 'none'));

    /** Where the focus holds a light or a drop that stays on the control in its place. */
    const instead = unsafeCSS(
        `${drawn('focus-shadow', 'inner')} or ${drawn('focus-shadow', 'raise')}`,
    );

    /** True wherever an effect leaves the boundary as it rests under the pointer. */
    const resting = unsafeCSS(
        controlResting.map(([moment, effect]) => drawn(moment, effect)).join(' or '),
    );

    /** True wherever an effect draws in the sheen the control is handed. */
    const sheened = unsafeCSS(
        controlSheened.map(([moment, effect]) => drawn(moment, effect)).join(' or '),
    );

    /** True wherever a light that follows the pointer is chosen. */
    const following = unsafeCSS(
        controlFollowing.map(([moment, effect]) => drawn(moment, effect)).join(' or '),
    );

    return css`
        :host {
            ${unsafeCSS(reads)}
        }

        /* lift moves the control's place, so its place transitions once it is chosen, beside what
           the control already moves: its colours on the state's time, and the switch's thumb with
           them, and its place on an effect's, on the curve an arrival takes. Ahead of the check's
           rules, which outrank these by coming later: the mark's takes the colours out, and the
           spring times the switch's. */
        @container ${unsafeCSS(drawn('focus-move', 'lift'))} {
            input {
                transition-property: background-color, border-color, translate;
                transition-duration:
                    ${reference('--ui-duration-state')}, ${reference('--ui-duration-state')},
                    ${reference('--ui-duration-effect')};
                transition-timing-function:
                    ${reference('--ui-easing-state')}, ${reference('--ui-easing-state')},
                    ${reference('--ui-easing-enter')};
            }

            input[role='switch'] {
                transition-property: background-color, border-color, background-position, translate;
                transition-duration:
                    ${reference('--ui-duration-state')}, ${reference('--ui-duration-state')},
                    ${reference('--ui-duration-state')}, ${reference('--ui-duration-effect')};
                transition-timing-function:
                    ${reference('--ui-easing-state')}, ${reference('--ui-easing-state')},
                    ${reference('--ui-easing-state')}, ${reference('--ui-easing-enter')};
            }
        }

        /* The lights round the control, on its ::after, since its own shadow is the theme's glow:
           the pointer's, the focus's outside the boundary and inside it, and an error's, each from a
           property of its own, so all of them draw at once and the glow stays under them. The
           inner light's place rests on inset shadows, so it moves into its own rather than jumping.
           Moved on an effect's time. */
        @container ${lit} {
            input {
                position: relative;
            }

            input::after {
                content: '';
                position: absolute;
                inset: -1px;
                border-radius: inherit;
                box-shadow:
                    var(--ui-fx-lit-pointer, 0 0 #0000), var(--ui-fx-lit-focus, 0 0 #0000),
                    var(--ui-fx-lit-inner, inset 0 0 #0000, inset 0 0 #0000),
                    var(--ui-fx-lit-error, 0 0 #0000);
                transition: box-shadow ${reference('--ui-duration-effect')}
                    ${reference('--ui-easing-enter')};
            }
        }

        /* The pointer's, on a control the pointer can change and without the focus, which they
           yield to, where the pointer can hover: a tap leaves the hover behind.

           none, for the boundary: today's answer taken away — the boundary darkening on an empty
           control and the fill deepening on a full one — back to the colours at rest; a control in
           error keeps its red, on the control or on the set it is in; the edge leaves it so too,
           its band the answer in the darkening's place. highlight, for the fill: the
           hover colour, a secondary button's on an empty control and the deeper accent on a full
           one, after the boundary's, so a full control's fill is the fill's to choose. A full
           control's boundary goes with its fill, as it does today: left at the accent it drew a
           ring round a control that is only being pointed at. tint: the button's and a field's, a
           little of the accent in an empty control's fill, and the deeper accent in a full one's,
           as highlight draws it: in the empty control's tint a full one lost the accent under the
           pointer, and its mark with it — measured for RFC 0004, under Matrix. raise and glow: the
           button's drop and its light of the accent, on the lights' layer. Whatever draws the
           boundary or the fill, a control in error keeps its red, drawn after them all.

           A full control is a checked one, or a checkbox in the mixed state, which is drawn full: a
           radio is indeterminate wherever its group has no choice. In error each keeps the boundary
           it rests in — the red round a checked control, which comes after it, and the accent round
           a mixed one, whose own rule outweighs the red as the mixed state's does at rest. */
        @media (hover: hover) {
            @container ${resting} {
                input:hover:not(:disabled):not(:focus-visible) {
                    border-color: ${reference('--ui-color-border')};
                }

                input:checked:hover:not(:disabled):not(:focus-visible),
                input[type='checkbox']:indeterminate:hover:not(:disabled):not(:focus-visible) {
                    background-color: ${reference('--ui-color-accent')};
                    border-color: ${reference('--ui-color-accent')};
                }
            }

            @container ${unsafeCSS(drawn('hover-fill', 'highlight'))} {
                input:hover:not(:disabled):not(:focus-visible) {
                    background-color: ${reference('--ui-color-hover')};
                }

                input:checked:hover:not(:disabled):not(:focus-visible),
                input[type='checkbox']:indeterminate:hover:not(:disabled):not(:focus-visible) {
                    background-color: ${reference('--ui-color-accent-hover')};
                    border-color: ${reference('--ui-color-accent-hover')};
                }
            }

            @container ${unsafeCSS(drawn('hover-fill', 'tint'))} {
                input:hover:not(:disabled):not(:focus-visible) {
                    background-color: ${tint};
                }

                input:checked:hover:not(:disabled):not(:focus-visible),
                input[type='checkbox']:indeterminate:hover:not(:disabled):not(:focus-visible) {
                    background-color: ${reference('--ui-color-accent-hover')};
                    border-color: ${reference('--ui-color-accent-hover')};
                }
            }

            @container ${pointing} {
                input[aria-invalid='true']:hover:not(:disabled):not(:focus-visible),
                [aria-invalid='true'] input:hover:not(:disabled):not(:focus-visible) {
                    border-color: ${reference('--ui-color-danger')};
                }
            }

            @container ${unsafeCSS(drawn('hover-shadow', 'raise'))} {
                input:hover:not(:disabled):not(:focus-visible) {
                    --ui-fx-lit-pointer: ${raise};
                }
            }

            @container ${unsafeCSS(drawn('hover-shadow', 'glow'))} {
                input:hover:not(:disabled):not(:focus-visible) {
                    --ui-fx-lit-pointer: ${glow};
                }
            }

            /* The lights that follow the pointer, which the pointer engine follows for —
               src/pointer.ts — bound to the frame round the control, so the control, its layers
               and the frame's own all read where the pointer is in the control's box. Handed a
               duration it reads no other way, where a light is chosen and the control can be used,
               so the collapse takes it to nothing and nothing follows. */
            @container ${following} {
                .frame:has(> input:not(:disabled)) {
                    --ui-fx-follow: ${reference('--ui-duration-effect')};
                }
            }

            /* spotlight: the button's, a light where the pointer is, a quarter as strong as the
               sheen and fading out over 4rem, as strong as the pointer is near, at rest as under
               the pointer. In the sheen the control is handed and under its mark, as the button's
               lies under its label, so the mark holds what it holds under the sheen, at half the
               strength or less. Never on a switch, for the shimmer's reason. The focus wins. */
            @container ${unsafeCSS(drawn('hover-fill', 'spotlight'))} {
                input:not([role='switch']):not(:disabled):not(:focus-visible) {
                    background-image: ${spotlight};
                }
            }

            /* cast: the card's at a drawn control's scale, on the lights' layer, as strong as the
               pointer is near, whether it is over the control or not. The focus wins. */
            @container ${unsafeCSS(drawn('hover-shadow', 'cast'))} {
                input:not(:disabled):not(:focus-visible) {
                    --ui-fx-lit-pointer: ${controlCast};
                }
            }

            /* edge: a band on the boundary from its outer side in, lit where the pointer is nearest
               and as strong as it is near, on the frame's own layer — the control's two are its
               mark and its lights, and a band cut to the boundary would cut the lights with it. In
               the accent pushed off the page, and over a full control as far as over a primary
               button. After the control, so drawn over its boundary, and taking no pointer, so the
               control keeps its hover to its edge. Cut to the band as the button's is, Safari's
               prefixed mask first. Never round a control in error, which keeps its red, and the
               focus wins. */
            @container ${unsafeCSS(drawn('hover-border', 'edge'))} {
                .frame {
                    position: relative;
                }

                .frame::after {
                    content: '';
                    position: absolute;
                    inset: -1px;
                    padding: 2px;
                    border-radius: inherit;
                    pointer-events: none;
                    background: radial-gradient(
                        ellipse 100% 100% at var(--ui-fx-pointer-x, -999px)
                            var(--ui-fx-pointer-y, -999px),
                        var(--ui-fx-band),
                        transparent
                    );
                    -webkit-mask:
                        linear-gradient(#000 0 0) content-box,
                        linear-gradient(#000 0 0);
                    -webkit-mask-composite: xor;
                    mask:
                        linear-gradient(#000 0 0) content-box exclude,
                        linear-gradient(#000 0 0);
                    opacity: 0;
                    --ui-fx-band: ${far};
                }

                .frame:has(> input:checked)::after,
                .frame:has(> input[type='checkbox']:indeterminate)::after {
                    --ui-fx-band: ${lightOffPage};
                }

                .frame:has(> input:not(:disabled):not(:focus-visible))::after {
                    opacity: var(--ui-fx-pointer-near, 0);
                }

                /* As heavy as the rule above, and after it. */
                .frame:has(> input[aria-invalid='true']:not(:disabled))::after,
                [aria-invalid='true'] .frame:has(> input:not(:disabled))::after {
                    opacity: 0;
                }
            }
        }

        @container ${unsafeCSS(drawn('focus-shadow', 'raise'))} {
            input:focus-visible {
                --ui-fx-lit-focus: ${raise};
            }
        }

        /* highlight, for the fill at the focus: the pointer's, for as long as the focus stays — the
           hover colour in an empty control and the deeper accent in a full one, its boundary with
           it, and a control in error keeping its red after them. */
        @container ${unsafeCSS(drawn('focus-fill', 'highlight'))} {
            input:focus-visible {
                background-color: ${reference('--ui-color-hover')};
            }

            input:checked:focus-visible,
            input[type='checkbox']:indeterminate:focus-visible {
                background-color: ${reference('--ui-color-accent-hover')};
                border-color: ${reference('--ui-color-accent-hover')};
            }

            input[aria-invalid='true']:focus-visible,
            [aria-invalid='true'] input:focus-visible {
                border-color: ${reference('--ui-color-danger')};
            }
        }

        /* burst: the button's light bursting out round the control as the reader sees the focus
           arrive, and gone, on the focus's shadow's place in the control's list, at the button's
           size, which is a drawn control's: 10px out and 15px soft. */
        @container ${unsafeCSS(drawn('focus-shadow', 'burst'))} {
            input:focus-visible {
                --ui-fx-run-focus-shadow: ui-burst ${reference('--ui-duration-flourish')}
                    ${reference('--ui-easing-enter')};
            }
        }

        @keyframes ui-burst {
            from {
                box-shadow: 0 0 0 0 rgb(from ${reference('--ui-color-accent')} r g b / 0.8);
            }

            to {
                box-shadow: 0 0 15px 10px rgb(from ${reference('--ui-color-accent')} r g b / 0);
            }
        }

        /* inner: a light of the accent held inside the boundary at the focus, as a field's is, its
           blur at a drawn control's scale; over a full control in the accent moved toward its mark,
           as over a primary button: in the accent, over the accent, none of it showed — measured
           for RFC 0004. */
        @container ${unsafeCSS(drawn('focus-shadow', 'inner'))} {
            input:focus-visible {
                --ui-fx-lit-inner: ${controlInner};
            }

            input:checked:focus-visible,
            input[type='checkbox']:indeterminate:focus-visible {
                --ui-fx-lit-inner: ${controlInnerOnAccent};
            }
        }

        /* shimmer: a sheen swept across the control at the focus, ten degrees off upright and three
           quarters as wide as it, four rounds of the loop's period and then at rest, as the button
           sweeps it. Under the mark, on the control's own background, as the button's lies under
           its label: drawn over it, the sheen took a full control's mark to 2.47:1 at its peak, and
           under it the mark holds 5.82:1 or more in every palette — measured. Never on a switch:
           its thumb is a layer of the same background,
           which a sheen could only pass over, and an off thumb fell from 3:1 to 1.06:1 under any
           band — measured, so it is left out where it cannot be drawn honestly. In the sheen the
           control is handed below. */
        @container ${unsafeCSS(drawn('focus-fill', 'shimmer'))} {
            input:not([role='switch']):focus-visible {
                background-image: linear-gradient(
                    100deg,
                    transparent 35%,
                    var(--ui-fx-sheen) 50%,
                    transparent 65%
                );
                background-size: 250% 100%;
                background-position: var(--ui-fx-shimmer) 0;
                background-repeat: no-repeat;
                --ui-fx-run-focus-fill: ui-shimmer ${reference('--ui-duration-loop')} linear
                    ${reference('--ui-iteration-settle')};
            }
        }

        /* The sheen the shimmer and the spotlight draw in: over an empty control the one a
           secondary button sweeps, and over a full one the accent with a fifth of the pole further
           from its mark, as a primary button's is from its label. */
        @container ${sheened} {
            input {
                --ui-fx-sheen: ${sheenOverSurface};
            }

            input:checked,
            input[type='checkbox']:indeterminate {
                --ui-fx-sheen: ${sheenOnAccent};
            }
        }

        @keyframes ui-shimmer {
            from {
                --ui-fx-shimmer: 150%;
            }

            to {
                --ui-fx-shimmer: -50%;
            }
        }

        /* lift: the control two pixels up, its mark, its lights and its ring with it, for as long
           as the focus stays. */
        @container ${unsafeCSS(drawn('focus-move', 'lift'))} {
            input:focus-visible {
                translate: 0 -2px;
            }
        }

        /* none: no ring where an inner light or a raise stays in its place, and none in sight while
           a burst plays round the control, as a field's gives way. */
        @media (forced-colors: none) and (not (prefers-contrast: more)) {
            @container ${ringless} and (${instead}) {
                input:focus-visible {
                    outline-style: none;
                }
            }

            @container ${ringless} and ${unsafeCSS(drawn('focus-shadow', 'burst'))} {
                input:focus-visible {
                    --ui-fx-run-focus-outline: ${aside.thrown};
                }
            }
        }

        @keyframes ui-ring-aside {
            ${aside.frames}
        }

        /* The focus ring glided over from the control the reader saw it on last, as the button
           hands it the flight — src/ring.ts — never in forced colours. */
        @media (forced-colors: none) {
            @container ${unsafeCSS(drawn('focus-ring', 'glide'))} {
                input:focus-visible {
                    --ui-fx-ring: glide;
                    --ui-fx-ring-time: ${reference('--ui-duration-travel')};
                    --ui-fx-ring-curve: ${reference('--ui-easing-move')};
                }
            }

            /* The glitch, as the button hands it: shaken, and split into two lines thrown either
               way in the danger and the info, a flourish on a straight clock. */
            @container ${unsafeCSS(drawn('focus-ring', 'glitch'))} {
                input:focus-visible {
                    --ui-fx-ring: glitch;
                    --ui-fx-ring-time: ${reference('--ui-duration-flourish')};
                    --ui-fx-ring-curve: linear;
                    --ui-fx-ring-left: ${reference('--ui-color-danger')};
                    --ui-fx-ring-right: ${reference('--ui-color-info')};
                }
            }

            /* The refocus, as the button hands it: brought into focus from a blur as the focus
               arrives, and blurred away as it leaves, over a quarter again an effect's time. */
            @container ${unsafeCSS(drawn('focus-ring', 'refocus'))} {
                input:focus-visible {
                    --ui-fx-ring: refocus;
                    --ui-fx-ring-time: ${reference('--ui-duration-effect')};
                    --ui-fx-ring-curve: ${reference('--ui-easing-enter')};
                    --ui-fx-ring-exit: ${reference('--ui-easing-exit')};
                }
            }
        }

        /* accent: the control's label in the accent with a fifth of the text's colour mixed in, as a
           field's label takes it and for the floor that measured, while the focus stays. The label
           is the text beside the control, the frame's next sibling. On its own transition, over an
           effect's time on the state's curve. */
        @container ${unsafeCSS(drawn('focus-label', 'accent'))} {
            .frame + span {
                transition: color ${reference('--ui-duration-effect')}
                    ${reference('--ui-easing-state')};
            }

            .frame:has(> input:focus-visible) + span {
                color: color-mix(
                    in oklab,
                    ${reference('--ui-color-accent')} 80%,
                    ${reference('--ui-color-text')}
                );
            }
        }

        /* glow: a light of the accent behind the control's label, which leaves its colour as it
           is, while the focus stays, as a field's. */
        @container ${unsafeCSS(drawn('focus-label', 'glow'))} {
            .frame + span {
                transition: text-shadow ${reference('--ui-duration-effect')}
                    ${reference('--ui-easing-state')};
            }

            .frame:has(> input:focus-visible) + span {
                text-shadow: 0 0 0.5rem rgb(from ${reference('--ui-color-accent')} r g b / 0.7);
            }
        }

        /* The control's one list of animations, read from the kinds that animate it, each from a
           property of its own, so none takes another's away: the focus's shadow, which the burst
           writes; the focus's fill, which the shimmer writes; an error's boundary, which the pulse
           and the split write; an error's fill; and the ring.
           The two shadows are added to what is under it, so they go beside the glow a theme lights
           the control with rather than in its place — measured for RFC 0004 in all three engines.
           Chromium alone loses a glow written from currentColor while one is added to it, as
           Matrix's is: its ring and glow go for the burst's flourish and the split's rounds, and
           come back. A kind that plays nothing reads as none. */
        input {
            animation:
                var(--ui-fx-run-focus-shadow, none), var(--ui-fx-run-focus-fill, none),
                var(--ui-fx-run-error-border, none), var(--ui-fx-run-error-fill, none),
                var(--ui-fx-run-focus-outline, none);
            animation-composition: add, replace, add, replace, replace;
        }

        /* pulse: a band of the danger sent out from a control in error, or from each control of a
           set in error, and fading, four rounds of a flourish that settle, as a field's does. To
           10px rather than a field's 12: the pulse is one shape in a drawn control's size and a
           button's, RFC 0004 says, and a field takes the button's. */
        @container ${unsafeCSS(drawn('invalid-border', 'pulse'))} {
            input[aria-invalid='true'],
            [aria-invalid='true'] input {
                --ui-fx-run-error-border: ui-pulse-danger ${reference('--ui-duration-flourish')}
                    ${reference('--ui-easing-enter')} ${reference('--ui-iteration-settle')};
            }
        }

        @keyframes ui-pulse-danger {
            from {
                box-shadow: 0 0 0 0 rgb(from ${reference('--ui-color-danger')} r g b / 0.5);
            }

            to {
                box-shadow: 0 0 0 10px rgb(from ${reference('--ui-color-danger')} r g b / 0);
            }
        }

        /* glow: a light of the danger held round a control in error, or each control of a set in
           error, as the glow is held round it in the accent, for as long as the error stands; not
           round one that cannot be used, which lights nothing. On the lights' layer, beside the
           focus's. */
        @container ${unsafeCSS(drawn('invalid-border', 'glow'))} {
            input[aria-invalid='true']:not(:disabled),
            [aria-invalid='true'] input:not(:disabled) {
                --ui-fx-lit-error: 0 0 0.75rem 0.125rem
                    rgb(from ${reference('--ui-color-danger')} r g b / 0.5);
            }
        }

        /* split: the boundary split into the danger and the info where it is, thrown a few pixels
           either way and back, as a field's is, on the error boundary's place in the list. Its
           rounds are an effect's, about half the pulse's, so it plays twice as many and ends close
           to it, then rests. */
        @container ${unsafeCSS(drawn('invalid-border', 'split'))} {
            input[aria-invalid='true'],
            [aria-invalid='true'] input {
                --ui-fx-run-error-border: ui-split ${reference('--ui-duration-effect')} linear
                    calc(${reference('--ui-iteration-settle')} * 2);
            }
        }

        @keyframes ui-split {
            20% {
                box-shadow:
                    -3px 0 0 0 ${reference('--ui-color-danger')},
                    3px 0 0 0 ${reference('--ui-color-info')};
            }

            40% {
                box-shadow:
                    3px 0 0 0 ${reference('--ui-color-danger')},
                    -3px 0 0 0 ${reference('--ui-color-info')};
            }

            60% {
                box-shadow:
                    -2px 1px 0 0 ${reference('--ui-color-danger')},
                    2px -1px 0 0 ${reference('--ui-color-info')};
            }

            80% {
                box-shadow:
                    1px 0 0 0 ${reference('--ui-color-danger')},
                    -1px 0 0 0 ${reference('--ui-color-info')};
            }
        }

        /* flash: a control in error, or each control of a set in error, tinted from a fifth of the
           danger back to its fill, four rounds of a flourish on the curve a departure takes. The
           field's, mixed into the surface, so the two look alike, as RFC 0004 decided, and kept
           over what it costs: at each round's start the mark of a full control is all but lost,
           1.05:1 to 1.90:1 against the tint in every palette but Matrix's light one, and an off
           switch's thumb falls from 3.15:1 to 2.31:1 at the least — measured. Both come back as
           the round fades, and the flash settles. */
        @container ${unsafeCSS(drawn('invalid-fill', 'flash'))} {
            input[aria-invalid='true'],
            [aria-invalid='true'] input {
                --ui-fx-run-error-fill: ui-flash ${reference('--ui-duration-flourish')}
                    ${reference('--ui-easing-exit')} ${reference('--ui-iteration-settle')};
            }
        }

        @keyframes ui-flash {
            from {
                background-color: color-mix(
                    in oklab,
                    ${reference('--ui-color-danger')} 20%,
                    ${reference('--ui-color-surface-control')}
                );
            }
        }

        /* draw and pop: the mark src/check.ts plays on the control's ::before as the reader checks
           it. The sheet decides and the script only reads: the effect, and the time and curve it
           plays over, on a control that can be used. The tick drawn over an effect's time on the
           curve an arrival takes; the dot popped in on the emphasis curve, which passes its rest. */
        @container ${unsafeCSS(drawn('check', 'draw'))} {
            input:not(:disabled) {
                --ui-fx-check: draw;
                --ui-fx-check-time: ${reference('--ui-duration-effect')};
                --ui-fx-check-curve: ${reference('--ui-easing-enter')};
            }
        }

        @container ${unsafeCSS(drawn('check', 'pop'))} {
            input:not(:disabled) {
                --ui-fx-check: pop;
                --ui-fx-check-time: ${reference('--ui-duration-effect')};
                --ui-fx-check-curve: ${reference('--ui-easing-emphasis')};
            }
        }

        /* While the mark plays the control takes its colour at once, for the reason src/check.ts
           gives: its colours leave the transitions, which ends their fade where it was going. */
        input[data-check] {
            transition-property: none;
        }

        /* spring: the switch's thumb carried past its place and back on the reference's spring,
           over a flourish, on a track that takes its colour at once. On the emphasis curve over
           the state's fade, the thumb went 1.1px past a travel of 14px, white on a track still
           pale, and read as the slide it stood in for — measured for RFC 0004; the spring takes it
           about 3px past, short on the way back, and to rest. */
        @container ${unsafeCSS(drawn('check', 'spring'))} {
            input[role='switch'] {
                transition-duration:
                    0s, 0s, ${reference('--ui-duration-flourish')},
                    ${reference('--ui-duration-effect')};
                transition-timing-function:
                    linear, linear, ${bounce}, ${reference('--ui-easing-enter')};
            }
        }
    `;
}

/**
 * A surface's raise: a button's drop at twice its size, which on a dark page is a light of the
 * accent under it. The theme's lift is not drawn again with it, and a shallower drop stands in for
 * it in the light scheme: Glass's lift is a shadow on a dark page, over which the light came to
 * 1.12:1 off the page where a button's came to 1.24:1, and its highlight turned the surface's own
 * edge white along the top — measured, on a toast. One layer of it, weaker than a button's, changes
 * the page as much as the drop does in the light scheme, since it is twice as wide.
 */
const surfaceRaise = css`0 0.25rem 0.5rem -0.125rem light-dark(rgb(0 0 0 / 0.1), transparent),
    0 0.75rem 1.75rem -0.5rem
        light-dark(rgb(0 0 0 / 0.35), rgb(from ${reference('--ui-color-accent')} r g b / 0.45))`;

/** A surface's glow: a light of the accent round it, at a surface's size. */
const surfaceGlow = css`0 0 1rem 0.125rem rgb(from ${reference('--ui-color-accent')} r g b / 0.45),
    0 0 2.5rem 0.5rem rgb(from ${reference('--ui-color-accent')} r g b / 0.25)`;

/**
 * A surface's tint is a field's: a little of the accent in a control's fill, rather than in the
 * surface's own. A theme may raise its surfaces in a colour that is not its surface's, as Glass's
 * dark glass is black, and the accent mixed into that was a grey that barely lit the card: under the
 * pointer it took the card from rgb(9 19 40) to rgb(17 23 35), where a field's beside it went to
 * rgb(38 46 62) — measured. A control's fill is the surface's own colour, at whatever
 * opacity a theme gives it. Held light in the light scheme and at a tenth in the dark, so every
 * shipped palette's text and muted text hold 4.5:1 over it, and at least 0.6 opaque over a surface
 * a theme lets the page through, where at the glass's own opacity nothing showed — measured for RFC
 * 0004, the card at both of Glass's page limits.
 */
const surfaceTint = tint;

/**
 * A surface's cast: the pointer as a light, the shadow falling away from it the further the further
 * the pointer is from the middle, and on a dark page, where a shadow barely shows, the light spilling
 * round the side the pointer is on — the card's own, of which a button's and a field's are half. It
 * reaches past a glow a theme may already draw round the surface. Faded in on its layer, as strong
 * as the pointer is near.
 */
const surfaceCast = css`calc(var(--ui-fx-pointer-nx, 0) * -1rem)
        calc(var(--ui-fx-pointer-ny, 0) * -1rem + 0.5rem) 1.75rem -0.25rem
        light-dark(rgb(0 0 0 / 0.3), rgb(0 0 0 / 0.85)),
    calc(var(--ui-fx-pointer-nx, 0) * 1.5rem) calc(var(--ui-fx-pointer-ny, 0) * 1.5rem) 3rem 0.25rem
        light-dark(transparent, rgb(from ${reference('--ui-color-accent')} r g b / 0.35))`;

/**
 * The effects drawn under a surface's content, on a layer a stacking context of the surface's own
 * has to keep over its fill: its fills, and the light held inside its boundary. Where one is chosen,
 * the surface is isolated.
 */
const surfaceUnder = [
    ['hover-fill', 'tint'],
    ['hover-fill', 'spotlight'],
    ['focus-fill', 'tint'],
    ['focus-fill', 'shimmer'],
    ['focus-shadow', 'inner'],
] as const;

/** The effects that follow the pointer, which the pointer engine follows a surface for. */
const surfaceFollowing = [
    ['hover-fill', 'spotlight'],
    ['hover-shadow', 'cast'],
    ['hover-border', 'edge'],
    ['hover-move', 'tilt'],
] as const;

/** The effects that move the surface itself, which its host transitions once one is chosen. */
const surfaceMoves = [
    ['focus-move', 'lift'],
    ['hover-move', 'tilt'],
] as const;

/**
 * The moments a surface answers on its layers, each choice of which its sheet has the host read: for
 * that sheet, and for what a component draws under the same lights, as the toast's icon does.
 */
export const surfaceMoments = [
    'hover-fill',
    'hover-shadow',
    'hover-border',
    'focus-fill',
    'focus-shadow',
] as const;

/**
 * The sheet of a surface's effects, for the component whose tag less `ui-` is `component`: what the
 * pointer and a focus on something the surface holds do to it, and how it arrives and leaves, each
 * drawn under that component's query — the card's and the toast's.
 *
 * **Each moment draws on a layer of its own**, which the component renders empty into its shadow
 * root, one per kind and moment: `<span data-layer="fill">`, `"shadow"` and `"border"` for the
 * pointer, and `"focus-fill"` and `"focus-shadow"` for the focus. A layer holds its effect's picture
 * at all times and fades in and out by its opacity alone, so a picture is never taken away under a
 * fade; and the pointer's and the focus's are apart, so each keeps its own. Not the theme's shadow
 * moved: a theme may write its glow in currentColor, as Matrix does, and Chromium carried such a
 * glow through transparent for the length of a transition, so the card went dark and lit again —
 * measured for RFC 0004.
 *
 * **A fill lies under the content, and so does a light held inside the boundary, and that takes a
 * stacking context.** A layer under the content but over the surface's own fill needs the surface
 * isolated, and an isolated surface keeps what it holds from stacking over what follows it: a
 * host's own dropdown with a `z-index`, one that is no popover, falls under the next card. So the
 * surface is isolated only where one of them is chosen — under Glass, which isolates it already
 * with its glass, and for a toast under Matrix — and the default theme leaves it as it was, as
 * Matrix leaves a card.
 *
 * **The lights that follow the pointer read where it is from the engine**, `src/pointer.ts`, which
 * the sheet hands a duration on the host where one of them is chosen and the pointer can hover. The
 * spotlight and the cast fade in on their layers as strong as the pointer is near, and so does the
 * edge, a band the border's layer is cut to, over the content, where the content never reaches. The
 * tilt turns the host toward the pointer, which takes a transform, and a transformed host is a
 * stacking context and the box what it holds that is fixed is placed in, as Glass's glass makes it
 * already.
 *
 * **It arrives and leaves on its host**, through the host's one list of animations, read from a
 * property each entrance writes and each exit writes over while the surface is on its way out. An
 * entrance plays as the surface is put on the page and is held at its start until it begins; an exit
 * plays once the component marks itself leaving and is held at its end until the component takes it
 * away, which no surface can wait for on its own: a host's removal takes it at once. The pieces and
 * the grain are drawn in script, `src/passage.ts`, which the sheet hands the effect and its time and
 * curve, and whose clocks are the host's animations too.
 *
 * **What it asks of the component.** Its surface is its host, laid out against itself, holding the
 * layers, marked `data-focus-visible` while a focus the reader can see is in it, by `held()` from
 * `src/held.ts` bound to its `focusin` and `released()` to its `focusout`, handed to `follow()`
 * from `src/pointer.ts`, and in the custom state `leaving` from when it is
 * asked to leave until it has gone. The sheet comes after the component's own. An effect drawn on the
 * host — a move, the isolation, the duration the engine is handed, an entrance and an exit — is drawn
 * under a query that asks the host's surroundings and never the host itself: a choice written on the
 * one card alone does not reach it, nor a fill chosen there, which then lies behind the card's own,
 * nor a light that follows the pointer, which the engine is then never handed — RFC 0004's S8, which
 * the card leaves marked.
 *
 * **A surface moves on its translate, or on its transform where its own rise holds its translate** —
 * the toast's, which comes in from below on a transition of its own. There the sheet lifts it on its
 * transform and leaves the transition to the component, which writes the transform's beside its own:
 * one rule writing the host's transitions takes the other's away. RFC 0004 put the toast's movements
 * on its transform for that rise.
 *
 * Built once for each component, as it is defined: a function, and safe as one, for the reason
 * {@link buttonEffects} gives.
 *
 * @param transformed - Whether the surface moves on its transform, which the component transitions.
 * @param whole - Whether it takes the light a button takes under the pointer whole, in its spotlight
 * and its sheen: the toast does, whose message is in the text's colour and whose icon takes some of it
 * in. A card holds whatever its host writes there, so it takes two thirds of that light in the dark,
 * and its tint in the light scheme and over glass.
 */
export function surfaceEffects(component: string, transformed = false, whole = false): CSSResult {
    /** The condition of each effect drawn on a layer, and what the host reads the choices in. */
    const { drawn, reads } = choices(component, surfaceMoments);

    /** The condition of an effect drawn on the host itself, which asks what is round the host. */
    const around = query(component);

    /** True wherever one of `effects` is chosen round the host, by a consumer or a taste. */
    const chosen = (effects: readonly (readonly [string, string])[]): CSSResult =>
        unsafeCSS(effects.map(([moment, effect]) => around(moment, effect)).join(' or '));

    /** The button's spotlight over a surface, whole: the layer it is drawn on fades it in. */
    const lit = css`rgb(from ${sheenOverSurface} r g b / 0.24)`;

    /**
     * What a surface that does not take it whole takes in the dark, which the sheet below writes: two
     * thirds of it, where whole it left the muted text at 4.03:1 on Matrix's page and at this it
     * holds 4.67:1 or more. Over glass, whose surface is all but the page, that little moved a card
     * by 1.16:1 on Glass's own page, where a field beside it moves by 1.29:1. So there the surface
     * takes its tint, which comes to the light's own colour and is at least 0.6 opaque: it moves the
     * card by 1.34:1 there, and over the lightest page Glass holds over it leaves the muted text at
     * 4.95:1 — measured.
     */
    const spared = css`var(--ui-fx-spared)`;

    /**
     * A surface's spotlight: the button's light where the pointer is, in a circle of its size. In the
     * light scheme that light darkens the ground, where the muted text has nothing to spare and fell
     * to 3.76:1 on Matrix's page, so a surface that does not take it whole takes its tint there, in a
     * circle 16rem out that fades to nothing seven tenths of the way.
     */
    const surfaceSpotlight = whole
        ? css`radial-gradient(
              circle 4rem at var(--ui-fx-pointer-x, -999px) var(--ui-fx-pointer-y, -999px),
              ${lit},
              transparent
          )`
        : css`radial-gradient(
                  circle 4rem at var(--ui-fx-pointer-x, -999px) var(--ui-fx-pointer-y, -999px),
                  light-dark(transparent, ${spared}),
                  transparent
              ),
              radial-gradient(
                  16rem circle at var(--ui-fx-pointer-x, -999px) var(--ui-fx-pointer-y, -999px),
                  light-dark(${surfaceTint}, transparent),
                  transparent 70%
              )`;

    /**
     * A surface's sheen, the shimmer's: its spotlight's light swept across it, where a button sweeps
     * the same colour twice as strong. At a button's strength it took a surface's muted text, at its
     * peak, to 2.12:1 — measured. A field's answer, a halo round its text, would be inherited by
     * everything a surface holds, and ring a light label on a fill of its own in the surface's colour.
     */
    const surfaceSheen = css`linear-gradient(
        100deg,
        transparent 35%,
        ${whole ? lit : css`light-dark(${surfaceTint}, ${spared})`} 50%,
        transparent 65%
    )`;

    /** A quarter rem up, on the translate or on the transform. */
    const lifted = transformed
        ? css`
              transform: translateY(-0.25rem);
          `
        : css`
              translate: 0 -0.25rem;
          `;

    /**
     * What moves the surface itself transitions only once one of them is chosen: its place over an
     * effect's time on the curve an arrival takes, and its turn toward the pointer over the time a
     * movement that follows it takes, on a straight clock. Nothing, where the component transitions
     * its transform itself.
     */
    const moving = transformed
        ? css``
        : css`
              @container ${chosen(surfaceMoves)} {
                  :host {
                      transition-property: translate, transform;
                      transition-duration:
                          ${reference('--ui-duration-effect')}, ${reference('--ui-duration-follow')};
                      transition-timing-function: ${reference('--ui-easing-enter')}, linear;
                  }
              }
          `;

    return css`
        :host {
            ${unsafeCSS(reads)}
        }

        /* A layer per moment and kind that draws, over the boundary, taking no pointer, and
           invisible until an effect gives it something to fade in. */
        [data-layer] {
            position: absolute;
            inset: -1px;
            border-radius: inherit;
            pointer-events: none;
            opacity: 0;
        }

        /* A fill, inside the boundary and under the content. */
        [data-layer='fill'],
        [data-layer='focus-fill'] {
            inset: 0;
            z-index: -1;
        }

        /* A border, cut to a band over the boundary and a pixel inside it: the layer less its
           content box. Safari reads no content-box in the mask, prefixed or not, but its own
           prefixed mask's, so that one comes first and the standard one after it, which the other
           engines take and Safari drops. */
        [data-layer='border'] {
            padding: 2px;
            -webkit-mask:
                linear-gradient(#000 0 0) content-box,
                linear-gradient(#000 0 0);
            -webkit-mask-composite: xor;
            mask:
                linear-gradient(#000 0 0) content-box exclude,
                linear-gradient(#000 0 0);
        }

        /* The stacking context what lies under the content takes, only where some of it is
           chosen. */
        @container ${chosen(surfaceUnder)} {
            :host {
                isolation: isolate;
            }
        }

        /* The lights that follow the pointer, and the tilt, which the pointer engine follows the
           surface for — src/pointer.ts. Handed a duration it reads no other way, where one of them
           is chosen and the pointer can hover, so the collapse takes it to nothing and nothing
           follows. */
        @media (hover: hover) {
            @container ${chosen(surfaceFollowing)} {
                :host {
                    --ui-fx-follow: ${reference('--ui-duration-effect')};
                }
            }
        }

        ${moving}

        /* tint under the pointer, a little of the accent in the surface's own fill, faded in over
           the state's time; and at a focus the reader can see in it, on its own layer. */
        @container ${unsafeCSS(drawn('hover-fill', 'tint'))} {
            [data-layer='fill'] {
                background-color: ${surfaceTint};
                transition: opacity ${reference('--ui-duration-state')}
                    ${reference('--ui-easing-state')};
            }

            @media (hover: hover) {
                :host(:hover:not([data-focus-visible])) [data-layer='fill'] {
                    opacity: 1;
                }
            }
        }

        @container ${unsafeCSS(drawn('focus-fill', 'tint'))} {
            [data-layer='focus-fill'] {
                background-color: ${surfaceTint};
                transition: opacity ${reference('--ui-duration-state')}
                    ${reference('--ui-easing-state')};
            }

            :host([data-focus-visible]) [data-layer='focus-fill'] {
                opacity: 1;
            }
        }

        /* What the spotlight and the shimmer draw a surface that spares its text in, in the dark:
           two thirds of the button's light, and the tint where the theme raises its surfaces as
           glass, which src/dialog.ts says how the host is read for. */
        :host {
            --ui-fx-glass: ${reference('--ui-backdrop-raised')};
        }

        [data-layer] {
            --ui-fx-spared: rgb(from ${sheenOverSurface} r g b / 0.16);
        }

        @container not style(--ui-fx-glass: none) {
            [data-layer] {
                --ui-fx-spared: ${surfaceTint};
            }
        }

        /* spotlight: a light where the pointer is, as strong as it is near, whether it is over the
           surface or on its way off it. The focus wins. */
        @container ${unsafeCSS(drawn('hover-fill', 'spotlight'))} {
            [data-layer='fill'] {
                background-image: ${surfaceSpotlight};
            }

            :host(:not([data-focus-visible])) [data-layer='fill'] {
                opacity: var(--ui-fx-pointer-near, 0);
            }
        }

        /* shimmer: the surface's sheen swept across it at a focus the reader can see in it, ten
           degrees off upright and three quarters as wide as the surface, from before its start to
           past its end, four rounds of the loop's period and then at rest before the start, on the
           focus's layer, through the property the button's moves through. */
        @container ${unsafeCSS(drawn('focus-fill', 'shimmer'))} {
            [data-layer='focus-fill'] {
                background-image: ${surfaceSheen};
                background-size: 250% 100%;
                background-position: var(--ui-fx-shimmer) 0;
                background-repeat: no-repeat;
            }

            :host([data-focus-visible]) [data-layer='focus-fill'] {
                opacity: 1;
                animation: ui-shimmer ${reference('--ui-duration-loop')} linear
                    ${reference('--ui-iteration-settle')};
            }
        }

        @keyframes ui-shimmer {
            from {
                --ui-fx-shimmer: 150%;
            }

            to {
                --ui-fx-shimmer: -50%;
            }
        }

        /* glow under the pointer: a light of the accent round the surface, faded in as the raise
           is. A halo and no ring: a ring at the boundary read as a border, which is another kind's
           to draw. */
        @container ${unsafeCSS(drawn('hover-shadow', 'glow'))} {
            [data-layer='shadow'] {
                box-shadow: ${surfaceGlow};
                transition: opacity ${reference('--ui-duration-effect')}
                    ${reference('--ui-easing-enter')};
            }

            @media (hover: hover) {
                :host(:hover:not([data-focus-visible])) [data-layer='shadow'] {
                    opacity: 1;
                }
            }
        }

        /* raise under the pointer, faded in on its layer over an effect's time on the curve an
           arrival takes, where the pointer can hover: a tap leaves the hover behind. Never while
           a focus the reader can see is in the surface, which wins. */
        @container ${unsafeCSS(drawn('hover-shadow', 'raise'))} {
            [data-layer='shadow'] {
                box-shadow: ${surfaceRaise};
                transition: opacity ${reference('--ui-duration-effect')}
                    ${reference('--ui-easing-enter')};
            }

            @media (hover: hover) {
                :host(:hover:not([data-focus-visible])) [data-layer='shadow'] {
                    opacity: 1;
                }
            }
        }

        /* cast: the surface's shadow thrown away from the pointer, on its layer, as strong as the
           pointer is near. The focus wins. */
        @container ${unsafeCSS(drawn('hover-shadow', 'cast'))} {
            [data-layer='shadow'] {
                box-shadow: ${surfaceCast};
            }

            :host(:not([data-focus-visible])) [data-layer='shadow'] {
                opacity: var(--ui-fx-pointer-near, 0);
            }
        }

        /* raise at a focus the reader can see in the surface, on its own layer. */
        @container ${unsafeCSS(drawn('focus-shadow', 'raise'))} {
            [data-layer='focus-shadow'] {
                box-shadow: ${surfaceRaise};
                transition: opacity ${reference('--ui-duration-effect')}
                    ${reference('--ui-easing-enter')};
            }

            :host([data-focus-visible]) [data-layer='focus-shadow'] {
                opacity: 1;
            }
        }

        /* inner: the button's light held inside the boundary, under the content, for as long as a
           focus the reader can see is in the surface, faded in as the raise is. */
        @container ${unsafeCSS(drawn('focus-shadow', 'inner'))} {
            [data-layer='focus-shadow'] {
                z-index: -1;
                box-shadow: ${inner};
                transition: opacity ${reference('--ui-duration-effect')}
                    ${reference('--ui-easing-enter')};
            }

            :host([data-focus-visible]) [data-layer='focus-shadow'] {
                opacity: 1;
            }
        }

        /* burst: the button's light bursting out round the surface as the focus arrives in it, and
           gone, on the focus's layer, at the button's size. */
        @container ${unsafeCSS(drawn('focus-shadow', 'burst'))} {
            :host([data-focus-visible]) [data-layer='focus-shadow'] {
                opacity: 1;
                animation: ui-burst ${reference('--ui-duration-flourish')}
                    ${reference('--ui-easing-enter')};
            }
        }

        @keyframes ui-burst {
            from {
                box-shadow: 0 0 0 0 rgb(from ${reference('--ui-color-accent')} r g b / 0.8);
            }

            to {
                box-shadow: 0 0 15px 10px rgb(from ${reference('--ui-color-accent')} r g b / 0);
            }
        }

        /* edge: the band lit where the pointer is nearest, in the accent pushed off the page, its
           light fading over the surface's own width across and its own height down, as strong as
           the pointer is near. The layer's box is the surface's, so the pointer is where the engine
           writes it. The focus wins. */
        @container ${unsafeCSS(drawn('hover-border', 'edge'))} {
            [data-layer='border'] {
                background-image: radial-gradient(
                    ellipse 100% 100% at var(--ui-fx-pointer-x, -999px)
                        var(--ui-fx-pointer-y, -999px),
                    ${far},
                    transparent
                );
            }

            :host(:not([data-focus-visible])) [data-layer='border'] {
                opacity: var(--ui-fx-pointer-near, 0);
            }
        }

        /* lift: the whole surface a quarter rem up, the button's two pixels at a surface's give,
           for as long as a focus the reader can see is in it — on the host, which S8 leaves out of
           reach of a choice made on the one surface. */
        @container ${unsafeCSS(around('focus-move', 'lift'))} {
            :host([data-focus-visible]) {
                ${lifted}
            }
        }

        /* tilt: the whole surface turned toward the pointer, five degrees at most each way, as far
           as the pointer is from the middle and as strong as it is near, seen from 60rem off — on
           the host, as the lift is, and only where the pointer can hover. The focus wins, and the
           surface turns back flat. */
        @media (hover: hover) {
            @container ${unsafeCSS(around('hover-move', 'tilt'))} {
                :host(:not([data-focus-visible])) {
                    transform: perspective(60rem)
                        rotateX(
                            calc(var(--ui-fx-pointer-ny, 0) * var(--ui-fx-pointer-near, 0) * -5deg)
                        )
                        rotateY(
                            calc(var(--ui-fx-pointer-nx, 0) * var(--ui-fx-pointer-near, 0) * 5deg)
                        );
                }
            }
        }

        /* The host's one list of animations: its passage, an entrance as it is put on the page and
           an exit as it leaves. Its own on each surface, never one inherited from a surface round
           it, which a surface it holds would otherwise play as its own — and so are the entrance and
           the exit drawn in script, and how they are timed: a card in a dialog runs its pieces at
           its own pace, where the dialog's panel takes them whole. */
        :host {
            --ui-fx-passage: none;
            --ui-fx-enter: none;
            --ui-fx-exit: none;
            --ui-fx-fit: pace;
            animation: var(--ui-fx-passage, none);
        }

        /* fade: the surface comes up from nothing as it is put on the page, over an entrance's time
           on the curve an arrival takes, held at its start until it begins. */
        @container ${unsafeCSS(around('enter', 'fade'))} {
            :host {
                --ui-fx-passage: ui-enter-fade ${reference('--ui-duration-enter')}
                    ${reference('--ui-easing-enter')} backwards;
            }
        }

        /* A surface on its way out plays no entrance, and goes at once where no exit is chosen. */
        :host(:state(leaving)) {
            --ui-fx-passage: none;
        }

        /* fade: the surface goes down to nothing as it leaves, over an exit's time on the curve a
           departure takes, held at its end until it has gone. */
        @container ${unsafeCSS(around('exit', 'fade'))} {
            :host(:state(leaving)) {
                --ui-fx-passage: ui-exit-fade ${reference('--ui-duration-exit')}
                    ${reference('--ui-easing-exit')} forwards;
            }
        }

        /* Which way the end of the line lies on the x axis, where a slide comes in from and goes
           out to and a wind blows toward: the page's right edge, where a toaster stands, and its
           left in right-to-left text. */
        :host {
            --ui-fx-end: 1;
        }

        :host(:dir(rtl)) {
            --ui-fx-end: -1;
        }

        /* slide-elastic: in from its own width past the end of the line, flung past where it lands
           by a rem and pulled back either side of it, each swing under half the last — its swing
           is its curve, which no curve replaces — over five quarters of an entrance's time and a
           little more, the review's 520ms at its default. */
        @container ${unsafeCSS(around('enter', 'slide-elastic'))} {
            :host {
                --ui-fx-passage: ui-enter-slide-elastic
                    calc(${reference('--ui-duration-enter')} * 13 / 9) linear backwards;
            }
        }

        /* slide: out its own width past the end of the line, whole for three fifths of the way and
           gone with the last of it, over an exit's time on the curve a departure takes. */
        @container ${unsafeCSS(around('exit', 'slide'))} {
            :host(:state(leaving)) {
                --ui-fx-passage: ui-exit-slide ${reference('--ui-duration-exit')}
                    ${reference('--ui-easing-exit')} forwards;
            }
        }

        @keyframes ui-enter-slide-elastic {
            0% {
                opacity: 0;
                translate: calc(var(--ui-fx-end) * 100%) 0;
                animation-timing-function: ease-out;
            }

            30% {
                opacity: 1;
            }

            42% {
                translate: calc(var(--ui-fx-end) * -1rem) 0;
                animation-timing-function: ease-in-out;
            }

            60% {
                translate: calc(var(--ui-fx-end) * 0.5rem) 0;
                animation-timing-function: ease-in-out;
            }

            76% {
                translate: calc(var(--ui-fx-end) * -0.2rem) 0;
                animation-timing-function: ease-in-out;
            }

            90% {
                translate: calc(var(--ui-fx-end) * 0.07rem) 0;
                animation-timing-function: ease-in-out;
            }

            100% {
                translate: 0 0;
            }
        }

        @keyframes ui-exit-slide {
            60% {
                opacity: 1;
            }

            to {
                opacity: 0;
                translate: calc(var(--ui-fx-end) * 100%) 0;
            }
        }

        /* materialize: the surface put together from pieces appearing where they belong, at random,
           as it is put on the page — drawn in script, src/passage.ts, handed the entrance's time
           and curve, on which each piece fades in. */
        @container ${unsafeCSS(around('enter', 'materialize'))} {
            :host {
                --ui-fx-enter: materialize;
                --ui-fx-enter-time: ${reference('--ui-duration-enter')};
                --ui-fx-enter-curve: ${reference('--ui-easing-enter')};
            }
        }

        /* erode: the surface broken into pieces vanishing where they are, at random, as it leaves —
           handed the exit's time and curve. */
        @container ${unsafeCSS(around('exit', 'erode'))} {
            :host {
                --ui-fx-exit: erode;
                --ui-fx-exit-time: ${reference('--ui-duration-exit')};
                --ui-fx-exit-curve: ${reference('--ui-easing-exit')};
            }
        }

        /* dissolve: the surface brought out of a fine grain as it is put on the page, and dissolved
           into one as it leaves — handed each moment's time, on a straight clock: the grain is
           sparse at both ends of its span already, and the moment's curve on top eased it twice,
           the first hundredth of a dialog's panel gone 149ms into 780 under the exit's and 45ms in
           on a straight one, measured for RFC 0004. */
        @container ${unsafeCSS(around('enter', 'dissolve'))} {
            :host {
                --ui-fx-enter: dissolve;
                --ui-fx-enter-time: ${reference('--ui-duration-enter')};
                --ui-fx-enter-curve: linear;
            }
        }

        @container ${unsafeCSS(around('exit', 'dissolve'))} {
            :host {
                --ui-fx-exit: dissolve;
                --ui-fx-exit-time: ${reference('--ui-duration-exit')};
                --ui-fx-exit-curve: linear;
            }
        }

        /* wind: the surface blown together from pieces sliding in from the end of the line as it is
           put on the page, and away into them toward it as it leaves — handed each moment's time
           and curve. */
        @container ${unsafeCSS(around('enter', 'wind'))} {
            :host {
                --ui-fx-enter: wind;
                --ui-fx-enter-time: ${reference('--ui-duration-enter')};
                --ui-fx-enter-curve: ${reference('--ui-easing-enter')};
            }
        }

        @container ${unsafeCSS(around('exit', 'wind'))} {
            :host {
                --ui-fx-exit: wind;
                --ui-fx-exit-time: ${reference('--ui-duration-exit')};
                --ui-fx-exit-curve: ${reference('--ui-easing-exit')};
            }
        }

        /* refocus: the surface coming into focus as it is put on the page, from half a rem out of it
           and faint, whole by half the way, over an entrance and a quarter again; and defocus, going
           out of it as it leaves, over an exit and a quarter again — the times the review judged,
           450ms and 300ms at their defaults. */
        @container ${unsafeCSS(around('enter', 'refocus'))} {
            :host {
                --ui-fx-passage: ui-enter-refocus calc(${reference('--ui-duration-enter')} * 1.25)
                    ${reference('--ui-easing-enter')} backwards;
            }
        }

        @container ${unsafeCSS(around('exit', 'defocus'))} {
            :host(:state(leaving)) {
                --ui-fx-passage: ui-exit-defocus calc(${reference('--ui-duration-exit')} * 1.25)
                    ${reference('--ui-easing-exit')} forwards;
            }
        }

        @keyframes ui-enter-refocus {
            from {
                filter: blur(0.5rem);
                opacity: 0;
            }

            50% {
                opacity: 1;
            }
        }

        @keyframes ui-exit-defocus {
            50% {
                opacity: 1;
            }

            to {
                filter: blur(0.5rem);
                opacity: 0;
            }
        }

        @keyframes ui-enter-fade {
            from {
                opacity: 0;
            }
        }

        @keyframes ui-exit-fade {
            to {
                opacity: 0;
            }
        }
    `;
}

/**
 * Where a panel's parts are, as the shadow root that draws it has them — what
 * {@link panelEffects} draws on: `ui-menu`'s panel, and the list `ui-select` opens.
 */
export interface Panel {
    /** The panel, open or closed. */
    readonly panel: string;
    /** The panel while it is open, which an entrance is drawn on. */
    readonly open: string;
    /** The panel while it is closed, which an exit is drawn on. */
    readonly closed: string;
    /** The panel hanging above its trigger, where the component writes that it does. */
    readonly above: string;
    /** Every item while the panel is open. */
    readonly items: string;
    /** The item at `place` among them, counted from one. */
    readonly item: (place: number) => string;
    /** Every item from the seventh on, which waits in the cascade as the seventh does. */
    readonly rest: string;
    /** The trigger's caret. */
    readonly caret: string;
    /** The caret while the panel is open. */
    readonly turned: string;
}

/**
 * A panel's effects — RFC 0004's: how a panel hung from its trigger opens and closes, and what the
 * trigger's caret does, built for `component`'s taste over the parts `where` names. One sheet for
 * every such panel, so a menu and a list open alike.
 *
 * **Nothing here changes the panel's size.** The menu measures its panel to foretell the side it
 * opens on, so an entrance that started scaled would be measured instead: the effects fade it,
 * uncover it, blur it, make it jump and bring its items in one after another, and none scales it or
 * turns it. The items move inside it, which its size does not see. **What comes from the trigger's
 * side reads which side that is**, `--ui-fx-toward`, which a component writes before the panel's
 * first style, as the menu does by foretelling it.
 *
 * **An exit holds the panel on the page while it runs**, its display and its overlay transitioned
 * as discrete values, and only where one is chosen, so a panel with none closes at once — which
 * Firefox and WebKit do whatever is chosen, holding no popover so, as RFC 0004 measured.
 *
 * Every time is a part of the overlay's step, as the review judged them in the prototypes at its
 * default: a panel's moments take the step, an item takes five sixths of it and waits five
 * thirty-seconds more for each item before it, and the caret turns over in a step and a half.
 */
export function panelEffects(component: string, where: Panel): CSSResult {
    /** The condition of each effect, and what the host reads the choices in — see buttonEffects()'s. */
    const { drawn, reads } = choices(component, ['enter', 'exit', 'caret']);
    const overlay = String(reference('--ui-duration-overlay'));
    // Each of the first six items a wait of its own, and every one from the seventh on the
    // seventh's: a panel of many items is not held open waiting on the last. Each rule ends its
    // own line, so nothing is written between them.
    const waits = [1, 2, 3, 4, 5, 6]
        .map(
            (place) =>
                `${where.item(place)} { transition-delay: calc(${overlay} * 5 / 32 * ${String(place)}), calc(${overlay} * 5 / 32 * ${String(place)}), 0s; }\n`,
        )
        .join('');
    const last = `${where.rest} { transition-delay: calc(${overlay} * 5 / 32 * 7), calc(${overlay} * 5 / 32 * 7), 0s; }`;

    return css`
        :host {
            ${unsafeCSS(reads)}
        }

        /* Which way the trigger is from the panel, as a sign on the block axis: below it, and
           above it where the panel hangs there. */
        ${unsafeCSS(where.panel)} {
            --ui-fx-toward: -1;
        }

        ${unsafeCSS(where.above)} {
            --ui-fx-toward: 1;
        }

        /* An exit that covers the panel covers it from an open clip, 3rem clear of the shadow the
           panel casts, past what each theme's reaches — Glass's falls 32px. Ahead of the entrances:
           written after a reveal's start, the open clip was the start, and nothing was uncovered,
           in all three engines — measured for RFC 0004. */
        @container ${unsafeCSS(drawn('exit', 'fold'))} {
            ${unsafeCSS(where.open)} {
                clip-path: inset(-3rem);
            }
        }

        /* cascade: the panel at once, and its items into it one after another, each from the
           trigger's side. A pointer that lands on one as it arrives still lights it, on the
           state's own step. */
        @container ${unsafeCSS(drawn('enter', 'cascade'))} {
            ${unsafeCSS(where.items)} {
                transition:
                    opacity calc(${reference('--ui-duration-overlay')} * 5 / 6)
                        ${reference('--ui-easing-enter')},
                    transform calc(${reference('--ui-duration-overlay')} * 5 / 6)
                        ${reference('--ui-easing-enter')},
                    background-color ${reference('--ui-duration-state')}
                        ${reference('--ui-easing-state')};
            }

            ${unsafeCSS(waits)}

            ${unsafeCSS(last)}

            @starting-style {
                ${unsafeCSS(where.items)} {
                    opacity: 0;
                    transform: translateY(calc(var(--ui-fx-toward) * 0.25rem));
                }
            }
        }

        /* refocus: out of focus by half a rem and sharpening over a step and a quarter, there by
           half the way. */
        @container ${unsafeCSS(drawn('enter', 'refocus'))} {
            ${unsafeCSS(where.open)} {
                transition:
                    filter calc(${reference('--ui-duration-overlay')} * 1.25)
                        ${reference('--ui-easing-enter')},
                    opacity calc(${reference('--ui-duration-overlay')} * 0.625)
                        ${reference('--ui-easing-enter')};
            }

            @starting-style {
                ${unsafeCSS(where.open)} {
                    filter: blur(0.5rem);
                    opacity: 0;
                }
            }
        }

        /* glitch: in jumps and in bands, its labels split into the danger and the info as a
           button's label splits, each step held until the next. It moves only along its lines,
           so the box it rests in is what placed it. */
        @container ${unsafeCSS(drawn('enter', 'glitch'))} {
            ${unsafeCSS(where.open)} {
                animation: ui-panel-glitch-in ${reference('--ui-duration-overlay')} steps(1, end);
            }
        }

        /* fold: covered back toward the trigger. */
        @container ${unsafeCSS(drawn('exit', 'fold'))} {
            ${unsafeCSS(where.closed)} {
                clip-path: inset(
                    calc(max(0, var(--ui-fx-toward)) * 100%) -3rem
                        calc(max(0, -1 * var(--ui-fx-toward)) * 100%) -3rem
                );
                transition:
                    clip-path ${reference('--ui-duration-overlay')} ${reference('--ui-easing-exit')},
                    display ${reference('--ui-duration-overlay')} allow-discrete,
                    overlay ${reference('--ui-duration-overlay')} allow-discrete;
            }
        }

        /* defocus: blurring away by as much as the refocus sharpens from, over as long, and gone
           over its second half. */
        @container ${unsafeCSS(drawn('exit', 'defocus'))} {
            ${unsafeCSS(where.closed)} {
                filter: blur(0.5rem);
                opacity: 0;
                transition:
                    filter calc(${reference('--ui-duration-overlay')} * 1.25)
                        ${reference('--ui-easing-exit')},
                    opacity calc(${reference('--ui-duration-overlay')} * 0.625)
                        ${reference('--ui-easing-exit')}
                        calc(${reference('--ui-duration-overlay')} * 0.625),
                    display calc(${reference('--ui-duration-overlay')} * 1.25) allow-discrete,
                    overlay calc(${reference('--ui-duration-overlay')} * 1.25) allow-discrete;
            }
        }

        @container ${unsafeCSS(drawn('exit', 'glitch'))} {
            ${unsafeCSS(where.closed)} {
                animation: ui-panel-glitch-out ${reference('--ui-duration-overlay')} steps(1, end)
                    forwards;
                transition:
                    display ${reference('--ui-duration-overlay')} allow-discrete,
                    overlay ${reference('--ui-duration-overlay')} allow-discrete;
            }
        }

        @keyframes ui-panel-glitch-in {
            0% {
                opacity: 0;
            }

            15% {
                opacity: 1;
                transform: translateX(-3px);
                clip-path: inset(0 -3rem 55% -3rem);
                text-shadow:
                    2px 0 ${reference('--ui-color-danger')},
                    -2px 0 ${reference('--ui-color-info')};
            }

            35% {
                opacity: 0.5;
                transform: translateX(3px);
                clip-path: inset(40% -3rem 0 -3rem);
                text-shadow:
                    -2px 0 ${reference('--ui-color-danger')},
                    2px 0 ${reference('--ui-color-info')};
            }

            55% {
                opacity: 1;
                transform: translateX(-1px);
                clip-path: inset(20% -3rem 25% -3rem);
                text-shadow:
                    1px 0 ${reference('--ui-color-danger')},
                    -1px 0 ${reference('--ui-color-info')};
            }

            75%,
            100% {
                opacity: 1;
                transform: none;
                clip-path: inset(-3rem);
                text-shadow: none;
            }
        }

        /* The entrance's bands the other way, flickering out. */
        @keyframes ui-panel-glitch-out {
            0% {
                opacity: 1;
            }

            20% {
                transform: translateX(2px);
                clip-path: inset(20% -3rem 25% -3rem);
                text-shadow:
                    1px 0 ${reference('--ui-color-danger')},
                    -1px 0 ${reference('--ui-color-info')};
            }

            40% {
                opacity: 0.5;
                transform: translateX(-3px);
                clip-path: inset(40% -3rem 0 -3rem);
                text-shadow:
                    -2px 0 ${reference('--ui-color-danger')},
                    2px 0 ${reference('--ui-color-info')};
            }

            60% {
                opacity: 1;
                transform: translateX(3px);
                clip-path: inset(0 -3rem 55% -3rem);
                text-shadow:
                    2px 0 ${reference('--ui-color-danger')},
                    -2px 0 ${reference('--ui-color-info')};
            }

            80%,
            100% {
                opacity: 0;
                transform: translateX(3px);
                clip-path: inset(0 -3rem 55% -3rem);
            }
        }

        /* The caret: today it turns over on the state's step, which none takes away and flip
           draws otherwise — over its middle line, edge-on halfway, as a card is turned over, in
           a step and a half on a move's curve, pointing up at the end as the turn leaves it. */
        @container ${unsafeCSS(drawn('caret', 'none'))} {
            ${unsafeCSS(where.caret)} {
                transition: none;
            }
        }

        @container ${unsafeCSS(drawn('caret', 'flip'))} {
            ${unsafeCSS(where.caret)} {
                transform: perspective(3rem) rotateX(0deg);
                transition: transform calc(${reference('--ui-duration-overlay')} * 1.5)
                    ${reference('--ui-easing-move')};
            }

            ${unsafeCSS(where.turned)} {
                rotate: none;
                transform: perspective(3rem) rotateX(180deg);
            }
        }
    `;
}
