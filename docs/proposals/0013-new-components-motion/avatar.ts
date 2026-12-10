/**
 * RFC 0013's `enter`, for `ui-avatar`: the picture or the initials as the avatar joins the page —
 * faded in, popped in from a third of its size, brought into focus from a blur, or there at once, as
 * the shipped component is. The table's taste is the fade, Matrix's the pop and Glass's the
 * refocus, the entrances an icon offers.
 *
 * Drawn on the picture and the initials, inside the shadow root, where a choice made on one avatar
 * reaches them, rather than on the host, which a choice on the host cannot reach — RFC 0004's S8.
 * Each plays as the avatar is drawn, as an icon's entrance does; the initials are text on the
 * accent, which the pop and the refocus carry whole, and which the fade takes up through the
 * accent's own contrast at every step.
 */
import { query } from '../../../src/motion.js';
import { reference } from '../../../src/reference.js';

import { offer, propose } from './frame.js';

const is = query('avatar');
const enter = String(reference('--ui-duration-enter'));
const entering = String(reference('--ui-easing-enter'));

propose(
    ['ui-avatar'],
    `
    @container ${is('enter', 'fade')} {
        img,
        .initials {
            animation: ui-avatar-fade ${enter} ${entering} backwards;
        }
    }

    @container ${is('enter', 'pop')} {
        img,
        .initials {
            animation: ui-avatar-pop ${enter} ${String(reference('--ui-easing-emphasis'))} backwards;
        }
    }

    @container ${is('enter', 'refocus')} {
        img,
        .initials {
            animation: ui-avatar-refocus ${enter} ${entering} backwards;
        }
    }

    @keyframes ui-avatar-fade {
        from {
            opacity: 0;
        }
    }

    @keyframes ui-avatar-pop {
        from {
            scale: 0.33;
            opacity: 0;
        }
    }

    @keyframes ui-avatar-refocus {
        from {
            filter: blur(6px);
            opacity: 0;
        }
    }
    `,
);

offer([{ component: 'avatar', moment: 'enter', effects: ['fade', 'pop', 'refocus', 'none'] }]);

const people = ['Ana Souza', 'Bruno Lima', 'Carla Dias', 'Davi Rocha', 'Elisa Prado'];

// The page's own button, which adds an avatar to the row, so its entrance can be seen.
document.querySelector('#add')?.addEventListener('click', () => {
    const row = document.querySelector('#people');

    if (row === null) {
        return;
    }

    const avatar = document.createElement('ui-avatar');

    avatar.setAttribute('name', people[row.children.length % people.length] ?? 'Ana Souza');
    row.append(avatar);
});
