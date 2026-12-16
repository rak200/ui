/**
 * RFC 0013's `select`, for `ui-tabs`: the mark under the tab chosen moves there from the tab it was
 * under, as the ring flies from the control seen last. The table's taste is `glide` in every theme.
 *
 * **A mark that travels under the labels takes their contrast with it**, so the glide draws the
 * labels through the mark: while it travels, a copy of the mark lies over the tabs, its labels in
 * the accent's label and each kept over its own tab, so a label is the accent's label where the mark
 * is and the tab's own colour where it is not, at every frame. The tab chosen keeps its ring on the
 * copy, so the focus is never covered.
 *
 * **The glide is a script's, as the ring's flight is**: a label clipped to a box that travels cannot
 * be anchored to its tab, since an anchor is found only inside the containing block of what it
 * places, and the clip makes the box that block — measured, every label of the copy piled where the
 * copy was. So the copy is moved by Web Animations from the box of the tab left to the box of the
 * tab chosen, and the row of labels inside it the other way, together, at the time and on the curve
 * the sheet hands it — both by their `left`, laid out in one frame, where a `translate` alone ran on
 * the compositor and left the row a frame from the copy in Chromium, measured; a time of nothing is the collapse's, under which it is over at once.
 *
 * `glide-bare` moves the shipped mark alone by a transition of its anchored edges, the labels
 * changing colour at once, which the page keeps only so the measurement that keeps it out can be
 * repeated.
 */
import { milliseconds, query } from '../../../src/motion.js';
import { reference } from '../../../src/reference.js';

import { offer, propose, proposeOnPage } from './frame.js';
import { moments, ringed, sheet } from './items.js';

const is = query('tabs');
const radius = String(reference('--ui-radius'));
const space = String(reference('--ui-space'));
const accent = String(reference('--ui-color-accent'));
const label = String(reference('--ui-color-accent-contrast'));

propose(
    ['ui-tabs'],
    `
    .lit {
        display: none;
    }

    @container ${is('select', 'glide-bare')} {
        .mark,
        .foot {
            transition-property: left, right;
            transition-duration: ${String(reference('--ui-duration-travel'))};
            transition-timing-function: ${String(reference('--ui-easing-move'))};
        }
    }

    /* What the script reads where the glide is chosen: the effect, its time and its curve. */
    @container ${is('select', 'glide')} {
        .strip {
            --ui-fx-select: glide;
            --ui-fx-select-time: ${String(reference('--ui-duration-travel'))};
            --ui-fx-select-curve: ${String(reference('--ui-easing-move'))};
        }
    }

    /* The copy the labels are drawn through, over the tabs, while the mark travels: the mark
       again, its round corners and its foot's flare, in the accent. */
    :host([data-gliding]) .lit {
        display: block;
        position: absolute;
        z-index: 1;
        inset-block: 0;
        border-radius: ${radius} ${radius} 0 0;
        background: ${accent};
        pointer-events: none;
    }

    :host([data-gliding]) .lit > .clip {
        position: absolute;
        inset: 0;
        overflow: hidden;
        border-radius: inherit;
    }

    :host([data-gliding]) .lit::before,
    :host([data-gliding]) .lit::after {
        content: '';
        position: absolute;
        bottom: 0;
        inline-size: ${radius};
        block-size: ${radius};
    }

    :host([data-gliding]) .lit::before {
        right: 100%;
        background: radial-gradient(circle at 0 0, transparent calc(${radius} - 0.5px), ${accent} ${radius});
    }

    :host([data-gliding]) .lit::after {
        left: 100%;
        background: radial-gradient(circle at 100% 0, transparent calc(${radius} - 0.5px), ${accent} ${radius});
    }

    /* Each label where its tab is, in the strip's own pixels, the row moved back as the copy moves. */
    .lit .row {
        position: absolute;
        inset-block: 0;
    }

    .lit .row > span {
        position: absolute;
        inset-block: 0;
        display: grid;
        place-items: center;
        box-sizing: border-box;
        padding: calc(${space} * 0.75) ${space};
        color: ${label};
        white-space: nowrap;
    }

    .lit .row > span[data-ring] {
        outline: 2px solid ${label};
        outline-offset: -4px;
        border-radius: ${radius} ${radius} 0 0;
    }

    /* While the copy draws the mark and the accent's label, the shipped mark and its foot stand
       aside, and the tab chosen keeps the colour every tab has off the mark: its own label would be
       the accent's where the mark has not come yet. */
    :host([data-gliding]) .mark,
    :host([data-gliding]) .foot {
        visibility: hidden;
    }

    :host([data-gliding]) ::slotted([slot='tab'][aria-selected='true']) {
        color: ${String(reference('--ui-color-text-muted'))};
    }
    `,
);

offer([{ component: 'tabs', moment: 'select', effects: ['glide', 'glide-bare', 'none'] }]);

// The moments of the page on each tab, the host's own element, from rules in the page's tree; the
// tab chosen keeps its mark, which a fill would cover.
proposeOnPage(
    sheet({
        component: 'tabs',
        control: "ui-tabs > [slot='tab']",
        fills: "ui-tabs > [slot='tab']:not([aria-selected='true'])",
        full: "ui-tabs > [slot='tab'][aria-selected='true']",
    }),
);
// The keys choose the tab they reach, so the focus is only ever on the tab chosen, which takes no
// fill.
offer(moments('tabs', ['focus-fill']));
ringed(document.querySelectorAll("ui-tabs > [slot='tab']"));

/** A box in the strip's own pixels: where it starts, and how wide it is. */
interface Span {
    readonly left: number;
    readonly width: number;
}

/** Where `element` is along the strip. */
function span(element: Element, strip: Element): Span {
    const box = element.getBoundingClientRect();

    return { left: box.left - strip.getBoundingClientRect().left, width: box.width };
}

/**
 * Glides one `<ui-tabs>` from the tab `left` to the tab `chosen`, where its sheet chose the glide:
 * the copy moves and grows from the one's box to the other's, and the row of labels in it moves
 * back as much, so each label stays over its tab.
 */
function glide(tabs: HTMLElement, left: HTMLElement, chosen: HTMLElement): void {
    const strip = tabs.shadowRoot?.querySelector('.strip');
    const copy = tabs.shadowRoot?.querySelector<HTMLElement>('.lit');
    const row = copy?.querySelector<HTMLElement>('.row');

    if (strip === null || strip === undefined || copy === null || copy === undefined || !row) {
        return;
    }

    const style = getComputedStyle(strip);

    if (style.getPropertyValue('--ui-fx-select') !== 'glide') {
        return;
    }

    const hosts = [...tabs.querySelectorAll<HTMLElement>(':scope > [slot="tab"]')];

    row.replaceChildren(
        ...hosts.map((tab) => {
            const place = span(tab, strip);
            const each = document.createElement('span');

            each.textContent = tab.textContent;
            each.style.left = `${String(place.left)}px`;
            each.style.width = `${String(place.width)}px`;
            each.toggleAttribute('data-ring', tab === chosen && tab.matches(':focus-visible'));

            return each;
        }),
    );

    const from = span(left, strip);
    const to = span(chosen, strip);
    const timing = {
        duration: milliseconds(style.getPropertyValue('--ui-fx-select-time')),
        easing: style.getPropertyValue('--ui-fx-select-curve'),
    };

    tabs.toggleAttribute('data-gliding', true);

    const moving = copy.animate(
        [
            { left: `${String(from.left)}px`, width: `${String(from.width)}px` },
            { left: `${String(to.left)}px`, width: `${String(to.width)}px` },
        ],
        timing,
    );

    row.animate([{ left: `${String(-from.left)}px` }, { left: `${String(-to.left)}px` }], timing);

    void moving.finished.then(
        () => {
            tabs.toggleAttribute('data-gliding', false);
        },
        () => undefined,
    );
}

/** Gives one `<ui-tabs>` the copy its glide draws through, and glides it as the tab chosen changes. */
function watch(tabs: HTMLElement): void {
    const mark = tabs.shadowRoot?.querySelector('.mark');

    if (mark === null || mark === undefined) {
        return;
    }

    const copy = document.createElement('div');
    const clip = document.createElement('div');
    const row = document.createElement('div');

    copy.className = 'lit';
    copy.setAttribute('aria-hidden', 'true');
    clip.className = 'clip';
    row.className = 'row';
    clip.append(row);
    copy.append(clip);
    mark.after(copy);

    let selected = tabs.querySelector<HTMLElement>(':scope > [slot="tab"][aria-selected="true"]');

    // Heard before the page draws the tab chosen, so the tab left is still where the mark was.
    new MutationObserver(() => {
        const now = tabs.querySelector<HTMLElement>(':scope > [slot="tab"][aria-selected="true"]');

        if (now !== null && selected !== null && now !== selected) {
            glide(tabs, selected, now);
        }

        selected = now;
    }).observe(tabs, { attributes: true, attributeFilter: ['aria-selected'], subtree: true });
}

void customElements.whenDefined('ui-tabs').then(async () => {
    for (const tabs of document.querySelectorAll<
        HTMLElement & { updateComplete: Promise<boolean> }
    >('ui-tabs')) {
        await tabs.updateComplete;
        watch(tabs);
    }
});
