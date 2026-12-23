import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cdp, userEvent } from 'vitest/browser';
// The playwright provider is what puts `send` on `CDPSession` — see `button.test.ts`, which needs
// the same line for the same reason.
import type {} from '@vitest/browser-playwright';
import { expectAccessible } from './a11y.js';
import { escaped } from './escaped.js';
import { lightUnder, near, pointAway, pointTo } from './pointing.js';
import { mountStory } from './stories.js';
import meta, { Dialog, Disclosure, RightToLeft } from '../stories/popover.stories.js';
import { UiPopover } from '../src/popover.js';
import '../src/button.js';
import '../src/card.js';
import '../src/input.js';
import '../src/menu.js';

/** A disclosure, with a link and a button in it, and a button on either side of it. */
const disclosure = `
    <button type="button" id="before">Before</button>
    <ui-popover>
        <span slot="trigger">What is a credit note?</span>
        <p>An invoice that cancels another. <a href="#law" id="law">The law</a> keeps it.</p>
        <button type="button" id="inside">Got it</button>
    </ui-popover>
    <button type="button" id="after">After</button>
`;

/**
 * A dialog whose first control sits behind three things that take no focus of their own: a
 * disabled button, a link with no address, and a box that only a script focuses.
 */
const dialog = `
    <ui-popover kind="dialog">
        <span slot="trigger">Share</span>
        <button type="button" disabled>Disabled</button>
        <a id="nowhere">No address</a>
        <div tabindex="-1" id="box"><input id="email" type="email" aria-label="Email" style="min-block-size: 24px" /></div>
        <button type="button" id="send" style="min-block-size: 24px">Send</button>
    </ui-popover>
    <button type="button" id="after">After</button>
`;

/** A control drawn with a slot that falls back to a button of its own, given nothing. */
class FallingBack extends HTMLElement {
    /** Draws the slot and the button it falls back to. */
    constructor() {
        super();
        this.attachShadow({ mode: 'open' }).innerHTML =
            '<slot><button type="button" id="fallback">Fallback</button></slot>';
    }
}

customElements.define('test-falling-back', FallingBack);

/** Moves the pointer out of the way, because nothing in the page can — see checkbox.test.ts. */
async function parkPointer(): Promise<void> {
    await cdp().send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1, buttons: 0 });
}

/** Holds the pointer down, or lets go, for the one state a hover cannot reach. */
async function press(element: Element, down: boolean): Promise<void> {
    const box = element.getBoundingClientRect();

    await cdp().send('Input.dispatchMouseEvent', {
        type: down ? 'mousePressed' : 'mouseReleased',
        x: box.left + box.width / 2,
        y: box.top + box.height / 2,
        button: 'left',
        buttons: down ? 1 : 0,
        clickCount: 1,
    });
}

beforeEach(parkPointer);

afterEach(async () => {
    await press(document.body, false);
    await parkPointer();
    document.body.replaceChildren();
    document.documentElement.removeAttribute('dir');
});

/** Mounts `markup` and waits for every popover in it to render. */
async function mount(markup: string): Promise<HTMLElement> {
    const container = document.createElement('div');
    container.innerHTML = markup;
    document.body.append(container);

    for (const element of container.querySelectorAll('ui-popover')) {
        await element.updateComplete;
    }

    return container;
}

/** The first popover `container` holds. */
function popover(container: ParentNode): UiPopover {
    const found = container.querySelector('ui-popover');

    if (!(found instanceof UiPopover)) {
        throw new Error('no popover in the fixture');
    }

    return found;
}

/** What `selector` finds in the shadow root of `element`. */
function within(element: Element, selector: string): HTMLElement {
    const found = element.shadowRoot?.querySelector<HTMLElement>(selector);

    if (found === null || found === undefined) {
        throw new Error(`no ${selector} in the shadow root`);
    }

    return found;
}

/** The trigger a popover draws. */
function trigger(element: Element): HTMLElement {
    return within(element, 'button');
}

/** The panel a popover draws. */
function panel(element: Element): HTMLElement {
    return within(element, '[popover]');
}

/** The one element `selector` finds under `container`. */
function only(container: ParentNode, selector: string): HTMLElement {
    const found = container.querySelector<HTMLElement>(selector);

    if (found === null) {
        throw new Error(`no ${selector} in the fixture`);
    }

    return found;
}

/** Waits for the task the platform's `toggle` comes in, and for what it updates. */
async function settle(element: UiPopover): Promise<void> {
    await new Promise((resolve) => {
        setTimeout(resolve, 0);
    });
    await element.updateComplete;
}

/** Opens a popover as the page would, and waits for it. */
async function open(element: UiPopover): Promise<void> {
    element.open = true;
    await element.updateComplete;
    await settle(element);
}

/** What has the focus, down through every shadow root on the way. */
function focused(): Element | null {
    let active = document.activeElement;

    while (active?.shadowRoot?.activeElement) {
        active = active.shadowRoot.activeElement;
    }

    return active;
}

describe('<ui-popover>', () => {
    it('draws a trigger that controls its panel, both in one root, with the host its label and its content', async () => {
        const container = await mount(disclosure);
        const element = popover(container);
        const button = trigger(element);
        const shown = panel(element);

        expect([
            button.getAttribute('aria-controls'),
            button.getAttribute('aria-expanded'),
            button.getAttribute('popovertarget'),
            button.hasAttribute('aria-haspopup'),
        ]).toEqual([shown.id, 'false', shown.id, false]);
        expect([
            shown.getAttribute('popover'),
            shown.hasAttribute('role'),
            shown.hasAttribute('aria-label'),
            shown.hasAttribute('aria-labelledby'),
            shown.hasAttribute('tabindex'),
        ]).toEqual(['auto', false, false, false, false]);
        expect(element.getAttribute('kind'), 'a disclosure unless written otherwise').toBe(
            'disclosure',
        );
        expect(within(element, 'slot[name="trigger"]').closest('button')).toBe(button);
        expect(
            [...(shown.querySelector('slot')?.assignedElements() ?? [])].map(
                (each) => each.localName,
            ),
        ).toEqual(['p', 'button']);
        expect([within(element, 'button').part.value, shown.part.value]).toEqual([
            'trigger',
            'panel',
        ]);
    });

    it('opens on a press and leaves the focus on its trigger, as a disclosure', async () => {
        const container = await mount(disclosure);
        const element = popover(container);

        await userEvent.click(trigger(element));
        await settle(element);

        expect([element.open, element.hasAttribute('open')]).toEqual([true, true]);
        expect(panel(element).matches(':popover-open')).toBe(true);
        expect(trigger(element).getAttribute('aria-expanded')).toBe('true');
        expect(focused(), 'the trigger keeps the focus').toBe(trigger(element));

        await userEvent.click(trigger(element));
        await settle(element);

        expect([element.open, trigger(element).getAttribute('aria-expanded')]).toEqual([
            false,
            'false',
        ]);
    });

    it('takes Tab from its trigger into what it holds, and on past it', async () => {
        const container = await mount(disclosure);
        const element = popover(container);
        const reached: (Element | null)[] = [];

        await userEvent.click(trigger(element));
        await settle(element);

        for (const step of [1, 2, 3]) {
            await userEvent.tab();
            reached[step - 1] = focused();
        }

        expect(reached).toEqual([
            only(container, '#law'),
            only(container, '#inside'),
            only(container, '#after'),
        ]);
    });

    it('opens and closes as the page sets open', async () => {
        const container = await mount(disclosure);
        const element = popover(container);

        await open(element);

        expect(panel(element).matches(':popover-open')).toBe(true);

        element.open = false;
        await element.updateComplete;
        await settle(element);

        expect(panel(element).matches(':popover-open')).toBe(false);
    });

    it('gives the focus back to its trigger as Escape closes it from inside', async () => {
        const container = await mount(disclosure);
        const element = popover(container);

        await userEvent.click(trigger(element));
        await settle(element);
        await userEvent.tab();
        await userEvent.keyboard('{Escape}');
        await settle(element);

        expect(element.open).toBe(false);
        expect(focused()).toBe(trigger(element));
    });

    it('gives the focus back as the page closes it from inside, and leaves it on the trigger when it was there', async () => {
        const container = await mount(disclosure);
        const element = popover(container);

        await open(element);
        only(container, '#inside').focus();
        element.open = false;
        await element.updateComplete;
        await settle(element);

        expect(focused(), 'from inside').toBe(trigger(element));

        await userEvent.click(trigger(element));
        await settle(element);
        await userEvent.keyboard('{Escape}');
        await settle(element);

        expect([element.open, focused()], 'from the trigger').toEqual([false, trigger(element)]);
    });

    it('leaves the focus where a click outside put it', async () => {
        const container = await mount(disclosure);
        const element = popover(container);

        await userEvent.click(trigger(element));
        await settle(element);
        await userEvent.tab();
        await userEvent.click(only(container, '#after'));
        await settle(element);

        expect(element.open).toBe(false);
        expect(focused()).toBe(only(container, '#after'));
    });

    it('stays open as Escape closes a menu in its panel, and keeps nothing of it for later', async () => {
        const container = await mount(`
            <ui-popover>
                <span slot="trigger">Filters</span>
                <ui-menu><span slot="trigger">Sort</span><button type="button">Newest</button></ui-menu>
            </ui-popover>
            <button type="button" id="after">After</button>
        `);
        const element = popover(container);
        const inner = only(container, 'ui-menu');

        await userEvent.click(trigger(element));
        await settle(element);
        await userEvent.click(within(inner, 'button'));
        await settle(element);
        await userEvent.keyboard('{Escape}');
        await settle(element);

        expect(element.open, 'the menu closed, and not the popover').toBe(true);

        await userEvent.click(only(container, '#after'));
        await settle(element);

        expect([element.open, focused()]).toEqual([false, only(container, '#after')]);
    });

    describe('as a dialog that is not modal', () => {
        it('says so on its trigger, and is named by the trigger, or by its label', async () => {
            const container = await mount(dialog);
            const element = popover(container);

            expect(trigger(element).getAttribute('aria-haspopup')).toBe('dialog');
            expect([
                panel(element).getAttribute('role'),
                panel(element).getAttribute('aria-labelledby'),
                panel(element).hasAttribute('aria-label'),
                panel(element).getAttribute('tabindex'),
            ]).toEqual(['dialog', trigger(element).id, false, '-1']);
            expect(
                element.shadowRoot?.getElementById(
                    String(panel(element).getAttribute('aria-labelledby')),
                ),
                'the reference resolves to the trigger',
            ).toBe(trigger(element));

            element.label = 'Share the report';
            await element.updateComplete;

            expect([
                panel(element).getAttribute('aria-label'),
                panel(element).hasAttribute('aria-labelledby'),
                element.getAttribute('label'),
            ]).toEqual(['Share the report', false, 'Share the report']);

            element.kind = 'disclosure';
            await element.updateComplete;

            expect([
                trigger(element).hasAttribute('aria-haspopup'),
                panel(element).hasAttribute('role'),
                panel(element).hasAttribute('aria-label'),
                panel(element).hasAttribute('tabindex'),
                element.getAttribute('kind'),
            ]).toEqual([false, false, false, false, 'disclosure']);
        });

        it('takes the focus to the first control it holds, past those that take none', async () => {
            const container = await mount(dialog);
            const element = popover(container);

            await userEvent.click(trigger(element));
            await settle(element);

            expect(focused()).toBe(only(container, '#email'));
        });

        it.each([
            ['drawn in a shadow root', '<ui-button>Send</ui-button>', 'ui-button'],
            [
                'slotted into another component',
                '<ui-card><button type="button" id="carded">Open</button></ui-card>',
                '#carded',
            ],
            [
                'a slot falls back to',
                '<test-falling-back></test-falling-back>',
                'test-falling-back',
            ],
        ])('finds the first control where it is %s', async (_, held, where) => {
            const container = await mount(
                `<ui-popover kind="dialog"><span slot="trigger">Share</span>${held}</ui-popover>`,
            );
            const element = popover(container);

            await open(element);

            const holder = only(container, where);
            const expected = holder.shadowRoot?.querySelector('button') ?? holder;

            expect(focused()).toBe(expected);
        });

        it('takes the focus itself where it holds no control, and rings it', async () => {
            const container = await mount(
                '<ui-popover kind="dialog"><span slot="trigger">Help</span><p>Nothing to press.</p></ui-popover>',
            );
            const element = popover(container);

            element.style.setProperty('--ui-color-focus', 'rgb(31, 32, 33)');
            trigger(element).focus();
            await userEvent.keyboard('{Enter}');
            await settle(element);

            const ring = getComputedStyle(panel(element));

            expect(focused()).toBe(panel(element));
            expect([ring.outlineStyle, ring.outlineWidth, ring.outlineOffset]).toEqual([
                'solid',
                '2px',
                '2px',
            ]);
            expect(ring.outlineColor).toBe('rgb(31, 32, 33)');
        });

        it('gives the focus back to its trigger as Escape closes it', async () => {
            const container = await mount(dialog);
            const element = popover(container);

            await userEvent.click(trigger(element));
            await settle(element);
            await userEvent.keyboard('{Escape}');
            await settle(element);

            expect([element.open, focused()]).toEqual([false, trigger(element)]);
        });

        it('opens as a disclosure takes no focus, throwing nothing', async () => {
            const container = await mount(disclosure);
            const element = popover(container);

            expect(
                await escaped(async () => {
                    await open(element);
                }),
            ).toEqual([]);
            expect(focused()).not.toBe(panel(element));
        });
    });

    describe('where the panel lands', () => {
        it('hangs from the trigger, half a space below it, from its leading edge', async () => {
            const container = await mount(disclosure);
            const element = popover(container);

            await open(element);

            const anchor = trigger(element).getBoundingClientRect();
            const box = panel(element).getBoundingClientRect();

            expect(box.top - anchor.bottom).toBeCloseTo(4, 0);
            expect(box.left).toBeCloseTo(anchor.left, 0);
        });

        it('flips above when there is no room below', async () => {
            const container = await mount(
                `<div style="position: fixed; inset-block-end: 0; inset-inline-start: 0">${disclosure}</div>`,
            );
            const element = popover(container);

            await open(element);

            const anchor = trigger(element).getBoundingClientRect();
            const box = panel(element).getBoundingClientRect();

            expect(anchor.top - box.bottom).toBeCloseTo(4, 0);
        });

        it('turns back inside the screen near its inline end', async () => {
            const container = await mount(
                `<div style="position: fixed; inset-block-start: 0; inset-inline-end: 0">${disclosure}</div>`,
            );
            const element = popover(container);

            await open(element);

            const anchor = trigger(element).getBoundingClientRect();
            const box = panel(element).getBoundingClientRect();

            expect(box.right).toBeCloseTo(anchor.right, 0);
            expect(box.left).toBeGreaterThanOrEqual(0);
        });

        it('hangs from the trigger right edge right to left', async () => {
            const container = await mount(
                `<div dir="rtl" style="padding-inline-start: 40px">${disclosure}</div>`,
            );
            const element = popover(container);

            await open(element);

            const anchor = trigger(element).getBoundingClientRect();
            const box = panel(element).getBoundingClientRect();

            expect(box.top - anchor.bottom).toBeCloseTo(4, 0);
            expect(box.right).toBeCloseTo(anchor.right, 0);
        });
    });

    describe('what it is drawn in', () => {
        it('draws the trigger as the secondary button it is', async () => {
            // Measured against the real thing, as the menu's trigger is: the duplication is real,
            // so the check is that the two agree rather than that one exists.
            const container = await mount(
                `${disclosure}<ui-button variant="secondary">Actions</ui-button>`,
            );
            const mine = getComputedStyle(trigger(popover(container)));
            const button = only(container, 'ui-button');
            const theirs = getComputedStyle(within(button, 'button'));

            for (const property of [
                'paddingTop',
                'paddingRight',
                'borderRadius',
                'borderTopWidth',
                'borderTopStyle',
                'borderTopColor',
                'backgroundColor',
                'color',
                'fontFamily',
            ] as const) {
                expect(mine[property], property).toBe(theirs[property]);
            }

            expect(trigger(popover(container)).getBoundingClientRect().height).toBeCloseTo(
                within(button, 'button').getBoundingClientRect().height,
                1,
            );
        });

        it('takes every value it draws in from the tokens the host gives it', async () => {
            const container = await mount(disclosure);
            const element = popover(container);
            const tokens = {
                '--ui-space': '10px',
                '--ui-radius': '11px',
                '--ui-color-surface-control': 'rgb(1, 2, 3)',
                '--ui-color-text': 'rgb(4, 5, 6)',
                '--ui-font': 'Courier',
                '--ui-duration-state': '0.4s',
                '--ui-easing-state': 'linear',
                '--ui-color-accent': 'rgb(7, 8, 9)',
                '--ui-elevation-control': 'rgb(10, 11, 12) 1px 1px 0px 0px',
                '--ui-color-border-button': 'rgb(19, 20, 21)',
                '--ui-elevation-button': 'rgb(22, 23, 24) 3px 3px 0px 0px',
                '--ui-color-focus': 'rgb(31, 32, 33)',
                '--ui-color-border-overlay': 'rgb(34, 35, 36)',
                '--ui-color-surface-raised': 'rgb(37, 38, 39)',
                '--ui-backdrop-raised': 'blur(3px)',
                '--ui-elevation-raised': 'rgb(40, 41, 42) 4px 4px 0px 0px',
            };

            for (const [name, value] of Object.entries(tokens)) {
                element.style.setProperty(name, value);
            }

            const button = getComputedStyle(trigger(element));
            const lift = getComputedStyle(trigger(element), '::before');
            const edge = getComputedStyle(trigger(element), '::after');

            expect([button.columnGap, button.padding, button.borderRadius]).toEqual([
                '5px',
                '10px 20px',
                '11px',
            ]);
            expect([button.backgroundColor, button.color, button.fontFamily]).toEqual([
                'rgb(1, 2, 3)',
                'rgb(4, 5, 6)',
                'Courier',
            ]);
            expect([
                button.transitionProperty,
                button.transitionDuration,
                button.transitionTimingFunction,
            ]).toEqual(['background-color', '0.4s', 'linear']);
            expect([lift.color, lift.boxShadow]).toEqual([
                'rgb(7, 8, 9)',
                'rgb(10, 11, 12) 1px 1px 0px 0px',
            ]);
            expect([edge.borderTopColor, edge.boxShadow]).toEqual([
                'rgb(19, 20, 21)',
                'rgb(22, 23, 24) 3px 3px 0px 0px',
            ]);
            expect([
                edge.transitionProperty,
                edge.transitionDuration,
                edge.transitionTimingFunction,
            ]).toEqual(['border-color', '0.4s', 'linear']);

            trigger(element).focus({ focusVisible: true });

            expect(getComputedStyle(trigger(element)).outlineColor).toBe('rgb(31, 32, 33)');

            await open(element);

            const shown = getComputedStyle(panel(element));

            expect([shown.padding, shown.marginTop, shown.borderRadius]).toEqual([
                '10px',
                '5px',
                '11px',
            ]);
            expect([shown.borderTopColor, shown.backgroundColor, shown.color]).toEqual([
                'rgb(34, 35, 36)',
                'rgb(37, 38, 39)',
                'rgb(4, 5, 6)',
            ]);
            expect([shown.backdropFilter, shown.boxShadow, shown.fontFamily]).toEqual([
                'blur(3px)',
                'rgb(40, 41, 42) 4px 4px 0px 0px',
                'Courier',
            ]);
            expect(shown.maxInlineSize).toBe(`${String(Math.min(440, window.innerWidth - 40))}px`);
        });

        it('lights the trigger under the pointer, and presses it', async () => {
            const container = await mount(disclosure);
            const element = popover(container);
            const tokens = {
                '--ui-duration-state': '0s',
                '--ui-color-hover': 'rgb(13, 14, 15)',
                '--ui-elevation-control-hover': 'rgb(16, 17, 18) 2px 2px 0px 0px',
                '--ui-color-border-button-hover': 'rgb(25, 26, 27)',
                '--ui-color-pressed': 'rgb(28, 29, 30)',
            };

            for (const [name, value] of Object.entries(tokens)) {
                element.style.setProperty(name, value);
            }

            await userEvent.hover(trigger(element));

            expect([
                getComputedStyle(trigger(element)).backgroundColor,
                getComputedStyle(trigger(element), '::before').boxShadow,
                getComputedStyle(trigger(element), '::after').borderTopColor,
            ]).toEqual(['rgb(13, 14, 15)', 'rgb(16, 17, 18) 2px 2px 0px 0px', 'rgb(25, 26, 27)']);

            await press(trigger(element), true);

            expect(getComputedStyle(trigger(element)).backgroundColor).toBe('rgb(28, 29, 30)');
        });
    });

    describe('the lights that follow the pointer, under the panel and in it', () => {
        afterEach(pointAway);

        it('puts out what the open panel covers, and lights it again once it has closed', async () => {
            const element = popover(await mount(disclosure));

            await open(element);

            const light = lightUnder(panel(element).getBoundingClientRect());

            await pointTo(light, 5, 5);

            expect(near(light), 'under the panel').toBe(0);

            element.open = false;

            // With no move of the pointer.
            await expect.poll(() => near(light), { message: 'closed' }).toBe(1);
        });

        it('lights a button the panel holds', async () => {
            const container = await mount(
                '<ui-popover><span slot="trigger">Share</span><ui-button>Send</ui-button></ui-popover>',
            );

            container.style.setProperty('--ui-motion-hover-border', 'edge');
            await open(popover(container));

            const control = within(only(container, 'ui-button'), 'button');

            await pointTo(control, 20, 10);

            expect(near(control)).toBe(1);
        });
    });

    describe('the description a tooltip hands over', () => {
        it('renders the sentence beside its trigger, outside the panel, where the trigger reaches it', async () => {
            const container = await mount(disclosure);
            const element = popover(container);

            expect(
                element.dispatchEvent(
                    new CustomEvent('ui-describe', {
                        detail: 'What the word means.',
                        cancelable: true,
                    }),
                ),
                'taken',
            ).toBe(false);
            await element.updateComplete;

            const described = trigger(element).getAttribute('aria-describedby');
            const carrier = element.shadowRoot?.getElementById(String(described));

            expect(carrier?.textContent).toBe('What the word means.');
            expect(panel(element).contains(carrier ?? null)).toBe(false);
        });
    });

    it.each([
        ['closed', disclosure, false],
        ['open', disclosure, true],
        ['open, as a dialog named by its trigger', dialog, true],
        [
            'open, as a dialog named by its label',
            dialog.replace('kind="dialog"', 'kind="dialog" label="Share the report"'),
            true,
        ],
        ['open, right to left', `<div dir="rtl">${disclosure}</div>`, true],
    ])('meets the bar %s', async (_, markup, shown) => {
        const container = await mount(markup);

        if (shown) {
            await open(popover(container));
        }

        await expectAccessible(container);
    });
});

describe('popover stories', () => {
    it.each([
        ['Disclosure', Disclosure],
        ['Dialog', Dialog],
        ['RightToLeft', RightToLeft],
    ] as const)('meets the bar in %s', async (name, story) => {
        await expectAccessible(await mountStory(story, meta, name));
    });
});
