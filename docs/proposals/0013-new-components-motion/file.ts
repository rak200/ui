/**
 * RFC 0013's `enter`, for `ui-file`: a file's line as it joins the list, glowing in a tint that
 * fades, fading in, or there at once. The table's taste is `glow` in every theme, as a table's row
 * glows as it is added. `drop` is named and offered nothing: the box already answers a drag over
 * it with its colours, and a file dropped is a file chosen, whose line enters as any does.
 *
 * Each line enters from its starting style, so only a line the list gains plays: the lines a list is
 * drawn with on its first frame have no style before it. The tint is the card's — 15% of the accent
 * in the light scheme and 10% in the dark — under which RFC 0004 measured the muted text at 4.54:1
 * or more, and the name is the text, which holds more.
 */
import { query } from '../../../src/motion.js';
import { reference } from '../../../src/reference.js';

import { offer, propose } from './frame.js';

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

offer([
    { component: 'file', moment: 'enter', effects: ['glow', 'fade', 'none'] },
    { component: 'file', moment: 'drop', effects: ['none'] },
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
