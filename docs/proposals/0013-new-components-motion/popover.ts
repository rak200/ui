/**
 * RFC 0013's `enter` and `exit`, for `ui-popover`: its panel opening and closing as the menu's does,
 * and its trigger answering the pointer, the focus and a press as a secondary button does, under the
 * popover's own taste name, as the menu's trigger answers them. The table's tastes are Matrix's
 * glitch both ways and Glass's refocus and defocus, and the default theme's fold as it closes; it
 * names no entrance, since the menu's, the cascade, staggers items, and a popover holds content.
 *
 * **The panel takes the menu's panel sheet, built for the popover's own parts**, as the select's list
 * takes it, and the trigger the button's: both adopted after the popover's own sheet. The trigger is
 * given what `src/menu.ts` gives its own — the secondary button's class, the band its edge is lit
 * on, and the scripts the button's effects need — standing in for the popover rendering it.
 * **An exit plays in Chromium alone**, as the menu's does: the panel is held on the page by a
 * transition of its display and its overlay, which Firefox and WebKit do not honour for a popover.
 */
import { buttonEffects, panelEffects, pressed, type Panel } from '../../../src/effects.js';
import { follow } from '../../../src/pointer.js';
import { arrive } from '../../../src/ring.js';

import { offer, propose } from './frame.js';

/**
 * Where the popover's panel is, for the menu's panel sheet: the popover, the content the host slots
 * into it as items, which only the cascade reads, and a caret it has not got.
 */
const parts: Panel = {
    panel: "[popover='auto']",
    open: "[popover='auto']:popover-open",
    closed: "[popover='auto']:not(:popover-open)",
    above: "[popover='auto'][data-side='block-start']",
    items: "[popover='auto']:popover-open slot::slotted(:not([slot]))",
    item: (place) =>
        `[popover='auto']:popover-open slot::slotted(:nth-child(${String(place)} of :not([slot])))`,
    rest: "[popover='auto']:popover-open slot::slotted(:nth-child(n + 7 of :not([slot])))",
    caret: 'svg',
    turned: ':host([open]) svg',
};

propose(
    ['ui-popover'],
    `${String(buttonEffects('popover'))}\n${String(panelEffects('popover', parts))}`,
);

offer([
    { component: 'popover', moment: 'enter', effects: ['glitch', 'refocus', 'cascade', 'none'] },
    { component: 'popover', moment: 'exit', effects: ['fold', 'glitch', 'defocus', 'none'] },
]);

void customElements.whenDefined('ui-popover').then(async () => {
    for (const popover of document.querySelectorAll<
        HTMLElement & { updateComplete: Promise<boolean> }
    >('ui-popover')) {
        await popover.updateComplete;

        const trigger = popover.shadowRoot?.querySelector<HTMLElement>("[part='trigger']");

        if (trigger === null || trigger === undefined) {
            continue;
        }

        // What src/menu.ts gives its trigger, so the button's effects draw on this one.
        const band = document.createElement('span');

        band.className = 'edge';
        band.setAttribute('aria-hidden', 'true');
        trigger.append(band);
        trigger.classList.add('secondary');
        trigger.addEventListener('focus', arrive);
        follow(trigger);
        trigger.addEventListener('pointerdown', pressed);
        trigger.addEventListener('keydown', pressed);
    }
});
