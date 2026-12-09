/**
 * RFC 0013's `caret`, for `ui-accordion`: how an item's caret turns as it opens and shuts. The
 * shipped item turns it over the state's step, which `none` takes away and `flip` draws otherwise —
 * the menu's caret, over its middle line, edge-on halfway, as a card is turned over. The table's
 * taste is `flip` in every theme. The panel's own opening and shutting, a grid row the component
 * holds open until it has shut, comes in the prototypes' next round.
 */
import { query } from '../../../src/motion.js';
import { reference } from '../../../src/reference.js';

import { offer, propose } from './frame.js';

const is = query('accordion');

propose(
    ['ui-accordion-item'],
    `
    @container ${is('caret', 'none')} {
        svg {
            transition: none;
        }
    }

    @container ${is('caret', 'flip')} {
        svg {
            transform: perspective(3rem) rotateX(0deg);
            transition: transform calc(${String(reference('--ui-duration-overlay'))} * 1.5)
                ${String(reference('--ui-easing-move'))};
        }

        :host([open]) svg {
            rotate: none;
            transform: perspective(3rem) rotateX(180deg);
        }
    }
    `,
);

offer([{ component: 'accordion', moment: 'caret', effects: ['flip', 'none'] }]);
