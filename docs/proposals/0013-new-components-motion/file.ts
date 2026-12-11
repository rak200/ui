/**
 * RFC 0013's `enter`, for `ui-file`: a file's line as it joins the list, glowing in a tint that
 * fades, fading in, or there at once. The table's taste is `glow` in every theme, as a table's row
 * glows as it is added. `drop` is named and offered nothing: the box already answers a drag over
 * it with its colours, and a file dropped is a file chosen, whose line enters as any does.
 *
 * **Its button answers the moments of the page as far as a pseudo-element draws them**, S1: a raise
 * or a glow, a highlight or a tint, an inner light or a burst, a lift, a squish or a spring, and a
 * sink, all on the platform's button's own properties, read off the input as the shipped sheet reads
 * its states; and the label takes the accent at the focus, as a field's does. What is drawn on a
 * layer does not reach it, nor the page's ring, which would land on the input's box, the line beside
 * the button with it.
 *
 * **The button that takes a file out answers them as an item does**, the page's ring included, under
 * the same choices: it is a button of the component's own, which the list draws as it gains a line.
 *
 * Each line enters from its starting style, so only a line the list gains plays: the lines a list is
 * drawn with on its first frame have no style before it. The tint is the card's — 15% of the accent
 * in the light scheme and 10% in the dark — under which RFC 0004 measured the muted text at 4.54:1
 * or more, and the name is the text, which holds more.
 */
import { query } from '../../../src/motion.js';
import { reference } from '../../../src/reference.js';

import { offer, propose } from './frame.js';
import { ringed, sheet } from './items.js';

const is = query('file');
const accent = String(reference('--ui-color-accent'));
const enter = String(reference('--ui-duration-enter'));

propose(
    ['ui-file'],
    `
    @container ${is('enter', 'glow')} {
        li {
            transition: background-color ${String(reference('--ui-duration-flourish'))}
                ${String(reference('--ui-easing-exit'))};
        }

        @starting-style {
            li {
                background-color: light-dark(
                    color-mix(in srgb, ${accent} 15%, transparent),
                    color-mix(in srgb, ${accent} 10%, transparent)
                );
            }
        }
    }

    @container ${is('enter', 'fade')} {
        li {
            transition: opacity ${enter} ${String(reference('--ui-easing-enter'))};
        }

        @starting-style {
            li {
                opacity: 0;
            }
        }
    }
    `,
);

const button = 'input:not(:disabled)';
const moving = String(reference('--ui-duration-effect'));
const entered = String(reference('--ui-easing-enter'));
const state = `${String(reference('--ui-duration-state'))} ${String(reference('--ui-easing-state'))}`;
const raise = `0 2px 4px -1px light-dark(rgb(0 0 0 / 0.25), rgb(0 0 0 / 0.6)), 0 6px 14px -4px light-dark(rgb(0 0 0 / 0.35), rgb(from ${accent} r g b / 0.45))`;
const glow = `0 0 0.75rem 0.125rem rgb(from ${accent} r g b / 0.5)`;
const inner = `inset 0 0 0 1px ${accent}, inset 0 0 0.75rem 0.125rem rgb(from ${accent} r g b / 0.5)`;
const control = String(reference('--ui-color-surface-control'));
const tint = `light-dark(oklch(from color-mix(in oklab, ${control} 88%, ${accent}) max(l, 0.98) c h), oklch(from color-mix(in oklab, ${control} 90%, ${accent}) l c h))`;

/** Every moment the button answers, by the effects that move it. */
const answered = [
    ['hover-shadow', 'raise'],
    ['hover-shadow', 'glow'],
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
    ['ui-file'],
    `
    @container ${answered} {
        input::file-selector-button {
            transition:
                background-color ${state},
                border-color ${state},
                box-shadow ${moving} ${entered},
                translate ${moving} ${entered},
                scale ${moving} ${entered};
        }
    }

    @container ${is('hover-shadow', 'raise')} {
        ${button}:hover:not(:focus-visible)::file-selector-button { box-shadow: ${raise}; }
    }

    @container ${is('hover-shadow', 'glow')} {
        ${button}:hover:not(:focus-visible)::file-selector-button { box-shadow: ${glow}; }
    }

    @container ${is('hover-fill', 'tint')} {
        ${button}:hover:not(:focus-visible)::file-selector-button { background: ${tint}; }
    }

    @container ${is('hover-fill', 'none')} {
        ${button}:hover::file-selector-button { background: ${control}; }
    }

    @container ${is('focus-shadow', 'raise')} {
        ${button}:focus-visible::file-selector-button { box-shadow: ${raise}; }
    }

    @container ${is('focus-shadow', 'glow')} {
        ${button}:focus-visible::file-selector-button { box-shadow: ${glow}; }
    }

    @container ${is('focus-shadow', 'inner')} {
        ${button}:focus-visible::file-selector-button { box-shadow: ${inner}; }
    }

    @container ${is('focus-shadow', 'burst')} {
        ${button}:focus-visible::file-selector-button {
            animation: ui-file-burst ${String(reference('--ui-duration-flourish'))} ease-out;
        }
    }

    @container ${is('focus-fill', 'highlight')} {
        ${button}:focus-visible::file-selector-button { background: ${String(reference('--ui-color-hover'))}; }
    }

    @container ${is('focus-fill', 'tint')} {
        ${button}:focus-visible::file-selector-button { background: ${tint}; }
    }

    @container ${is('focus-move', 'lift')} {
        ${button}:focus-visible::file-selector-button { translate: 0 -2px; }
    }

    @container ${is('focus-label', 'accent')} {
        :host(:focus-within) label {
            color: color-mix(in oklab, ${accent} 80%, ${String(reference('--ui-color-text'))});
        }
    }

    @container ${is('press-move', 'squish')} {
        ${button}:active::file-selector-button { scale: 0.96; }
    }

    @container ${is('press-move', 'spring')} {
        input::file-selector-button {
            transition:
                background-color ${state},
                border-color ${state},
                box-shadow ${moving} ${entered},
                translate ${moving} ${entered},
                scale ${String(reference('--ui-duration-flourish'))}
                    linear(0, 0.38 8%, 0.83 17%, 1.06 24%, 1.13 30%, 1.08 39%, 0.99 51%, 0.97 62%, 1 82%, 1);
        }

        ${button}:active::file-selector-button { scale: 0.9; transition-duration: 0s; }
    }

    @container ${is('press-shadow', 'sink')} {
        ${button}:active::file-selector-button {
            box-shadow: inset 0 2px 5px light-dark(rgb(0 0 0 / 0.35), rgb(0 0 0 / 0.7));
        }
    }

    @keyframes ui-file-burst {
        from {
            box-shadow: 0 0 0 0 rgb(from ${accent} r g b / 0.6);
        }

        to {
            box-shadow: 0 0 0 0.75rem rgb(from ${accent} r g b / 0);
        }
    }
    `,
);

propose(['ui-file'], sheet({ component: 'file', control: '.remove', fills: '.remove' }));

void customElements.whenDefined('ui-file').then(() => {
    ringed([...document.querySelectorAll('ui-file')].flatMap(({ shadowRoot }) => shadowRoot ?? []));
});

offer([
    { component: 'file', moment: 'enter', effects: ['glow', 'fade', 'none'] },
    { component: 'file', moment: 'drop', effects: ['none'] },
    { component: 'file', moment: 'hover-shadow', effects: ['raise', 'glow', 'none'] },
    { component: 'file', moment: 'hover-fill', effects: ['highlight', 'tint', 'none'] },
    {
        component: 'file',
        moment: 'focus-shadow',
        effects: ['raise', 'glow', 'inner', 'burst', 'none'],
    },
    { component: 'file', moment: 'focus-fill', effects: ['highlight', 'tint', 'none'] },
    { component: 'file', moment: 'focus-move', effects: ['lift', 'none'] },
    { component: 'file', moment: 'focus-ring', effects: ['glide', 'glitch', 'refocus', 'none'] },
    { component: 'file', moment: 'focus-label', effects: ['accent', 'none'] },
    { component: 'file', moment: 'press-move', effects: ['squish', 'spring', 'none'] },
    { component: 'file', moment: 'press-shadow', effects: ['sink', 'none'] },
]);

const names = ['receipt-march.pdf', 'invoice-4207.pdf', 'photo-of-the-damage.jpg', 'contract.pdf'];

// The page's own button, which adds a file as the picker would, so a line's entrance can be seen.
document.querySelector('#add')?.addEventListener('click', () => {
    const input = document.querySelector('ui-file')?.shadowRoot?.querySelector('input');

    if (input === null || input === undefined) {
        return;
    }

    const transfer = new DataTransfer();
    const count = document.querySelector('ui-file')?.shadowRoot?.querySelectorAll('li').length ?? 0;

    transfer.items.add(new File(['…'], names[count % names.length] ?? 'file.pdf'));
    input.files = transfer.files;
    // As the picker hands them over: `input` first, composed, which the field reads the files on.
    input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
});
