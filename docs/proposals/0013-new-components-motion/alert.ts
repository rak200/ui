/**
 * RFC 0013's `enter` and `exit`, for `ui-alert`: the alert put on the page and taken off it as a
 * card is — faded, put together from its pieces or broken into them, brought out of a grain or
 * dissolved into one, or blown in and out on a wind. The table's tastes are the default theme's
 * fade, Matrix's materialize and erode, and Glass's dissolve, the card's own.
 *
 * **The passage is the card's, drawn on the alert's host, which is its surface**: the fade is an
 * animation of the host's own list, and the rest are `src/passage.ts`'s filters, which read the
 * effect, its time and its curve off the host where the sheet hands them, as a card's do. The alert
 * has no way out of its own, as the card's `leave()` is, so the page's button marks it leaving,
 * plays its exit, waits for what plays on it and then takes it away — the component's part, stood
 * in for. A choice made on one alert misses what is drawn on its host, as a card's does: RFC 0004's
 * S8. The alert answers neither the pointer nor a focus within: nothing asks the reader to point at
 * a message in the page's flow.
 */
import { query } from '../../../src/motion.js';
import { enter, exit, mend } from '../../../src/passage.js';
import { reference } from '../../../src/reference.js';

import { offer, propose } from './frame.js';

const is = query('alert');
const entering = String(reference('--ui-duration-enter'));
const leaving = String(reference('--ui-duration-exit'));
const into = String(reference('--ui-easing-enter'));
const away = String(reference('--ui-easing-exit'));

/** What a passage drawn in script is handed, for one moment and one effect. */
function handed(moment: 'enter' | 'exit', effect: string, time: string, curve: string): string {
    return `
        @container ${is(moment, effect)} {
            :host {
                --ui-fx-${moment}: ${effect};
                --ui-fx-${moment}-time: ${time};
                --ui-fx-${moment}-curve: ${curve};
            }
        }
    `;
}

propose(
    ['ui-alert'],
    `
    :host {
        --ui-fx-passage: none;
        --ui-fx-enter: none;
        --ui-fx-exit: none;
        --ui-fx-fit: pace;
        --ui-fx-end: 1;
        animation: var(--ui-fx-passage, none);
    }

    :host(:dir(rtl)) {
        --ui-fx-end: -1;
    }

    @container ${is('enter', 'fade')} {
        :host {
            --ui-fx-passage: ui-alert-in ${entering} ${into} backwards;
        }
    }

    :host([data-leaving]) {
        --ui-fx-passage: none;
    }

    @container ${is('exit', 'fade')} {
        :host([data-leaving]) {
            --ui-fx-passage: ui-alert-out ${leaving} ${away} forwards;
        }
    }

    ${handed('enter', 'materialize', entering, into)}
    ${handed('exit', 'erode', leaving, away)}
    ${handed('enter', 'dissolve', entering, 'linear')}
    ${handed('exit', 'dissolve', leaving, 'linear')}
    ${handed('enter', 'wind', entering, into)}
    ${handed('exit', 'wind', leaving, away)}

    @keyframes ui-alert-in {
        from {
            opacity: 0;
        }
    }

    @keyframes ui-alert-out {
        to {
            opacity: 0;
        }
    }
    `,
);

offer([
    {
        component: 'alert',
        moment: 'enter',
        effects: ['fade', 'materialize', 'dissolve', 'wind', 'none'],
    },
    { component: 'alert', moment: 'exit', effects: ['fade', 'erode', 'dissolve', 'wind', 'none'] },
]);

const messages = [
    ['warning', 'Two invoices are due this week', 'Acme and Globex have not paid yet.'],
    ['success', 'The statement was imported', 'Every line matched an invoice.'],
    ['danger', 'The bank refused the transfer', 'The account it was sent to is closed.'],
    ['info', 'A new tax table applies', 'From the first of the month, for every invoice.'],
] as const;

const list = document.querySelector('#alerts');

// The page's buttons: an alert put on the page, which plays its entrance once drawn, and the last
// one taken off it through its exit, as the component's own way out would take it.
document.querySelector('#raise')?.addEventListener('click', () => {
    const [variant, heading, text] = messages[(list?.children.length ?? 0) % messages.length] ?? [
        'info',
        'A note',
        'Nothing more.',
    ];
    const alert = document.createElement('ui-alert');
    const title = document.createElement('strong');

    alert.setAttribute('variant', variant);
    title.slot = 'heading';
    title.textContent = heading;
    alert.append(title, ` ${text}`);
    list?.append(alert);
    void alert.updateComplete.then(() => {
        enter(alert);
    });
});

document.querySelector('#dismiss')?.addEventListener('click', () => {
    const alert = list?.lastElementChild;

    if (!(alert instanceof HTMLElement)) {
        return;
    }

    alert.toggleAttribute('data-leaving', true);
    exit(alert);
    // The exit's animation starts with the style it reads.
    void getComputedStyle(alert).getPropertyValue('animation-name');
    void Promise.allSettled(alert.getAnimations().map((animation) => animation.finished)).then(
        () => {
            alert.remove();
            mend(alert);
        },
    );
});
