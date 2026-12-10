/**
 * RFC 0013's `check`, for `ui-stepper`: the tick of a step that becomes done, drawn on or popped in
 * as the reader moves on, and never as the stepper renders a step already done — the checkbox's
 * rule, RFC 0004's. The table's taste is `draw` in every theme.
 *
 * **A step becomes done when the host moves `current` on**, which no event says, so the stand-in
 * hears the attribute change and plays the tick of each step it left behind, once the stepper has
 * drawn it. **The sheet decides, and the script only reads**, as `src/check.ts` reads a drawn
 * control's: the effect, its time and its curve are handed on the step's mark under the moment's
 * query, so under the collapse the time is nothing and nothing plays. The mark takes the accent at
 * once while its tick plays, as a checked box takes its fill.
 */
import { milliseconds, query } from '../../../src/motion.js';
import { reference } from '../../../src/reference.js';

import { offer, propose } from './frame.js';

const is = query('stepper');
const effect = String(reference('--ui-duration-effect'));

propose(
    ['ui-stepper'],
    `
    @container ${is('check', 'draw')} {
        li[data-state='done'] .mark {
            --ui-fx-check: draw;
            --ui-fx-check-time: ${effect};
            --ui-fx-check-curve: ${String(reference('--ui-easing-enter'))};
        }
    }

    @container ${is('check', 'pop')} {
        li[data-state='done'] .mark {
            --ui-fx-check: pop;
            --ui-fx-check-time: ${effect};
            --ui-fx-check-curve: ${String(reference('--ui-easing-emphasis'))};
        }
    }

    .mark[data-check] {
        transition: none;
    }
    `,
);

offer([{ component: 'stepper', moment: 'check', effects: ['draw', 'pop', 'none'] }]);

/** The tick drawn from the line's start, the inline start right to left, and the mark popped in. */
function frames(chosen: string, rtl: boolean): PropertyIndexedKeyframes | undefined {
    if (chosen === 'draw') {
        return { clipPath: [rtl ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)', 'inset(0 0 0 0)'] };
    }

    return chosen === 'pop' ? { scale: [0.2, 1] } : undefined;
}

/** Plays the tick of every step between `from` and `to`, the steps the stepper has just left done. */
function play(stepper: HTMLElement, from: number, to: number): void {
    const items = [...(stepper.shadowRoot?.querySelectorAll('li') ?? [])];

    for (const item of items.slice(Math.max(0, from - 1), Math.max(0, to - 1))) {
        const mark = item.querySelector<HTMLElement>('.mark');

        if (mark === null || item.dataset['state'] !== 'done') {
            continue;
        }

        const style = getComputedStyle(mark);
        const chosen = style.getPropertyValue('--ui-fx-check');
        const drawn = frames(chosen, getComputedStyle(item).direction === 'rtl');
        const time = milliseconds(style.getPropertyValue('--ui-fx-check-time'));

        if (drawn === undefined || !(time > 0.01)) {
            continue;
        }

        const target = chosen === 'draw' ? mark.querySelector('svg') : mark;

        mark.toggleAttribute('data-check', true);

        const played = target?.animate(drawn, {
            duration: time,
            easing: style.getPropertyValue('--ui-fx-check-curve'),
        });

        void played?.finished.then(
            () => {
                mark.removeAttribute('data-check');
            },
            () => undefined,
        );
    }
}

void customElements.whenDefined('ui-stepper').then(() => {
    for (const stepper of document.querySelectorAll<
        HTMLElement & { current: number; updateComplete: Promise<boolean> }
    >('ui-stepper')) {
        let current = stepper.current;

        new MutationObserver(() => {
            const before = current;

            current = stepper.current;
            void stepper.updateComplete.then(() => {
                play(stepper, before, current);
            });
        }).observe(stepper, { attributes: true, attributeFilter: ['current'] });
    }

    for (const button of document.querySelectorAll<HTMLElement>('[data-step]')) {
        button.addEventListener('click', () => {
            const stepper = document.querySelector<HTMLElement & { current: number }>('#checkout');

            if (stepper !== null) {
                stepper.current = Math.min(
                    Math.max(1, stepper.current + (button.dataset['step'] === 'on' ? 1 : -1)),
                    stepper.children.length + 1,
                );
            }
        });
    }
});
