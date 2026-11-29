import { afterEach, describe, expect, it } from 'vitest';
import { cdp, userEvent } from 'vitest/browser';
// The playwright provider is what puts `send` on `CDPSession` — see `button.test.ts`, which needs
// the same line for the same reason.
import type {} from '@vitest/browser-playwright';
import { expectAccessible } from './a11y.js';
import { escaped } from './escaped.js';
import { mountStory } from './stories.js';
import meta, { Accordion, Exclusive, Levelled } from '../stories/accordion.stories.js';
import { UiAccordion, UiAccordionItem } from '../src/accordion.js';
import { reference } from '../src/reference.js';
import type { DerivedToken, Token } from '../src/tokens.js';

afterEach(async () => {
    await cdp().send('Emulation.setEmulatedMedia', { features: [] });
    document.body.replaceChildren();
});

/** Three items, the second holding a field of its own. */
const three = `
    <ui-accordion>
        <ui-accordion-item><span slot="heading">First</span><p>One</p></ui-accordion-item>
        <ui-accordion-item
            ><span slot="heading">Second</span><p>Two <input aria-label="A field" /></p
        ></ui-accordion-item>
        <ui-accordion-item><span slot="heading">Third</span><p>Three</p></ui-accordion-item>
    </ui-accordion>
`;

/** Mounts `markup` and waits for every accordion and item in it to render. */
async function mount(markup: string): Promise<HTMLElement> {
    const container = document.createElement('div');
    container.innerHTML = markup;
    document.body.append(container);

    for (const element of container.querySelectorAll<UiAccordion | UiAccordionItem>(
        'ui-accordion, ui-accordion-item',
    )) {
        await element.updateComplete;
    }

    return container;
}

/** The first accordion `container` holds. */
function accordion(container: ParentNode): UiAccordion {
    const found = container.querySelector('ui-accordion');

    if (!(found instanceof UiAccordion)) {
        throw new Error('no accordion in the fixture');
    }

    return found;
}

/** The item at `at` among those `container` holds, counted through the whole tree. */
function item(container: ParentNode, at: number): UiAccordionItem {
    const found = container.querySelectorAll('ui-accordion-item')[at];

    if (!(found instanceof UiAccordionItem)) {
        throw new Error(`no item ${String(at)} in the fixture`);
    }

    return found;
}

/** What `selector` finds in the shadow root of `element`. */
function within(element: UiAccordionItem, selector: string): HTMLElement {
    const found = element.shadowRoot?.querySelector<HTMLElement>(selector);

    if (found === null || found === undefined) {
        throw new Error(`no ${selector} in the item`);
    }

    return found;
}

/** The header an item draws. */
function header(element: UiAccordionItem): HTMLElement {
    return within(element, 'button');
}

/** The panel an item draws. */
function panel(element: UiAccordionItem): HTMLElement {
    return within(element, '#panel');
}

/**
 * What `property` computes to with `value` written on a probe in the page, so a token's value is
 * compared as the page draws it rather than as a string.
 */
function computed(property: string, value: string, extra = ''): string {
    const probe = document.createElement('i');
    probe.setAttribute('style', `display: block; ${extra}; ${property}: ${value}`);
    document.body.append(probe);
    const result = getComputedStyle(probe).getPropertyValue(property);
    probe.remove();

    return result;
}

/** A token as a colour, the way a component's `reference()` writes it. */
function colour(token: Token | DerivedToken): string {
    return computed('background-color', String(reference(token)));
}

/** Half the space, as a component writes it. */
function half(property: string): string {
    return computed(property, `calc(${String(reference('--ui-space'))} / 2)`);
}

/** Asks the page to answer as a reader's setting would, through the protocol the suite drives. */
async function emulate(name: string, value: string): Promise<void> {
    await cdp().send('Emulation.setEmulatedMedia', { features: [{ name, value }] });
}

/** Presses `key` on `target` as the keys would, and says whether the page was kept from it. */
function press(target: Element, key: string): boolean {
    return !target.dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true, composed: true, cancelable: true }),
    );
}

/** The element the focus is on, through every shadow root it lies in. */
function focused(): Element | null {
    let active = document.activeElement;

    while (active?.shadowRoot?.activeElement) {
        active = active.shadowRoot.activeElement;
    }

    return active;
}

describe('<ui-accordion-item>', () => {
    it('renders its header as a button alone in a heading, and its panel as a region the header names', async () => {
        const container = await mount(three);
        const first = item(container, 0);
        const button = header(first);

        expect(within(first, '[role="heading"]').getAttribute('aria-level')).toBe('3');
        expect(button.parentElement?.getAttribute('role')).toBe('heading');
        expect([
            button.getAttribute('type'),
            button.getAttribute('aria-expanded'),
            button.getAttribute('aria-controls'),
        ]).toEqual(['button', 'false', 'panel']);
        expect([
            panel(first).getAttribute('role'),
            panel(first).getAttribute('aria-labelledby'),
            panel(first).getAttribute('hidden'),
        ]).toEqual(['region', 'header', 'until-found']);
        expect(within(first, 'slot[name="heading"]').parentElement).toBe(button);
    });

    it('opens and closes as its header is pressed, by the pointer and by the keys', async () => {
        const container = await mount(three);
        const first = item(container, 0);

        await userEvent.click(header(first));
        await first.updateComplete;

        expect([first.open, header(first).getAttribute('aria-expanded')]).toEqual([true, 'true']);
        expect(panel(first).hasAttribute('hidden')).toBe(false);
        expect(first.hasAttribute('open'), 'reflected').toBe(true);

        header(first).focus();
        await userEvent.keyboard('{Enter}');
        await first.updateComplete;

        expect(first.open).toBe(false);

        await userEvent.keyboard(' ');
        await first.updateComplete;

        expect(first.open).toBe(true);
    });

    it("is opened by the page's find, which beforematch hands it", async () => {
        const container = await mount(three);
        const first = item(container, 0);

        panel(first).dispatchEvent(new Event('beforematch'));
        await first.updateComplete;

        expect(first.open).toBe(true);
    });

    it.each([
        ['2', '2'],
        ['1', '1'],
        ['0', '3'],
        ['2.5', '3'],
        ['many', '3'],
    ])('takes a heading level of %s as %s', async (written, read) => {
        const container = await mount(
            `<ui-accordion><ui-accordion-item level="${written}"><span slot="heading">One</span></ui-accordion-item></ui-accordion>`,
        );

        expect(within(item(container, 0), '[role="heading"]').getAttribute('aria-level')).toBe(
            read,
        );
    });

    it('announces ui-toggle as it opens and closes, and nothing as it is first drawn', async () => {
        const heard: string[] = [];
        const container = document.createElement('div');

        container.addEventListener('ui-toggle', (event) => {
            heard.push(String((event.target as UiAccordionItem).open));
        });
        document.body.append(container);
        container.innerHTML =
            '<ui-accordion-item open><span slot="heading">One</span></ui-accordion-item>';

        const only = item(container, 0);

        await only.updateComplete;

        expect(heard, 'none as it is drawn').toEqual([]);

        await userEvent.click(header(only));
        await only.updateComplete;
        only.open = true;
        await only.updateComplete;

        expect(heard).toEqual(['false', 'true']);
    });

    it("draws its header as a menu's item, from the tokens", async () => {
        const container = await mount(three);
        const button = getComputedStyle(header(item(container, 0)));

        expect(button.columnGap).toBe(computed('column-gap', String(reference('--ui-space'))));
        expect([button.paddingTop, button.paddingLeft]).toEqual([
            half('padding-top'),
            computed('padding-left', String(reference('--ui-space'))),
        ]);
        expect(button.borderTopLeftRadius).toBe(
            computed('border-top-left-radius', String(reference('--ui-radius'))),
        );
        expect(button.minBlockSize).toBe('24px');
        expect([button.transitionProperty, button.transitionDuration]).toEqual([
            'background-color',
            computed('transition-duration', String(reference('--ui-duration-state'))),
        ]);
        expect(button.transitionTimingFunction).toBe(
            computed('transition-timing-function', String(reference('--ui-easing-state'))),
        );
        expect(getComputedStyle(panel(item(container, 0))).paddingTop).toBe(half('padding-top'));
        expect(getComputedStyle(panel(item(container, 0))).paddingLeft).toBe(
            computed('padding-left', String(reference('--ui-space'))),
        );
    });

    it('lights its header under the pointer, and in the accent while open', async () => {
        const container = await mount(three);
        const [closed, open] = [item(container, 0), item(container, 1)];

        for (const element of [closed, open]) {
            element.style.setProperty('--ui-duration-state', '0s');
        }

        open.open = true;
        await open.updateComplete;

        expect(getComputedStyle(header(open)).backgroundColor).toBe(colour('--ui-color-accent'));
        expect(getComputedStyle(header(open)).color).toBe(colour('--ui-color-accent-contrast'));

        await userEvent.hover(header(closed));

        expect(getComputedStyle(header(closed)).backgroundColor).toBe(colour('--ui-color-hover'));

        await userEvent.hover(header(open));

        expect(getComputedStyle(header(open)).backgroundColor).toBe(
            colour('--ui-color-accent-hover'),
        );
    });

    it('rings its header inside while closed, and outside on the accent while open', async () => {
        const container = await mount(three);
        const first = item(container, 0);

        await userEvent.tab();

        const ring = getComputedStyle(header(first));

        expect(focused()).toBe(header(first));
        expect([ring.outlineStyle, ring.outlineWidth, ring.outlineOffset]).toEqual([
            'solid',
            '2px',
            '-2px',
        ]);
        expect(ring.outlineColor).toBe(colour('--ui-color-focus'));

        first.open = true;
        await first.updateComplete;

        expect(getComputedStyle(header(first)).outlineOffset).toBe('2px');
    });

    it("draws the menu's caret, an icon's size and stroke on the label's line, turned over while open", async () => {
        const container = await mount(
            `<div style="font-size: 16px; line-height: 24px">${three}</div>`,
        );
        const first = item(container, 0);
        const caret = getComputedStyle(within(first, 'svg'));
        const size = computed('inline-size', String(reference('--ui-icon-size')));

        expect(caret.inlineSize).toBe(size);
        expect(caret.strokeWidth).toBe(
            computed('stroke-width', String(reference('--ui-icon-stroke'))),
        );
        expect(caret.marginTop, 'half of what the line spares over it').toBe(
            `${String((24 - Number.parseFloat(size)) / 2)}px`,
        );
        expect([caret.transitionProperty, caret.transitionDuration]).toEqual([
            'rotate',
            computed('transition-duration', String(reference('--ui-duration-state'))),
        ]);
        expect(caret.transitionTimingFunction).toBe(
            computed('transition-timing-function', String(reference('--ui-easing-state'))),
        );
        expect(caret.rotate).toBe('none');

        // The turn is the question, not its time: read where it lands.
        first.style.setProperty('--ui-duration-state', '0s');
        first.open = true;
        await first.updateComplete;

        expect(getComputedStyle(within(first, 'svg')).rotate).toBe('180deg');
    });

    it('draws an open header in the highlight under forced colours', async () => {
        await emulate('forced-colors', 'active');
        const container = await mount(three);
        const first = item(container, 0);

        first.open = true;
        await first.updateComplete;

        const button = getComputedStyle(header(first));

        expect(button.backgroundColor).toBe(
            computed('background-color', 'Highlight', 'forced-color-adjust: none'),
        );
        expect(button.color).toBe(computed('color', 'HighlightText', 'forced-color-adjust: none'));
    });
});

describe('<ui-accordion>', () => {
    it("is bounded on every side as a menu's panel is, from the tokens", async () => {
        const container = await mount(three);
        const host = getComputedStyle(accordion(container));

        expect(host.paddingTop).toBe(half('padding-top'));
        expect([host.borderTopStyle, host.borderTopWidth]).toEqual(['solid', '1px']);
        expect(host.borderTopColor).toBe(colour('--ui-color-border'));
        expect(host.borderTopLeftRadius).toBe(
            computed('border-top-left-radius', String(reference('--ui-radius'))),
        );
        expect(host.backgroundColor).toBe(colour('--ui-color-surface-raised'));
        expect(host.color).toBe(colour('--ui-color-text'));
        expect(host.fontFamily).toBe(computed('font-family', String(reference('--ui-font'))));
    });

    it("draws a menu's separator between two items, and none above the first", async () => {
        const container = await mount(three);
        const [first, second] = [
            getComputedStyle(item(container, 0)),
            getComputedStyle(item(container, 1)),
        ];

        expect(first.borderTopStyle).toBe('none');
        expect([second.marginTop, second.paddingTop]).toEqual([
            half('margin-top'),
            half('padding-top'),
        ]);
        expect([second.borderTopStyle, second.borderTopWidth]).toEqual(['solid', '1px']);
        expect(second.borderTopColor).toBe(colour('--ui-color-border'));
    });

    it("keeps its edge in the mode's text colour under forced colours", async () => {
        await emulate('forced-colors', 'active');
        const container = await mount(three);

        expect(getComputedStyle(accordion(container)).borderTopColor).toBe(
            computed('border-top-color', 'CanvasText', 'border-top-style: solid'),
        );
    });

    it('keeps several open at once', async () => {
        const container = await mount(three);

        await userEvent.click(header(item(container, 0)));
        await userEvent.click(header(item(container, 2)));

        expect([0, 1, 2].map((at) => item(container, at).open)).toEqual([true, false, true]);
    });

    it('keeps one open at most where exclusive, closing the one that was as another opens', async () => {
        const container = await mount(three);
        const element = accordion(container);

        element.exclusive = true;
        await element.updateComplete;

        expect(element.hasAttribute('exclusive'), 'reflected').toBe(true);

        await userEvent.click(header(item(container, 0)));
        await userEvent.click(header(item(container, 1)));
        await item(container, 0).updateComplete;

        expect([0, 1, 2].map((at) => item(container, at).open)).toEqual([false, true, false]);

        await userEvent.click(header(item(container, 1)));
        await item(container, 1).updateComplete;

        expect(
            [0, 1, 2].map((at) => item(container, at).open),
            'and none, as it closes',
        ).toEqual([false, false, false]);
    });

    it('leaves an accordion inside one of its panels to its own', async () => {
        const container = await mount(`
            <ui-accordion exclusive>
                <ui-accordion-item open>
                    <span slot="heading">Outer</span>
                    <ui-accordion exclusive>
                        <ui-accordion-item open><span slot="heading">x</span><p>x</p></ui-accordion-item>
                        <ui-accordion-item><span slot="heading">y</span><p>y</p></ui-accordion-item>
                    </ui-accordion>
                </ui-accordion-item>
                <ui-accordion-item><span slot="heading">Beside</span><p>b</p></ui-accordion-item>
            </ui-accordion>
        `);
        const [outer, x, y] = [item(container, 0), item(container, 1), item(container, 2)];

        expect(
            await escaped(async () => {
                await userEvent.click(header(y));
                await x.updateComplete;
            }),
        ).toEqual([]);
        expect([outer.open, x.open, y.open]).toEqual([true, false, true]);
    });

    it('moves between the headers with the arrows, round at either end, and to the ends with Home and End', async () => {
        const container = await mount(three);
        const [first, second, third] = [0, 1, 2].map((at) => header(item(container, at)));

        header(item(container, 0)).focus();

        for (const [key, landed] of [
            ['ArrowDown', second],
            ['ArrowDown', third],
            ['ArrowDown', first],
            ['ArrowUp', third],
            ['Home', first],
            ['End', third],
        ] as const) {
            const target = focused();

            if (target === null) {
                throw new Error('nothing has the focus');
            }

            expect(press(target, key), `${key} is kept from the page`).toBe(true);
            expect(focused(), key).toBe(landed);
        }
    });

    it('leaves a field in a panel, and every key not its own, to the page', async () => {
        const container = await mount(three);
        const second = item(container, 1);

        second.open = true;
        await second.updateComplete;

        const field = container.querySelector('input');

        if (field === null) {
            throw new Error('no field in the fixture');
        }

        field.focus();

        expect(
            await escaped(() => {
                expect(press(field, 'ArrowDown'), 'not kept from the field').toBe(false);
                expect(press(field, 'Home')).toBe(false);
                expect(press(header(second), 'a'), 'a key that is not its own').toBe(false);
            }),
        ).toEqual([]);
        expect(focused()).toBe(field);
    });

    it('takes only its items among what it holds, the keys and the exclusive passing anything else by', async () => {
        const container = await mount(`
            <ui-accordion exclusive>
                <ui-accordion-item open><span slot="heading">First</span><p>One</p></ui-accordion-item>
                <p>A note between them.</p>
                <ui-accordion-item><span slot="heading">Second</span><p>Two</p></ui-accordion-item>
            </ui-accordion>
        `);
        const [first, second] = [item(container, 0), item(container, 1)];

        expect(
            await escaped(async () => {
                header(first).focus();
                press(header(first), 'ArrowDown');
                await userEvent.click(header(second));
                await first.updateComplete;
            }),
        ).toEqual([]);
        expect(focused()).toBe(header(second));
        expect([first.open, second.open]).toEqual([false, true]);
    });

    it('passes by an item not drawn yet, rather than throwing', async () => {
        const container = await mount(three);
        const late = document.createElement('ui-accordion-item');

        accordion(container).append(late);

        expect(
            await escaped(() => {
                press(header(item(container, 0)), 'End');
            }),
        ).toEqual([]);

        await late.updateComplete;
        press(header(item(container, 0)), 'End');

        expect(focused()).toBe(header(late));
    });

    it.each([
        ['closed', three],
        ['open', three.replace('<ui-accordion-item>', '<ui-accordion-item open>')],
        ['exclusive', three.replace('<ui-accordion>', '<ui-accordion exclusive>')],
    ])('meets the bar %s', async (_, markup) => {
        await expectAccessible(markup);
    });
});

describe('accordion stories', () => {
    it.each([
        ['Accordion', Accordion],
        ['Exclusive', Exclusive],
        ['Levelled', Levelled],
    ] as const)('meets the bar in %s', async (name, story) => {
        await expectAccessible(await mountStory(story, meta, name));
    });
});
