import { afterEach, describe, expect, it } from 'vitest';
import { cdp, page, userEvent } from 'vitest/browser';
// The playwright provider is what puts `send` on `CDPSession` — see `button.test.ts`, which needs
// the same line for the same reason.
import type {} from '@vitest/browser-playwright';
import { expectAccessible } from './a11y.js';
import { escaped } from './escaped.js';
import { mountStory } from './stories.js';
import meta, { RightToLeft, Selected, Tabs } from '../stories/tabs.stories.js';
import { UiTabs } from '../src/tabs.js';
import { reference } from '../src/reference.js';
import type { DerivedToken, Token } from '../src/tokens.js';

afterEach(async () => {
    await cdp().send('Emulation.setEmulatedMedia', { features: [] });
    document.body.replaceChildren();
});

/** Three tabs over three panels. */
const three = `
    <ui-tabs label="Account">
        <button type="button" slot="tab">Profile</button>
        <button type="button" slot="tab">Billing</button>
        <button type="button" slot="tab">Team</button>
        <div slot="panel"><p>Your name.</p></div>
        <div slot="panel"><p>Your card <span id="deep">and invoices</span>.</p></div>
        <div slot="panel"><p>Your seats.</p></div>
    </ui-tabs>
`;

/** Mounts `markup` and waits for every set of tabs in it to render. */
async function mount(markup: string): Promise<HTMLElement> {
    const container = document.createElement('div');
    container.innerHTML = markup;
    document.body.append(container);

    for (const element of container.querySelectorAll('ui-tabs')) {
        await element.updateComplete;
    }

    return container;
}

/** The first set of tabs `container` holds. */
function tabs(container: ParentNode): UiTabs {
    const found = container.querySelector('ui-tabs');

    if (!(found instanceof UiTabs)) {
        throw new Error('no tabs in the fixture');
    }

    return found;
}

/** The host's tab at `at`. */
function tab(container: ParentNode, at: number): HTMLElement {
    const found = container.querySelectorAll<HTMLElement>('[slot="tab"]')[at];

    if (found === undefined) {
        throw new Error(`no tab ${String(at)} in the fixture`);
    }

    return found;
}

/** The host's panel at `at`. */
function panel(container: ParentNode, at: number): HTMLElement {
    const found = container.querySelectorAll<HTMLElement>('[slot="panel"]')[at];

    if (found === undefined) {
        throw new Error(`no panel ${String(at)} in the fixture`);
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

/** The room a set of tabs keeps in its frame for the panel at `at`. */
function room(element: Element, at: number): HTMLElement {
    const found = element.shadowRoot?.querySelectorAll<HTMLElement>('.room')[at];

    if (found === undefined) {
        throw new Error(`no room ${String(at)} in the shadow root`);
    }

    return found;
}

/** Every room a set of tabs keeps. */
function rooms(element: Element): HTMLElement[] {
    return [...(element.shadowRoot?.querySelectorAll<HTMLElement>('.room') ?? [])];
}

/** What the room at `at` holds, as its slot was handed it. */
function held(element: Element, at: number): Element[] {
    return [...(room(element, at).querySelector('slot')?.assignedElements() ?? [])];
}

/** Waits until a set of tabs has drawn again, for the children its host has now. */
async function settle(element: UiTabs): Promise<void> {
    await new Promise((resolve) => {
        requestAnimationFrame(resolve);
    });
    await element.updateComplete;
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

/** A length written with the space, as a component writes it. */
function spaced(property: string, times: string): string {
    return computed(property, `calc(${String(reference('--ui-space'))} * ${times})`);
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

/**
 * Counts the `change` a set of tabs announces from here on, heard on its parent, so a change that
 * did not bubble would not be counted.
 */
function changes(element: UiTabs): { count: number } {
    const heard = { count: 0 };

    element.parentElement?.addEventListener('change', (event) => {
        heard.count += Number(event.target === element);
    });

    return heard;
}

/**
 * What the page paints at each point inside `element`, read off a screenshot of it: the colour drawn
 * there, whichever element of the stack draws it.
 */
async function painted(element: Element): Promise<(x: number, y: number) => string> {
    const image = new Image();
    image.src = `data:image/png;base64,${await page.screenshot({ element, save: false })}`;
    await image.decode();

    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [image.width, image.height];
    const context = canvas.getContext('2d');

    if (context === null) {
        throw new Error('no canvas to read the screenshot on');
    }

    context.drawImage(image, 0, 0);
    const box = element.getBoundingClientRect();
    const scale = image.width / box.width;

    return (x, y) =>
        context
            .getImageData(
                Math.floor((x - box.left) * scale),
                Math.floor((y - box.top) * scale),
                1,
                1,
            )
            .data.join(', ');
}

/** Whether two boxes lie within a pixel of each other on every side. */
function over(a: DOMRect, b: DOMRect): boolean {
    return [a.left - b.left, a.right - b.right, a.top - b.top, a.bottom - b.bottom].every(
        (gap) => Math.abs(gap) < 1,
    );
}

describe('<ui-tabs>', () => {
    it("writes the roles, the ids, the references and one stop onto the host's tabs and panels", async () => {
        const container = await mount(three);
        const element = tabs(container);
        const ids = new Set<string>();

        expect(within(tabs(container), '[role="tablist"]').getAttribute('aria-label')).toBe(
            'Account',
        );

        for (const at of [0, 1, 2]) {
            const [button, region] = [tab(container, at), panel(container, at)];

            ids.add(button.id).add(region.id);

            expect([
                button.getAttribute('role'),
                button.getAttribute('aria-selected'),
                button.tabIndex,
                button.getAttribute('aria-controls'),
            ]).toEqual(['tab', String(at === 0), at === 0 ? 0 : -1, region.id]);
            expect([
                region.getAttribute('role'),
                region.getAttribute('aria-labelledby'),
                region.tabIndex,
                region.hasAttribute('hidden'),
            ]).toEqual(['tabpanel', button.id, 0, false]);
            expect(held(element, at), 'the room its panel is slotted into').toEqual([region]);
            expect(room(element, at).getAttribute('hidden'), 'and hidden there').toBe(
                at === 0 ? null : 'until-found',
            );
        }

        expect(ids.size, 'every id its own').toBe(6);
        expect(rooms(element)).toHaveLength(3);
    });

    it('keeps the ids the host gave, and writes ids of its own apart from another set', async () => {
        const container = await mount(
            `${three}${three}<ui-tabs label="Other"><button type="button" slot="tab" id="mine">Mine</button><div slot="panel" id="my-panel">Mine</div></ui-tabs>`,
        );
        const [first, second, given] = container.querySelectorAll('ui-tabs');

        if (first === undefined || second === undefined || given === undefined) {
            throw new Error('the three sets are not there');
        }

        const mine = given.querySelector('[slot="tab"]');

        expect([mine?.id, mine?.getAttribute('aria-controls')]).toEqual(['mine', 'my-panel']);
        expect(tab(first, 0).id).not.toBe('');
        expect(tab(first, 0).id, 'two sets that write their own').not.toBe(tab(second, 0).id);
        expect(panel(first, 0).id).not.toBe(panel(second, 0).id);
    });

    it('names its tab list only where it has a label, and reflects the label', async () => {
        const container = await mount(
            '<ui-tabs><button type="button" slot="tab">One</button><div slot="panel">One</div></ui-tabs>',
        );
        const element = tabs(container);

        expect(within(element, '[role="tablist"]').hasAttribute('aria-label')).toBe(false);

        element.label = 'Settings';
        await element.updateComplete;

        expect(within(element, '[role="tablist"]').getAttribute('aria-label')).toBe('Settings');
        expect(element.getAttribute('label')).toBe('Settings');
    });

    it('selects a tab on a press and announces change, and selects nothing on a press beside them', async () => {
        const container = await mount(three);
        const element = tabs(container);
        const heard = changes(element);

        await userEvent.click(tab(container, 1));
        await element.updateComplete;

        expect([element.selected, tab(container, 1).getAttribute('aria-selected')]).toEqual([
            1,
            'true',
        ]);
        expect(room(element, 1).hasAttribute('hidden')).toBe(false);
        expect(room(element, 0).getAttribute('hidden')).toBe('until-found');
        expect(heard.count).toBe(1);

        await userEvent.click(tab(container, 1));
        within(element, '[role="tablist"]').dispatchEvent(
            new MouseEvent('click', { bubbles: true, composed: true }),
        );
        await element.updateComplete;

        expect([element.selected, heard.count], 'the same tab, and the list itself').toEqual([
            1, 1,
        ]);
    });

    it('says nothing as the page selects a tab, and reflects the selection', async () => {
        const container = await mount(three);
        const element = tabs(container);
        const heard = changes(element);

        element.selected = 2;
        await element.updateComplete;

        expect([
            tab(container, 2).getAttribute('aria-selected'),
            tab(container, 2).tabIndex,
        ]).toEqual(['true', 0]);
        expect(element.getAttribute('selected')).toBe('2');
        expect(heard.count).toBe(0);
    });

    it.each([
        ['under the first', '-1', 0],
        ['past the last', '9', 2],
        ['between two', '1.7', 1],
        ['no number at all', 'many', 0],
    ])(
        'holds a selection %s to the nearest tab, so the list keeps a stop',
        async (_, written, at) => {
            const container = await mount(
                three.replace('label="Account"', `selected="${written}"`),
            );

            expect([0, 1, 2].map((place) => tab(container, place).tabIndex)).toEqual(
                [0, 1, 2].map((place) => (place === at ? 0 : -1)),
            );
        },
    );

    it('moves along the tabs with the arrows, selecting as it goes, round at either end, and to the ends with Home and End', async () => {
        const container = await mount(three);
        const element = tabs(container);

        tab(container, 0).focus();

        for (const [key, landed] of [
            ['ArrowRight', 1],
            ['ArrowRight', 2],
            ['ArrowRight', 0],
            ['ArrowLeft', 2],
            ['Home', 0],
            ['End', 2],
        ] as const) {
            expect(press(tab(container, element.selected), key), `${key} kept from the page`).toBe(
                true,
            );
            await element.updateComplete;

            expect([element.selected, document.activeElement], key).toEqual([
                landed,
                tab(container, landed),
            ]);
        }
    });

    it('turns the arrows where the text runs right to left', async () => {
        const container = await mount(`<div dir="rtl">${three}</div>`);
        const element = tabs(container);

        press(tab(container, 0), 'ArrowLeft');
        await element.updateComplete;

        expect(element.selected, 'left goes on, right to left').toBe(1);

        press(tab(container, 1), 'ArrowRight');
        press(tab(container, 0), 'ArrowRight');
        await element.updateComplete;

        expect(element.selected, 'and right goes back, round to the last').toBe(2);
    });

    it('leaves every key not its own, and a key from no tab, to the page', async () => {
        const container = await mount(three);
        const element = tabs(container);

        expect(
            await escaped(() => {
                expect(press(tab(container, 0), 'a'), 'a key that is not its own').toBe(false);
                expect(
                    press(within(element, '[role="tablist"]'), 'ArrowRight'),
                    'a key the list hears from no tab',
                ).toBe(false);
            }),
        ).toEqual([]);
        expect(element.selected).toBe(0);
    });

    it("selects the tab whose room the page's find lands in, and nothing for a find in a panel", async () => {
        const container = await mount(three);
        const element = tabs(container);
        const heard = changes(element);

        // An element of the host's own, hidden until found inside a panel, hands its find on through
        // the room's slot, and selects nothing.
        container
            .querySelector('#deep')
            ?.dispatchEvent(new Event('beforematch', { bubbles: true }));
        await element.updateComplete;

        expect(element.selected, 'a find in a panel').toBe(0);

        room(element, 1).dispatchEvent(new Event('beforematch', { bubbles: true }));
        await element.updateComplete;

        expect([element.selected, heard.count]).toEqual([1, 1]);
        expect(room(element, 1).hasAttribute('hidden')).toBe(false);
        expect(room(element, 0).getAttribute('hidden')).toBe('until-found');
    });

    it('reaches the selected tab and then its panel with Tab, and leaves the hidden panels out', async () => {
        const container = await mount(
            `<button type="button" id="before">Before</button>${three}<button type="button" id="after">After</button>`,
        );
        const reached: (Element | null)[] = [];

        container.querySelector<HTMLElement>('#before')?.focus();

        for (const step of [1, 2, 3]) {
            await userEvent.tab();
            reached[step - 1] = document.activeElement;
        }

        expect(reached).toEqual([
            tab(container, 0),
            panel(container, 0),
            container.querySelector('#after'),
        ]);
    });

    it("keeps a hidden panel's own box, and a host's [hidden] reset, out of the frame", async () => {
        const boxed = 'style="padding: 16px; margin: 8px 0; border: 1px solid; min-height: 40px"';
        const container = await mount(
            `<style>[hidden] { display: none !important; }</style>${three.replaceAll(
                'slot="panel"',
                `slot="panel" ${boxed}`,
            )}`,
        );
        const element = tabs(container);

        expect(room(element, 0).getBoundingClientRect().height, 'the panel shown').toBeGreaterThan(
            40,
        );

        for (const at of [1, 2]) {
            const hidden = getComputedStyle(room(element, at));

            expect(room(element, at).getBoundingClientRect().height, `room ${String(at)}`).toBe(0);
            expect([hidden.display, hidden.contentVisibility], `room ${String(at)}`).toEqual([
                'block',
                'hidden',
            ]);
        }
    });

    it('points a tab with no panel of its own at none, and draws a panel with no tab nowhere', async () => {
        const container = await mount(
            three.replace('<div slot="panel"><p>Your seats.</p></div>', ''),
        );
        const element = tabs(container);

        expect(tab(container, 2).hasAttribute('aria-controls')).toBe(false);
        expect(held(element, 2)).toEqual([]);
        expect(tab(container, 1).getAttribute('aria-controls')).toBe(panel(container, 1).id);

        const spare = document.createElement('div');

        spare.slot = 'panel';
        spare.textContent = 'Seats.';
        element.append(spare, Object.assign(document.createElement('div'), { slot: 'panel' }));
        await settle(element);

        expect(held(element, 2), 'the third panel, now there').toEqual([spare]);
        expect(tab(container, 2).getAttribute('aria-controls')).toBe(spare.id);
        expect(rooms(element), 'and no room for a fourth, with no tab').toHaveLength(3);

        // Both spares taken away, the third tab points at none again.
        element.querySelectorAll(':scope > [slot="panel"]')[2]?.remove();
        element.querySelectorAll(':scope > [slot="panel"]')[2]?.remove();
        await settle(element);

        expect(tab(container, 2).hasAttribute('aria-controls'), 'its panel taken away').toBe(false);
    });

    it('reads its children again as the host adds one, moves one to another slot, or takes one away', async () => {
        const container = await mount(three);
        const element = tabs(container);
        const added = Object.assign(document.createElement('button'), {
            type: 'button',
            slot: 'tab',
            textContent: 'Usage',
        });
        const page = Object.assign(document.createElement('div'), { textContent: 'Usage.' });

        element.append(added, page);
        await settle(element);

        expect([added.getAttribute('role'), added.tabIndex], 'a tab added').toEqual(['tab', -1]);
        expect(held(element, 3), 'and a child in no slot yet').toEqual([]);

        page.slot = 'panel';
        await settle(element);

        expect(added.getAttribute('aria-controls'), 'moved into the panels').toBe(page.id);
        expect(held(element, 3)).toEqual([page]);

        added.remove();
        await settle(element);

        expect(rooms(element), 'a tab taken away').toHaveLength(3);
    });

    it('leaves the set round it alone when the keys or the find move a set in one of its panels', async () => {
        const inner =
            '<ui-tabs label="Inner"><button type="button" slot="tab">A</button><button type="button" slot="tab">B</button><div slot="panel">A</div><div slot="panel">B</div></ui-tabs>';
        const container = await mount(three.replace('<p>Your name.</p>', inner));
        const [outer, nested] = container.querySelectorAll('ui-tabs');

        if (outer === undefined || nested === undefined) {
            throw new Error('the two sets are not there');
        }

        press(tab(nested, 0), 'ArrowRight');
        await nested.updateComplete;

        expect([outer.selected, nested.selected], 'the keys').toEqual([0, 1]);

        room(nested, 0).dispatchEvent(new Event('beforematch', { bubbles: true }));
        await nested.updateComplete;

        expect([outer.selected, nested.selected], 'the find').toEqual([0, 0]);
    });

    it('lays its mark under the selected tab in the accent, and moves it with the selection', async () => {
        const container = await mount(three);
        const element = tabs(container);
        const mark = within(element, '.mark');

        expect(over(mark.getBoundingClientRect(), tab(container, 0).getBoundingClientRect())).toBe(
            true,
        );
        expect(getComputedStyle(mark).backgroundColor).toBe(colour('--ui-color-accent'));
        expect(getComputedStyle(mark).borderTopLeftRadius).toBe(
            computed('border-top-left-radius', String(reference('--ui-radius'))),
        );

        element.selected = 2;
        await element.updateComplete;

        expect(over(mark.getBoundingClientRect(), tab(container, 2).getBoundingClientRect())).toBe(
            true,
        );
    });

    it('flares the foot of its mark into the frame, a quarter circle of the accent at each side', async () => {
        const container = await mount(three);
        const element = tabs(container);
        const foot = within(element, '.foot');
        const radius = computed('inline-size', String(reference('--ui-radius')));

        expect(
            over(foot.getBoundingClientRect(), within(element, '.mark').getBoundingClientRect()),
        ).toBe(true);

        for (const side of ['::before', '::after']) {
            const flare = getComputedStyle(foot, side);

            expect([flare.inlineSize, flare.blockSize], side).toEqual([radius, radius]);
            expect(flare.backgroundImage, side).toContain('radial-gradient');
            expect(flare.backgroundImage, side).toContain(colour('--ui-color-accent'));
        }
    });

    it('keeps the foot whole over the tab beside the selected one, lit under the pointer', async () => {
        const container = await mount(three.replace('label="Account"', 'selected="1"'));
        const element = tabs(container);
        // A radius large enough that a point in the corner and one inside the curve are each
        // pixels clear of the curve, wherever the screenshot's scale puts them, and a space that
        // keeps both in the tab's padding, clear of its label.
        const radius = 16;
        element.style.setProperty('--ui-radius', `${String(radius)}px`);
        element.style.setProperty('--ui-space', '24px');

        for (const at of [0, 1, 2]) {
            tab(container, at).style.setProperty('--ui-duration-state', '0s');
        }

        for (const [beside, away] of [
            [0, -1],
            [2, 1],
        ] as const) {
            await userEvent.hover(tab(container, beside));

            const chosen = tab(container, 1).getBoundingClientRect();
            const edge = away < 0 ? chosen.left : chosen.right;
            const read = await painted(element);
            const mark = read(chosen.left + chosen.width / 2, chosen.bottom - 2);
            const fill = read(edge + away * (radius + 4), chosen.bottom - 2);

            expect(fill, `the tab beside, ${String(beside)}`).not.toBe(mark);
            expect(read(edge + away * 2, chosen.bottom - 2), `its corner, ${String(beside)}`).toBe(
                mark,
            );
            expect(
                read(edge + away * (radius - 2), chosen.bottom - radius + 2),
                `inside the curve, ${String(beside)}`,
            ).toBe(fill);
        }
    });

    it("lays each set's mark under its own selected tab", async () => {
        const container = await mount(
            `${three}${three.replace('label="Account"', 'selected="1"')}`,
        );
        const [first, second] = container.querySelectorAll('ui-tabs');

        if (first === undefined || second === undefined) {
            throw new Error('the two sets are not there');
        }

        expect(
            over(
                within(first, '.mark').getBoundingClientRect(),
                tab(first, 0).getBoundingClientRect(),
            ),
        ).toBe(true);
        expect(
            over(
                within(second, '.mark').getBoundingClientRect(),
                tab(second, 1).getBoundingClientRect(),
            ),
        ).toBe(true);
    });

    it('draws its tabs, the selected one and the frame from the tokens', async () => {
        const container = await mount(three);
        const element = tabs(container);
        const [chosen, other] = [
            getComputedStyle(tab(container, 0)),
            getComputedStyle(tab(container, 1)),
        ];
        const frame = getComputedStyle(within(element, '.frame'));

        expect([other.paddingTop, other.paddingLeft]).toEqual([
            spaced('padding-top', '0.75'),
            spaced('padding-left', '1'),
        ]);
        expect([other.borderTopLeftRadius, other.borderBottomLeftRadius]).toEqual([
            computed('border-top-left-radius', String(reference('--ui-radius'))),
            '0px',
        ]);
        expect(other.color).toBe(colour('--ui-color-text-muted'));
        expect([other.transitionProperty, other.transitionDuration]).toEqual([
            'background-color',
            computed('transition-duration', String(reference('--ui-duration-state'))),
        ]);
        expect(other.transitionTimingFunction).toBe(
            computed('transition-timing-function', String(reference('--ui-easing-state'))),
        );
        expect([chosen.color, chosen.backgroundColor]).toEqual([
            colour('--ui-color-accent-contrast'),
            'rgba(0, 0, 0, 0)',
        ]);
        expect(frame.paddingTop).toBe(spaced('padding-top', '1'));
        expect([frame.borderTopStyle, frame.borderTopWidth]).toEqual(['solid', '1px']);
        expect(frame.borderTopColor).toBe(colour('--ui-color-accent'));
        expect(frame.borderTopLeftRadius).toBe(
            computed('border-top-left-radius', String(reference('--ui-radius'))),
        );
        expect(getComputedStyle(within(element, '[role="tablist"]')).paddingLeft).toBe(
            computed('padding-left', `calc(${String(reference('--ui-radius'))} * 2)`),
        );
        expect(getComputedStyle(element).color).toBe(colour('--ui-color-text'));
        expect(getComputedStyle(element).fontFamily).toBe(
            computed('font-family', String(reference('--ui-font'))),
        );
    });

    it('lights a tab under the pointer, and leaves the selected one on its mark', async () => {
        const container = await mount(three);

        for (const at of [0, 1]) {
            tab(container, at).style.setProperty('--ui-duration-state', '0s');
        }

        await userEvent.hover(tab(container, 1));

        expect(getComputedStyle(tab(container, 1)).backgroundColor).toBe(
            colour('--ui-color-hover'),
        );
        expect(getComputedStyle(tab(container, 1)).color).toBe(colour('--ui-color-text'));

        await userEvent.hover(tab(container, 0));

        expect(getComputedStyle(tab(container, 0)).backgroundColor).toBe('rgba(0, 0, 0, 0)');
    });

    it("rings a tab inside, and the selected one inside in the accent's label", async () => {
        const container = await mount(three);

        tab(container, 1).focus({ focusVisible: true });

        const other = getComputedStyle(tab(container, 1));

        expect([other.outlineStyle, other.outlineWidth, other.outlineOffset]).toEqual([
            'solid',
            '2px',
            '-2px',
        ]);
        expect(other.outlineColor).toBe(colour('--ui-color-focus'));

        tab(container, 0).focus({ focusVisible: true });

        const chosen = getComputedStyle(tab(container, 0));

        expect([chosen.outlineOffset, chosen.outlineColor]).toEqual([
            '-4px',
            colour('--ui-color-accent-contrast'),
        ]);

        panel(container, 0).focus({ focusVisible: true });

        expect(getComputedStyle(panel(container, 0)).outlineOffset).toBe('-2px');
    });

    it('draws the mark, its foot and the frame in the highlight under forced colours', async () => {
        await emulate('forced-colors', 'active');
        const container = await mount(three);
        const element = tabs(container);
        const mark = within(element, '.mark');
        const highlight = computed('background-color', 'Highlight', 'forced-color-adjust: none');

        expect(getComputedStyle(mark).backgroundColor).toBe(highlight);

        for (const side of ['::before', '::after']) {
            expect(
                getComputedStyle(within(element, '.foot'), side).backgroundImage,
                `its foot, ${side}`,
            ).toContain(highlight);
        }
        expect(getComputedStyle(within(element, '.frame')).borderTopColor).toBe(
            computed('border-top-color', 'Highlight', 'border-top-style: solid'),
        );
        expect(getComputedStyle(tab(container, 0)).color).toBe(
            computed('color', 'HighlightText', 'forced-color-adjust: none'),
        );

        tab(container, 0).focus({ focusVisible: true });

        expect(getComputedStyle(tab(container, 0)).outlineColor, 'its ring').toBe(
            computed('outline-color', 'HighlightText', 'forced-color-adjust: none'),
        );
    });

    it.each([
        ['as drawn', three],
        [
            'with another tab selected',
            three.replace('label="Account"', 'label="Account" selected="1"'),
        ],
        ['right to left', `<div dir="rtl">${three}</div>`],
    ])('meets the bar %s', async (_, markup) => {
        await expectAccessible(markup);
    });
});

describe('tabs stories', () => {
    it.each([
        ['Tabs', Tabs],
        ['Selected', Selected],
        ['RightToLeft', RightToLeft],
    ] as const)('meets the bar in %s', async (name, story) => {
        await expectAccessible(await mountStory(story, meta, name));
    });
});
