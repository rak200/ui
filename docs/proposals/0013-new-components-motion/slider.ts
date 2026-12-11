/**
 * RFC 0013's first section for `ui-slider`: the moments of the page — the pointer, the focus and a
 * press, and the label at the focus — drawn on the thumb as far as a pseudo-element draws them, S1.
 * Every theme's taste is its taste for the page, as it is for any component that answers a moment.
 *
 * **What reaches the thumb is what is drawn on its own properties**: its shadow and its face through
 * the custom properties the shipped slider already writes once for both engines' thumbs, and where
 * it is and its size by a rule for each family, since one rule naming both is dropped by the engines
 * that do not know the other. What is drawn on a layer of its own does not: the spotlight, the
 * shimmer, the ripple and the edge, and the cast, which reads the pointer off the range's box rather
 * than the thumb's. The focus wins: the pointer resting on a thumb the focus is on changes nothing.
 *
 * **Where the ring lands is the page's to show both ways**, RFC 0013's first section: the shipped
 * slider rings the thumb, which the page's ring cannot fly to, since it reads the box of the element
 * the focus reached, the range; or the slider rings the whole control, where the page's ring lands.
 * The page's own switch writes the reading on every slider.
 */
import { query } from '../../../src/motion.js';
import { reference } from '../../../src/reference.js';
import { arrive } from '../../../src/ring.js';

import { offer, propose } from './frame.js';

const is = query('slider');
const accent = String(reference('--ui-color-accent'));
const effect = `${String(reference('--ui-duration-effect'))} ${String(reference('--ui-easing-enter'))}`;
const usable = ':not(:disabled)';
const thumbs = ['::-webkit-slider-thumb', '::-moz-range-thumb'];

/** One rule for each engine family's thumb, which no single rule can name both of. */
function thumb(state: string, body: string): string {
    return thumbs.map((pseudo) => `input${state}${pseudo} { ${body} }`).join('\n');
}

const raise = `0 2px 4px -1px light-dark(rgb(0 0 0 / 0.25), rgb(0 0 0 / 0.6)), 0 6px 14px -4px light-dark(rgb(0 0 0 / 0.35), rgb(from ${accent} r g b / 0.45))`;
const glow = `0 0 0.75rem 0.125rem rgb(from ${accent} r g b / 0.5)`;
const inner = `inset 0 0 0 1px ${accent}, inset 0 0 0.75rem 0.125rem rgb(from ${accent} r g b / 0.5)`;
const sink = 'inset 0 2px 5px light-dark(rgb(0 0 0 / 0.35), rgb(0 0 0 / 0.7))';
const face = String(reference('--ui-color-surface-raised'));
const tint = `light-dark(oklch(from color-mix(in oklab, ${face} 88%, ${accent}) max(l, 0.98) c h), oklch(from color-mix(in oklab, ${face} 90%, ${accent}) l c h))`;
const highlight = String(reference('--ui-color-hover'));

/** Every effect that moves the thumb, under which it transitions what they move. */
const moving = [
    ['hover-shadow', 'raise'],
    ['hover-shadow', 'glow'],
    ['hover-fill', 'highlight'],
    ['hover-fill', 'tint'],
    ['focus-shadow', 'raise'],
    ['focus-shadow', 'glow'],
    ['focus-shadow', 'inner'],
    ['focus-fill', 'highlight'],
    ['focus-fill', 'tint'],
    ['focus-move', 'lift'],
    ['press-move', 'squish'],
    ['press-shadow', 'sink'],
]
    .map(([moment, chosen]) => `(${is(moment ?? '', chosen ?? '')})`)
    .join(' or ');

propose(
    ['ui-slider'],
    `
    @container ${moving} {
        ${thumb('', `transition: box-shadow ${effect}, background-color ${effect}, translate ${effect}, scale ${effect};`)}
    }

    /* The pointer, while the focus is not on the thumb, which wins. */
    @container ${is('hover-shadow', 'raise')} {
        input${usable}:hover:not(:focus-visible) { --ui-fx-thumb-shadow: ${raise}; }
    }

    @container ${is('hover-shadow', 'glow')} {
        input${usable}:hover:not(:focus-visible) { --ui-fx-thumb-shadow: ${glow}; }
    }

    @container ${is('hover-fill', 'highlight')} {
        input${usable}:hover:not(:focus-visible) { --ui-fx-thumb-face: ${highlight}; }
    }

    @container ${is('hover-fill', 'tint')} {
        input${usable}:hover:not(:focus-visible) { --ui-fx-thumb-face: ${tint}; }
    }

    /* The focus. */
    @container ${is('focus-shadow', 'raise')} {
        input${usable}:focus-visible { --ui-fx-thumb-shadow: ${raise}; }
    }

    @container ${is('focus-shadow', 'glow')} {
        input${usable}:focus-visible { --ui-fx-thumb-shadow: ${glow}; }
    }

    @container ${is('focus-shadow', 'inner')} {
        input${usable}:focus-visible { --ui-fx-thumb-shadow: ${inner}; }
    }

    @container ${is('focus-shadow', 'burst')} {
        ${thumb(`${usable}:focus-visible`, `animation: ui-slider-burst ${String(reference('--ui-duration-flourish'))} ease-out;`)}
    }

    @container ${is('focus-fill', 'highlight')} {
        input${usable}:focus-visible { --ui-fx-thumb-face: ${highlight}; }
    }

    @container ${is('focus-fill', 'tint')} {
        input${usable}:focus-visible { --ui-fx-thumb-face: ${tint}; }
    }

    @container ${is('focus-move', 'lift')} {
        ${thumb(`${usable}:focus-visible`, 'translate: 0 -2px;')}
    }

    /* The label takes the accent at the focus, a fifth of the text in it, as a field's does. */
    @container ${is('focus-label', 'accent')} {
        :host(:focus-within) label {
            color: color-mix(in oklab, ${accent} 80%, ${String(reference('--ui-color-text'))});
        }
    }

    /* A press, drawn over the pointer and the focus. */
    @container ${is('press-move', 'squish')} {
        ${thumb(`${usable}:active`, 'scale: 0.9;')}
    }

    @container ${is('press-move', 'spring')} {
        ${thumb('', `transition: box-shadow ${effect}, background-color ${effect}, translate ${effect}, scale ${String(reference('--ui-duration-flourish'))} linear(0, 0.38 8%, 0.83 17%, 1.06 24%, 1.13 30%, 1.08 39%, 0.99 51%, 0.97 62%, 1 82%, 1);`)}
        ${thumb(`${usable}:active`, 'scale: 0.82; transition-duration: 0s;')}
    }

    @container ${is('press-shadow', 'sink')} {
        input${usable}:active { --ui-fx-thumb-shadow: ${sink}; }
    }

    @keyframes ui-slider-burst {
        from {
            box-shadow: 0 0 0 0 rgb(from ${accent} r g b / 0.6);
        }

        to {
            box-shadow: 0 0 0 0.75rem rgb(from ${accent} r g b / 0);
        }
    }

    /* The whole control ringed, where the page's ring lands, which it can then be flown to. */
    :host([data-ring='whole']) input:focus-visible {
        outline: 2px solid var(--ui-fx-focus);
        outline-offset: 4px;
        border-radius: ${String(reference('--ui-radius'))};
    }

    :host([data-ring='whole']) input:focus-visible::-webkit-slider-thumb { outline: none; }
    :host([data-ring='whole']) input:focus-visible::-moz-range-thumb { outline: none; }

    @media (forced-colors: none) {
        @container ${is('focus-ring', 'glide')} {
            :host([data-ring='whole']) input${usable}:focus-visible {
                --ui-fx-ring: glide;
                --ui-fx-ring-time: ${String(reference('--ui-duration-travel'))};
                --ui-fx-ring-curve: ${String(reference('--ui-easing-move'))};
            }
        }

        @container ${is('focus-ring', 'glitch')} {
            :host([data-ring='whole']) input${usable}:focus-visible {
                --ui-fx-ring: glitch;
                --ui-fx-ring-time: ${String(reference('--ui-duration-flourish'))};
                --ui-fx-ring-curve: linear;
                --ui-fx-ring-left: ${String(reference('--ui-color-danger'))};
                --ui-fx-ring-right: ${String(reference('--ui-color-info'))};
            }
        }

        @container ${is('focus-ring', 'refocus')} {
            :host([data-ring='whole']) input${usable}:focus-visible {
                --ui-fx-ring: refocus;
                --ui-fx-ring-time: ${String(reference('--ui-duration-effect'))};
                --ui-fx-ring-curve: ${String(reference('--ui-easing-enter'))};
                --ui-fx-ring-exit: ${String(reference('--ui-easing-exit'))};
            }
        }
    }
    `,
);

offer([
    { component: 'slider', moment: 'hover-shadow', effects: ['raise', 'glow', 'none'] },
    { component: 'slider', moment: 'hover-fill', effects: ['highlight', 'tint', 'none'] },
    {
        component: 'slider',
        moment: 'focus-shadow',
        effects: ['raise', 'glow', 'inner', 'burst', 'none'],
    },
    { component: 'slider', moment: 'focus-fill', effects: ['highlight', 'tint', 'none'] },
    { component: 'slider', moment: 'focus-move', effects: ['lift', 'none'] },
    { component: 'slider', moment: 'focus-label', effects: ['accent', 'none'] },
    { component: 'slider', moment: 'focus-ring', effects: ['glide', 'glitch', 'refocus', 'none'] },
    { component: 'slider', moment: 'press-move', effects: ['squish', 'spring', 'none'] },
    { component: 'slider', moment: 'press-shadow', effects: ['sink', 'none'] },
]);

void customElements.whenDefined('ui-slider').then(async () => {
    const sliders = [
        ...document.querySelectorAll<HTMLElement & { updateComplete: Promise<boolean> }>(
            'ui-slider',
        ),
    ];

    for (const slider of sliders) {
        await slider.updateComplete;
        // The page's ring is flown where the sheet hands it, as a button binds it.
        slider.shadowRoot?.querySelector('input')?.addEventListener('focus', arrive);
    }

    // The page's switch: where each slider draws its ring.
    for (const choice of document.querySelectorAll<HTMLInputElement>('input[name="ring"]')) {
        choice.addEventListener('change', () => {
            for (const slider of sliders) {
                slider.dataset['ring'] = choice.value;
            }
        });
    }
});
