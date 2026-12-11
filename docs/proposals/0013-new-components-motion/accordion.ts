/**
 * RFC 0013's moments for `ui-accordion`: how an item's caret turns as it opens and shuts, and how its
 * panel opens and shuts.
 *
 * **The caret**: the shipped item turns it over the state's step, which `none` takes away and `flip`
 * draws otherwise — the menu's caret, over its middle line, edge-on halfway, as a card is turned
 * over. The table's taste is `flip` in every theme.
 *
 * **The panel**, which the table leaves to the review: `expand` opens it from nothing to what it
 * holds and shuts it back, on the one height transition the three engines run in CSS, a grid row
 * between `0fr` and `1fr` round a slot that hides what overflows it, its padding with it; `fade`
 * brings it up from nothing and takes it down to nothing; `none` opens and shuts it at once, as the
 * shipped item does. **A panel shut is hidden `until-found`, which takes its size at once**, so the
 * item would have nothing left to shut over: the stand-in holds the attribute back while the exit
 * plays and writes it once the panel has shut, the part RFC 0013 gives the component.
 */
import { milliseconds, query } from '../../../src/motion.js';
import { reference } from '../../../src/reference.js';

import { offer, propose } from './frame.js';
import { moments, ringed, sheet } from './items.js';

const is = query('accordion');
const entering = `${String(reference('--ui-duration-enter'))} ${String(reference('--ui-easing-enter'))}`;
const leaving = `${String(reference('--ui-duration-exit'))} ${String(reference('--ui-easing-exit'))}`;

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

    /* expand: the panel a grid row round a slot that hides what overflows it, shut to nothing,
       its padding with it, and open to what it holds. */
    @container (${is('enter', 'expand')}) or (${is('exit', 'expand')}) {
        [role='region'] {
            display: grid;
            grid-template-rows: 1fr;
        }

        :host(:not([open])) [role='region'] {
            grid-template-rows: 0fr;
            padding-block: 0;
        }

        [role='region'] > slot {
            display: block;
            overflow: hidden;
            min-block-size: 0;
        }
    }

    @container ${is('enter', 'expand')} {
        :host([open]) [role='region'] {
            transition:
                grid-template-rows ${entering},
                padding-block ${entering};
        }
    }

    @container ${is('exit', 'expand')} {
        :host(:not([open])) [role='region'] {
            --ui-fx-exit: expand;
            --ui-fx-exit-time: ${String(reference('--ui-duration-exit'))};
            transition:
                grid-template-rows ${leaving},
                padding-block ${leaving};
        }
    }

    /* fade: up from nothing as it opens, down to nothing as it shuts. */
    @container (${is('enter', 'fade')}) or (${is('exit', 'fade')}) {
        :host(:not([open])) [role='region'] {
            opacity: 0;
        }
    }

    @container ${is('enter', 'fade')} {
        :host([open]) [role='region'] {
            transition: opacity ${entering};
        }
    }

    @container ${is('exit', 'fade')} {
        :host(:not([open])) [role='region'] {
            --ui-fx-exit: fade;
            --ui-fx-exit-time: ${String(reference('--ui-duration-exit'))};
            transition: opacity ${leaving};
        }
    }
    `,
);

// The moments of the page on each header, a button in the item's root; the open one is the accent,
// which a fill would cover.
propose(
    ['ui-accordion-item'],
    sheet({
        component: 'accordion',
        control: '#header',
        fills: ':host(:not([open])) #header',
        full: ':host([open]) #header',
    }),
);

offer([
    { component: 'accordion', moment: 'caret', effects: ['flip', 'none'] },
    { component: 'accordion', moment: 'enter', effects: ['expand', 'fade', 'none'] },
    { component: 'accordion', moment: 'exit', effects: ['expand', 'fade', 'none'] },
    ...moments('accordion'),
]);

/** The panels whose `hidden` the stand-in is writing back itself, which it must not hold again. */
const writing = new WeakSet<Element>();

/**
 * Holds one item's panel open while its exit plays: as the item writes `hidden` on shutting, takes
 * it off again where the sheet chose an exit with a time, and writes it back once the exit has
 * played, unless the item has opened again since.
 */
function hold(item: HTMLElement & { open: boolean }): void {
    const region = item.shadowRoot?.querySelector<HTMLElement>("[role='region']");

    if (region === null || region === undefined) {
        return;
    }

    new MutationObserver(() => {
        if (!region.hasAttribute('hidden') || writing.has(region)) {
            writing.delete(region);

            return;
        }

        const style = getComputedStyle(region);
        const time = milliseconds(style.getPropertyValue('--ui-fx-exit-time'));

        if (style.getPropertyValue('--ui-fx-exit') === '' || !(time > 0.01)) {
            return;
        }

        const value = region.getAttribute('hidden') ?? 'until-found';

        region.removeAttribute('hidden');

        let done = false;
        const shut = (): void => {
            if (done || item.open) {
                return;
            }

            done = true;
            writing.add(region);
            region.setAttribute('hidden', value);
        };

        region.addEventListener('transitionend', shut, { once: true });
        // Where nothing ends — the reader's setting, a transition the engine skipped — the time.
        setTimeout(shut, time + 100);
    }).observe(region, { attributes: true, attributeFilter: ['hidden'] });
}

void customElements.whenDefined('ui-accordion-item').then(async () => {
    for (const item of document.querySelectorAll<
        HTMLElement & { open: boolean; updateComplete: Promise<boolean> }
    >('ui-accordion-item')) {
        await item.updateComplete;
        hold(item);
        ringed(item.shadowRoot?.querySelectorAll('#header') ?? []);
    }
});
