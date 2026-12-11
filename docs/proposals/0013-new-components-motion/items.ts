/**
 * The moments of the page on the new components' items: a tab, an accordion's header, a
 * breadcrumb's link, the button that takes a file out — what a reader points at and reaches by the
 * keys. The review asked for them, where RFC 0013 had proposed that an item answer with its colour
 * alone, as the menu's items do.
 *
 * **What is drawn is what needs no engine, no layer of the button's and no filter**: a fill, the
 * hover colour or the tint; a shadow, a raise, a glow, an inner light or a burst; the lift; the
 * ring's glide, glitch and refocus; and a press's squish, spring and sink. Each theme's taste is
 * its taste for the page, as it is for any component. The lights that follow the pointer, the band
 * on the edge, the sheen, the ripple and the shatter are not drawn yet, so a moment a theme chose
 * one of them for draws nothing, which each page says; a later round draws them if the review asks
 * for them.
 *
 * **The state's own fill is left alone**: the tab chosen stands on its mark and the open header is
 * the accent, so a fill drawn there would cover what says which is chosen. The focus wins, as on
 * every component: the pointer resting on an item the focus is on changes nothing.
 *
 * **Over a fill, an item's label takes the text's colour**, as a menu item's shortcut does: the
 * link to the current page is in the muted text, which fell to 3.27:1 over the hover colour.
 */
import { query } from '../../../src/motion.js';
import { reference } from '../../../src/reference.js';
import { arrive, watch } from '../../../src/ring.js';

import type { Moment } from './frame.js';

/** One kind of item: where it is, and where its fills and its shadows are painted. */
export interface Item {
    /** The component's tag less `ui-`, which names its choices and its tastes. */
    readonly component: string;
    /** The item, as the sheet it is drawn from names it. */
    readonly control: string;
    /** The items a fill may be drawn on: every one but the one whose state is its fill. */
    readonly fills: string;
    /** The item whose state is its fill, in the accent, where there is one. */
    readonly full?: string;
    /**
     * Whether the fills and the shadows are painted on a layer past the item, for an item that is a
     * line of text with no room round it, a link; or on the item itself, which has its own.
     */
    readonly layered?: boolean;
}

const accent = String(reference('--ui-color-accent'));
const text = String(reference('--ui-color-text'));
const highlight = String(reference('--ui-color-hover'));
const state = `${String(reference('--ui-duration-state'))} ${String(reference('--ui-easing-state'))}`;
const effect = `${String(reference('--ui-duration-effect'))} ${String(reference('--ui-easing-enter'))}`;
const usable = ":not(:disabled, [aria-disabled='true'])";
const raise = `0 2px 4px -1px light-dark(rgb(0 0 0 / 0.25), rgb(0 0 0 / 0.6)), 0 6px 14px -4px light-dark(rgb(0 0 0 / 0.35), rgb(from ${accent} r g b / 0.45))`;
const glow = `0 0 0.75rem 0.125rem rgb(from ${accent} r g b / 0.5)`;
const sink = 'inset 0 2px 5px light-dark(rgb(0 0 0 / 0.35), rgb(0 0 0 / 0.7))';
const ground = String(reference('--ui-color-surface'));
const tint = `light-dark(oklch(from color-mix(in oklab, ${ground} 88%, ${accent}) max(l, 0.98) c h), oklch(from color-mix(in oklab, ${ground} 90%, ${accent}) l c h))`;
const spring =
    'linear(0, 0.38 8%, 0.83 17%, 1.06 24%, 1.13 30%, 1.08 39%, 0.99 51%, 0.97 62%, 1 82%, 1)';

/** The inner light, a line inside the boundary and its light from it, in `colour`. */
const inner = (colour: string): string =>
    `inset 0 0 0 1px ${colour}, inset 0 0 0.75rem 0.125rem rgb(from ${colour} r g b / 0.5)`;

/**
 * The accent moved toward its label, which the inner light is drawn in over the accent, as it is on
 * the primary button: in the accent itself, none of it would show there.
 */
const offAccent = `color-mix(in oklab, ${accent}, ${String(reference('--ui-color-accent-contrast'))} 40%)`;

/** The effects offered for each moment of the page an item answers. */
const offered: readonly (readonly [string, readonly string[]])[] = [
    ['hover-fill', ['highlight', 'tint', 'none']],
    ['hover-shadow', ['raise', 'glow', 'none']],
    ['focus-fill', ['highlight', 'tint', 'none']],
    ['focus-shadow', ['raise', 'glow', 'inner', 'burst', 'none']],
    ['focus-move', ['lift', 'none']],
    ['focus-ring', ['glide', 'glitch', 'refocus', 'none']],
    ['press-move', ['squish', 'spring', 'none']],
    ['press-shadow', ['sink', 'none']],
];

/** The frame's controls for an item's moments, less the ones this kind of item never draws. */
export function moments(component: string, never: readonly string[] = []): Moment[] {
    return offered
        .filter(([moment]) => !never.includes(moment))
        .map(([moment, effects]) => ({ component, moment, effects }));
}

/** The sheet that draws the moments of the page on one kind of item. */
export function sheet({ component, control, fills, full, layered = false }: Item): string {
    const is = query(component);
    /** Where a state of the item is painted: the item, or its layer. */
    const on = (selector: string): string => (layered ? `${selector}::before` : selector);
    const hover = `${usable}:hover:not(:focus-visible)`;
    const focus = `${usable}:focus-visible`;
    const press = `${usable}:active`;
    const moving = offered
        .flatMap(([moment, effects]) =>
            effects.filter((each) => each !== 'none').map((each) => `(${is(moment, each)})`),
        )
        .join(' or ');
    /** What an item moves over time, a press let go over `release`. */
    const moved = (release: string): string =>
        `transition: background-color ${state}, box-shadow ${effect}, translate ${effect}, scale ${release};`;
    /** A fill drawn in one state of an item, and its label over it in the text's colour. */
    const filled = (moment: string, name: string, when: string, colour: string): string => `
    @container ${is(moment, name)} {
        ${on(`${fills}${when}`)} { background-color: ${colour}; }
        ${fills}${when} { color: ${text}; }
    }`;

    return `
    ${
        layered
            ? `
    ${control} {
        position: relative;
        isolation: isolate;
    }

    ${control}::before {
        content: '';
        position: absolute;
        inset: -2px calc(${String(reference('--ui-space'))} * -0.5);
        z-index: -1;
        border-radius: ${String(reference('--ui-radius'))};
    }`
            : ''
    }

    /* A press lands at once, and letting go runs each property back over its own time. */
    @container ${moving} {
        ${on(control)} {
            transition: background-color ${state}, box-shadow ${effect};
        }

        ${control} {
            ${moved(`${String(reference('--ui-duration-effect'))} ${String(reference('--ui-easing-emphasis'))}`)}
        }

        ${control}${press},
        ${on(`${control}${press}`)} {
            transition-duration: 0s;
        }
    }

    ${filled('hover-fill', 'highlight', hover, highlight)}
    ${filled('hover-fill', 'tint', hover, tint)}

    @container ${is('hover-fill', 'none')} {
        ${on(`${fills}:hover`)} { background-color: transparent; }
    }

    @container ${is('hover-shadow', 'raise')} {
        ${on(`${control}${hover}`)} { box-shadow: ${raise}; }
    }

    @container ${is('hover-shadow', 'glow')} {
        ${on(`${control}${hover}`)} { box-shadow: ${glow}; }
    }

    ${filled('focus-fill', 'highlight', focus, highlight)}
    ${filled('focus-fill', 'tint', focus, tint)}

    @container ${is('focus-shadow', 'raise')} {
        ${on(`${control}${focus}`)} { box-shadow: ${raise}; }
    }

    @container ${is('focus-shadow', 'glow')} {
        ${on(`${control}${focus}`)} { box-shadow: ${glow}; }
    }

    @container ${is('focus-shadow', 'inner')} {
        ${on(`${control}${focus}`)} { box-shadow: ${inner(accent)}; }
        ${full === undefined ? '' : `${on(`${full}${focus}`)} { box-shadow: ${inner(offAccent)}; }`}
    }

    @container ${is('focus-shadow', 'burst')} {
        ${on(`${control}${focus}`)} {
            animation: ui-item-burst ${String(reference('--ui-duration-flourish'))} ease-out;
        }
    }

    @container ${is('focus-move', 'lift')} {
        ${control}${focus} { translate: 0 -2px; }
    }

    @container ${is('press-move', 'squish')} {
        ${control}${press} { scale: 0.96; }
    }

    @container ${is('press-move', 'spring')} {
        ${control} { ${moved(`${String(reference('--ui-duration-flourish'))} ${spring}`)} }
        ${control}${press} { scale: 0.9; transition-duration: 0s; }
    }

    @container ${is('press-shadow', 'sink')} {
        ${on(`${control}${press}`)} { box-shadow: ${sink}; }
    }

    @media (forced-colors: none) {
        @container ${is('focus-ring', 'glide')} {
            ${control}${focus} {
                --ui-fx-ring: glide;
                --ui-fx-ring-time: ${String(reference('--ui-duration-travel'))};
                --ui-fx-ring-curve: ${String(reference('--ui-easing-move'))};
            }
        }

        @container ${is('focus-ring', 'glitch')} {
            ${control}${focus} {
                --ui-fx-ring: glitch;
                --ui-fx-ring-time: ${String(reference('--ui-duration-flourish'))};
                --ui-fx-ring-curve: linear;
                --ui-fx-ring-left: ${String(reference('--ui-color-danger'))};
                --ui-fx-ring-right: ${String(reference('--ui-color-info'))};
            }
        }

        @container ${is('focus-ring', 'refocus')} {
            ${control}${focus} {
                --ui-fx-ring: refocus;
                --ui-fx-ring-time: ${String(reference('--ui-duration-effect'))};
                --ui-fx-ring-curve: ${String(reference('--ui-easing-enter'))};
                --ui-fx-ring-exit: ${String(reference('--ui-easing-exit'))};
            }
        }
    }

    @keyframes ui-item-burst {
        from {
            box-shadow: 0 0 0 0 rgb(from ${accent} r g b / 0.6);
        }

        to {
            box-shadow: 0 0 0 0.75rem rgb(from ${accent} r g b / 0);
        }
    }
    `;
}

/**
 * Flies the page's ring to each item as the focus arrives on it, or on what a root given in its
 * place holds, for items a component draws as it goes: as a button binds the ring. The page is
 * watched for where the focus leaves from, which a glide flies from, as each button and each field
 * has it watched as it joins the page.
 */
export function ringed(targets: Iterable<EventTarget>): void {
    watch();

    for (const target of targets) {
        target.addEventListener('focus', arrive as EventListener, true);
    }
}
