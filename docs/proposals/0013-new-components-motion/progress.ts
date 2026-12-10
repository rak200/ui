/**
 * RFC 0013's `value`, for `ui-progress` and `ui-meter`: a value that changes glides the fill each
 * draws on an element of its own, or sets it there at once. The table's taste is `glide` in every
 * theme, and the frame's moments turn it to `none`.
 */
import { query } from '../../../src/motion.js';
import type { UiMeter, UiProgress } from '../../../src/progress.js';
import { reference } from '../../../src/reference.js';

import { offer, propose } from './frame.js';

/**
 * The sheet a component would carry for its value, its fill named by `fill`: the glide moves the
 * fill's size and its colour over a crossing's time, on the curve a move takes.
 */
function value(component: string, fill: string): string {
    const is = query(component);

    return `
        @container ${is('value', 'glide')} {
            ${fill} {
                transition-property: inline-size, background-color;
                transition-duration: ${String(reference('--ui-duration-travel'))};
                transition-timing-function: ${String(reference('--ui-easing-move'))};
            }
        }
    `;
}

// The indeterminate band stood nowhere, so a progress glides only from a value it had.
propose(['ui-progress'], value('progress', 'progress:not(:indeterminate) + .fill'));
propose(['ui-meter'], value('meter', 'meter + .fill'));

offer([
    { component: 'progress', moment: 'value', effects: ['glide', 'none'] },
    { component: 'meter', moment: 'value', effects: ['glide', 'none'] },
]);

// The page's own buttons, which move a value so its moment can be seen: an upload by a fifth at a
// time, a check that learns how far it has got and forgets it again, and the storage a meter shows.
const uploads = [0.15, 0.35, 0.55, 0.75, 1];
const upload = document.querySelector<UiProgress>('#upload');

document.querySelector('#advance')?.addEventListener('click', () => {
    if (upload !== null) {
        upload.value = uploads[(uploads.indexOf(upload.value ?? 0) + 1) % uploads.length] ?? null;
    }
});

const check = document.querySelector<UiProgress>('#check');

document.querySelector('#learn')?.addEventListener('click', () => {
    if (check !== null) {
        check.value = check.value === null ? 0.6 : null;
    }
});

const storage = document.querySelector<UiMeter>('#storage');
const uses = [0.3, 0.75, 0.95];

document.querySelector('#use')?.addEventListener('click', () => {
    if (storage !== null) {
        const next = uses[(uses.indexOf(storage.value) + 1) % uses.length] ?? 0.3;

        storage.value = next;
        storage.label = `Storage, ${String(Math.round(next * 100))}% used`;
    }
});
