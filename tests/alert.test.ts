import { afterEach, describe, expect, it } from 'vitest';
import { cdp } from 'vitest/browser';
// The playwright provider is what puts `send` on `CDPSession` — see `button.test.ts`, which needs
// the same line for the same reason.
import type {} from '@vitest/browser-playwright';
import { expectAccessible } from './a11y.js';
import { mountStory } from './stories.js';
import meta, { Alert, Badges, Variants } from '../stories/alert.stories.js';
import { UiAlert, UiBadge } from '../src/alert.js';
import '../src/toast.js';
import { reference } from '../src/reference.js';
import { tokenStyleSheet, type DerivedToken, type Token } from '../src/tokens.js';

afterEach(async () => {
    await cdp().send('Emulation.setEmulatedMedia', { features: [] });
    document.body.replaceChildren();
});

/** The four outcomes, each with the token it is drawn in. */
const outcomes = [
    ['info', '--ui-color-info'],
    ['success', '--ui-color-success'],
    ['warning', '--ui-color-warning'],
    ['danger', '--ui-color-danger'],
] as const;

/** Mounts `markup` and waits for every alert, badge and toast in it to render. */
async function mount(markup: string): Promise<HTMLElement> {
    const container = document.createElement('div');
    container.innerHTML = markup;
    document.body.append(container);

    for (const element of container.querySelectorAll<UiAlert | UiBadge>(
        'ui-alert, ui-badge, ui-toast',
    )) {
        await element.updateComplete;
    }

    return container;
}

/** The first alert `container` holds. */
function alert(container: ParentNode): UiAlert {
    const found = container.querySelector('ui-alert');

    if (!(found instanceof UiAlert)) {
        throw new Error('no alert in the fixture');
    }

    return found;
}

/** The first badge `container` holds. */
function badge(container: ParentNode): UiBadge {
    const found = container.querySelector('ui-badge');

    if (!(found instanceof UiBadge)) {
        throw new Error('no badge in the fixture');
    }

    return found;
}

/** What `selector` finds in the shadow root of `element`. */
function within(element: Element, selector: string): Element {
    const found = element.shadowRoot?.querySelector(selector);

    if (found === null || found === undefined) {
        throw new Error(`no ${selector} in the shadow root`);
    }

    return found;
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

/** Every element with a role or a live region, in `element` and through its shadow root. */
function announcing(element: Element): Element[] {
    const marked = '[role], [aria-live]';

    return [
        ...(element.matches(marked) ? [element] : []),
        ...element.querySelectorAll(marked),
        ...(element.shadowRoot?.querySelectorAll(marked) ?? []),
    ];
}

describe('<ui-alert>', () => {
    it('claims no role and announces nothing, as it loads or as it is added later', async () => {
        const container = await mount('<ui-alert>The new rate starts in March.</ui-alert>');

        expect(announcing(alert(container))).toEqual([]);

        const later = document.createElement('ui-alert');

        later.textContent = 'The import failed.';
        later.setAttribute('variant', 'danger');
        container.append(later);
        await later.updateComplete;

        expect(announcing(later)).toEqual([]);
    });

    it.each(outcomes)("draws the toast's %s icon, hidden from the tree", async (variant) => {
        const container = await mount(
            `<ui-alert variant="${variant}">A message.</ui-alert><ui-toaster><ui-toast variant="${variant}" duration="0">A message.</ui-toast></ui-toaster>`,
        );
        const icon = within(alert(container), 'svg');
        const toast = container.querySelector('ui-toast');

        if (toast === null) {
            throw new Error('no toast in the fixture');
        }

        // Its shapes, element by element, which leaves out the markers Lit writes between them.
        const shapes = (drawn: Element): string[] =>
            [...drawn.children].map((shape) => shape.outerHTML);

        expect(icon.getAttribute('aria-hidden')).toBe('true');
        expect(shapes(icon).length).toBeGreaterThan(0);
        expect(shapes(icon)).toEqual(shapes(within(toast, 'svg')));
    });

    it.each(outcomes)(
        'edges a %s alert in its colour all the way round, the stripe at the start wider',
        async (variant, token) => {
            const container = await mount(`<ui-alert variant="${variant}">A message.</ui-alert>`);
            const host = getComputedStyle(alert(container));

            expect(host.color).toBe(colour(token));
            expect([host.borderTopStyle, host.borderTopWidth]).toEqual(['solid', '1px']);
            expect([host.borderTopColor, host.borderLeftColor]).toEqual([
                colour(token),
                colour(token),
            ]);
            expect(host.borderLeftWidth).toBe(
                computed(
                    'border-left-width',
                    `calc(${String(reference('--ui-space'))} / 2)`,
                    'border-left-style: solid',
                ),
            );
        },
    );

    it('is an info alert where the host writes no variant, and reflects the one it has', async () => {
        const container = await mount('<ui-alert>A message.</ui-alert>');
        const element = alert(container);

        expect(element.getAttribute('variant')).toBe('info');

        element.variant = 'success';
        await element.updateComplete;

        expect(element.getAttribute('variant')).toBe('success');
    });

    it("draws its icon in the edge's colour made opaque, an icon's size and stroke, on the first line", async () => {
        const container = await mount(
            '<div style="font-size: 16px; line-height: 24px"><ui-alert style="--ui-color-toast-edge: rgb(255 0 0 / 0.5)">A message.</ui-alert></div>',
        );
        const element = alert(container);
        const icon = getComputedStyle(within(element, 'svg'));
        const size = computed('inline-size', String(reference('--ui-icon-size')));

        expect(getComputedStyle(element).borderTopColor, 'the edge, as the token says').toBe(
            'rgba(255, 0, 0, 0.5)',
        );
        expect(icon.color, 'the icon, whole').toBe('color(srgb 1 0 0)');
        expect(icon.inlineSize).toBe(size);
        expect(icon.strokeWidth).toBe(
            computed('stroke-width', String(reference('--ui-icon-stroke'))),
        );
        expect(icon.marginTop).toBe(`${String((24 - Number.parseFloat(size)) / 2)}px`);
    });

    it('lies on the raised surface, its message in the text, from the tokens', async () => {
        const container = await mount('<ui-alert>A message.</ui-alert>');
        const element = alert(container);
        const host = getComputedStyle(element);

        expect([host.paddingTop, host.paddingRight]).toEqual([
            spaced('padding-top', '1'),
            spaced('padding-right', '1.5'),
        ]);
        expect(host.columnGap).toBe(spaced('column-gap', '1'));
        expect(host.borderTopLeftRadius).toBe(
            computed('border-top-left-radius', String(reference('--ui-radius'))),
        );
        expect(host.backgroundColor).toBe(colour('--ui-color-surface-raised'));
        expect(host.boxShadow, 'lifted by nothing, since it lies in the page').toBe('none');
        expect(host.fontFamily).toBe(computed('font-family', String(reference('--ui-font'))));
        expect(getComputedStyle(within(element, '[part="message"]')).color).toBe(
            colour('--ui-color-text'),
        );
    });

    it('puts its heading above the message, and its actions after it, at their own width', async () => {
        const container = await mount(`
            <ui-alert variant="warning" style="inline-size: 40rem">
                <h3 slot="heading">Two invoices are due</h3>
                Acme and Globex have not paid yet.
                <button slot="actions" type="button">Remind them</button>
            </ui-alert>
        `);
        const heading = container.querySelector('h3');
        const action = container.querySelector('button');
        const message = within(alert(container), '[part="message"]');

        if (heading === null || action === null) {
            throw new Error('the heading or the action is not there');
        }

        expect([getComputedStyle(heading).display, getComputedStyle(heading).marginTop]).toEqual([
            'block',
            '0px',
        ]);
        expect(getComputedStyle(action).flexShrink).toBe('0');
        expect(action.getBoundingClientRect().left).toBeGreaterThanOrEqual(
            message.getBoundingClientRect().right,
        );
    });

    it('edges every variant in the text where the reader asks for more contrast', async () => {
        await emulate('prefers-contrast', 'more');
        const container = await mount(
            `<style>${tokenStyleSheet()}</style><ui-alert variant="success">A message.</ui-alert>`,
        );

        expect(getComputedStyle(alert(container)).borderTopColor).toBe(colour('--ui-color-text'));
    });

    // The edge goes flat in the mode's text colour, and the icon, which tells the variant by its
    // shape, is the cue that survives, as the toast's tests say of its own.
    it('keeps its edge, flat, and its icon, whole, under forced colours', async () => {
        await emulate('forced-colors', 'active');
        const container = await mount('<ui-alert variant="danger">A message.</ui-alert>');
        const icon = within(alert(container), 'svg');

        expect(getComputedStyle(alert(container)).borderTopColor).toBe(
            computed('border-top-color', 'CanvasText', 'border-top-style: solid'),
        );
        expect(icon.querySelectorAll('path').length, 'its shape').toBeGreaterThan(0);
        expect(getComputedStyle(icon).color).not.toMatch(/\/ 0\)|rgba\(0, 0, 0, 0\)|transparent/);
    });

    it.each(outcomes)('meets the bar as a %s alert', async (variant) => {
        await expectAccessible(
            `<ui-alert variant="${variant}"><strong slot="heading">A heading</strong>A message.<ui-button slot="actions" variant="secondary">An action</ui-button></ui-alert>`,
        );
    });
});

describe('<ui-badge>', () => {
    it.each(outcomes)(
        'draws a %s badge as its word in its colour, edged in it, on the surface',
        async (variant, token) => {
            const container = await mount(`<ui-badge variant="${variant}">Paid</ui-badge>`);
            const host = getComputedStyle(badge(container));

            expect([host.color, host.borderTopColor]).toEqual([colour(token), colour(token)]);
            expect([host.borderTopStyle, host.borderTopWidth]).toEqual(['solid', '1px']);
            expect(host.backgroundColor).toBe(colour('--ui-color-surface'));
        },
    );

    it('draws a badge with no variant in the muted text, from the tokens', async () => {
        const container = await mount('<ui-badge>Draft</ui-badge>');
        const element = badge(container);
        const host = getComputedStyle(element);

        expect(element.hasAttribute('variant')).toBe(false);
        expect(host.color).toBe(colour('--ui-color-text-muted'));
        expect([host.paddingTop, host.paddingLeft]).toEqual([
            '0px',
            spaced('padding-left', '0.75'),
        ]);
        expect(host.borderTopLeftRadius).toBe(
            computed('border-top-left-radius', String(reference('--ui-radius'))),
        );
        expect(host.fontSize).toBe(
            computed('font-size', String(reference('--ui-text-supporting'))),
        );
        expect(host.fontFamily).toBe(computed('font-family', String(reference('--ui-font'))));
        expect([host.display, host.whiteSpace]).toEqual(['inline-block', 'nowrap']);
    });

    it('reflects its variant, and lets go of it', async () => {
        const container = await mount('<ui-badge>Draft</ui-badge>');
        const element = badge(container);

        element.variant = 'success';
        await element.updateComplete;

        expect(element.getAttribute('variant')).toBe('success');

        element.variant = null;
        await element.updateComplete;

        expect(element.hasAttribute('variant')).toBe(false);
    });

    it('shows its word, which a host would see nothing of were it not slotted', async () => {
        const container = await mount('<ui-badge variant="success">Paid</ui-badge>');
        const word = document.createRange();

        word.selectNodeContents(badge(container));

        expect(word.getBoundingClientRect().width).toBeGreaterThan(0);
    });

    it('claims no role', async () => {
        const container = await mount('<ui-badge variant="danger">Overdue</ui-badge>');

        expect(announcing(badge(container))).toEqual([]);
    });

    it.each([...outcomes.map(([variant]) => variant), 'none'])(
        'meets the bar as a %s badge, in a line of text',
        async (variant) => {
            await expectAccessible(
                `<p>Invoice 4207 <ui-badge${variant === 'none' ? '' : ` variant="${variant}"`}>Overdue</ui-badge></p>`,
            );
        },
    );
});

describe('alert stories', () => {
    it.each([
        ['Alert', Alert],
        ['Variants', Variants],
        ['Badges', Badges],
    ] as const)('meets the bar in %s', async (name, story) => {
        await expectAccessible(await mountStory(story, meta, name));
    });
});
