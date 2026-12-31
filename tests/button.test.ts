import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cdp, page, userEvent } from 'vitest/browser';
// The playwright provider is what puts `send` on `CDPSession` — see `tokens.test.ts`,
// which needs the same line for the same reason.
import type {} from '@vitest/browser-playwright';
import { expectAccessible } from './a11y.js';
import { escaped } from './escaped.js';
import { pointTo } from './pointing.js';
import { mountStory } from './stories.js';
import meta, {
    AriaDisabled,
    Busy,
    Danger,
    Disabled,
    Link,
    Primary,
    Secondary,
    States,
    Toggle,
} from '../stories/button.stories.js';
import '../src/button.js';
import '../src/tooltip.js';
import { buttonEffects } from '../src/effects.js';
import type { UiButton } from '../src/button.js';
import { tokenStyleSheet } from '../src/tokens.js';
import { glass, matrix, themeStyleSheet } from '../src/theme.js';

/** Mounts a `<ui-button>` and waits for its first render. */
async function mount(html: string): Promise<UiButton> {
    const host = document.createElement('div');
    host.innerHTML = html;
    document.body.append(host);

    const element = host.querySelector('ui-button');

    if (element === null) {
        throw new Error('no ui-button in the fixture');
    }

    await element.updateComplete;

    return element;
}

/** The one `<ui-button>` a story mounted, which failing to find is the gate doing its job. */
function only(container: HTMLElement): UiButton {
    const element = container.querySelector('ui-button');

    if (element === null) {
        throw new Error('the story rendered no ui-button');
    }

    return element;
}

/** The real `<button>` the component delegates to. */
function inner(element: UiButton): HTMLButtonElement {
    const button = element.shadowRoot?.querySelector('button');

    if (!(button instanceof HTMLButtonElement)) {
        throw new Error('the component rendered no button');
    }

    return button;
}

/** The component's own stylesheet, as text, for the rules no rendering can show. */
function styleText(): string {
    return String((customElements.get('ui-button') as unknown as { styles: unknown }).styles);
}

/** What the inner button is painted right now. A mix serialises as `oklab(…)`; the
 * question here is only whether it moved. */
function background(element: UiButton): string {
    return getComputedStyle(inner(element)).backgroundColor;
}

/**
 * Holds the pointer down over an element, which is the only way to make `:active` match.
 *
 * No event a page can dispatch produces it — the pseudo-class is the user agent's, so the
 * press has to come from outside the page. Nothing else in the suite reaches for CDP; this
 * state is the one thing in the component that cannot be observed without it.
 */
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

/** Runs `act` with a media feature set as the reader's system sets it. */
async function under(name: string, value: string, act: () => Promise<void>): Promise<void> {
    await cdp().send('Emulation.setEmulatedMedia', { features: [{ name, value }] });

    try {
        await act();
    } finally {
        await cdp().send('Emulation.setEmulatedMedia', { features: [] });
    }
}

afterEach(async () => {
    await press(document.body, false);

    // A ring still in the air lands, so nothing flies on into the next test.
    for (const flight of document.querySelector('[data-ui-ring]')?.getAnimations() ?? []) {
        flight.finish();
    }

    document.body.replaceChildren();
});

describe('ui-button', () => {
    it('registers itself as a custom element', () => {
        expect(customElements.get('ui-button')).toBeDefined();
    });

    it('delegates to a real button, so the platform owns the semantics', async () => {
        const element = await mount('<ui-button>Save</ui-button>');

        expect(inner(element).tagName).toBe('BUTTON');
    });

    it('takes its accessible name from the slotted content', async () => {
        const element = await mount('<ui-button>Save</ui-button>');

        expect(element.textContent.trim()).toBe('Save');
    });

    it('is primary until told otherwise', async () => {
        const element = await mount('<ui-button>Save</ui-button>');

        expect(element.variant).toBe('primary');
        expect(inner(element).classList.contains('primary')).toBe(true);
    });

    it("hands its focus to its own button, and a tabindex on it decides that button's stop", async () => {
        const element = await mount('<ui-button>Save</ui-button>');

        element.focus();

        expect(element.shadowRoot?.activeElement, 'focus() reaches its button').toBe(
            inner(element),
        );

        for (const [tabindex, reached] of [
            ['-1', 'after'],
            ['0', 'ui-button'],
        ] as const) {
            const passed = await mount(
                `<button type="button" id="before">Before</button><ui-button tabindex="${tabindex}">Save</ui-button><button type="button" id="after">After</button>`,
            );
            const before = passed.parentElement?.querySelector<HTMLButtonElement>('#before');

            before?.focus();
            await userEvent.tab();

            const active = document.activeElement;

            expect(active?.id === '' ? active.localName : active?.id, `tabindex ${tabindex}`).toBe(
                reached,
            );

            passed.parentElement?.remove();
        }
    });

    it('draws a danger button as a primary, in the danger', async () => {
        const element = await mount('<ui-button variant="danger">Delete</ui-button>');

        expect(element.variant).toBe('danger');
        expect([...inner(element).classList], "the primary's rules, and its own").toEqual([
            'primary',
            'danger',
        ]);
    });

    it('carries the variant onto the inner button', async () => {
        const element = await mount('<ui-button variant="secondary">Cancel</ui-button>');

        expect(element.variant).toBe('secondary');
        expect(inner(element).classList.contains('secondary')).toBe(true);
    });

    it('reflects the variant back to the attribute when set as a property', async () => {
        const element = await mount('<ui-button>Save</ui-button>');
        element.variant = 'secondary';
        await element.updateComplete;

        expect(element.getAttribute('variant')).toBe('secondary');
    });

    it('is enabled until told otherwise', async () => {
        const element = await mount('<ui-button>Save</ui-button>');

        expect(element.disabled).toBe(false);
        expect(inner(element).disabled).toBe(false);
    });

    it('disables the inner button, which is what stops the click', async () => {
        const element = await mount('<ui-button disabled>Save</ui-button>');

        expect(element.disabled).toBe(true);
        expect(inner(element).disabled).toBe(true);
    });

    it('reflects disabled back to the attribute, so CSS can select on it', async () => {
        const element = await mount('<ui-button>Save</ui-button>');
        element.disabled = true;
        await element.updateComplete;

        expect(element.hasAttribute('disabled')).toBe(true);
    });

    it('is reachable by keyboard', async () => {
        const element = await mount('<ui-button>Save</ui-button>');
        inner(element).focus();

        expect(element.shadowRoot?.activeElement).toBe(inner(element));
    });

    it('exposes the inner button as a part, so a host can style it', async () => {
        const element = await mount('<ui-button>Save</ui-button>');

        expect(inner(element).getAttribute('part')).toBe('button');
    });

    it('has no accessibility violations', async () => {
        await expectAccessible('<ui-button>Save</ui-button>');
    });

    it('has no accessibility violations as a secondary button', async () => {
        await expectAccessible('<ui-button variant="secondary">Cancel</ui-button>');
    });

    it('has no accessibility violations while disabled', async () => {
        await expectAccessible('<ui-button disabled>Unavailable</ui-button>');
    });

    it('keeps a visible focus ring — removing it is how a component stops being usable', () => {
        expect(styleText()).toContain('focus-visible');
        expect(styleText()).toContain('outline:');
    });
});

/**
 * An icon beside the label, centred on the label's line, #393: where the icon and the label each
 * sit against the button's middle, how tall the button is against one with only a label, and where
 * it stands beside one in a line of text, where buttons align by their baselines. Compared rather
 * than written down, since a line's height is its font's.
 */
describe('an icon beside the label', () => {
    /** An icon with a mark of the test's own, so no registry is asked for a glyph. */
    const glyph = '<ui-icon><svg viewBox="0 0 24 24"></svg></ui-icon>';

    /**
     * `buttons` in one line of text styled by `style`, after one labelled `text` to measure them by.
     * The same text, so its glyphs come from the same face and are snapped to the same pixels: a
     * label's box is its face's, laid on the line by half of a leading that can fall between two
     * pixels, which put a label half a pixel off an icon measured to the line itself.
     */
    async function line(style: string, text: string, ...buttons: string[]): Promise<UiButton[]> {
        const host = document.createElement('p');
        host.style.cssText = `margin: 0; white-space: nowrap; ${style}`;
        host.innerHTML = [`<ui-button>${text}</ui-button>`, ...buttons].join(' ');
        document.body.append(host);

        const elements = [...host.querySelectorAll('ui-button')];

        for (const element of elements) {
            await element.updateComplete;
        }

        return elements;
    }

    /** The middle of a box, top to bottom. */
    const middle = (box: DOMRect): number => box.top + box.height / 2;

    /** How far the middle of `inside` lies below the middle of `element`'s button. */
    const offset = (inside: DOMRect, element: UiButton): number =>
        middle(inside) - middle(inner(element).getBoundingClientRect());

    /** The label a button holds, measured as it is drawn. */
    function label(element: UiButton): DOMRect {
        const text = [...element.childNodes].find(
            (node) => node.nodeType === Node.TEXT_NODE && (node.textContent ?? '').trim() !== '',
        );

        if (text === undefined) {
            throw new Error('the button holds no label');
        }

        const content = text.textContent ?? '';
        const start = content.indexOf(content.trim());
        const range = document.createRange();
        range.setStart(text, start);
        range.setEnd(text, start + content.trim().length);

        return range.getBoundingClientRect();
    }

    /** The icon a button holds. */
    function icon(element: UiButton): DOMRect {
        const found = element.querySelector('ui-icon');

        if (found === null) {
            throw new Error('the button holds no icon');
        }

        return found.getBoundingClientRect();
    }

    /**
     * That `element` holds its icon on its button's middle and its label where `labelled` holds
     * one, is as tall, and stands where it does in the line.
     */
    function alike(element: UiButton, labelled: UiButton): void {
        const box = inner(element).getBoundingClientRect();
        const by = inner(labelled).getBoundingClientRect();

        expect(offset(icon(element), element), "the icon, on the button's middle").toBeCloseTo(
            0,
            1,
        );

        if (element.textContent.trim() !== '') {
            expect(
                offset(label(element), element),
                'the label, where a labelled button holds it',
            ).toBeCloseTo(offset(label(labelled), labelled), 1);
        }

        expect(box.height, 'as tall').toBeCloseTo(by.height, 1);
        expect(box.top, 'on the same baseline').toBeCloseTo(by.top, 1);
    }

    it.each([
        ['before the label', `${glyph} Delete`, 'Delete', ''],
        ['after it', `Next ${glyph}`, 'Next', ''],
        ['before it, right to left', `${glyph} מחק`, 'מחק', 'direction: rtl'],
    ])(
        'centres an icon %s on the line, and keeps the label where it was',
        async (_, content, text, style) => {
            const [labelled, iconed] = await line(style, text, `<ui-button>${content}</ui-button>`);

            if (labelled === undefined || iconed === undefined) {
                throw new Error('the line holds fewer buttons than it was given');
            }

            alike(iconed, labelled);
        },
    );

    it.each([
        ['the page leaves it', ''],
        ['a line no taller than the text', 'line-height: 1'],
        ['a line twice the text', 'line-height: 2'],
        ['an icon larger than the line', '--ui-icon-size: 2em'],
        ['smaller text', 'font-size: 12px'],
    ])('keeps a labelled button and one with an icon alone alike, on %s', async (_, style) => {
        const [labelled, iconed, alone] = await line(
            style,
            'Delete',
            `<ui-button>${glyph} Delete</ui-button>`,
            `<ui-button>${glyph}</ui-button>`,
        );

        if (labelled === undefined || iconed === undefined || alone === undefined) {
            throw new Error('the line holds fewer buttons than it was given');
        }

        alike(iconed, labelled);
        alike(alone, labelled);
    });

    it('leaves the room between the icon and the label to the space the markup writes', async () => {
        const [, touching, spaced] = await line(
            '',
            'Delete',
            `<ui-button>${glyph}Delete</ui-button>`,
            `<ui-button>${glyph} Delete</ui-button>`,
        );

        if (touching === undefined || spaced === undefined) {
            throw new Error('the line holds fewer buttons than it was given');
        }

        expect(label(touching).left - icon(touching).right).toBeCloseTo(0, 0);
        expect(label(spaced).left - icon(spaced).right).toBeGreaterThan(2);
    });

    it('centres an icon inside an element of yours, and leaves it the room it needs', async () => {
        // A line shorter than the glyph, where an icon fitted to it and one that is not part.
        const [labelled, nested] = await line(
            'line-height: 1',
            'Delete',
            `<ui-button><span>${glyph} Delete</span></ui-button>`,
        );

        if (labelled === undefined || nested === undefined) {
            throw new Error('the line holds fewer buttons than it was given');
        }

        const taller =
            inner(nested).getBoundingClientRect().height -
            inner(labelled).getBoundingClientRect().height;

        expect(offset(icon(nested), nested), "on the button's middle").toBeCloseTo(0, 1);
        expect(taller, 'taller by what the glyph has over the line').toBeCloseTo(
            icon(nested).height - Number.parseFloat(getComputedStyle(inner(labelled)).lineHeight),
            1,
        );
    });

    it('fits no icon you lay out away from the line, over its label say', async () => {
        const [, stacked] = await line(
            '',
            'Upload',
            '<ui-button><span style="display: inline-flex; flex-direction: column; align-items: center"><ui-icon style="--ui-icon-size: 2em"><svg viewBox="0 0 24 24"></svg></ui-icon><span>Upload</span></span></ui-button>',
        );
        const under = stacked?.querySelector('span span');

        if (stacked === undefined || under === null || under === undefined) {
            throw new Error('the line holds no stacked button');
        }

        expect(icon(stacked).bottom, 'over none of the label').toBeCloseTo(
            under.getBoundingClientRect().top,
            1,
        );
    });
});

/**
 * *Every visual decision is a token* is a promise a component can quietly stop keeping.
 *
 * The assertion is the host's own act: declare the property above the component and read
 * what it rendered. A hardcoded value fails it, and so does a reference that stopped being
 * one — an invalid `var()` drops the whole declaration, so the override reaches nothing and
 * the button falls back to the browser's own styling with nothing to read anywhere.
 */
describe('every visual decision a button paints is a token', () => {
    it('takes its shape and its primary colours from the host', async () => {
        const element = await mount('<ui-button>Save</ui-button>');

        element.style.setProperty('--ui-font', 'monospace');
        element.style.setProperty('--ui-radius', '11px');
        element.style.setProperty('--ui-space', '7px');
        element.style.setProperty('--ui-color-primary', 'rgb(1, 2, 3)');
        element.style.setProperty('--ui-color-primary-contrast', 'rgb(4, 5, 6)');

        const styles = getComputedStyle(inner(element));

        expect(styles.fontFamily, '--ui-font').toBe('monospace');
        expect(styles.borderRadius, '--ui-radius').toBe('11px');
        expect(styles.paddingTop, '--ui-space').toBe('7px');
        expect(styles.paddingLeft, '--ui-space, doubled across the inline axis').toBe('14px');
        expect(styles.backgroundColor, '--ui-color-primary').toBe('rgb(1, 2, 3)');
        expect(styles.color, '--ui-color-primary-contrast').toBe('rgb(4, 5, 6)');
    });

    it('fills a primary button with the accent and its label, until a theme gives the button its own', async () => {
        // The primary's names compute what the accent's do, from the accent: a host who moves
        // the accent moves the button with it.
        const element = await mount('<ui-button>Save</ui-button>');

        element.style.setProperty('--ui-color-accent', 'rgb(0, 0, 0)');

        const styles = getComputedStyle(inner(element));

        expect(styles.backgroundColor).toBe('rgb(0, 0, 0)');
        expect(styles.color, "the accent's pole").toBe('color(srgb-linear 1 1 1)');
    });

    it('takes its danger colours from the host, as a danger button', async () => {
        const element = await mount('<ui-button variant="danger">Delete</ui-button>');

        element.style.setProperty('--ui-color-danger-button', 'rgb(1, 2, 3)');
        element.style.setProperty('--ui-color-danger-button-contrast', 'rgb(4, 5, 6)');
        element.style.setProperty('--ui-color-primary', 'rgb(7, 8, 9)');
        element.style.setProperty('--ui-color-primary-contrast', 'rgb(7, 8, 9)');

        const styles = getComputedStyle(inner(element));

        expect(styles.backgroundColor, '--ui-color-danger-button').toBe('rgb(1, 2, 3)');
        expect(styles.color, '--ui-color-danger-button-contrast').toBe('rgb(4, 5, 6)');
    });

    it('fills a danger button with the danger and its label, and lights it in the danger', async () => {
        // Its names compute what the primary's do, from the danger, and what the effects light a
        // primary in, the accent, is the danger here.
        const element = await mount('<ui-button variant="danger">Delete</ui-button>');

        element.style.setProperty('--ui-color-danger', 'rgb(0, 0, 0)');
        element.style.setProperty('--ui-color-accent', 'rgb(1, 2, 3)');

        const styles = getComputedStyle(inner(element));

        expect(styles.backgroundColor).toBe('rgb(0, 0, 0)');
        expect(styles.color, "the danger's pole").toBe('color(srgb-linear 1 1 1)');
        expect(getComputedStyle(inner(element), '::before').color, 'what a glow is drawn in').toBe(
            'rgb(0, 0, 0)',
        );
    });

    it('takes the neutral pair from the host, as a secondary button', async () => {
        const element = await mount('<ui-button variant="secondary">Cancel</ui-button>');

        element.style.setProperty('--ui-color-surface', 'rgb(1, 2, 3)');
        element.style.setProperty('--ui-color-text', 'rgb(4, 5, 6)');

        const styles = getComputedStyle(inner(element));

        expect(styles.backgroundColor, '--ui-color-surface').toBe('rgb(1, 2, 3)');
        expect(styles.color, '--ui-color-text').toBe('rgb(4, 5, 6)');
    });

    it('takes the focus ring colour from the host', async () => {
        // Tabbed to rather than focused by script: `:focus-visible` is what carries the
        // ring, and it matches on a keyboard interaction rather than on a `focus()` call.
        const element = await mount('<ui-button>Save</ui-button>');
        element.style.setProperty('--ui-color-focus', 'rgb(1, 2, 3)');

        await userEvent.tab();

        expect(element.shadowRoot?.activeElement, 'tab reached the button').toBe(inner(element));
        expect(getComputedStyle(inner(element)).outlineColor).toBe('rgb(1, 2, 3)');
    });

    it.each([
        ['primary', '<ui-button>Save</ui-button>', '--ui-color-primary-hover'],
        [
            'danger',
            '<ui-button variant="danger">Delete</ui-button>',
            '--ui-color-danger-button-hover',
        ],
        ['secondary', '<ui-button variant="secondary">Cancel</ui-button>', '--ui-color-hover'],
    ])('takes the hover colour from the host, as a %s button', async (_v, markup, token) => {
        const element = await mount(markup);
        element.style.setProperty(token, 'rgb(1, 2, 3)');
        // The colour is the question here, not the motion — and a background read partway
        // through a 150ms transition is whatever the interpolation had reached. Taking the
        // duration out is the host's own knob, and it makes the read the destination.
        element.style.setProperty('--ui-duration-state', '0s');

        await userEvent.hover(inner(element));

        expect(background(element)).toBe('rgb(1, 2, 3)');
    });

    it.each([
        ['primary', '<ui-button>Save</ui-button>', '--ui-color-primary-pressed'],
        [
            'danger',
            '<ui-button variant="danger">Delete</ui-button>',
            '--ui-color-danger-button-pressed',
        ],
        ['secondary', '<ui-button variant="secondary">Cancel</ui-button>', '--ui-color-pressed'],
    ])('takes the pressed colour from the host, as a %s button', async (_v, markup, token) => {
        const element = await mount(markup);
        element.style.setProperty(token, 'rgb(1, 2, 3)');

        await press(inner(element), true);

        expect(background(element)).toBe('rgb(1, 2, 3)');
    });
});

/** A toggle: whether it is pressed, said on its own button, turned by a click, drawn as it is. */
describe('a toggle', () => {
    /** A task, so the click the element acts on a task later has been acted on. */
    async function acted(element: UiButton): Promise<void> {
        await new Promise((resolve) => {
            setTimeout(resolve, 0);
        });
        await element.updateComplete;
    }

    it('says whether it is pressed on its own button, where a plain button says nothing', async () => {
        const plain = await mount('<ui-button>Save</ui-button>');

        expect(inner(plain).hasAttribute('aria-pressed')).toBe(false);

        const element = await mount('<ui-button toggle>Bold</ui-button>');

        expect(inner(element).getAttribute('aria-pressed'), 'not pressed').toBe('false');

        element.pressed = true;
        await element.updateComplete;

        expect(inner(element).getAttribute('aria-pressed')).toBe('true');
        expect(element.hasAttribute('pressed'), 'reflected').toBe(true);

        plain.toggle = true;
        await plain.updateComplete;

        expect(plain.hasAttribute('toggle'), 'reflected').toBe(true);
        expect(inner(plain).getAttribute('aria-pressed')).toBe('false');
    });

    it('turns on a click, a task later, and says so with change', async () => {
        const element = await mount('<ui-button toggle>Bold</ui-button>');
        const heard: boolean[] = [];
        const hear = (): void => {
            heard.push(element.pressed);
        };

        document.addEventListener('change', hear);

        try {
            inner(element).click();

            expect(element.pressed, 'not yet: a listener may still cancel it').toBe(false);

            await acted(element);

            expect(element.pressed).toBe(true);
            expect(inner(element).getAttribute('aria-pressed')).toBe('true');

            inner(element).click();
            await acted(element);

            expect(element.pressed, 'and back').toBe(false);
            expect(heard, 'once each, bubbling to the page').toEqual([true, false]);
        } finally {
            document.removeEventListener('change', hear);
        }
    });

    it('turns nothing on a button that is not a toggle, and says nothing', async () => {
        const element = await mount('<ui-button type="button">Save</ui-button>');
        let heard = 0;
        const hear = (): void => {
            heard += 1;
        };

        element.addEventListener('change', hear);
        inner(element).click();
        await acted(element);
        element.removeEventListener('change', hear);

        expect(element.pressed).toBe(false);
        expect(heard).toBe(0);
    });

    it('stays as it was where the click is cancelled, or the button cannot be used', async () => {
        const element = await mount('<ui-button toggle>Bold</ui-button>');
        const cancel = (event: Event): void => {
            event.preventDefault();
        };

        element.addEventListener('click', cancel);
        element.click();
        await acted(element);

        expect(element.pressed, 'cancelled').toBe(false);

        element.removeEventListener('click', cancel);
        element.disabled = true;
        await element.updateComplete;
        element.click();
        await acted(element);

        expect(element.pressed, 'disabled').toBe(false);
    });

    it('is drawn as a secondary until it is pressed, whatever its variant', async () => {
        const element = await mount('<ui-button toggle variant="danger">Bold</ui-button>');

        element.style.setProperty('--ui-color-surface-control', 'rgb(1, 2, 3)');
        element.style.setProperty('--ui-color-text', 'rgb(4, 5, 6)');

        const styles = getComputedStyle(inner(element));

        expect(styles.backgroundColor).toBe('rgb(1, 2, 3)');
        expect(styles.color).toBe('rgb(4, 5, 6)');
    });

    it('is drawn in the selected names while it is pressed, under the pointer and pressed too', async () => {
        const element = await mount(
            '<ui-button toggle pressed variant="secondary">Bold</ui-button>',
        );

        element.style.setProperty('--ui-color-selected', 'rgb(1, 2, 3)');
        element.style.setProperty('--ui-color-selected-contrast', 'rgb(4, 5, 6)');
        element.style.setProperty('--ui-color-selected-hover', 'rgb(7, 8, 9)');
        element.style.setProperty('--ui-color-primary', 'rgb(10, 0, 0)');
        element.style.setProperty('--ui-duration-state', '0s');

        const styles = getComputedStyle(inner(element));

        expect(styles.backgroundColor, '--ui-color-selected').toBe('rgb(1, 2, 3)');
        expect(styles.color, '--ui-color-selected-contrast').toBe('rgb(4, 5, 6)');

        await userEvent.hover(inner(element));

        expect(background(element), '--ui-color-selected-hover').toBe('rgb(7, 8, 9)');

        element.style.setProperty('--ui-color-selected-hover', 'rgb(0, 10, 0)');
        await press(inner(element), true);

        expect(background(element), 'pressed, in the hover').toBe('rgb(0, 10, 0)');
    });

    it("names the system's highlight in forced colours, under a fill a moment draws too", async () => {
        await cdp().send('Emulation.setEmulatedMedia', {
            features: [{ name: 'forced-colors', value: 'active' }],
        });

        try {
            const element = await mount('<ui-button toggle pressed>Bold</ui-button>');
            const reference = document.createElement('div');

            reference.style.background = 'Highlight';
            reference.style.color = 'HighlightText';
            document.body.append(reference);
            element.style.setProperty('--ui-motion-hover-fill', 'tint');
            element.style.setProperty('--ui-duration-state', '0s');

            const highlight = getComputedStyle(reference);

            expect(background(element)).toBe(highlight.backgroundColor);
            expect(getComputedStyle(inner(element)).color).toBe(highlight.color);

            await userEvent.hover(inner(element));

            expect(background(element), 'under the pointer').toBe(highlight.backgroundColor);
        } finally {
            await cdp().send('Emulation.setEmulatedMedia', { features: [] });
        }
    });

    it("rings what the highlight fills in the page's text, in forced colours, whose own ring may not show there", async () => {
        await cdp().send('Emulation.setEmulatedMedia', {
            features: [{ name: 'forced-colors', value: 'active' }],
        });

        try {
            const reference = document.createElement('div');
            reference.style.color = 'CanvasText';
            document.body.append(reference);

            const text = getComputedStyle(reference).color;
            const ring = async (markup: string): Promise<readonly string[]> => {
                const element = await mount(markup);
                const control = element.shadowRoot?.querySelector<HTMLElement>('a, button');

                control?.focus({ focusVisible: true });

                const { outlineStyle, outlineWidth, outlineColor } = getComputedStyle(
                    control ?? element,
                );

                return [outlineStyle, outlineWidth, outlineColor];
            };

            for (const markup of [
                '<ui-button toggle pressed>Bold</ui-button>',
                '<ui-button current="page">Home</ui-button>',
                '<ui-button href="#x" current="page">Home</ui-button>',
            ]) {
                expect(await ring(markup), markup).toEqual(['solid', '2px', text]);
            }

            const plain = await ring('<ui-button>Save</ui-button>');

            expect(plain[2], 'or this reads nothing').not.toBe(text);

            for (const markup of [
                '<ui-button toggle>Bold</ui-button>',
                '<ui-button current="false">Home</ui-button>',
            ]) {
                expect(await ring(markup), markup).toEqual(plain);
            }
        } finally {
            await cdp().send('Emulation.setEmulatedMedia', { features: [] });
        }
    });
});

/** A button the page marks aria-disabled: drawn and refused as a disabled one, still reached. */
describe('aria-disabled', () => {
    /** A task, so a click the element acts on a task later has been acted on. */
    async function acted(element: UiButton): Promise<void> {
        await new Promise((resolve) => {
            setTimeout(resolve, 0);
        });
        await element.updateComplete;
    }

    it('is drawn as a disabled button is, its own button marked, and follows the attribute', async () => {
        const element = await mount('<ui-button aria-disabled="true">Save</ui-button>');

        element.style.setProperty('--ui-color-primary', 'rgb(0, 0, 255)');
        element.style.setProperty('--ui-color-primary-contrast', 'rgb(255, 0, 0)');
        // The colour is the question, not the motion: read where it lands.
        element.style.setProperty('--ui-duration-state', '0s');

        const styles = getComputedStyle(inner(element));

        expect(styles.backgroundColor, 'its fill, by half').toBe('color(srgb 0 0 1 / 0.5)');
        expect(styles.color, 'its label, by half').toBe('color(srgb 1 0 0 / 0.5)');
        expect(styles.opacity, 'and never the button, which would fade its ring').toBe('1');
        expect(styles.cursor).toBe('not-allowed');
        expect(getComputedStyle(inner(element), '::before').boxShadow, 'nothing glows').toBe(
            'none',
        );
        expect(inner(element).getAttribute('aria-disabled'), 'its own button').toBe('true');
        expect(inner(element).disabled, 'and never disabled, which would take its stop').toBe(
            false,
        );

        element.setAttribute('aria-disabled', 'false');
        await element.updateComplete;

        expect(getComputedStyle(inner(element)).backgroundColor, '"false" is not disabled').toBe(
            'rgb(0, 0, 255)',
        );
        expect(inner(element).hasAttribute('aria-disabled')).toBe(false);

        element.setAttribute('aria-disabled', 'true');
        await element.updateComplete;

        expect(inner(element).getAttribute('aria-disabled'), 'and back').toBe('true');
    });

    it("fades a secondary's fill and label by half too", async () => {
        const element = await mount(
            '<ui-button variant="secondary" aria-disabled="true">Cancel</ui-button>',
        );

        element.style.setProperty('--ui-color-surface-control', 'rgb(0, 255, 0)');
        element.style.setProperty('--ui-color-text', 'rgb(0, 0, 255)');

        const styles = getComputedStyle(inner(element));

        expect(styles.backgroundColor).toBe('color(srgb 0 1 0 / 0.5)');
        expect(styles.color).toBe('color(srgb 0 0 1 / 0.5)');
    });

    it("names the system's colour for the unavailable in forced colours", async () => {
        await cdp().send('Emulation.setEmulatedMedia', {
            features: [{ name: 'forced-colors', value: 'active' }],
        });

        try {
            const element = await mount('<ui-button aria-disabled="true">Save</ui-button>');
            const reference = document.createElement('div');

            reference.style.color = 'GrayText';
            document.body.append(reference);

            const grey = getComputedStyle(reference).color;

            expect(getComputedStyle(inner(element)).color).toBe(grey);
            expect(getComputedStyle(inner(element), '::after').borderTopColor, 'its edge').toBe(
                grey,
            );
        } finally {
            await cdp().send('Emulation.setEmulatedMedia', { features: [] });
        }
    });

    it('keeps its tab stop and the ring the keys show it by', async () => {
        const element = await mount('<ui-button aria-disabled="true">Save</ui-button>');

        await userEvent.tab();

        expect(element.shadowRoot?.activeElement, 'tab reached it').toBe(inner(element));

        const styles = getComputedStyle(inner(element));

        expect(styles.outlineStyle).toBe('solid');
        expect(styles.opacity, 'at its full strength').toBe('1');
    });

    it('answers neither the pointer nor a press', async () => {
        const element = await mount('<ui-button aria-disabled="true">Save</ui-button>');
        const resting = background(element);

        await userEvent.hover(inner(element));

        expect(background(element), 'hovered').toBe(resting);

        await press(inner(element), true);

        expect(background(element), 'pressed').toBe(resting);
    });

    it("stands its effects down, the focus's among them", async () => {
        const element = await mount('<ui-button aria-disabled="true">Save</ui-button>');

        element.style.setProperty('--ui-motion-focus-move', 'lift');
        element.style.setProperty('--ui-motion-focus-ring', 'glide');
        element.style.setProperty('--ui-motion-hover-fill', 'tint');

        const resting = background(element);

        await userEvent.tab();

        const styles = getComputedStyle(inner(element));

        expect(styles.translate, 'no lift').toBe('none');
        expect(styles.getPropertyValue('--ui-fx-ring'), 'no flight handed to the ring').toBe('');

        await userEvent.hover(inner(element));

        expect(background(element), 'no tint').toBe(resting);
    });

    it('keeps a click from the page, the form and the toggle, as a disabled button sends none', async () => {
        const form = document.createElement('form');
        let sent = 0;
        let heard = 0;
        const hear = (): void => {
            heard += 1;
        };

        form.innerHTML =
            '<ui-button aria-disabled="true">Send</ui-button><ui-button toggle aria-disabled="true" type="button">Bold</ui-button>';
        form.addEventListener('submit', (event) => {
            event.preventDefault();
            sent += 1;
        });
        document.body.append(form);

        const [send, bold] = form.querySelectorAll('ui-button');

        if (send === undefined || bold === undefined) {
            throw new Error('the buttons are not there');
        }

        await send.updateComplete;
        await bold.updateComplete;
        document.addEventListener('click', hear);

        try {
            inner(send).click();
            send.click();
            inner(bold).click();
            await acted(send);
        } finally {
            document.removeEventListener('click', hear);
        }

        expect(heard, 'no listener hears it').toBe(0);
        expect(sent, 'the form is not sent').toBe(0);
        expect(bold.pressed, 'the toggle does not turn').toBe(false);
        expect(
            send.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })),
            'cancelled, so nothing round it acts on it by default either',
        ).toBe(false);
    });

    it("sends nothing by Enter in a field, where it is the form's default button", async () => {
        const form = document.createElement('form');
        let sent = 0;

        form.innerHTML =
            '<ui-input label="Name" name="name"></ui-input><ui-button aria-disabled="true">Send</ui-button>';
        form.addEventListener('submit', (event) => {
            event.preventDefault();
            sent += 1;
        });
        document.body.append(form);

        const field = form.querySelector('ui-input');

        await field?.updateComplete;
        field?.shadowRoot?.querySelector('input')?.focus();
        await userEvent.keyboard('{Enter}');

        for (let task = 0; task < 2; task++) {
            await new Promise((resolve) => {
                setTimeout(resolve, 0);
            });
        }

        expect(sent).toBe(0);
    });
});

describe('busy', () => {
    /** A task, so a click the element acts on a task later has been acted on. */
    async function acted(element: UiButton): Promise<void> {
        await new Promise((resolve) => {
            setTimeout(resolve, 0);
        });
        await element.updateComplete;
    }

    /** What `selector` finds in the button's shadow root. */
    function within(element: UiButton, selector: string): HTMLElement {
        const found = element.shadowRoot?.querySelector<HTMLElement>(selector);

        if (found === null || found === undefined) {
            throw new Error(`no ${selector} in the button`);
        }

        return found;
    }

    /** Lets the second a busy button waits run out, as the page would, and nothing else. */
    function settle(element: UiButton): void {
        for (const animation of element.shadowRoot?.getAnimations() ?? []) {
            if (
                animation instanceof CSSAnimation &&
                animation.animationName.startsWith('ui-busy')
            ) {
                animation.finish();
            }
        }
    }

    it('refuses a press and keeps its stop, its own button marked as one that cannot be used now', async () => {
        const element = await mount('<ui-button busy>Save</ui-button>');

        expect(inner(element).getAttribute('aria-disabled')).toBe('true');
        expect(inner(element).disabled, 'never disabled, which takes the focus to <body>').toBe(
            false,
        );
        expect(inner(element).hasAttribute('data-busy')).toBe(true);

        await userEvent.tab();

        expect(element.shadowRoot?.activeElement, 'tab reached it').toBe(inner(element));
    });

    it('keeps a click from the page, the form and the toggle', async () => {
        const form = document.createElement('form');
        let sent = 0;
        let heard = 0;
        const hear = (): void => {
            heard += 1;
        };

        form.innerHTML =
            '<ui-button busy>Send</ui-button><ui-button toggle busy type="button">Bold</ui-button>';
        form.addEventListener('submit', (event) => {
            event.preventDefault();
            sent += 1;
        });
        document.body.append(form);

        const [send, bold] = form.querySelectorAll('ui-button');

        if (send === undefined || bold === undefined) {
            throw new Error('the buttons are not there');
        }

        await send.updateComplete;
        await bold.updateComplete;
        document.addEventListener('click', hear);

        try {
            inner(send).click();
            send.click();
            inner(bold).click();
            await acted(send);
        } finally {
            document.removeEventListener('click', hear);
        }

        expect(heard, 'no listener hears it').toBe(0);
        expect(sent, 'the form is not sent').toBe(0);
        expect(bold.pressed, 'the toggle does not turn').toBe(false);
    });

    it("sends nothing by Enter in a field, where it is the form's default button", async () => {
        const form = document.createElement('form');
        let sent = 0;

        form.innerHTML =
            '<ui-input label="Name" name="name"></ui-input><ui-button busy>Send</ui-button>';
        form.addEventListener('submit', (event) => {
            event.preventDefault();
            sent += 1;
        });
        document.body.append(form);

        const field = form.querySelector('ui-input');

        await field?.updateComplete;
        field?.shadowRoot?.querySelector('input')?.focus();
        await userEvent.keyboard('{Enter}');

        for (let task = 0; task < 2; task++) {
            await new Promise((resolve) => {
                setTimeout(resolve, 0);
            });
        }

        expect(sent).toBe(0);
    });

    it.each([
        ['a primary', 'primary', '--ui-color-primary', '--ui-color-primary-contrast'],
        ['a secondary', 'secondary', '--ui-color-surface-control', '--ui-color-text'],
    ] as const)(
        'draws %s as it rests rather than faded, under a cursor that says the work goes on',
        async (_, variant, fill, label) => {
            const element = await mount(`<ui-button busy variant="${variant}">Save</ui-button>`);

            element.style.setProperty(fill, 'rgb(0, 0, 255)');
            element.style.setProperty(label, 'rgb(255, 0, 0)');
            element.style.setProperty('--ui-duration-state', '0s');

            const styles = getComputedStyle(inner(element));

            expect(styles.backgroundColor, 'its fill, whole').toBe('rgb(0, 0, 255)');
            expect(styles.color, 'its label, whole').toBe('rgb(255, 0, 0)');
            expect(styles.cursor).toBe('progress');

            await userEvent.hover(inner(element));

            expect(background(element), 'and no answer to the pointer').toBe('rgb(0, 0, 255)');
        },
    );

    it("waits a second, then draws the ring in its label's place and says it is busy", async () => {
        const element = await mount('<ui-button busy>Save</ui-button>');
        const ring = getComputedStyle(within(element, '.busy'));
        const label = getComputedStyle(within(element, '.label'));

        expect([ring.animationName, ring.animationDelay, ring.animationFillMode]).toEqual([
            'ui-busy-settle',
            '1s',
            'forwards',
        ]);
        expect([label.animationName, label.animationDelay, label.animationFillMode]).toEqual([
            'ui-busy-label',
            '1s',
            'forwards',
        ]);
        expect(ring.visibility, 'nothing drawn in the first second').toBe('hidden');
        expect(label.opacity).toBe('1');
        await expect
            .element(page.getByRole('button', { name: 'Save', exact: true }))
            .toBeInTheDocument();

        settle(element);

        expect(ring.visibility).toBe('visible');
        expect(label.opacity).toBe('0');
        await expect.element(page.getByRole('button', { name: 'Save busy' })).toBeInTheDocument();
    });

    it("keeps its width as the ring takes the label's place", async () => {
        const host = document.createElement('div');

        host.innerHTML =
            '<ui-button>Save the report</ui-button><ui-button busy>Save the report</ui-button>';
        document.body.append(host);

        const [resting, busy] = host.querySelectorAll('ui-button');

        if (resting === undefined || busy === undefined) {
            throw new Error('the buttons are not there');
        }

        await resting.updateComplete;
        await busy.updateComplete;
        settle(busy);

        expect(inner(busy).getBoundingClientRect().width).toBe(
            inner(resting).getBoundingClientRect().width,
        );
    });

    it("draws its ring in the label's colour, hidden from the tree, with no track for the fill to show through", async () => {
        const element = await mount('<ui-button busy>Save</ui-button>');

        settle(element);

        const progress = within(element, 'ui-progress');
        const drawn = progress.shadowRoot?.querySelector('progress');

        if (drawn === null || drawn === undefined) {
            throw new Error('the ring is not drawn');
        }

        const ring = getComputedStyle(drawn);

        expect(ring.borderTopColor, "the button's label, not the page's text").toBe(
            getComputedStyle(inner(element)).color,
        );
        expect(ring.borderRightColor).toBe('rgba(0, 0, 0, 0)');
        expect(progress.getAttribute('aria-hidden')).toBe('true');
        expect(getComputedStyle(progress).columnGap, 'so the ring is centred').toBe('0px');
    });

    it('says what busy-label says once the ring is drawn', async () => {
        const element = await mount('<ui-button busy busy-label="saving">Save</ui-button>');

        settle(element);

        await expect.element(page.getByRole('button', { name: 'Save saving' })).toBeInTheDocument();
    });

    it('reflects busy, and lets go of all of it as the work ends', async () => {
        const element = await mount('<ui-button>Save</ui-button>');
        let heard = 0;

        expect(element.shadowRoot?.querySelector('.busy'), 'a button at rest draws none').toBe(
            null,
        );

        element.busy = true;
        await element.updateComplete;

        expect(element.hasAttribute('busy')).toBe(true);
        expect(inner(element).getAttribute('aria-disabled')).toBe('true');

        element.busy = false;
        await element.updateComplete;
        element.addEventListener('click', () => {
            heard += 1;
        });
        inner(element).click();

        expect([
            element.hasAttribute('busy'),
            inner(element).hasAttribute('aria-disabled'),
            inner(element).hasAttribute('data-busy'),
            element.shadowRoot?.querySelector('.busy') ?? null,
            heard,
        ]).toEqual([false, false, false, null, 1]);
    });

    it.each([
        ['as it starts', false],
        ['once its ring is drawn', true],
    ])('meets the bar %s', async (_, settled) => {
        const element = await mount('<ui-button busy>Save</ui-button>');

        if (settled) {
            settle(element);
        }

        await expectAccessible(element);
    });
});

/**
 * A component that accepts interaction and shows no feedback is defective, which is the
 * rule that brought the interaction colours and the first motion tokens into the token
 * layer at all. These are the assertions that make it a rule rather than a sentence.
 *
 * Nothing here restates a colour. The question a hover asks is *did it move*, and the
 * answer is a comparison against what the same button was painted a moment earlier — so
 * retuning a formula does not touch this file, and removing one fails it.
 */
/**
 * A button given an address: a link rendered in its button's place, which does what a link does
 * rather than what a button does, and says what it is the current one of.
 */
describe('a link', () => {
    /** Where the page was before a test followed a link, which every test here starts from. */
    const address = location.href;

    afterEach(() => {
        history.replaceState(history.state, '', address);
    });

    /** The link an element given an address renders. */
    function link(element: Element): HTMLAnchorElement {
        const found = element.shadowRoot?.querySelector('a');

        if (!(found instanceof HTMLAnchorElement)) {
            throw new Error('the component rendered no link');
        }

        return found;
    }

    /** A task and the update after it, so a click the element acts on a task later has been. */
    async function settled(element: UiButton): Promise<void> {
        await turn();
        await element.updateComplete;
    }

    /** A frame, by which the page has settled where its focus is. */
    async function frame(): Promise<void> {
        await new Promise((resolve) => {
            requestAnimationFrame(resolve);
        });
    }

    it("renders a link in its button's place where it has an address, under the button's class and part", async () => {
        const element = await mount(
            '<ui-button href="#invoices" variant="danger">Invoices</ui-button>',
        );
        const anchor = link(element);

        expect(element.shadowRoot?.querySelector('button'), 'no button beside it').toBeNull();
        expect(anchor.getAttribute('href')).toBe('#invoices');
        expect(anchor.className).toBe('primary danger');
        expect(anchor.getAttribute('part')).toBe('button');
        expect(anchor.hasAttribute('role'), 'a link by its own role').toBe(false);
        expect(anchor.hasAttribute('tabindex'), 'reached as a link is').toBe(false);
        expect(anchor.hasAttribute('aria-disabled')).toBe(false);
        expect(element.getAttribute('href'), 'reflected').toBe('#invoices');
    });

    it('is a button with no address or an empty one, and follows an address written later', async () => {
        const plain = await mount('<ui-button>Save</ui-button>');

        expect(plain.href, 'none').toBeNull();
        expect(plain.hasAttribute('href'), 'and nothing reflected').toBe(false);
        expect(inner(plain).hasAttribute('href'), 'nor written on its button').toBe(false);

        const empty = await mount('<ui-button href="">Save</ui-button>');

        expect(inner(empty).localName, 'an empty address').toBe('button');

        plain.href = '#later';
        await plain.updateComplete;

        expect(link(plain).getAttribute('href')).toBe('#later');
        expect(plain.getAttribute('href'), 'reflected').toBe('#later');

        plain.href = null;
        await plain.updateComplete;

        expect(inner(plain).localName, 'a button again').toBe('button');
        expect(plain.hasAttribute('href')).toBe(false);
    });

    it('follows its address on a click and on Enter, and not on Space, as the platform follows a link', async () => {
        const element = await mount('<ui-button href="#clicked">Go</ui-button>');

        await userEvent.click(link(element));

        expect(location.hash, 'a click').toBe('#clicked');

        element.href = '#entered';
        await element.updateComplete;
        link(element).focus();
        await userEvent.keyboard('{Enter}');

        expect(location.hash, 'Enter').toBe('#entered');

        element.href = '#spaced';
        await element.updateComplete;
        link(element).focus();
        await userEvent.keyboard(' ');

        expect(location.hash, 'Space').toBe('#entered');
    });

    it('acts on no form, whatever its type', async () => {
        const form = await inForm(`
            <input name="a" value="1" />
            <ui-button id="sends" href="#sent">Send</ui-button>
            <ui-button id="clears" href="#cleared" type="reset">Clear</ui-button>
        `);

        field(form).value = 'changed';

        expect(
            await acted(form, async () => {
                await userEvent.click(link(byId(form, 'sends')));
                await userEvent.click(link(byId(form, 'clears')));
            }),
        ).toEqual([]);
        expect(field(form).value, 'as the reader left it').toBe('changed');
    });

    it('turns as no toggle: says no pressed state, is drawn by its variant, and a click turns nothing', async () => {
        const element = await mount(
            '<ui-button href="#bold" toggle pressed variant="secondary">Bold</ui-button>',
        );
        const heard: Event[] = [];

        element.addEventListener('change', (event) => {
            heard.push(event);
        });

        expect(link(element).hasAttribute('aria-pressed')).toBe(false);
        expect(link(element).className, 'its variant, where a pressed toggle is a primary').toBe(
            'secondary',
        );

        await userEvent.click(link(element));
        await settled(element);

        expect(element.pressed, 'as it was').toBe(true);
        expect(heard).toEqual([]);
    });

    it('is the disabled button where it is disabled, by its attribute or a fieldset, a link having no state for it', async () => {
        const element = await mount('<ui-button href="#next" disabled>Next</ui-button>');

        expect(inner(element).disabled).toBe(true);
        expect(element.shadowRoot?.querySelector('a'), 'no link').toBeNull();

        element.disabled = false;
        await element.updateComplete;

        expect(link(element).getAttribute('href'), 'a link again').toBe('#next');

        const fieldset = document.createElement('fieldset');

        fieldset.disabled = true;
        document.body.append(fieldset);
        fieldset.append(element);
        await element.updateComplete;

        expect(inner(element).disabled, 'in a disabled fieldset').toBe(true);
    });

    it.each(['aria-disabled="true"', 'busy'])(
        'stays a link without its address while it refuses a press, %s, named a link and kept in the tab order',
        async (state) => {
            const element = await mount(`<ui-button href="#refused" ${state}>Next</ui-button>`);
            const anchor = link(element);
            const before = location.hash;
            let heard = 0;
            const hear = (): void => {
                heard += 1;
            };

            expect(anchor.hasAttribute('href'), 'no address').toBe(false);
            expect(anchor.getAttribute('role')).toBe('link');
            expect(anchor.getAttribute('tabindex')).toBe('0');
            expect(anchor.getAttribute('aria-disabled')).toBe('true');

            await userEvent.tab();

            expect(element.shadowRoot?.activeElement, 'reached by the keys').toBe(anchor);

            document.addEventListener('click', hear);

            try {
                // The pointer's own press and release: Playwright's click waits on a control marked
                // aria-disabled as on a disabled one, and never clicks.
                await press(anchor, true);
                await press(anchor, false);
                await userEvent.keyboard('{Enter}');
            } finally {
                document.removeEventListener('click', hear);
            }

            expect(location.hash, 'followed nowhere').toBe(before);
            expect(heard, 'and no click reached the page').toBe(0);
        },
    );

    it('takes no role and no stop of its own on a button that refuses a press', async () => {
        const element = await mount('<ui-button busy>Save</ui-button>');

        expect(inner(element).hasAttribute('role')).toBe(false);
        expect(inner(element).hasAttribute('tabindex')).toBe(false);
    });

    it('keeps the focus as it comes to refuse a press and as it lets go', async () => {
        const element = await mount('<ui-button href="#go">Go</ui-button>');
        const anchor = link(element);

        await userEvent.tab();

        expect(element.shadowRoot?.activeElement, 'reached').toBe(anchor);

        element.busy = true;
        await element.updateComplete;
        await frame();

        expect(element.shadowRoot?.activeElement, 'busy').toBe(anchor);
        expect(link(element), 'the same link').toBe(anchor);

        element.busy = false;
        await element.updateComplete;
        await frame();

        expect(element.shadowRoot?.activeElement, 'let go').toBe(anchor);
        expect(anchor.getAttribute('href'), 'its address back').toBe('#go');
    });

    it('says what it is the current one of on the link or the button it renders, and nothing on itself', async () => {
        const plain = await mount('<ui-button>Save</ui-button>');

        expect(plain.current, 'none').toBeNull();
        expect(plain.hasAttribute('current'), 'and nothing reflected').toBe(false);
        expect(inner(plain).hasAttribute('aria-current'), 'nor said').toBe(false);

        const element = await mount('<ui-button href="#page-2" current="page">2</ui-button>');

        expect(link(element).getAttribute('aria-current')).toBe('page');
        expect(element.hasAttribute('aria-current'), 'nothing on the element').toBe(false);
        expect(element.getAttribute('current'), 'reflected').toBe('page');

        element.href = null;
        element.current = 'step';
        await element.updateComplete;

        expect(inner(element).getAttribute('aria-current'), 'on the button').toBe('step');

        element.current = '';
        await element.updateComplete;

        expect(inner(element).hasAttribute('aria-current'), 'empty').toBe(false);

        element.current = null;
        await element.updateComplete;

        expect(inner(element).hasAttribute('aria-current'), 'none').toBe(false);
        expect(element.hasAttribute('current'), 'and nothing reflected').toBe(false);
    });

    it('presses nothing by Space, which follows no link, where a pointer and Enter press it', async () => {
        const element = await mount('<ui-button href="#x">Go</ui-button>');

        element.style.setProperty('--ui-motion-press-fill', 'ripple');
        element.style.setProperty('--ui-motion-press-move', 'shatter');

        const anchor = link(element);
        const box = anchor.getBoundingClientRect();
        const at = { clientX: box.left + box.width / 4, clientY: box.top + box.height / 2 };

        anchor.dispatchEvent(
            new KeyboardEvent('keydown', { key: ' ', bubbles: true, composed: true }),
        );

        expect(anchor.hasAttribute('data-ripple'), 'no ripple by Space').toBe(false);
        expect(anchor.style.filter, 'and no shatter').toBe('');

        anchor.dispatchEvent(
            new PointerEvent('pointerdown', { bubbles: true, composed: true, button: 0, ...at }),
        );

        try {
            expect(
                anchor.style.getPropertyValue('--ui-fx-ripple-x'),
                'a ripple by the pointer',
            ).toBe('25%');
            expect(anchor.style.filter, 'and the shatter').toBe('url("#ui-break")');
        } finally {
            window.dispatchEvent(new PointerEvent('pointerup', at));
        }

        anchor.dispatchEvent(
            new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, composed: true }),
        );

        expect(anchor.style.getPropertyValue('--ui-fx-ripple-x'), 'and by Enter').toBe('50%');
    });

    it('hands the sentence a tooltip gives it to the link it renders', async () => {
        const host = document.createElement('div');

        host.style.marginBlockStart = '120px';
        host.innerHTML = `
            <ui-tooltip>
                <ui-button href="#help">Help</ui-button>
                <span slot="tip">Opens the help in this tab.</span>
            </ui-tooltip>
        `;
        document.body.append(host);

        const element = only(host);

        await element.updateComplete;
        await settled(element);

        const described = link(element).getAttribute('aria-describedby');

        expect(described).toBe('description');
        expect(element.shadowRoot?.getElementById(String(described))?.textContent).toBe(
            'Opens the help in this tab.',
        );

        await expectAccessible(host);
    });

    it.each(['primary', 'secondary', 'danger'])(
        'is drawn as a %s button is, under text a page hands down',
        async (variant) => {
            const host = document.createElement('p');

            // Every text property a button takes none of from the page, set to one it would show.
            host.style.cssText =
                'letter-spacing: 0.2em; word-spacing: 0.5em; text-transform: uppercase; text-indent: 2em; text-shadow: 1px 1px red; text-decoration: underline; text-align: end';
            host.innerHTML = `
                <ui-button variant="${variant}">Save</ui-button>
                <ui-button variant="${variant}" href="#x">Save</ui-button>
            `;
            document.body.append(host);

            const [button, linked] = Array.from(host.querySelectorAll('ui-button'));

            if (button === undefined || linked === undefined) {
                throw new Error('the fixture holds two buttons');
            }

            await button.updateComplete;
            await linked.updateComplete;

            const ours = getComputedStyle(inner(button));
            const theirs = getComputedStyle(link(linked));
            // The platform's look, which the sheet's own fill and edge stand in for on both.
            const differ = Array.from(ours).filter(
                (property) =>
                    property !== 'appearance' &&
                    ours.getPropertyValue(property) !== theirs.getPropertyValue(property),
            );

            expect(differ).toEqual([]);
        },
    );

    it("draws a link in LinkText in forced colours, as the mode draws any link, and the current one in the system's highlight", async () => {
        await cdp().send('Emulation.setEmulatedMedia', {
            features: [{ name: 'forced-colors', value: 'active' }],
        });

        try {
            const plain = await mount('<ui-button variant="secondary" href="#x">Next</ui-button>');
            const current = await mount('<ui-button href="#x" current="page">2</ui-button>');
            const not = await mount(
                '<ui-button variant="secondary" href="#x" current="false">3</ui-button>',
            );
            const reference = document.createElement('div');

            reference.style.color = 'LinkText';
            reference.style.background = 'Highlight';
            document.body.append(reference);

            const linkText = getComputedStyle(reference).color;
            const highlight = getComputedStyle(reference).backgroundColor;

            reference.style.color = 'HighlightText';

            const highlightText = getComputedStyle(reference).color;

            expect(getComputedStyle(link(plain)).color, 'a link').toBe(linkText);
            expect(getComputedStyle(link(current)).backgroundColor, 'the current one').toBe(
                highlight,
            );
            expect(getComputedStyle(link(current)).color).toBe(highlightText);
            expect(getComputedStyle(link(not)).backgroundColor, 'one that is not').not.toBe(
                highlight,
            );

            current.href = null;
            await current.updateComplete;

            expect(background(current), 'the current button').toBe(highlight);
        } finally {
            await cdp().send('Emulation.setEmulatedMedia', { features: [] });
        }
    });

    it.each([
        ['a link', '<ui-button href="#invoices" variant="secondary">Invoices</ui-button>'],
        ['the current one', '<ui-button href="#page-2" current="page">2</ui-button>'],
        [
            'one marked aria-disabled',
            '<ui-button href="#next" aria-disabled="true">Next</ui-button>',
        ],
        ['a busy one', '<ui-button href="#next" busy>Next</ui-button>'],
        ['a disabled one', '<ui-button href="#next" disabled>Next</ui-button>'],
        ['a current button', '<ui-button current="page">2</ui-button>'],
    ])('has no accessibility violations as %s', async (_state, markup) => {
        await expectAccessible(markup);
    });
});

/**
 * The button's effects, which a link takes as the button does.
 *
 * Measured against the button rather than asserted value by value, as the menu's trigger is: one
 * sheet draws both, so the check is that the link is drawn as the button is in every state, and the
 * tests above and below pin what the button draws.
 */
describe("the button's effects, which a link takes as the button does", () => {
    /** Where the page was before a press followed a link. */
    const address = location.href;

    afterEach(() => {
        history.replaceState(history.state, '', address);
    });

    /**
     * Every duration the sheet's effects move over, taken out so a read is where an effect lands.
     * Never for a script's effect, whose time of nothing is the collapse's.
     */
    const stilled = {
        '--ui-duration-effect': '0s',
        '--ui-duration-state': '0s',
        '--ui-duration-flourish': '0s',
    } as const;

    /** The colours and lights a theme gives, retuned so each effect shows wherever it draws. */
    const tuned = {
        ...stilled,
        '--ui-elevation-control': '0 0 0 1px currentColor',
        '--ui-elevation-control-hover': '0 0 0 2px currentColor',
        '--ui-color-border-button': 'rgb(1, 2, 3)',
        '--ui-color-border-button-hover': 'rgb(4, 5, 6)',
        '--ui-color-surface-control': 'rgb(250, 250, 250)',
        '--ui-color-hover': 'rgb(7, 8, 9)',
        '--ui-color-pressed': 'rgb(10, 11, 12)',
        '--ui-color-accent': 'rgb(0, 0, 255)',
        '--ui-backdrop-raised': 'blur(3px)',
    } as const;

    /** The pointer far off in a corner, where it is over nothing a test drew. */
    async function parkPointer(): Promise<void> {
        await cdp().send('Input.dispatchMouseEvent', {
            type: 'mouseMoved',
            x: 1,
            y: 1,
            buttons: 0,
        });
    }

    /** Mounts `markup` with the effects `choices` names, and the tokens `tokens` sets. */
    async function chosen(
        markup: string,
        choices: Readonly<Record<string, string>>,
        tokens: Readonly<Record<string, string>> = {},
    ): Promise<UiButton> {
        const element = await mount(markup);

        for (const [name, value] of Object.entries(tokens)) {
            element.style.setProperty(name, value);
        }

        for (const [moment, effect] of Object.entries(choices)) {
            element.style.setProperty(`--ui-motion-${moment}`, effect);
        }

        return element;
    }

    /** The control a button renders: its link, or its button. */
    function control(element: UiButton): HTMLElement {
        const found = element.shadowRoot?.querySelector<HTMLElement>('a, button');

        if (found === null || found === undefined) {
            throw new Error('the component rendered no control');
        }

        return found;
    }

    /** What the effects paint on a control as it is now: on it, and on its two layers. */
    function painted(target: HTMLElement): readonly string[] {
        const own = getComputedStyle(target);
        const before = getComputedStyle(target, '::before');
        const after = getComputedStyle(target, '::after');

        return [
            own.backgroundColor,
            own.color,
            own.boxShadow,
            own.translate,
            own.scale,
            own.transform,
            own.backdropFilter,
            own.animationName,
            own.isolation,
            before.boxShadow,
            after.boxShadow,
            after.borderTopColor,
            after.backgroundImage,
            after.animationName,
            after.zIndex,
            ...layered(target),
        ];
    }

    /**
     * What they paint on the layers its edge is drawn on, the pointer's and the focus's, and where the
     * span it answers over is.
     */
    function layered(target: HTMLElement): readonly string[] {
        const edge = target.querySelector('.edge');
        const span = target.querySelector('.edge > span');
        const focal = target.querySelector('.focal');

        if (edge === null || span === null || focal === null) {
            throw new Error('the control rendered no layer for its edge');
        }

        const { content, opacity, backgroundImage, backgroundSize } = getComputedStyle(
            edge,
            '::before',
        );
        const { translate, scale, clipPath } = getComputedStyle(span);
        const under = getComputedStyle(edge, '::after');
        const over = getComputedStyle(focal, '::before');
        const round = getComputedStyle(focal, '::after');

        return [
            over.content,
            over.opacity,
            over.backgroundImage,
            over.backgroundSize,
            round.content,
            round.backgroundImage,
            round.boxShadow,
            content,
            opacity,
            backgroundImage,
            backgroundSize,
            translate,
            scale,
            clipPath,
            under.content,
            under.backgroundImage,
            under.boxShadow,
        ];
    }

    /** What a control's effects paint at rest, under the pointer, at the focus and pressed. */
    async function states(target: HTMLElement): Promise<readonly (readonly string[])[]> {
        // What loops is held at one place of its round, so both controls are read there: a hue goes
        // on turning between two reads, and a button that breathes is never still enough for the
        // driver to bring the pointer to it.
        const hold = (): void => {
            for (const animation of target.getAnimations({ subtree: true })) {
                if (animation instanceof CSSAnimation) {
                    animation.pause();
                    animation.currentTime = 400;
                }
            }
        };

        hold();

        const rest = painted(target);

        await userEvent.hover(target);

        const hovered = painted(target);

        await parkPointer();
        await userEvent.tab();
        hold();

        const focused = painted(target);

        target.blur();
        await press(target, true);

        const held = painted(target);

        await press(target, false);
        await parkPointer();

        return [rest, hovered, focused, held];
    }

    it.each([
        [
            "the default theme's taste",
            {
                'hover-shadow': 'raise',
                'focus-move': 'lift',
                'focus-shadow': 'raise',
                'press-move': 'squish',
                'press-shadow': 'sink',
            },
        ],
        [
            "Matrix's",
            {
                'hover-fill': 'tint',
                'hover-shadow': 'glow',
                'focus-fill': 'highlight',
                'focus-shadow': 'burst',
                'press-fill': 'none',
            },
        ],
        [
            "Glass's",
            {
                'focus-move': 'none',
                'focus-fill': 'shimmer',
                'focus-shadow': 'inner',
                'press-move': 'spring',
            },
        ],
        [
            'none for every moment a theme answers',
            {
                'hover-fill': 'none',
                'hover-shadow': 'none',
                'hover-border': 'none',
                'press-fill': 'none',
            },
        ],
        [
            'what holds while the pointer rests',
            {
                'hover-fill': 'blur',
                'hover-move': 'lift',
                'hover-shadow': 'inner',
                'hover-border': 'trace',
            },
        ],
        [
            'the rest of it, and a press that squeezes',
            {
                'hover-move': 'zoom',
                'hover-shadow': 'halo',
                'hover-border': 'sweep',
                'press-move': 'squish',
            },
        ],
        [
            'what the pointer keeps going',
            {
                'hover-fill': 'flood',
                'hover-move': 'magnetic',
                'hover-shadow': 'neon',
                'hover-border': 'rainbow',
            },
        ],
        [
            'the rest of that',
            {
                'hover-fill': 'shimmer',
                'hover-move': 'breathe',
                'hover-shadow': 'breathe',
                'hover-border': 'comet',
            },
        ],
        [
            'what the focus keeps going until it settles',
            {
                'focus-fill': 'flood',
                'focus-move': 'breathe',
                'focus-shadow': 'neon',
                'focus-border': 'rainbow',
            },
        ],
        [
            'the rest of that, from the middle',
            { 'focus-fill': 'spotlight', 'focus-shadow': 'breathe', 'focus-border': 'comet' },
        ],
    ])('draws a link as the button, in each variant, under %s', async (_whose, choices) => {
        for (const variant of ['primary', 'secondary', 'danger']) {
            const linked = await chosen(
                `<ui-button variant="${variant}" href="#x">Save</ui-button>`,
                choices,
                tuned,
            );
            const mine = await states(control(linked));

            linked.remove();

            const button = await chosen(
                `<ui-button variant="${variant}">Save</ui-button>`,
                choices,
                tuned,
            );
            const theirs = await states(control(button));

            button.remove();

            expect(control(linked).localName, 'a link').toBe('a');
            expect(mine, variant).toEqual(theirs);
        }
    });

    it.each([
        ['hover-fill', 'spotlight', ['--ui-fx-follow']],
        ['press-move', 'shatter', ['--ui-fx-press', '--ui-fx-press-time', '--ui-fx-press-curve']],
        ['press-move', 'split', ['--ui-fx-press', '--ui-fx-press-time', '--ui-fx-press-curve']],
        ['press-fill', 'ripple', ['--ui-fx-ripple-press', '--ui-fx-ripple-curve']],
        ['press-shadow', 'sparks', ['--ui-fx-throw', '--ui-fx-throw-time']],
        ['press-shadow', 'burst', ['--ui-fx-play-press']],
        ['press-move', 'rubber', ['--ui-fx-play-click']],
        ['hover-fill', 'ripple', ['--ui-fx-ripple-enter', '--ui-fx-ripple-curve']],
        ['hover-fill', 'flood', ['--ui-fx-flood-enter']],
        ['hover-move', 'tilt', ['--ui-fx-follow']],
        ['hover-move', 'rubber', ['--ui-fx-play-enter']],
        ['hover-border', 'bloom', ['--ui-fx-play-enter']],
    ])(
        'hands the scripts what the button hands them, where %s is %s',
        async (moment, effect, names) => {
            const handed = (element: UiButton): readonly string[] =>
                names.map((name) => getComputedStyle(control(element)).getPropertyValue(name));
            const linked = await chosen('<ui-button href="#x">Save</ui-button>', {
                [moment]: effect,
            });
            const button = await chosen('<ui-button>Save</ui-button>', { [moment]: effect });

            expect(
                handed(linked).every((value) => value !== ''),
                'something handed',
            ).toBe(true);
            expect(handed(linked)).toEqual(handed(button));
        },
    );

    it.each([
        ['focus-move', 'rubber', '--ui-fx-play-focus'],
        ['focus-border', 'bloom', '--ui-fx-play-focus'],
        ['focus-fill', 'ripple', '--ui-fx-ripple-focus'],
        ['focus-fill', 'flood', '--ui-fx-flood-focus'],
        ['focus-move', 'breathe', '--ui-fx-play-stay'],
        ['focus-shadow', 'neon', '--ui-fx-play-stay'],
        ['focus-border', 'comet', '--ui-fx-play-stay'],
    ])(
        'hands the scripts what the button hands them at the focus, where %s is %s',
        async (moment, effect, name) => {
            const handed = async (markup: string): Promise<string> => {
                const element = await chosen(markup, { [moment]: effect });

                await userEvent.tab();

                const value = getComputedStyle(control(element)).getPropertyValue(name);

                element.remove();

                return value;
            };
            const linked = await handed('<ui-button href="#x">Save</ui-button>');

            expect(linked, 'something handed').not.toBe('');
            expect(linked).toBe(await handed('<ui-button>Save</ui-button>'));
        },
    );

    it.each(['glide', 'glitch', 'refocus', 'trace'])(
        'hands the ring what the button hands it at the focus, where the ring is %s',
        async (effect) => {
            const handed = async (element: UiButton): Promise<readonly string[]> => {
                await userEvent.tab();

                const styles = getComputedStyle(control(element));

                return ['', '-time', '-curve'].map((name) =>
                    styles.getPropertyValue(`--ui-fx-ring${name}`),
                );
            };
            const linked = await chosen('<ui-button href="#x">Save</ui-button>', {
                'focus-ring': effect,
            });
            const mine = await handed(linked);

            linked.remove();

            const button = await chosen('<ui-button>Save</ui-button>', { 'focus-ring': effect });

            expect(mine[0], 'the ring chosen').toBe(effect);
            expect(mine).toEqual(await handed(button));
        },
    );

    it('hands the engine the link, which lights its band where the pointer is', async () => {
        const linked = await chosen('<ui-button href="#x">Save</ui-button>', {
            'hover-border': 'edge',
        });
        const target = control(linked);

        await pointTo(target, 20, 10);

        try {
            expect(target.style.getPropertyValue('--ui-fx-pointer-near')).toBe('1');
        } finally {
            // Far off, so the engine lets go of the link before the next test.
            document.dispatchEvent(
                new PointerEvent('pointermove', { clientX: -10000, clientY: -10000 }),
            );
            await new Promise((resolve) => {
                requestAnimationFrame(resolve);
            });
        }
    });
});

describe('the interaction states', () => {
    it.each([
        ['primary', '<ui-button>Save</ui-button>'],
        ['secondary', '<ui-button variant="secondary">Cancel</ui-button>'],
    ])('answers a pointer, as a %s button', async (_variant, markup) => {
        const element = await mount(markup);
        const resting = background(element);

        await userEvent.hover(inner(element));

        expect(background(element)).not.toBe(resting);
    });

    it.each([
        ['primary', '<ui-button>Save</ui-button>'],
        ['secondary', '<ui-button variant="secondary">Cancel</ui-button>'],
    ])('goes further under a press than under a hover, as a %s button', async (_v, markup) => {
        const element = await mount(markup);

        await userEvent.hover(inner(element));
        const hovered = background(element);

        await press(inner(element), true);

        expect(background(element)).not.toBe(hovered);
    });

    it('ignores a pointer while disabled, which is the :not(:disabled) guard', async () => {
        // A disabled button matches :hover and :active — measured, and the reason the
        // guard is written rather than left to source order. Without it the button lights
        // up under a pointer that cannot activate it.
        const element = await mount('<ui-button disabled>Unavailable</ui-button>');
        const resting = background(element);

        await userEvent.hover(inner(element));

        expect(background(element), 'hovered').toBe(resting);

        await press(inner(element), true);

        expect(background(element), 'pressed').toBe(resting);
    });

    it('pairs hover with focus, both or neither', () => {
        // A component that reacts to the mouse and not to the keyboard is the classic way
        // an effect becomes an exclusion. Layer 1 states the pairing as a review rule; this
        // is the check under it, and the nine components still queued inherit both.
        expect(styleText()).toContain(':hover');
        expect(styleText()).toContain(':focus-visible');
    });

    it('guards every interaction rule against a button that cannot be used, over the whole sheet', () => {
        // The behavioural half is asserted above, on this button. This half is structural
        // and reaches the rules a later variant might add: ordering does not save them,
        // because the disabled rule sets different properties and never collides. The guard
        // is read as one name, so the pattern walks a selector that holds it.
        const guard = ":not(:disabled, [aria-disabled='true'])";
        const rules = [
            ...styleText()
                .replaceAll(guard, ':usable')
                // Every rule that draws the button draws the link it renders in its place too.
                .replaceAll(':is(button, a)', 'button')
                .matchAll(/button[a-z.\-:()]*:(?:hover|active)/g),
        ];

        for (const [rule] of rules) {
            expect(rule, rule).toContain(':usable');
        }

        expect(rules.length, 'and there are some to guard').toBeGreaterThan(0);

        // And every effect drawn for the focus, which a button marked aria-disabled still takes,
        // where its own ring, which is no effect, is drawn whatever the button is.
        const focused = [
            ...String(buttonEffects('button'))
                .replaceAll(guard, ':usable')
                .matchAll(/button[a-z.\-:()]*:focus-visible/g),
        ];

        for (const [rule] of focused) {
            expect(rule, rule).toContain(':usable');
        }

        expect(focused.length, 'and there are some of those').toBeGreaterThan(0);
    });

    it('moves the colour over the state duration, and moves nothing else', async () => {
        const element = await mount('<ui-button>Save</ui-button>');
        const styles = getComputedStyle(inner(element));

        // The focus ring is deliberately absent from the transition: delaying the
        // affordance that says *this is where you are* is the opposite of its purpose.
        expect(styles.transitionProperty).toBe('background-color');
        expect(styles.transitionDuration).toBe('0.15s');
    });

    it('owns the tap highlight, so the pressed colour is what a finger sees', async () => {
        // Measured off Chromium before this was written: WebKit paints 40% black on tap
        // and Chromium under a phone viewport paints the Android blue, both over whatever
        // the component decided. The component now has a pressed state of its own, which
        // is the only reason turning the wash off is a fix rather than a removal.
        const element = await mount('<ui-button>Save</ui-button>');
        const highlight = getComputedStyle(inner(element)).getPropertyValue(
            '-webkit-tap-highlight-color',
        );

        expect(highlight).toBe('rgba(0, 0, 0, 0)');
    });

    it('lands on the pressed colour with no transition at all', async () => {
        // A press is over in about 100ms, so an entering transition of 150ms would finish
        // after the finger has left and the pressed colour would never be seen.
        const element = await mount('<ui-button>Save</ui-button>');

        await press(inner(element), true);

        expect(getComputedStyle(inner(element)).transitionDuration).toBe('0s');
    });
});

/**
 * The playground's gate. A story that stops compiling or stops rendering fails here rather
 * than on the deploy, which runs after the required check.
 */
/**
 * RFC 0006's first rollout step. An `aria-describedby` written in the host's tree cannot
 * name a node in this shadow root — one IDREF, one tree scope — so `<ui-tooltip>` hands the
 * sentence over instead and this element renders it where the reference resolves.
 *
 * `<ui-button>` is the element the proposal chose to prove it on: it is the one with no
 * supplementary text of any kind today, so there is nothing here to regress.
 */
/**
 * The glow a theme lights a control with, drawn on a layer over the button: a theme writes
 * it in `currentColor`, and the button's own colour is its label.
 */
describe('the glow a theme lights', () => {
    const glow = '0 0 0 1px currentColor';
    const variants = [
        ['primary', '<ui-button>Save</ui-button>'],
        ['secondary', '<ui-button variant="secondary">Cancel</ui-button>'],
    ] as const;

    /** What the layer the glow is drawn on computes to. */
    function lit(element: UiButton): CSSStyleDeclaration {
        return getComputedStyle(inner(element), '::before');
    }

    beforeEach(async () => {
        // Off every button, so a resting read is not a hovered one.
        await cdp().send('Input.dispatchMouseEvent', {
            type: 'mouseMoved',
            x: 1,
            y: 1,
            buttons: 0,
        });
    });

    it.each(variants)('lights nothing on a %s button by default', async (_variant, markup) => {
        const element = await mount(markup);

        expect(lit(element).boxShadow).toBe('none');
    });

    it.each(variants)(
        'lights a %s button in the accent, against its boundary',
        async (_v, markup) => {
            const element = await mount(markup);

            element.style.setProperty('--ui-elevation-control', glow);
            element.style.setProperty('--ui-color-accent', 'rgb(1, 2, 3)');
            element.style.setProperty('--ui-radius', '11px');

            expect(lit(element).boxShadow).toBe('rgb(1, 2, 3) 0px 0px 0px 1px');
            // Over the whole button, its border included, and at its corner.
            expect(lit(element).position).toBe('absolute');
            expect(lit(element).top).toBe('-1px');
            expect(lit(element).left).toBe('-1px');
            expect(lit(element).borderTopLeftRadius).toBe('11px');
        },
    );

    it('lights to the hover glow under the pointer, the resting one until a theme says', async () => {
        const element = await mount('<ui-button>Save</ui-button>');

        element.style.setProperty('--ui-elevation-control', glow);
        element.style.setProperty('--ui-color-accent', 'rgb(1, 2, 3)');
        await userEvent.hover(inner(element));

        expect(lit(element).boxShadow).toBe('rgb(1, 2, 3) 0px 0px 0px 1px');

        element.style.setProperty('--ui-elevation-control-hover', '0 0 0 2px currentColor');

        expect(lit(element).boxShadow).toBe('rgb(1, 2, 3) 0px 0px 0px 2px');
    });

    it('lights nothing that cannot be used, under the pointer or not', async () => {
        const element = await mount('<ui-button disabled>Save</ui-button>');

        element.style.setProperty('--ui-elevation-control', glow);

        expect(lit(element).boxShadow).toBe('none');

        await userEvent.hover(inner(element));

        expect(lit(element).boxShadow).toBe('none');
    });
});

/**
 * The edge, which is drawn on a layer of its own in the variant's colour, and the lift a theme
 * gives a button on the same layer. Read back from a retuned name, as every token here is.
 */
describe('the edge, and the lift a theme gives', () => {
    /** What the layer the edge is drawn on computes to. */
    function edged(element: UiButton): CSSStyleDeclaration {
        return getComputedStyle(inner(element), '::after');
    }

    beforeEach(async () => {
        // Off every button, so a resting read is not a hovered one.
        await cdp().send('Input.dispatchMouseEvent', {
            type: 'mouseMoved',
            x: 1,
            y: 1,
            buttons: 0,
        });
    });

    it('edges a secondary button in its text and a primary in nothing, as before', async () => {
        const secondary = await mount('<ui-button variant="secondary">Cancel</ui-button>');
        secondary.style.setProperty('--ui-color-text', 'rgb(1, 2, 3)');
        const primary = await mount('<ui-button>Save</ui-button>');

        expect(edged(secondary).borderTopColor).toBe('rgb(1, 2, 3)');
        expect(edged(primary).borderTopColor).toBe('rgba(0, 0, 0, 0)');
        // Over the button's own border, which it keeps transparent as room.
        expect(edged(secondary).top).toBe('-1px');
        expect(edged(secondary).borderTopWidth).toBe('1px');
        expect(edged(secondary).borderTopStyle).toBe('solid');
        expect(edged(secondary).position).toBe('absolute');
        expect(getComputedStyle(inner(secondary)).borderTopColor).toBe('rgba(0, 0, 0, 0)');
    });

    it.each([
        ['primary', '<ui-button>Save</ui-button>'],
        ['secondary', '<ui-button variant="secondary">Cancel</ui-button>'],
    ])('takes the edge, and the lift, from the host on a %s button', async (_v, markup) => {
        const element = await mount(markup);
        element.style.setProperty('--ui-color-border-button', 'rgb(1, 2, 3)');
        element.style.setProperty('--ui-elevation-button', 'rgb(4, 5, 6) 0px 1px 3px 0px');
        element.style.setProperty('--ui-radius', '11px');

        expect(edged(element).borderTopColor).toBe('rgb(1, 2, 3)');
        expect(edged(element).boxShadow).toBe('rgb(4, 5, 6) 0px 1px 3px 0px');
        expect(edged(element).borderTopLeftRadius).toBe('11px');
    });

    it('lifts nothing by default', async () => {
        const element = await mount('<ui-button>Save</ui-button>');

        expect(edged(element).boxShadow).toBe('none');
    });

    it('moves the edge with the motion the host sets', async () => {
        const element = await mount('<ui-button variant="secondary">Cancel</ui-button>');
        element.style.setProperty('--ui-duration-state', '0.4s');
        element.style.setProperty('--ui-easing-state', 'linear');

        expect(edged(element).transitionProperty).toBe('border-color');
        expect(edged(element).transitionDuration).toBe('0.4s');
        expect(edged(element).transitionTimingFunction).toBe('linear');
    });

    it('goes to the edge a theme gives the pointer, and stays put until one does', async () => {
        const element = await mount('<ui-button variant="secondary">Cancel</ui-button>');
        element.style.setProperty('--ui-color-border-button', 'rgb(1, 2, 3)');
        element.style.setProperty('--ui-duration-state', '0s');
        await userEvent.hover(inner(element));

        expect(edged(element).borderTopColor, 'the resting edge').toBe('rgb(1, 2, 3)');

        element.style.setProperty('--ui-color-border-button-hover', 'rgb(7, 8, 9)');

        expect(edged(element).borderTopColor, 'the edge under the pointer').toBe('rgb(7, 8, 9)');
    });

    it('moves no edge on a button that cannot be used', async () => {
        const element = await mount('<ui-button variant="secondary" disabled>Cancel</ui-button>');
        element.style.setProperty('--ui-color-border-button', 'rgb(1, 2, 3)');
        element.style.setProperty('--ui-color-border-button-hover', 'rgb(7, 8, 9)');
        element.style.setProperty('--ui-duration-state', '0s');
        await userEvent.hover(inner(element), { force: true });

        expect(edged(element).borderTopColor).toBe('rgb(1, 2, 3)');
    });

    it("fills a secondary button with the controls' own fill", async () => {
        const element = await mount('<ui-button variant="secondary">Cancel</ui-button>');
        element.style.setProperty('--ui-color-surface-control', 'rgb(1, 2, 3, 0.2)');

        expect(background(element)).toBe('rgba(1, 2, 3, 0.2)');
    });
});

describe('the description a tooltip hands over', () => {
    /** Dispatches the handoff the way `<ui-tooltip>` does, and reports whether it was taken. */
    function hand(element: UiButton, detail: unknown): boolean {
        return !element.dispatchEvent(new CustomEvent('ui-describe', { detail, cancelable: true }));
    }

    it('renders the sentence where its own control can reach it', async () => {
        const element = await mount('<ui-button>Save</ui-button>');

        expect(inner(element).hasAttribute('aria-describedby'), 'bare until handed').toBe(false);

        expect(hand(element, 'Saves without closing the dialog.'), 'taken').toBe(true);
        await element.updateComplete;

        const described = inner(element).getAttribute('aria-describedby');
        const carrier = element.shadowRoot?.getElementById(String(described));

        expect(described).toBe('description');
        expect(carrier?.textContent).toBe('Saves without closing the dialog.');
    });

    it('does not paint the sentence, because the tip is already showing it', async () => {
        const element = await mount('<ui-button>Save</ui-button>');
        const before = element.getBoundingClientRect().width;

        hand(element, 'Saves without closing the dialog, which is a long sentence.');
        await element.updateComplete;

        const carrier = element.shadowRoot?.getElementById('description');

        expect(carrier?.getBoundingClientRect().width).toBeLessThanOrEqual(1);
        expect(element.getBoundingClientRect().width, 'the button did not grow').toBe(before);
    });

    it('takes the description away when the sentence is withdrawn', async () => {
        // The withdrawal is the same event carrying the empty string, because `detail` is
        // a string whose empty value means absent — the shape `help` and `error` have.
        const element = await mount('<ui-button>Save</ui-button>');

        hand(element, 'Saves.');
        await element.updateComplete;

        expect(hand(element, ''), 'the withdrawal is taken too').toBe(true);
        await element.updateComplete;

        expect(inner(element).hasAttribute('aria-describedby')).toBe(false);
        expect(element.shadowRoot?.getElementById('description')).toBeNull();
    });

    it('leaves a payload that is not a sentence unclaimed', async () => {
        // Unclaimed rather than accepted and ignored: the dispatch's return value is the
        // whole of the advertisement, so a malformed handoff has to read as a refusal.
        const element = await mount('<ui-button>Save</ui-button>');

        expect(hand(element, 42)).toBe(false);
        await element.updateComplete;

        expect(inner(element).hasAttribute('aria-describedby')).toBe(false);
    });

    it('leaves a plain event of the same name unclaimed', async () => {
        const element = await mount('<ui-button>Save</ui-button>');

        expect(element.dispatchEvent(new Event('ui-describe', { cancelable: true }))).toBe(true);
        await element.updateComplete;

        expect(inner(element).hasAttribute('aria-describedby')).toBe(false);
    });

    it('arrives from a real tooltip, and is announced from inside this root', async () => {
        const host = document.createElement('div');
        host.style.marginBlockStart = '120px';
        host.innerHTML = `
            <ui-tooltip>
                <ui-button>Save</ui-button>
                <span slot="tip">Saves without closing the dialog.</span>
            </ui-tooltip>
        `;
        document.body.append(host);

        const element = only(host);
        await element.updateComplete;
        await new Promise((resolve) => {
            setTimeout(resolve, 0);
        });
        await element.updateComplete;

        const described = inner(element).getAttribute('aria-describedby');

        expect(described).toBe('description');
        expect(element.shadowRoot?.getElementById(String(described))?.textContent).toBe(
            'Saves without closing the dialog.',
        );

        await expectAccessible(host);
    });
});

/**
 * RFC 0004's effects, which the button is the first to draw: the default theme's taste raises it
 * under the pointer and at the focus, lifts it at the focus, and squeezes it and sinks its shadow
 * under a press. Each reads a choice or a taste, so each is read here with one written — the
 * token sheet's taste, a consumer's choice, or the button's own taste.
 */
/** Inserts the sheet a host inserts, which carries the default theme's taste. */
function sheet(): void {
    const style = document.createElement('style');
    style.textContent = tokenStyleSheet();
    document.body.append(style);
}

/**
 * Mounts a button with every duration taken out, the host's own knob, so a read is where an
 * effect lands rather than a frame on its way there.
 */
async function still(markup = '<ui-button>Save</ui-button>'): Promise<UiButton> {
    const element = await mount(markup);
    element.style.setProperty('--ui-duration-state', '0s');
    element.style.setProperty('--ui-duration-effect', '0s');

    return element;
}

/** What the effects move on the real button, as it is painted now. */
function moved(element: UiButton): readonly [shadow: string, translate: string, scale: string] {
    const styles = getComputedStyle(inner(element));

    return [styles.boxShadow, styles.translate, styles.scale];
}

describe("the effects the default theme's taste names", () => {
    /** The raise, as the browser serialises it in the light scheme. */
    const raised = 'rgba(0, 0, 0, 0.25) 0px 2px 4px -1px, rgba(0, 0, 0, 0.35) 0px 6px 14px -4px';

    /** The sink, the same way. */
    const sunk = 'rgba(0, 0, 0, 0.35) 0px 2px 5px 0px inset';

    it('moves nothing new where nothing is chosen, as before', async () => {
        const element = await still();

        await userEvent.hover(inner(element));
        await press(inner(element), true);

        expect(moved(element)).toEqual(['none', 'none', 'none']);
    });

    it('raises the button under the pointer', async () => {
        sheet();
        const element = await still();

        await userEvent.hover(inner(element));

        expect(moved(element)).toEqual([raised, 'none', 'none']);
    });

    it('raises it and lifts it two pixels, ring and all, at the focus', async () => {
        sheet();
        const element = await still();

        await userEvent.tab();

        expect(moved(element)).toEqual([raised, '0px -2px', 'none']);
    });

    it('squeezes it and sinks its shadow under a press, drawn over the pointer', async () => {
        sheet();
        const element = await still();

        await userEvent.hover(inner(element));
        await press(inner(element), true);

        expect(moved(element)).toEqual([sunk, 'none', '0.96']);
    });

    it('lets the focus win: a pointer resting on a focused button changes nothing', async () => {
        sheet();
        const element = await still();
        element.style.setProperty('--ui-motion-focus-shadow', 'none');

        await userEvent.tab();
        await userEvent.hover(inner(element));

        expect(moved(element)[0], 'the focus chose no shadow').toBe('none');
    });

    it('moves nothing that cannot be used', async () => {
        sheet();
        const element = await still('<ui-button disabled>Unavailable</ui-button>');

        await userEvent.hover(inner(element));
        await press(inner(element), true);

        expect(moved(element)).toEqual(['none', 'none', 'none']);
    });

    it('draws nothing where a host chooses none for each moment', async () => {
        sheet();
        const element = await still();

        for (const moment of ['hover-shadow', 'press-move', 'press-shadow']) {
            element.style.setProperty(`--ui-motion-${moment}`, 'none');
        }

        await userEvent.hover(inner(element));
        await press(inner(element), true);

        expect(moved(element)).toEqual(['none', 'none', 'none']);
    });

    it("answers a choice on one instance, and the button's own taste over the page's", async () => {
        const element = await still();
        element.style.setProperty('--ui-motion-press-move', 'squish');
        element.style.setProperty('--ui-taste-press-shadow', 'none');
        element.style.setProperty('--ui-taste-button-press-shadow', 'sink');

        await press(inner(element), true);

        expect(moved(element)).toEqual([sunk, 'none', '0.96']);
    });

    it('draws the raise in the accent on a dark page, where a shadow barely shows', async () => {
        sheet();
        const element = await still();
        element.style.colorScheme = 'dark';
        element.style.setProperty('--ui-color-accent', 'rgb(10, 20, 30)');

        await userEvent.hover(inner(element));

        // Relative colour syntax resolves to a colour the browser writes in sRGB's own terms.
        expect(moved(element)[0]).toBe(
            'color(srgb 0.0392157 0.0784314 0.117647 / 0.4) 0px 2px 4px -1px, color(srgb 0.0392157 0.0784314 0.117647 / 0.6) 0px 6px 14px -4px',
        );
    });

    it.each([
        ['a secondary', '<ui-button variant="secondary">Save</ui-button>', 'rgb(0, 0, 0)'],
        ['a toggle', '<ui-button toggle>Bold</ui-button>', 'rgb(0, 0, 0)'],
        ['a primary', '<ui-button>Save</ui-button>', 'rgba(0, 0, 0, 0.7)'],
        ['a danger button', '<ui-button variant="danger">Save</ui-button>', 'rgba(0, 0, 0, 0.7)'],
        [
            'a pressed toggle',
            '<ui-button toggle pressed variant="secondary">Bold</ui-button>',
            'rgba(0, 0, 0, 0.7)',
        ],
    ])(
        'sinks %s in the black on a dark page too, stronger than on a light one',
        async (_what, markup, dark) => {
            sheet();
            const element = await still(markup);
            element.style.colorScheme = 'dark';

            await press(inner(element), true);

            expect(moved(element)[0]).toBe(`${dark} 0px 2px 5px 0px inset`);

            element.style.colorScheme = 'light';

            expect(moved(element)[0], 'the same into every one on a light page').toBe(sunk);
        },
    );

    it.each([
        ['hover-fill', 'blur'],
        ['hover-move', 'lift'],
        ['hover-move', 'zoom'],
        ['hover-move', 'magnetic'],
        ['hover-move', 'tilt'],
        ['hover-move', 'breathe'],
        ['hover-shadow', 'raise'],
        ['hover-shadow', 'sink'],
        ['hover-shadow', 'halo'],
        ['hover-shadow', 'glow'],
        ['hover-shadow', 'inner'],
        ['focus-fill', 'blur'],
        ['focus-shadow', 'raise'],
        ['focus-shadow', 'sink'],
        ['focus-shadow', 'halo'],
        ['focus-shadow', 'glow'],
        ['focus-shadow', 'inner'],
        ['focus-move', 'lift'],
        ['focus-move', 'zoom'],
        ['focus-move', 'breathe'],
        ['press-move', 'squish'],
        ['press-move', 'spring'],
        ['press-shadow', 'raise'],
        ['press-shadow', 'sink'],
    ] as const)(
        'transitions what the effects move once %s is %s, and only then',
        async (moment, effect) => {
            const element = await mount('<ui-button>Save</ui-button>');

            element.style.setProperty(`--ui-motion-${moment}`, effect);

            expect(getComputedStyle(inner(element)).transitionProperty).toBe(
                'background-color, box-shadow, translate, scale, backdrop-filter, --ui-fx-tilt, --ui-fx-tilt-x, --ui-fx-tilt-y, --ui-fx-held, --ui-fx-held-focus',
            );
        },
    );

    it('moves each property on its own token, the squeeze on the emphasis curve', async () => {
        sheet();
        const element = await mount('<ui-button>Save</ui-button>');
        element.style.setProperty('--ui-duration-state', '3ms');
        element.style.setProperty('--ui-duration-effect', '7ms');
        element.style.setProperty('--ui-duration-follow', '11ms');
        element.style.setProperty('--ui-easing-state', 'step-end');
        element.style.setProperty('--ui-easing-enter', 'ease');
        element.style.setProperty('--ui-easing-emphasis', 'linear');

        const styles = getComputedStyle(inner(element));

        expect(styles.transitionDuration).toBe(
            '0.003s, 0.007s, 0.007s, 0.007s, 0.003s, 0.011s, 0.011s, 0.011s, 0.007s, 0.007s',
        );
        expect(styles.transitionTimingFunction).toBe(
            'steps(1), ease, ease, linear, steps(1), linear, linear, linear, ease, ease',
        );
    });

    it('lands a press at once and lets it go over the effect', async () => {
        sheet();
        const element = await mount('<ui-button>Save</ui-button>');

        await press(inner(element), true);

        expect(getComputedStyle(inner(element)).transitionDuration, 'pressed').toBe('0s');

        await press(inner(element), false);

        expect(getComputedStyle(inner(element)).transitionDuration, 'let go').toBe(
            '0.15s, 0.24s, 0.24s, 0.24s, 0.15s, 0.075s, 0.075s, 0.075s, 0.24s, 0.24s',
        );
    });

    /**
     * A native button before the component, whose ring the glide leaves from, and the component
     * itself, under the token sheet — so under the default theme's taste, which glides the ring.
     */
    async function line(): Promise<UiButton> {
        sheet();
        const before = document.createElement('button');
        before.textContent = 'Before';
        document.body.append(before);

        return mount('<ui-button>Save</ui-button>');
    }

    /** Whether the page's ring is in the air. */
    function flying(): boolean {
        return document.querySelector('[data-ui-ring]:popover-open') !== null;
    }

    /** What the button's sheet hands the page's ring, read where the script reads it. */
    function handed(element: UiButton): readonly [ring: string, time: string, curve: string] {
        const styles = getComputedStyle(inner(element));

        return [
            styles.getPropertyValue('--ui-fx-ring'),
            styles.getPropertyValue('--ui-fx-ring-time'),
            styles.getPropertyValue('--ui-fx-ring-curve'),
        ];
    }

    it('glides the focus ring over from the control before it', async () => {
        const element = await line();

        await userEvent.tab();
        await userEvent.tab();

        expect(flying(), "the page's ring in the air").toBe(true);
        expect(inner(element).style.outlineStyle, "the button's own put away").toBe('none');
    });

    it('hands the ring the glide, its time and its curve, while the reader can see the focus', async () => {
        const element = await line();

        await userEvent.tab();
        await userEvent.tab();

        expect(handed(element)).toEqual(['glide', '360ms', 'cubic-bezier(0.4, 0, 0.2, 1)']);
    });

    it('hands it nothing where the focus came by the pointer, which draws no ring', async () => {
        const element = await line();

        await userEvent.click(inner(element));

        expect(handed(element)).toEqual(['', '', '']);
        expect(flying()).toBe(false);
    });

    it.each(['solid', 'none'])(
        'glides nothing where a host chose another ring: %s',
        async (ring) => {
            const element = await line();
            element.style.setProperty('--ui-motion-focus-ring', ring);

            await userEvent.tab();
            await userEvent.tab();

            expect(flying()).toBe(false);
        },
    );

    it.each([
        ['forced colours', 'forced-colors', 'active'],
        ['reduced motion', 'prefers-reduced-motion', 'reduce'],
    ])('glides nothing under %s', async (_setting, name, value) => {
        await cdp().send('Emulation.setEmulatedMedia', { features: [{ name, value }] });

        try {
            await line();
            await userEvent.tab();
            await userEvent.tab();

            expect(flying()).toBe(false);
        } finally {
            await cdp().send('Emulation.setEmulatedMedia', { features: [] });
        }
    });
});

/**
 * The effects Matrix's taste names, chosen one at a time on a button whose colours are retuned
 * to values a read can tell apart, and then read off the theme itself.
 */
describe("the effects Matrix's taste names", () => {
    const variants = [
        ['primary', '<ui-button>Save</ui-button>'],
        ['secondary', '<ui-button variant="secondary">Cancel</ui-button>'],
    ] as const;

    /** Each variant's colour at rest, under the pointer and pressed, as `colours` retunes them. */
    const painted = {
        primary: { rest: 'rgb(10, 0, 0)', hover: 'rgb(20, 0, 0)', pressed: 'rgb(30, 0, 0)' },
        secondary: { rest: 'rgb(0, 10, 0)', hover: 'rgb(0, 20, 0)', pressed: 'rgb(0, 30, 0)' },
    } as const;

    /** Retunes the button's six colours to `painted`'s, through the names a host has. */
    function colours(element: UiButton): void {
        element.style.setProperty('--ui-color-primary', painted.primary.rest);
        element.style.setProperty('--ui-color-primary-hover', painted.primary.hover);
        element.style.setProperty('--ui-color-primary-pressed', painted.primary.pressed);
        element.style.setProperty('--ui-color-surface-control', painted.secondary.rest);
        element.style.setProperty('--ui-color-hover', painted.secondary.hover);
        element.style.setProperty('--ui-color-pressed', painted.secondary.pressed);
    }

    /** Chooses an effect for each moment named, on the one button. */
    function choose(element: UiButton, choices: Readonly<Record<string, string>>): void {
        for (const [moment, effect] of Object.entries(choices)) {
            element.style.setProperty(`--ui-motion-${moment}`, effect);
        }
    }

    /** The channels of an `oklch()` the browser computed: lightness, chroma, hue, opacity. */
    function oklch(colour: string): readonly [number, number, number, number] {
        const match = /^oklch\(([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)$/.exec(colour);

        if (match === null) {
            throw new Error(`not an oklch() colour: ${colour}`);
        }

        return [Number(match[1]), Number(match[2]), Number(match[3]), Number(match[4] ?? '1')];
    }

    /**
     * The pointer at the corner of the page furthest from a mounted button, which is laid at the
     * nearest one: pressed there and let go, if `click`, so the next Tab starts from the page.
     */
    async function away(click = false): Promise<void> {
        const at = { x: innerWidth - 1, y: innerHeight - 1 };

        await cdp().send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...at, buttons: 0 });

        if (click) {
            for (const type of ['mousePressed', 'mouseReleased'] as const) {
                await cdp().send('Input.dispatchMouseEvent', {
                    type,
                    ...at,
                    button: 'left',
                    buttons: type === 'mousePressed' ? 1 : 0,
                    clickCount: 1,
                });
            }
        }
    }

    /** Holds Space down on whatever has the focus, which makes a button `:active` with no pointer. */
    async function space(down: boolean): Promise<void> {
        await cdp().send('Input.dispatchKeyEvent', {
            type: down ? 'keyDown' : 'keyUp',
            key: ' ',
            code: 'Space',
            windowsVirtualKeyCode: 32,
        });
    }

    /** What the layer a theme's glow is drawn on computes to. */
    function lit(element: UiButton): string {
        return getComputedStyle(inner(element), '::before').boxShadow;
    }

    /** The burst, if one is playing on the button. */
    function burst(element: UiButton): CSSAnimation | undefined {
        return inner(element)
            .getAnimations()
            .find(
                (animation): animation is CSSAnimation =>
                    animation instanceof CSSAnimation && animation.animationName === 'ui-burst',
            );
    }

    beforeEach(async () => {
        await away();
    });

    it('tints a secondary button under the pointer, a little of the accent held light', async () => {
        const element = await still('<ui-button variant="secondary">Cancel</ui-button>');
        choose(element, { 'hover-fill': 'tint' });
        element.style.setProperty('--ui-color-surface-control', 'rgb(255, 255, 255)');
        element.style.setProperty('--ui-color-accent', 'rgb(0, 0, 255)');

        await userEvent.hover(inner(element));

        const [lightness, chroma, hue, opacity] = oklch(background(element));

        // An eighth of the accent's chroma in white, at the accent's own hue, lifted to 0.98.
        expect(lightness).toBe(0.98);
        expect(chroma).toBeCloseTo(0.0376, 3);
        expect(hue).toBeCloseTo(264.1, 1);
        expect(opacity).toBe(1);
    });

    it('tints it a tenth of the accent in the dark scheme, where nothing holds it light', async () => {
        const element = await still('<ui-button variant="secondary">Cancel</ui-button>');
        choose(element, { 'hover-fill': 'tint' });
        element.style.colorScheme = 'dark';
        element.style.setProperty('--ui-color-surface-control', 'rgb(0, 0, 0)');
        element.style.setProperty('--ui-color-accent', 'rgb(0, 0, 255)');

        await userEvent.hover(inner(element));

        const [lightness, chroma, hue] = oklch(background(element));

        expect(lightness).toBeCloseTo(0.0452, 3);
        expect(chroma).toBeCloseTo(0.0313, 3);
        expect(hue).toBeCloseTo(264.1, 1);
    });

    it.each(['light', 'dark'])(
        'keeps the tint at least 0.6 opaque over a fill the page shows through, in %s',
        async (scheme) => {
            const element = await still('<ui-button variant="secondary">Cancel</ui-button>');
            choose(element, { 'hover-fill': 'tint' });
            element.style.colorScheme = scheme;
            element.style.setProperty('--ui-color-surface-control', 'rgb(255 255 255 / 0.2)');

            await userEvent.hover(inner(element));

            expect(oklch(background(element))[3]).toBeCloseTo(0.6, 5);
        },
    );

    it('tints a primary button the hover colour it already goes to', async () => {
        const element = await still();
        colours(element);
        choose(element, { 'hover-fill': 'tint' });

        await userEvent.hover(inner(element));

        expect(background(element)).toBe(painted.primary.hover);
    });

    it.each(variants)(
        'leaves a %s button as it rests under the pointer where the pointer chose none',
        async (variant, markup) => {
            const element = await still(markup);
            colours(element);
            choose(element, { 'hover-fill': 'none' });

            await userEvent.hover(inner(element));

            expect(background(element)).toBe(painted[variant].rest);
        },
    );

    it.each(
        variants.flatMap(([variant, markup]) =>
            ['spotlight', 'ripple', 'scan', 'blur', 'shimmer', 'flood'].map(
                (effect) => [variant, effect, markup] as const,
            ),
        ),
    )(
        "leaves a %s button's fill as it rests under the pointer where the %s is its answer",
        async (variant, effect, markup) => {
            const element = await still(markup);
            colours(element);
            element.style.setProperty('--ui-motion-hover-fill', effect);

            await userEvent.hover(inner(element));

            expect(background(element)).toBe(painted[variant].rest);
        },
    );

    it.each(variants)(
        'fills a %s button with its hover colour at the focus, over the pointer',
        async (variant, markup) => {
            const element = await still(markup);
            colours(element);
            choose(element, { 'focus-fill': 'highlight', 'hover-fill': 'none' });

            await userEvent.tab();

            expect(background(element), 'at the focus').toBe(painted[variant].hover);

            await userEvent.hover(inner(element));

            expect(background(element), 'the pointer resting on it').toBe(painted[variant].hover);
        },
    );

    it.each(
        variants.flatMap(([variant, markup]) =>
            ['spotlight', 'flood'].map((effect) => [variant, effect, markup] as const),
        ),
    )(
        "leaves a %s button's fill as it rests at the focus where the %s is its answer, whatever the pointer gives it",
        async (variant, effect, markup) => {
            const element = await still(markup);
            colours(element);
            element.style.setProperty('--ui-motion-focus-fill', effect);

            await userEvent.hover(inner(element));

            expect(background(element), 'under the pointer').toBe(painted[variant].hover);

            await userEvent.tab();

            expect(background(element), 'at the focus').toBe(painted[variant].rest);

            // Under a press the fill is the press's, and as it rests again where the press brings none.
            for (const [fill, held] of [
                ['', painted[variant].pressed],
                ['none', painted[variant].rest],
            ] as const) {
                choose(element, { 'press-fill': fill });
                await space(true);

                try {
                    expect(inner(element).matches(':active'), 'pressed by Space').toBe(true);
                    expect(background(element), `pressed, ${fill}`).toBe(held);
                } finally {
                    await space(false);
                }
            }
        },
    );

    it.each(variants)(
        'tints a %s button at the focus as the pointer tints it, over the pointer',
        async (variant, markup) => {
            const element = await still(markup);
            colours(element);
            choose(element, { 'hover-fill': 'tint' });

            await userEvent.hover(inner(element));

            const hovered = background(element);

            await away();
            choose(element, { 'hover-fill': 'none', 'focus-fill': 'tint' });

            expect(background(element), 'at rest').toBe(painted[variant].rest);

            await userEvent.tab();

            expect(background(element), 'at the focus').toBe(hovered);
            expect(hovered, 'a tint at all').not.toBe(painted[variant].rest);

            await userEvent.hover(inner(element));

            expect(background(element), 'the pointer resting on it').toBe(hovered);
        },
    );

    it.each(variants)(
        'keeps a press on a %s button its own colour, over the pointer and the focus',
        async (variant, markup) => {
            const element = await still(markup);
            colours(element);
            choose(element, { 'hover-fill': 'tint', 'focus-fill': 'highlight' });

            await userEvent.tab();
            await userEvent.hover(inner(element));
            await press(inner(element), true);

            expect(background(element)).toBe(painted[variant].pressed);
        },
    );

    // `none` takes the pressed colour away, and the ripple and the scan take its place.
    describe.each(['none', 'ripple', 'scan'])('a press whose fill is %s', (fill) => {
        it.each([
            ['primary', 'nothing', '<ui-button>Save</ui-button>', {}],
            ['secondary', 'nothing', '<ui-button variant="secondary">Cancel</ui-button>', {}],
            [
                'secondary',
                'the tint',
                '<ui-button variant="secondary">Cancel</ui-button>',
                { 'hover-fill': 'tint' },
            ],
            ['primary', 'none', '<ui-button>Save</ui-button>', { 'hover-fill': 'none' }],
            [
                'secondary',
                'none',
                '<ui-button variant="secondary">Cancel</ui-button>',
                { 'hover-fill': 'none' },
            ],
        ] as const)(
            'leaves a %s button as the pointer left it under the press, where the pointer chose %s',
            async (_variant, _choice, markup, choices) => {
                const element = await still(markup);
                colours(element);
                choose(element, { ...choices, 'press-fill': fill });

                await userEvent.hover(inner(element));

                const hovered = background(element);

                await press(inner(element), true);

                expect(background(element)).toBe(hovered);
            },
        );

        it.each([
            ['primary', 'nothing', 'rest', '<ui-button>Save</ui-button>', {}],
            [
                'secondary',
                'nothing',
                'rest',
                '<ui-button variant="secondary">Cancel</ui-button>',
                {},
            ],
            [
                'primary',
                'the highlight',
                'hover',
                '<ui-button>Save</ui-button>',
                { 'focus-fill': 'highlight' },
            ],
            [
                'secondary',
                'the highlight',
                'hover',
                '<ui-button variant="secondary">Cancel</ui-button>',
                { 'focus-fill': 'highlight' },
            ],
        ] as const)(
            'leaves a %s button as the focus left it under the press, where the focus chose %s',
            async (variant, _choice, state, markup, choices) => {
                const element = await still(markup);
                colours(element);
                choose(element, { ...choices, 'press-fill': fill });

                await userEvent.tab();
                await space(true);

                try {
                    expect(inner(element).matches(':active'), 'pressed by Space').toBe(true);
                    expect(background(element)).toBe(painted[variant][state]);
                } finally {
                    await space(false);
                }
            },
        );

        it.each(variants)(
            'leaves a %s button the tint the focus gave it under the press',
            async (variant, markup) => {
                const element = await still(markup);
                colours(element);
                choose(element, { 'focus-fill': 'tint', 'press-fill': fill });

                await userEvent.tab();

                const focused = background(element);

                await space(true);

                try {
                    expect(inner(element).matches(':active'), 'pressed by Space').toBe(true);
                    expect(background(element)).toBe(focused);
                    expect(focused, 'a tint at all').not.toBe(painted[variant].rest);
                } finally {
                    await space(false);
                }
            },
        );
    });

    it('glows under the pointer, a light of the accent round its boundary', async () => {
        const element = await still();
        choose(element, { 'hover-shadow': 'glow' });
        element.style.setProperty('--ui-color-accent', 'rgb(10, 20, 30)');

        await userEvent.hover(inner(element));

        expect(moved(element)[0]).toBe(
            'color(srgb 0.0392157 0.0784314 0.117647 / 0.5) 0px 0px 12px 2px',
        );
    });

    it('lets the focus win over the glow, and a press be drawn over it', async () => {
        const element = await still();
        choose(element, { 'hover-shadow': 'glow', 'press-shadow': 'sink' });

        await userEvent.tab();
        await userEvent.hover(inner(element));

        expect(moved(element)[0], 'the focus chose no shadow').toBe('none');

        await press(inner(element), true);

        expect(moved(element)[0], 'pressed').toBe('rgba(0, 0, 0, 0.35) 0px 2px 5px 0px inset');
    });

    /** Gives the button a theme's glow, its resting ring 1px wide and its pointer's 2px. */
    function glowing(element: UiButton): void {
        element.style.setProperty('--ui-elevation-control', '0 0 0 1px currentColor');
        element.style.setProperty('--ui-elevation-control-hover', '0 0 0 2px currentColor');
        element.style.setProperty('--ui-color-accent', 'rgb(1, 2, 3)');
    }

    it.each(['none', 'raise', 'sink', 'halo', 'glow', 'inner', 'cast', 'burst', 'neon', 'breathe'])(
        "keeps the theme's resting glow under the pointer where the pointer's shadow is %s",
        async (effect) => {
            const element = await still();
            glowing(element);
            choose(element, { 'hover-shadow': effect });

            await userEvent.hover(inner(element));

            expect(lit(element)).toBe('rgb(1, 2, 3) 0px 0px 0px 1px');
        },
    );

    it.each(['none', 'raise', 'sink', 'halo', 'glow', 'inner', 'burst', 'neon', 'breathe'])(
        "keeps the theme's resting glow at the focus where the focus's shadow is %s",
        async (effect) => {
            const element = await still();
            glowing(element);
            choose(element, { 'focus-shadow': effect });

            await userEvent.tab();
            await userEvent.hover(inner(element));

            expect(lit(element)).toBe('rgb(1, 2, 3) 0px 0px 0px 1px');
        },
    );

    it("lights the theme's pointer glow where nobody chose, at the focus as under the pointer", async () => {
        const element = await still();
        glowing(element);

        await userEvent.tab();
        await userEvent.hover(inner(element));

        expect(lit(element)).toBe('rgb(1, 2, 3) 0px 0px 0px 2px');
    });

    it('lights that glow at the focus alone where its shadow is the highlight, and lets it go', async () => {
        const element = await still();
        glowing(element);
        choose(element, { 'focus-shadow': 'highlight' });

        expect(lit(element), 'at rest').toBe('rgb(1, 2, 3) 0px 0px 0px 1px');

        await userEvent.tab();

        expect(lit(element), 'at the focus').toBe('rgb(1, 2, 3) 0px 0px 0px 2px');

        inner(element).blur();

        expect(lit(element), 'once it has gone').toBe('rgb(1, 2, 3) 0px 0px 0px 1px');
    });

    /** How long `playing` takes, in milliseconds, and the curve it takes it on. */
    function timing(playing: CSSAnimation | undefined): readonly unknown[] {
        const effect = playing?.effect as KeyframeEffect | undefined;

        return [effect?.getTiming().duration, effect?.getKeyframes()[0]?.easing];
    }

    it('bursts light round the button as the reader sees the focus arrive', async () => {
        const element = await still();
        choose(element, { 'focus-shadow': 'burst' });
        element.style.setProperty('--ui-duration-flourish', '10s');
        element.style.setProperty('--ui-easing-enter', 'linear');

        await userEvent.tab();

        const playing = burst(element);

        expect(playing, 'the burst').toBeDefined();
        expect(timing(playing)).toEqual([10_000, 'linear']);

        playing?.pause();

        for (const [at, shadow] of [
            [0, /\/ 0\.8\) 0px 0px 0px 0px$/],
            [5000, /\/ 0\.4\) 0px 0px 7\.5px 5px$/],
        ] as const) {
            if (playing !== undefined) {
                playing.currentTime = at;
            }

            expect(moved(element)[0], String(at)).toMatch(shadow);
        }
    });

    it('bursts nothing where the focus came by the pointer, which draws no ring', async () => {
        const element = await still();
        choose(element, { 'focus-shadow': 'burst' });

        await userEvent.click(inner(element));

        expect(burst(element)).toBeUndefined();
    });

    it('takes the time out of the burst under reduced motion, with every other duration', async () => {
        await cdp().send('Emulation.setEmulatedMedia', {
            features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
        });

        try {
            sheet();
            const element = await mount('<ui-button>Save</ui-button>');
            choose(element, { 'focus-shadow': 'burst' });

            await userEvent.tab();

            const time = Number.parseFloat(getComputedStyle(inner(element)).animationDuration);

            expect(time).toBeGreaterThan(0);
            expect(time).toBeLessThan(0.001);
        } finally {
            await cdp().send('Emulation.setEmulatedMedia', { features: [] });
        }
    });

    it('draws no burst in forced colours, where the system draws the focus', async () => {
        await cdp().send('Emulation.setEmulatedMedia', {
            features: [{ name: 'forced-colors', value: 'active' }],
        });

        try {
            const element = await still();
            choose(element, { 'focus-shadow': 'burst' });

            await userEvent.tab();
            burst(element)?.pause();

            expect(moved(element)[0]).toBe('none');
        } finally {
            await cdp().send('Emulation.setEmulatedMedia', { features: [] });
        }
    });

    /** Whether the page's ring is in the air. */
    function aloft(): boolean {
        return document.querySelector('[data-ui-ring]:popover-open') !== null;
    }

    it("hands the ring the glitch, its time, a straight clock and its two lines' colours", async () => {
        const element = await mount('<ui-button>Save</ui-button>');
        choose(element, { 'focus-ring': 'glitch' });
        element.style.setProperty('--ui-color-danger', 'rgb(1, 2, 3)');
        element.style.setProperty('--ui-color-info', 'rgb(4, 5, 6)');

        await userEvent.tab();

        const styles = getComputedStyle(inner(element));

        expect(
            ['', '-time', '-curve', '-left', '-right'].map((name) =>
                styles.getPropertyValue(`--ui-fx-ring${name}`),
            ),
        ).toEqual(['glitch', '520ms', 'linear', 'rgb(1, 2, 3)', 'rgb(4, 5, 6)']);
    });

    it("glitches the ring on the page's first focus, which no glide flies from", async () => {
        const element = await mount('<ui-button>Save</ui-button>');
        choose(element, { 'focus-ring': 'glitch' });

        await userEvent.tab();

        expect(aloft(), "the page's ring in the air").toBe(true);
        expect(inner(element).style.outlineStyle, "the button's own put away").toBe('none');
    });

    it.each([
        ['forced colours', 'forced-colors', 'active'],
        ['reduced motion', 'prefers-reduced-motion', 'reduce'],
    ])('glitches nothing under %s', async (_setting, name, value) => {
        await cdp().send('Emulation.setEmulatedMedia', { features: [{ name, value }] });

        try {
            sheet();
            const element = await mount('<ui-button>Save</ui-button>');
            choose(element, { 'focus-ring': 'glitch' });

            await userEvent.tab();

            expect(aloft()).toBe(false);
        } finally {
            await cdp().send('Emulation.setEmulatedMedia', { features: [] });
        }
    });

    it('hands the press the shatter, its time and its curve, while the button can be used', async () => {
        const element = await mount('<ui-button>Save</ui-button>');
        choose(element, { 'press-move': 'shatter' });

        const handed = (): string[] =>
            ['', '-time', '-curve'].map((name) =>
                getComputedStyle(inner(element)).getPropertyValue(`--ui-fx-press${name}`),
            );

        expect(handed()).toEqual(['shatter', '240ms', 'cubic-bezier(0.4, 0, 0.2, 1)']);

        element.disabled = true;
        await element.updateComplete;

        expect(handed(), 'disabled').toEqual(['', '', '']);
    });

    it('breaks under a press into pieces a filter cuts, and is whole once let go', async () => {
        const element = await mount('<ui-button>Save</ui-button>');
        choose(element, { 'press-move': 'shatter' });

        await press(inner(element), true);

        expect(inner(element).style.filter, 'in pieces').toBe('url("#ui-break")');
        expect(element.shadowRoot?.querySelector('svg filter'), 'its filter').not.toBeNull();

        await press(inner(element), false);

        const [going] = inner(element)
            .getAnimations()
            .filter((animation) => !(animation instanceof CSSTransition));

        going?.finish();
        await going?.finished;

        expect(inner(element).style.filter, 'whole').toBe('');
    });

    it('breaks nothing under reduced motion, as it squeezes nothing', async () => {
        await cdp().send('Emulation.setEmulatedMedia', {
            features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
        });

        try {
            sheet();
            const element = await mount('<ui-button>Save</ui-button>');
            choose(element, { 'press-move': 'shatter' });

            await press(inner(element), true);

            expect(inner(element).style.filter).toBe('');
        } finally {
            await cdp().send('Emulation.setEmulatedMedia', { features: [] });
        }
    });

    it("shatters under a press where Matrix's taste runs, rather than squeezing", async () => {
        const style = document.createElement('style');
        style.textContent = tokenStyleSheet() + themeStyleSheet(matrix);
        document.body.append(style);
        const element = await mount('<ui-button>Save</ui-button>');
        element.parentElement?.setAttribute('data-ui-theme', matrix.name);

        await press(inner(element), true);

        expect(inner(element).style.filter).toBe('url("#ui-break")');
        expect(getComputedStyle(inner(element)).scale).toBe('none');
    });

    it("reads Matrix's taste off the theme: light where the default theme's moves", async () => {
        const style = document.createElement('style');
        style.textContent = tokenStyleSheet() + themeStyleSheet(matrix);
        document.body.append(style);
        const element = await still('<ui-button variant="secondary">Cancel</ui-button>');
        element.parentElement?.setAttribute('data-ui-theme', matrix.name);

        await userEvent.hover(inner(element));

        const [shadow] = moved(element);

        expect(oklch(background(element))[0], 'tinted, held light').toBe(0.98);
        expect(shadow, 'glowing').toMatch(/0px 0px 12px 2px$/);

        await press(inner(element), true);

        expect(background(element), 'no colour of its own under a press').toMatch(/^oklch\(0\.98 /);
        expect(moved(element), 'nothing sunk, and no squeeze').toEqual([shadow, 'none', 'none']);

        await press(inner(element), false);
        await away(true);
        await userEvent.tab();

        expect(background(element), "the theme's hover colour at the focus").toBe(
            'rgb(207, 217, 206)',
        );
        expect(moved(element)[1], 'no lift').toBe('none');
        expect(burst(element), 'a burst').toBeDefined();
        expect(aloft(), 'the ring glitching, from a focus no glide would fly from').toBe(true);
        expect(timing(burst(element)), 'over the flourish, on the curve an arrival takes').toEqual([
            520,
            'ease-out',
        ]);
    });
});

/** The effects Glass's taste names, chosen one at a time and then read off the theme itself. */
describe("the effects Glass's taste names", () => {
    /** What the browser computes `value` to for `property`, on an element of the page. */
    function resolved(property: string, value: string): string {
        const probe = document.createElement('div');
        probe.style.setProperty(property, value);
        document.body.append(probe);

        try {
            return getComputedStyle(probe).getPropertyValue(property);
        } finally {
            probe.remove();
        }
    }

    /** Moves the pointer off every button, so a read is not a hovered one. */
    async function away(): Promise<void> {
        await cdp().send('Input.dispatchMouseEvent', {
            type: 'mouseMoved',
            x: innerWidth - 1,
            y: innerHeight - 1,
            buttons: 0,
        });
    }

    beforeEach(async () => {
        await away();
    });

    /** The shadow on the layer the button's edge is drawn on, where the inner light is. */
    function within(element: UiButton): string {
        return getComputedStyle(inner(element), '::after').boxShadow;
    }

    it('holds a light inside the boundary at the focus, in the accent on a secondary button', async () => {
        const element = await still('<ui-button variant="secondary">Cancel</ui-button>');
        element.style.setProperty('--ui-motion-focus-shadow', 'inner');
        element.style.setProperty('--ui-color-accent', 'rgb(10, 20, 30)');

        await userEvent.tab();

        expect(within(element)).toBe(
            'rgb(10, 20, 30) 0px 0px 0px 1px inset, color(srgb 0.0392157 0.0784314 0.117647 / 0.5) 0px 0px 12px 2px inset',
        );
    });

    it('moves the light toward the label on a primary button, whose fill is the accent already', async () => {
        const element = await still();
        element.style.setProperty('--ui-motion-focus-shadow', 'inner');
        element.style.setProperty('--ui-color-accent', 'rgb(10, 20, 30)');
        element.style.setProperty('--ui-color-primary-contrast', 'rgb(250, 250, 250)');

        await userEvent.tab();

        const line = resolved(
            'color',
            'color-mix(in oklab, rgb(10, 20, 30), rgb(250, 250, 250) 40%)',
        );

        expect(within(element).startsWith(`${line} 0px 0px 0px 1px inset, `)).toBe(true);
    });

    /** What brings the inner light: the moment, how it comes and how it goes. */
    const lining = [
        [
            'hover-shadow',
            async (element: UiButton): Promise<void> => userEvent.hover(inner(element)),
            away,
        ],
        [
            'focus-shadow',
            async (): Promise<void> => userEvent.tab(),
            (element: UiButton): void => {
                inner(element).blur();
            },
        ],
    ] as const;

    /** The light in `rgb(10, 20, 30)`, the lift a theme gives a button, and that light's place at rest. */
    const lit =
        'rgb(10, 20, 30) 0px 0px 0px 1px inset, color(srgb 0.0392157 0.0784314 0.117647 / 0.5) 0px 0px 12px 2px inset';
    const lift = 'rgb(4, 5, 6) 0px 1px 0px 0px inset, rgb(7, 8, 9) 0px 1px 3px 0px';
    const place = 'rgba(0, 0, 0, 0) 0px 0px 0px 0px inset, rgba(0, 0, 0, 0) 0px 0px 0px 0px inset';

    it.each(
        lining.flatMap(([moment, come, go]) =>
            (
                [
                    [
                        'over the lift a theme gives it',
                        lift,
                        `${place}, ${lift}`,
                        `${lit}, ${lift}`,
                    ],
                    ['where a theme gives it none', 'none', 'none', lit],
                    ['where no theme says', undefined, 'none', lit],
                ] as const
            ).map(([where, given, rest, held]) => ({ moment, where, given, rest, held, come, go })),
        ),
    )(
        "draws the $moment's inner light on the edge's layer, $where",
        async ({ moment, given, rest, held, come, go }) => {
            const element = await still('<ui-button variant="secondary">Cancel</ui-button>');
            element.style.setProperty(`--ui-motion-${moment}`, 'inner');
            element.style.setProperty('--ui-color-accent', 'rgb(10, 20, 30)');

            if (given !== undefined) {
                element.style.setProperty('--ui-elevation-button', given);
            }

            expect(within(element), 'at rest').toBe(rest);

            await come(element);

            expect(within(element), 'held').toBe(held);
            expect(moved(element)[0], "nothing on the button's own box").toBe('none');

            await go(element);

            expect(within(element), 'once it has gone').toBe(rest);
        },
    );

    it.each([
        ['raise', 'none', / 0px 2px 4px -1px, /],
        ['sink', 'none', / 0px 2px 5px 0px inset$/],
        ['none', lit, /^none$/],
    ] as const)(
        'lets a press whose shadow is %s take the place of the inner light, and brings it back',
        async (effect, held, shadow) => {
            const element = await still('<ui-button variant="secondary">Cancel</ui-button>');
            element.style.setProperty('--ui-motion-focus-shadow', 'inner');
            element.style.setProperty('--ui-motion-press-shadow', effect);
            element.style.setProperty('--ui-color-accent', 'rgb(10, 20, 30)');

            await userEvent.tab();

            expect(within(element), 'at the focus').toBe(lit);

            await press(inner(element), true);

            try {
                expect(within(element), 'pressed').toBe(held);
                expect(moved(element)[0], "the press's own").toMatch(shadow);
            } finally {
                await press(inner(element), false);
            }

            expect(within(element), 'let go').toBe(lit);
        },
    );

    it.each(['hover-shadow', 'focus-shadow'] as const)(
        "moves the %s's inner light on the effect's time beside the edge, and a press takes it at once",
        async (moment) => {
            const element = await mount('<ui-button>Save</ui-button>');
            const layer = getComputedStyle(inner(element), '::after');

            element.style.setProperty(`--ui-motion-${moment}`, 'inner');
            // Beside the shimmer, whose light goes over the same time on the same layer.
            element.style.setProperty('--ui-motion-hover-fill', 'shimmer');
            element.style.setProperty('--ui-duration-state', '3ms');
            element.style.setProperty('--ui-duration-effect', '7ms');
            element.style.setProperty('--ui-easing-state', 'step-end');
            element.style.setProperty('--ui-easing-enter', 'linear');

            expect(layer.transitionProperty).toBe('border-color, --ui-fx-lit, box-shadow');
            expect(layer.transitionDuration).toBe('0.003s, 0.007s, 0.007s');
            expect(layer.transitionTimingFunction).toBe('steps(1), linear, linear');

            await press(inner(element), true);

            try {
                expect(layer.transitionDuration, 'pressed').toBe('0.003s, 0.007s, 0s');
            } finally {
                await press(inner(element), false);
            }
        },
    );

    it('springs a press in further than the squeeze, and lets it go on the spring', async () => {
        const element = await mount('<ui-button>Save</ui-button>');
        element.style.setProperty('--ui-motion-press-move', 'spring');

        await press(inner(element), true);

        expect(getComputedStyle(inner(element)).scale, 'pressed in').toBe('0.9');

        await press(inner(element), false);

        const styles = getComputedStyle(inner(element));
        const curve = resolved(
            'transition-timing-function',
            'linear(0, 0.38 8%, 0.83 17%, 1.06 24%, 1.13 30%, 1.08 39%, 0.99 51%, 0.97 62%, 1 82%, 1)',
        );

        expect(styles.transitionDuration, 'over the flourish').toBe(
            '0.15s, 0.24s, 0.24s, 0.52s, 0.15s, 0.075s, 0.075s, 0.075s, 0.24s, 0.24s',
        );
        expect(styles.transitionTimingFunction, 'on the spring').toBe(
            `ease-in-out, ease-out, ease-out, ${curve}, ease-in-out, linear, linear, linear, ease-out, ease-out`,
        );
    });

    /** A button wide and tall enough for a press to take pixels from each side, on `effect`. */
    async function roomy(effect: string, time: string): Promise<UiButton> {
        const style = document.createElement('style');
        style.textContent =
            'ui-button::part(button) { box-sizing: border-box; width: 300px; height: 100px; }';
        document.body.append(style);
        const element = await mount('<ui-button>Save</ui-button>');
        element.style.setProperty('--ui-motion-press-move', effect);
        element.style.setProperty('--ui-duration-effect', time);
        element.style.setProperty('--ui-duration-flourish', time);

        return element;
    }

    /** What the button answers over as it is drawn smaller: the one element its band's span holds. */
    function reach(element: UiButton): HTMLElement {
        const found = element.shadowRoot?.querySelector<HTMLElement>('.edge > span');

        if (found === null || found === undefined) {
            throw new Error('the button has nothing to answer over');
        }

        return found;
    }

    /** What is hit that far in from the left, the right, the top and the bottom of `box`. */
    function around(element: UiButton, box: DOMRect, inset: number): readonly (Element | null)[] {
        const [across, down] = [box.left + box.width / 2, box.top + box.height / 2];

        return [
            [box.left + inset, down] as const,
            [box.right - inset, down] as const,
            [across, box.top + inset] as const,
            [across, box.bottom - inset] as const,
        ].map(([x, y]) => element.shadowRoot?.elementFromPoint(x, y) ?? null);
    }

    it.each(['squish', 'spring'])(
        'goes on answering over its box at rest while the %s holds it smaller, and no further',
        async (effect) => {
            const element = await roomy(effect, '0s');
            const button = inner(element);
            const frame = reach(element);
            const box = button.getBoundingClientRect();
            const answers = (inset: number): readonly boolean[] =>
                around(element, box, inset).map((hit) => hit === frame);

            // Before the press too, which WebKit ends when it puts something new under the pointer.
            expect(answers(1), 'at rest').toEqual([true, true, true, true]);
            expect(frame.getClientRects(), 'a box, for Firefox to hand it a touch').toHaveLength(1);

            await press(button, true);

            expect(button.getBoundingClientRect().left, 'held smaller').toBeGreaterThan(
                box.left + 1,
            );
            expect(answers(1), 'a pixel in').toEqual([true, true, true, true]);
            expect(answers(-1), 'a pixel out').toEqual([false, false, false, false]);
        },
    );

    it.each(['squish', 'spring'])(
        'goes on answering over it as the %s lets it back, which Safari does before a tap has ended',
        async (effect) => {
            const element = await roomy(effect, '10s');
            const button = inner(element);
            const box = button.getBoundingClientRect();

            await press(button, true);
            await press(button, false);

            const back = [button, reach(element)].flatMap((one) =>
                one
                    .getAnimations()
                    .filter(
                        (animation) =>
                            animation instanceof CSSTransition &&
                            animation.transitionProperty === 'scale',
                    ),
            );

            expect(back, 'the button and what it answers over').toHaveLength(2);

            for (const time of [0, 400, 900, 1700, 5000]) {
                for (const one of back) {
                    one.pause();
                    one.currentTime = time;
                }

                expect(
                    around(element, box, 1).map((hit) => button.contains(hit)),
                    `${String(time)}ms on its way`,
                ).toEqual([true, true, true, true]);
            }
        },
    );

    it('leaves the pointer to what it holds, and answers nowhere once the page takes it away', async () => {
        const element = await still(
            '<ui-button><span style="position: relative">Save</span></ui-button>',
        );
        element.style.setProperty('--ui-motion-press-move', 'spring');

        const box = inner(element).getBoundingClientRect();
        /** What the pointer hits that far across the button, half-way down it. */
        const hit = (across: number): Element | null =>
            document.elementFromPoint(box.left + across, box.top + box.height / 2);

        expect(hit(box.width / 2), 'in the middle').toBe(element.firstElementChild);
        expect(hit(1), 'at its edge').toBe(element);

        element.style.pointerEvents = 'none';

        expect(hit(1), 'taken away').not.toBe(element);
    });

    it('follows a link pressed at its edge, which the press takes from under the pointer', async () => {
        const element = await mount('<ui-button href="#there">Go to the next page</ui-button>');
        element.style.setProperty('--ui-motion-press-move', 'spring');

        const link = element.shadowRoot?.querySelector('a');
        const followed: Event[] = [];
        link?.addEventListener('click', (event) => {
            event.preventDefault();
            followed.push(event);
        });

        await userEvent.click(link ?? element, { position: { x: 2, y: 10 } });

        expect(followed).toHaveLength(1);
    });

    it("hands the ring the refocus, an effect's time and the curves it comes and goes on", async () => {
        const element = await mount('<ui-button>Save</ui-button>');
        element.style.setProperty('--ui-motion-focus-ring', 'refocus');

        await userEvent.tab();

        const styles = getComputedStyle(inner(element));

        expect(
            ['', '-time', '-curve', '-exit'].map((name) =>
                styles.getPropertyValue(`--ui-fx-ring${name}`),
            ),
        ).toEqual(['refocus', '240ms', 'ease-out', 'ease-in']);
    });

    it("brings the ring into focus where Glass's taste runs, on the page's first focus", async () => {
        const style = document.createElement('style');
        style.textContent = tokenStyleSheet() + themeStyleSheet(glass);
        document.body.append(style);
        const element = await mount('<ui-button>Save</ui-button>');
        element.parentElement?.setAttribute('data-ui-theme', glass.name);

        await userEvent.tab();

        expect(document.querySelector('[data-ui-ring]:popover-open')).not.toBeNull();
        expect(getComputedStyle(inner(element)).getPropertyValue('--ui-fx-ring')).toBe('refocus');
    });

    /** The shimmer, if one is sweeping the button's layer under its label. */
    function shimmer(element: UiButton): CSSAnimation | undefined {
        return inner(element)
            .getAnimations({ subtree: true })
            .find(
                (animation): animation is CSSAnimation =>
                    animation instanceof CSSAnimation && animation.animationName === 'ui-shimmer',
            );
    }

    it('lays the layer it sweeps under the label, over the fill', async () => {
        const element = await mount('<ui-button>Save</ui-button>');

        expect(getComputedStyle(inner(element)).isolation, 'a context of its own').toBe('isolate');
        expect(getComputedStyle(inner(element), '::after').zIndex, 'under the label').toBe('-1');
    });

    it('sweeps a sheen across the button at the focus, four rounds of the loop', async () => {
        const element = await mount('<ui-button variant="secondary">Cancel</ui-button>');
        element.style.setProperty('--ui-motion-focus-fill', 'shimmer');
        element.style.setProperty('--ui-duration-loop', '10s');

        await userEvent.tab();

        const layer = getComputedStyle(inner(element), '::after');

        expect(layer.backgroundImage).toMatch(
            /^linear-gradient\(100deg, rgba\(0, 0, 0, 0\) 35%, .+ 50%, rgba\(0, 0, 0, 0\) 65%\)$/,
        );
        expect([layer.backgroundSize, layer.backgroundRepeat]).toEqual(['250% 100%', 'no-repeat']);
        expect([layer.animationDuration, layer.animationIterationCount]).toEqual(['10s', '4']);

        // Through a property of its own, which moves rather than jumps: halfway across a round.
        const sweeping = shimmer(element);

        sweeping?.pause();

        if (sweeping !== undefined) {
            sweeping.currentTime = 5000;
        }

        expect(
            getComputedStyle(inner(element), '::after').getPropertyValue('--ui-fx-shimmer'),
        ).toBe('50%');
        expect(getComputedStyle(inner(element), '::after').backgroundPosition).toBe('50% 0px');
    });

    it.each([
        ['a primary', '<ui-button>Save</ui-button>', '--ui-color-primary', '--ui-color-accent'],
        [
            'a danger button',
            '<ui-button variant="danger">Delete</ui-button>',
            '--ui-color-danger-button',
            '--ui-color-danger',
        ],
        [
            'a pressed toggle',
            '<ui-button toggle pressed>Bold</ui-button>',
            '--ui-color-selected',
            '--ui-color-accent',
        ],
    ] as const)(
        'lights %s in what shows on the colour it is filled with, and in that colour once it is filled apart',
        async (_what, markup, own, accent) => {
            const element = await mount(markup);
            const light = (): string =>
                resolved(
                    'color',
                    getComputedStyle(inner(element)).getPropertyValue('--ui-fx-sheen'),
                );

            // Each kind's own name, and the other kinds', which are not read for it.
            const others = [
                '--ui-color-primary',
                '--ui-color-danger-button',
                '--ui-color-selected',
            ].filter((name) => name !== own);

            for (const name of others) {
                element.style.setProperty(name, 'rgb(200, 200, 200)');
            }

            for (const name of ['--ui-color-accent', '--ui-color-danger']) {
                element.style.setProperty(
                    name,
                    name === accent ? 'rgb(0, 0, 255)' : 'rgb(120, 200, 120)',
                );
            }

            // Blue's states darken, under a white label with no room to spare.
            expect(light(), 'filled with it').toBe('color(srgb-linear 0 0 0 / 0.36)');

            // A white label's far pole is black: a fifth of it in the blue, at half strength.
            const moved = resolved(
                'color',
                'rgb(from color-mix(in oklab, rgb(0, 0, 255), black 20%) r g b / 0.5)',
            );

            element.style.setProperty(own, 'rgb(200, 200, 200)');
            element.style.setProperty(`${own}-contrast`, 'rgb(255, 255, 255)');

            expect(light(), 'filled apart').toBe(moved);

            for (const name of others) {
                element.style.removeProperty(name);
            }

            expect(light(), 'whatever fills the other kinds').toBe(moved);
        },
    );

    it('sweeps nothing under reduced motion: one round, and no time to take', async () => {
        await cdp().send('Emulation.setEmulatedMedia', {
            features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
        });

        try {
            sheet();
            const element = await mount('<ui-button>Save</ui-button>');
            element.style.setProperty('--ui-motion-focus-fill', 'shimmer');

            await userEvent.tab();

            const layer = getComputedStyle(inner(element), '::after');

            expect(Number.parseFloat(layer.animationDuration)).toBeLessThan(0.001);
            expect(layer.animationIterationCount).toBe('1');
        } finally {
            await cdp().send('Emulation.setEmulatedMedia', { features: [] });
        }
    });

    /**
     * A button 100px by 40px, its pointer's lights chosen as `choices` says, with the pointer
     * brought over it at `x`, `y` in its own pixels and a frame let pass, so the engine has handed
     * it where the pointer is.
     */
    async function followed(
        choices: Readonly<Record<string, string>>,
        x: number,
        y: number,
        markup = '<ui-button>Save</ui-button>',
    ): Promise<UiButton> {
        const style = document.createElement('style');
        style.textContent =
            'ui-button::part(button) { box-sizing: border-box; width: 100px; height: 40px; }';
        document.body.append(style);
        const element = await mount(markup);

        for (const [moment, effect] of Object.entries(choices)) {
            element.style.setProperty(`--ui-motion-${moment}`, effect);
        }

        await pointTo(inner(element), x, y);

        return element;
    }

    /** The edge's band as it is painted, on a layer of its own over the button's boundary. */
    function band(element: UiButton): CSSStyleDeclaration {
        const edge = element.shadowRoot?.querySelector<HTMLElement>('.edge');

        if (edge === null || edge === undefined) {
            throw new Error('the button rendered no band');
        }

        return getComputedStyle(edge, '::before');
    }

    it.each([
        'hover-fill: spotlight',
        'hover-move: magnetic',
        'hover-move: tilt',
        'hover-shadow: cast',
        'hover-border: edge',
    ])(
        "hands the pointer engine an effect's time where %s, and only while the button can be used",
        async (choice) => {
            const [moment = '', effect = ''] = choice.split(': ');
            const element = await mount('<ui-button>Save</ui-button>');
            const handed = (): string =>
                getComputedStyle(inner(element)).getPropertyValue('--ui-fx-follow');

            expect(handed(), 'nothing chosen').toBe('');

            element.style.setProperty(`--ui-motion-${moment}`, effect);

            expect(handed(), 'chosen').toBe('240ms');

            element.disabled = true;
            await element.updateComplete;

            expect(handed(), 'disabled').toBe('');
        },
    );

    it('lights the layer under the label where the pointer is, a quarter the sheen and 4rem out', async () => {
        const element = await followed({ 'hover-fill': 'spotlight' }, 30, 10);

        expect(getComputedStyle(inner(element), '::after').backgroundImage).toMatch(
            /^radial-gradient\(64px at 30px 10px, .+ \/ 0\.24\), rgba\(0, 0, 0, 0\)\)$/,
        );

        // A slate's label is white with room to give, so its light is 0.15 of the white it lightens to.
        element.style.setProperty('--ui-color-accent', '#334155');

        expect(
            getComputedStyle(inner(element), '::after').backgroundImage,
            'no stronger than the label can take',
        ).toMatch(/ \/ 0\.15\), rgba\(0, 0, 0, 0\)\)$/);
    });

    it('casts a shadow away from the pointer, as strong as the pointer is near', async () => {
        const element = await followed({ 'hover-shadow': 'cast' }, 75, 10);

        // Halfway right and halfway up: the shadow falls left and down, and on a light page
        // the light that spills round the pointer's side is none.
        expect(moved(element)[0]).toBe(
            'rgba(0, 0, 0, 0.3) -4px 8px 14px -2px, rgba(0, 0, 0, 0) 6px -6px 24px 2px',
        );
    });

    it("spills the accent round the pointer's side of the button on a dark page", async () => {
        const element = await followed({ 'hover-shadow': 'cast' }, 75, 10);
        element.style.colorScheme = 'dark';
        element.style.setProperty('--ui-color-accent', 'rgb(10, 20, 30)');

        expect(moved(element)[0]).toBe(
            'rgba(0, 0, 0, 0.85) -4px 8px 14px -2px, color(srgb 0.0392157 0.0784314 0.117647 / 0.35) 6px -6px 24px 2px',
        );
    });

    it('lights a band on the edge where the pointer is nearest, as strong as the pointer is near', async () => {
        const element = await followed({ 'hover-border': 'edge' }, 30, 10);
        // As Glass has it: an edge of the theme's own.
        element.style.setProperty('--ui-color-border-button', 'rgb(1, 2, 3)');
        const style = band(element);

        expect(style.opacity).toBe('1');
        expect(style.backgroundImage).toMatch(/^radial-gradient\(100% 100% at 30px 10px, /);
        // The button 100px by 40, its border taken in, less 2px of band at each side.
        expect([style.width, style.height, style.paddingTop]).toEqual(['96px', '36px', '2px']);
    });

    it.each([
        ['light', 'calc(l - 0.1)'],
        ['dark', 'calc(l + 0.2)'],
    ])(
        "draws a secondary button's band in the accent moved away from the page, in the %s scheme",
        async (scheme, lightness) => {
            const element = await mount('<ui-button variant="secondary">Cancel</ui-button>');
            element.style.colorScheme = scheme;
            element.style.setProperty('--ui-color-accent', 'rgb(0, 0, 255)');

            const probe = (value: string): string => {
                const painted = document.createElement('div');
                painted.style.colorScheme = scheme;
                painted.style.color = value;
                document.body.append(painted);

                return getComputedStyle(painted).color;
            };

            expect(probe(getComputedStyle(inner(element)).getPropertyValue('--ui-fx-band'))).toBe(
                probe(`oklch(from rgb(0, 0, 255) ${lightness} c h)`),
            );
        },
    );

    it('lets the focus win over the lights, and lights nothing on a button that cannot be used', async () => {
        const element = await followed(
            { 'hover-fill': 'spotlight', 'hover-shadow': 'cast', 'hover-border': 'edge' },
            30,
            10,
        );

        await userEvent.tab();

        expect(band(element).opacity, 'band').toBe('0');
        expect(moved(element)[0], 'cast').toBe('none');
        expect(getComputedStyle(inner(element), '::after').backgroundImage, 'spotlight').toBe(
            'none',
        );
    });

    it.each([
        'edge',
        'none',
        'trace',
        'underline',
        'sweep',
        'rainbow',
        'orbit',
        'comet',
        'pulse',
        'explode',
        'shockwave',
        'bloom',
    ])(
        "keeps the edge as it rests under the pointer where the pointer's border is %s",
        async (effect) => {
            const element = await still();
            element.style.setProperty('--ui-color-border-button', 'rgb(1, 2, 3)');
            element.style.setProperty('--ui-color-border-button-hover', 'rgb(4, 5, 6)');
            element.style.setProperty('--ui-motion-hover-border', effect);

            await userEvent.hover(inner(element));

            expect(getComputedStyle(inner(element), '::after').borderTopColor).toBe('rgb(1, 2, 3)');
        },
    );

    it("follows the pointer where Glass's taste runs: a light and a band, and no shadow", async () => {
        const style = document.createElement('style');
        style.textContent = tokenStyleSheet() + themeStyleSheet(glass);
        document.body.append(style);
        const element = await followed(
            {},
            30,
            10,
            '<ui-button variant="secondary">Cancel</ui-button>',
        );
        element.parentElement?.setAttribute('data-ui-theme', glass.name);

        // The theme's taste reaches the button once its region is Glass's, and the engine reads it
        // again as the pointer comes over the button.
        await pointTo(inner(element), 30, 10);

        expect(band(element).opacity, 'band').toBe('1');
        expect(getComputedStyle(inner(element), '::after').backgroundImage, 'spotlight').toMatch(
            /^radial-gradient/,
        );
        expect(moved(element)[0], 'no shadow').toBe('none');
    });

    /** The pointer's primary button going down over the button at `x`, `y` in its own pixels. */
    function struck(element: UiButton, x: number, y: number): void {
        const box = inner(element).getBoundingClientRect();

        inner(element).dispatchEvent(
            new PointerEvent('pointerdown', {
                bubbles: true,
                composed: true,
                button: 0,
                clientX: box.left + x,
                clientY: box.top + y,
            }),
        );
    }

    /** The ripple's circle, if one is spreading on the button's layer under its label. */
    function circle(element: UiButton): Animation | undefined {
        return inner(element)
            .getAnimations({ subtree: true })
            .find((animation) =>
                (animation.effect as KeyframeEffect | null)
                    ?.getKeyframes()
                    .some((frame) => '--ui-fx-ripple' in frame),
            );
    }

    /** Holds the circle at `time` milliseconds into its spread. */
    function held(element: UiButton, time: number): void {
        const spreading = circle(element);

        if (spreading === undefined) {
            throw new Error('no circle is spreading');
        }

        spreading.pause();
        spreading.currentTime = time;
    }

    it.each([
        ['press-fill', ['520ms', '', '', 'ease-out'], ['520ms', '', '', 'ease-out']],
        // The focus wins over the pointer, whose arrival then spreads nothing.
        ['hover-fill', ['', '520ms', '', 'ease-out'], ['', '', '', 'ease-out']],
        ['focus-fill', ['', '', '', 'ease-out'], ['', '', '520ms', 'ease-out']],
    ] as const)(
        "hands the ripple a flourish's time and the curve an arrival takes for %s, while the button can be used",
        async (moment, chosen, focused) => {
            const element = await mount('<ui-button>Save</ui-button>');
            const handed = (): readonly string[] =>
                ['press', 'enter', 'focus', 'curve'].map((name) =>
                    getComputedStyle(inner(element)).getPropertyValue(`--ui-fx-ripple-${name}`),
                );

            expect(handed(), 'nothing chosen').toEqual(['', '', '', '']);

            element.style.setProperty(`--ui-motion-${moment}`, 'ripple');

            expect(handed(), 'chosen').toEqual(chosen);

            await userEvent.tab();

            expect(handed(), 'at the focus').toEqual(focused);

            element.disabled = true;
            await element.updateComplete;

            expect(handed(), 'disabled').toEqual(['', '', '', '']);
        },
    );

    it('spreads the same circle from the middle as the focus arrives where the reader can see it, where the focus chose it', async () => {
        const element = await followed({ 'focus-fill': 'ripple', 'press-fill': 'none' }, 30, 10);
        const drawn = (): string => {
            held(element, 0);

            return getComputedStyle(inner(element), '::after').backgroundImage;
        };

        inner(element).focus({ focusVisible: false });

        expect(circle(element), 'a focus nobody sees').toBeUndefined();

        inner(element).blur();
        inner(element).focus({ focusVisible: true });

        const seen = drawn();

        circle(element)?.cancel();

        // As a key's press spreads it, which comes from nowhere on the button either.
        element.style.setProperty('--ui-motion-press-fill', 'ripple');
        inner(element).dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: ' ' }));

        expect(seen).toMatch(/^radial-gradient\(circle, /);
        expect(seen).toBe(drawn());
    });

    it('spreads the same circle from where the pointer came in, where the pointer chose it', async () => {
        const element = await followed({ 'hover-fill': 'ripple', 'press-fill': 'none' }, 30, 10);
        const box = inner(element).getBoundingClientRect();

        inner(element).dispatchEvent(
            new PointerEvent('pointerenter', { clientX: box.left, clientY: box.top + 10 }),
        );
        held(element, 0);

        const { backgroundImage } = getComputedStyle(inner(element), '::after');

        struck(element, 30, 10);

        expect(getComputedStyle(inner(element), '::after').backgroundImage, 'by no press').toBe(
            backgroundImage,
        );

        // Where the press chose it too, the circle starts over from there, as strong.
        element.style.setProperty('--ui-motion-press-fill', 'ripple');
        struck(element, 30, 10);
        held(element, 0);

        expect(getComputedStyle(inner(element), '::after').backgroundImage).toBe(
            backgroundImage.replace('at 0% 25%', 'at 30% 25%'),
        );
        expect(backgroundImage).toContain('at 0% 25%');
    });

    it.each([
        ['a secondary', '<ui-button variant="secondary">Cancel</ui-button>', '', 0.32],
        ['a primary', '<ui-button>Save</ui-button>', '', 0.36],
        ['a primary filled apart', '<ui-button>Save</ui-button>', 'rgb(200, 200, 200)', 0.5],
    ] as const)(
        "spreads a circle of %s's light from where it was pressed, on the layer under the label",
        async (_what, markup, fill, strength) => {
            const element = await followed({ 'press-fill': 'ripple' }, 30, 10, markup);
            element.style.setProperty('--ui-easing-enter', 'linear');
            element.style.setProperty('--ui-color-accent', 'rgb(0, 0, 255)');
            element.style.setProperty('--ui-color-primary', fill);

            struck(element, 30, 10);
            held(element, 0);

            const sheen = getComputedStyle(inner(element)).getPropertyValue('--ui-fx-sheen');
            const light = (alpha: number): string =>
                resolved('color', `rgb(from ${sheen} r g b / ${String(alpha)})`);
            const layer = getComputedStyle(inner(element), '::after');

            expect(layer.backgroundImage, 'a point').toBe(
                `radial-gradient(circle at 30% 25%, ${light(strength)} 0%, rgba(0, 0, 0, 0) calc(0% + 1px))`,
            );
            expect(layer.backgroundRepeat).toBe('no-repeat');

            held(element, 260);

            expect(
                getComputedStyle(inner(element), '::after').backgroundImage,
                'halfway to the farthest corner, and half as strong',
            ).toBe(
                `radial-gradient(circle at 30% 25%, ${light(strength / 2)} 50%, rgba(0, 0, 0, 0) calc(50% + 1px))`,
            );
        },
    );

    it('draws the circle over the spotlight, whose light it adds to', async () => {
        const element = await followed(
            { 'hover-fill': 'spotlight', 'press-fill': 'ripple' },
            30,
            10,
        );

        struck(element, 30, 10);

        expect(getComputedStyle(inner(element), '::after').backgroundImage).toMatch(
            /^radial-gradient\(circle at 30% 25%, .+\), radial-gradient\(64px at 30px 10px, .+\)$/,
        );
    });

    it("draws the circle in the shimmer's place at the focus, which sweeps on underneath and shows again", async () => {
        const element = await mount('<ui-button variant="secondary">Cancel</ui-button>');
        element.style.setProperty('--ui-motion-focus-fill', 'shimmer');
        element.style.setProperty('--ui-motion-press-fill', 'ripple');

        await userEvent.tab();

        const sweeping = shimmer(element);

        inner(element).dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: ' ' }));

        const layer = getComputedStyle(inner(element), '::after');

        // From the middle, which a gradient's position is unless it says otherwise.
        expect(layer.backgroundImage, 'the circle alone').toMatch(
            /^radial-gradient\(circle, color\(srgb [^)]+\) [\d.]+%, rgba\(0, 0, 0, 0\) calc\([\d.]+% \+ 1px\)\)$/,
        );
        expect([layer.backgroundSize, layer.backgroundPosition], "the sweep's let go").toEqual([
            'auto',
            '0% 0%',
        ]);
        expect(shimmer(element), 'sweeping on').toBe(sweeping);

        const spreading = circle(element);

        spreading?.finish();
        await spreading?.finished;

        expect(
            getComputedStyle(inner(element), '::after').backgroundImage,
            'the sweep again',
        ).toMatch(/^linear-gradient/);
    });

    it("spreads the ripple where Glass's taste runs", async () => {
        const style = document.createElement('style');
        style.textContent = tokenStyleSheet() + themeStyleSheet(glass);
        document.body.append(style);
        const element = await mount('<ui-button>Save</ui-button>');
        element.parentElement?.setAttribute('data-ui-theme', glass.name);

        struck(element, 30, 10);

        expect(circle(element)).toBeDefined();
        expect(inner(element).hasAttribute('data-ripple')).toBe(true);
    });

    it("sweeps the sheen where Glass's taste runs", async () => {
        const style = document.createElement('style');
        style.textContent = tokenStyleSheet() + themeStyleSheet(glass);
        document.body.append(style);
        const element = await mount('<ui-button>Save</ui-button>');
        element.parentElement?.setAttribute('data-ui-theme', glass.name);

        await userEvent.tab();

        expect(shimmer(element)).toBeDefined();
    });

    it("reads Glass's taste off the theme: the light held inside, a spring, and no pressed colour", async () => {
        const style = document.createElement('style');
        style.textContent = tokenStyleSheet() + themeStyleSheet(glass);
        document.body.append(style);
        const element = await still('<ui-button variant="secondary">Cancel</ui-button>');
        element.parentElement?.setAttribute('data-ui-theme', glass.name);

        await userEvent.tab();

        // Over the lift Glass gives a button, which stays under it.
        expect(within(element), 'a light inside').toMatch(
            / 0px 0px 0px 1px inset, .+ 0px 0px 12px 2px inset, rgba\(0, 0, 0, 0\.08\) 0px 1px 3px 0px$/,
        );
        expect(moved(element)[1], 'no lift').toBe('none');

        const resting = background(element);

        await press(inner(element), true);

        expect(moved(element)[2], 'sprung in').toBe('0.9');
        // The spotlight leaves the fill under the pointer, and the ripple takes the pressed
        // colour's place: the fill stays as it rests.
        expect(background(element), 'no pressed colour').toBe(resting);
    });

    it("takes the default theme's raise back under the pointer where Glass's taste runs, and casts no shadow", async () => {
        const style = document.createElement('style');
        style.textContent = tokenStyleSheet() + themeStyleSheet(glass);
        document.body.append(style);
        const element = await still('<ui-button variant="secondary">Cancel</ui-button>');

        await userEvent.hover(inner(element));

        expect(moved(element)[0], "the default theme's raise").not.toBe('none');

        element.parentElement?.setAttribute('data-ui-theme', glass.name);

        expect(moved(element)[0], "Glass's").toBe('none');
    });
});

/**
 * The effects that play once, to their own end: started as a press lands, or on its click for what
 * takes the button from under the pointer, and as the pointer arrives. `src/play.ts` starts them, and
 * its own tests say how.
 */
/**
 * What holds while the pointer rests on a button, or the focus stays there, and goes as it leaves,
 * beyond what a theme's taste names, which the tests above pin. Read with the time taken out, so a
 * read is where an effect lands.
 */
describe('the effects held while the pointer rests, or the focus stays', () => {
    /** The time taken out, and the colours and the glass each effect draws in, each its own. */
    const own = {
        '--ui-duration-state': '0s',
        '--ui-duration-effect': '0s',
        '--ui-duration-flourish': '0s',
        '--ui-color-accent': 'rgb(10, 20, 30)',
        '--ui-color-primary-contrast': 'rgb(250, 250, 250)',
        '--ui-color-border-button': 'rgb(1, 2, 3)',
        '--ui-backdrop-raised': 'blur(3px) saturate(2)',
    } as const;

    /** A secondary button, whose fill is not the accent. */
    const secondary = '<ui-button variant="secondary">Cancel</ui-button>';

    /** Mounts `markup` with those values and the effects `choices` names. */
    async function chosen(
        choices: Readonly<Record<string, string>>,
        markup = secondary,
        values: Readonly<Record<string, string>> = own,
    ): Promise<UiButton> {
        const element = await mount(markup);

        for (const [name, value] of Object.entries(values)) {
            element.style.setProperty(name, value);
        }

        for (const [moment, effect] of Object.entries(choices)) {
            element.style.setProperty(`--ui-motion-${moment}`, effect);
        }

        return element;
    }

    /** The one part of the button's own tree `selector` finds, which is there to be found. */
    function piece(element: UiButton, selector: string): HTMLElement {
        const found = element.shadowRoot?.querySelector<HTMLElement>(selector);

        if (found === null || found === undefined) {
            throw new Error(`no ${selector} in the button`);
        }

        return found;
    }

    /** The layers a line on the edge is drawn on: the pointer's, and the focus's. */
    type Layer = '.edge' | '.focal';

    /** The layer a line on the edge is drawn on, the pointer's unless another is named. */
    function line(element: UiButton, layer: Layer = '.edge'): CSSStyleDeclaration {
        return getComputedStyle(piece(element, layer), '::before');
    }

    /** What these effects draw a button with, as it is now, its line read off `layer`. */
    function picture(element: UiButton, layer?: Layer): readonly string[] {
        const { boxShadow, translate, scale, backdropFilter } = getComputedStyle(inner(element));
        const { content, opacity, backgroundImage, backgroundSize } = line(element, layer);

        return [
            boxShadow,
            translate,
            scale,
            backdropFilter,
            getComputedStyle(inner(element), '::after').boxShadow,
            getComputedStyle(inner(element), '::after').borderTopColor,
            content,
            opacity,
            backgroundImage,
            backgroundSize,
        ];
    }

    /** What the browser computes a colour to, on an element of the page. */
    function colour(value: string): string {
        const probe = document.createElement('div');
        probe.style.color = value;
        document.body.append(probe);

        try {
            return getComputedStyle(probe).color;
        } finally {
            probe.remove();
        }
    }

    /** The pointer off every button, which is where a test finds it. */
    async function away(): Promise<void> {
        await cdp().send('Input.dispatchMouseEvent', {
            type: 'mouseMoved',
            x: innerWidth - 1,
            y: innerHeight - 1,
            buttons: 0,
        });
    }

    beforeEach(async () => {
        await away();
    });

    /** Every one of them, by the moment it answers. */
    const held = [
        ['hover-move', 'lift'],
        ['hover-move', 'zoom'],
        ['hover-fill', 'blur'],
        ['hover-shadow', 'sink'],
        ['hover-shadow', 'halo'],
        ['hover-shadow', 'inner'],
        ['hover-border', 'accent'],
        ['hover-border', 'trace'],
        ['hover-border', 'underline'],
        ['hover-border', 'sweep'],
    ] as const;

    /** The accent's channels as the browser writes a colour made from it. */
    const lit = 'color(srgb 0.0392157 0.0784314 0.117647';

    it.each([
        ['hover-move', 'lift', ['none', '0px -2px', 'none']],
        ['hover-move', 'zoom', ['none', 'none', '1.05']],
        ['hover-shadow', 'sink', ['rgba(0, 0, 0, 0.35) 0px 2px 5px 0px inset', 'none', 'none']],
        ['hover-shadow', 'halo', [`${lit} / 0.16) 0px 0px 0px 8px`, 'none', 'none']],
    ] as const)('holds the %s %s while the pointer rests', async (moment, effect, drawn) => {
        const element = await chosen({ [moment]: effect });

        expect(moved(element), 'at rest').toEqual(['none', 'none', 'none']);

        await userEvent.hover(inner(element));

        expect(moved(element), 'under the pointer').toEqual(drawn);

        await away();

        expect(moved(element), 'once it has gone').toEqual(['none', 'none', 'none']);
    });

    it.each(held)(
        'lets the focus win over the %s %s, and draws it on nothing that cannot be used',
        async (moment, effect) => {
            const element = await chosen({ [moment]: effect });
            const rest = picture(element);

            await userEvent.tab();
            await userEvent.hover(inner(element));

            expect(picture(element), 'the focus seen on it').toEqual(rest);

            inner(element).blur();

            expect(picture(element), 'under the pointer alone').not.toEqual(rest);

            element.toggleAttribute('disabled', true);
            await element.updateComplete;

            const plain = await chosen(
                {},
                '<ui-button variant="secondary" disabled>Cancel</ui-button>',
            );

            expect(inner(element).matches(':hover'), 'the pointer still on it').toBe(true);
            expect(picture(element), 'disabled').toEqual(picture(plain));
        },
    );

    it('goes on answering over its box at rest while the pointer lifts it, and no further down', async () => {
        const element = await chosen({ 'hover-move': 'lift' });
        const box = inner(element).getBoundingClientRect();
        /** What is hit that far down from the button's foot at rest, or up from it. */
        const hit = (down: number): Element | null | undefined =>
            element.shadowRoot?.elementFromPoint(box.left + box.width / 2, box.bottom + down);

        await userEvent.hover(inner(element));

        expect(inner(element).getBoundingClientRect().bottom, 'lifted').toBe(box.bottom - 2);
        expect(hit(-0.5), 'where it was').toBe(piece(element, '.edge > span'));
        expect(hit(-1.5), 'and a pixel up').toBe(piece(element, '.edge > span'));
        expect(hit(1), 'below it').not.toBe(piece(element, '.edge > span'));
    });

    it('answers over that box at rest too, so nothing new comes under a pointer as it lifts', async () => {
        const element = await chosen({ 'hover-move': 'lift' });
        const box = inner(element).getBoundingClientRect();

        expect(
            element.shadowRoot?.elementFromPoint(box.left + box.width / 2, box.bottom - 1.5),
        ).toBe(piece(element, '.edge > span'));
        expect(
            element.shadowRoot?.elementFromPoint(box.left + box.width / 2, box.bottom - 6),
            'what the button holds keeps the pointer',
        ).not.toBe(piece(element, '.edge > span'));
    });

    it('covers what the lift leaves of that box at the start of a turn a click began', async () => {
        const element = await chosen(
            { 'hover-move': 'lift', 'press-move': 'flip-vertical' },
            undefined,
            {
                ...own,
                '--ui-duration-flourish': '10s',
            },
        );
        const box = inner(element).getBoundingClientRect();

        await userEvent.hover(inner(element));
        inner(element).click();

        for (const animation of inner(element).getAnimations({ subtree: true })) {
            animation.pause();
            animation.currentTime = 0;
        }

        const covered = piece(element, '.edge > span').getBoundingClientRect();

        expect(covered.bottom, 'as far down').toBeGreaterThanOrEqual(box.bottom - 0.25);
        expect(covered.bottom, 'and hardly further').toBeLessThan(box.bottom + 1);
        expect(covered.top, 'as far up').toBeLessThanOrEqual(box.top);
    });

    /** How a button comes to be held larger: the moment, and what brings it there. */
    const zoomed = [
        ['hover-move', (element: UiButton) => userEvent.hover(inner(element))],
        ['focus-move', () => userEvent.tab()],
    ] as const;

    it.each(
        zoomed.flatMap(([moment, arrive]) =>
            ['squish', 'spring'].map((effect) => [moment, effect, arrive] as const),
        ),
    )(
        "answers over what the %s's zoom gained while the %s holds it smaller, and no further",
        async (moment, effect, arrive) => {
            const style = document.createElement('style');
            style.textContent =
                'ui-button::part(button) { box-sizing: border-box; width: 300px; height: 100px; margin: 20px; }';
            document.body.append(style);
            const element = await chosen({ [moment]: 'zoom', 'press-move': effect });
            const frame = piece(element, '.edge > span');

            await arrive(element);

            const box = inner(element).getBoundingClientRect();
            const answers = (inset: number): readonly boolean[] =>
                (
                    [
                        [box.left + inset, box.top + box.height / 2],
                        [box.right - inset, box.top + box.height / 2],
                        [box.left + box.width / 2, box.top + inset],
                        [box.left + box.width / 2, box.bottom - inset],
                    ] as const
                ).map(([x, y]) => element.shadowRoot?.elementFromPoint(x, y) === frame);

            expect(box.width, 'zoomed').toBeCloseTo(315, 3);

            await press(inner(element), true);

            expect(inner(element).getBoundingClientRect().width, 'held smaller').toBeLessThan(300);
            expect(answers(1), 'a pixel in').toEqual([true, true, true, true]);
            // As far in as what the press leaves of it, and nothing between the two.
            expect(answers((315 - inner(element).getBoundingClientRect().width) / 2 - 0.5)[0]).toBe(
                true,
            );
            expect(answers(-1), 'a pixel out').toEqual([false, false, false, false]);
        },
    );

    it.each(zoomed)(
        'beats from the size the %s gave it, and goes no smaller between the two',
        async (moment, arrive) => {
            const element = await chosen(
                { [moment]: 'zoom', 'press-move': 'heartbeat' },
                undefined,
                {
                    ...own,
                    '--ui-duration-effect': '10s',
                    '--ui-easing-enter': 'step-start',
                    '--ui-easing-emphasis': 'step-start',
                },
            );

            await arrive(element);
            inner(element).dispatchEvent(
                new PointerEvent('pointerdown', { bubbles: true, composed: true, button: 0 }),
            );

            const beat = inner(element)
                .getAnimations()
                .find((animation) => (animation as CSSAnimation).animationName === 'ui-heartbeat');

            beat?.pause();

            for (const [part, size] of [
                [0, '1.05'],
                [0.14, '1.24'],
                [0.28, '1.05'],
                [0.42, '1.18'],
                [0.7, '1.05'],
            ] as const) {
                if (beat !== undefined) {
                    beat.currentTime = part * 15000;
                }

                expect(getComputedStyle(inner(element)).scale, String(part)).toBe(size);
            }
        },
    );

    it('blurs the page behind it through the glass a theme gives, and takes no colour', async () => {
        const element = await chosen({ 'hover-fill': 'blur' });

        expect(getComputedStyle(inner(element)).backdropFilter, 'at rest').toBe('none');

        await userEvent.hover(inner(element));

        expect(getComputedStyle(inner(element)).backdropFilter).toBe('blur(3px) saturate(2)');
    });

    /** What a line on each kind of button is drawn in on a light page, from an accent near black. */
    const lines = [
        ['primary', 'color-mix(in oklab, rgb(10, 20, 30), color(srgb-linear 1 1 1) 60%)'],
        ['secondary', 'oklch(from rgb(10, 20, 30) calc(l - 0.1) c h)'],
    ] as const;

    it.each(lines)(
        "goes to the accent on a %s button's edge under the pointer, as its lines are drawn",
        async (variant, drawn) => {
            const element = await chosen(
                { 'hover-border': 'accent' },
                `<ui-button variant="${variant}">Save</ui-button>`,
                { ...own, '--ui-color-border-button-hover': 'rgb(4, 5, 6)' },
            );
            const edge = getComputedStyle(inner(element), '::after');

            expect(edge.borderTopColor, 'at rest').toBe('rgb(1, 2, 3)');

            await userEvent.hover(inner(element));

            expect(edge.borderTopColor, 'under the pointer').toBe(colour(drawn));

            await userEvent.tab();

            expect(edge.borderTopColor, "the focus wins, over the theme's too").toBe(
                'rgb(1, 2, 3)',
            );
        },
    );

    it.each([
        ['to black on a light page', 'light', 'rgb(0, 0, 255)', 0],
        ['to white on a dark one', 'dark', 'rgb(0, 0, 255)', 1],
        ['to white on a light page where it is near black', 'light', 'rgb(10, 20, 30)', 1],
        ['to black on a dark page where it is near white', 'dark', 'rgb(240, 250, 230)', 0],
    ])(
        "draws a filled button's lines in its accent moved %s",
        async (_which, scheme, accent, pole) => {
            const channel = String(pole);

            for (const [variant, name] of [
                ['primary', '--ui-color-accent'],
                ['danger', '--ui-color-danger'],
            ] as const) {
                const element = await chosen(
                    { 'hover-border': 'underline' },
                    `<ui-button variant="${variant}" style="color-scheme: ${scheme}">Save</ui-button>`,
                    { [name]: accent },
                );

                expect(line(element).backgroundImage, variant).toContain(
                    colour(
                        `color-mix(in oklab, ${accent}, color(srgb-linear ${channel} ${channel} ${channel}) 60%)`,
                    ),
                );
            }
        },
    );

    it.each([
        [
            'three fifths of the way to black on a light page',
            'light',
            'rgb(0, 0, 255)',
            'color-mix(in oklab, rgb(0, 0, 255), color(srgb-linear 0 0 0) 60%)',
        ],
        ['to white itself on a dark one', 'dark', 'rgb(0, 0, 255)', 'color(srgb-linear 1 1 1)'],
        [
            'three fifths of the way to white on a light page where it is near black',
            'light',
            'rgb(10, 20, 30)',
            'color-mix(in oklab, rgb(10, 20, 30), color(srgb-linear 1 1 1) 60%)',
        ],
        [
            'to black itself on a dark page where it is near white',
            'dark',
            'rgb(240, 250, 230)',
            'color(srgb-linear 0 0 0)',
        ],
    ])(
        "lights a filled button's edge in its accent moved %s",
        async (_which, scheme, accent, drawn) => {
            for (const [variant, name] of [
                ['primary', '--ui-color-accent'],
                ['danger', '--ui-color-danger'],
            ] as const) {
                const element = await chosen(
                    { 'hover-border': 'edge' },
                    `<ui-button variant="${variant}" style="color-scheme: ${scheme}">Save</ui-button>`,
                    { [name]: accent },
                );

                expect(line(element).boxShadow, variant).toBe(
                    `${colour(drawn)} 0px 0px 0px 2px inset`,
                );
            }
        },
    );

    it.each([
        ['nothing', 'a filled button on a light page', 'light', 'primary', 'transparent'],
        [
            'a line in shade',
            'a filled button on a dark one',
            'dark',
            'primary',
            'color-mix(in oklab, rgb(0, 0, 255), black 45%)',
        ],
        // Whose fill is as dark as the page: a line there would be brighter than it.
        ['nothing', 'a secondary button there', 'dark', 'secondary', 'transparent'],
    ])(
        "lays %s inside that light on %s, where a button's edge is its own colour",
        async (_what, _where, scheme, variant, inside) => {
            // Undeclared, and as the tokens declare it.
            for (const edge of [{}, { '--ui-color-border-button': 'currentColor' }]) {
                const element = await chosen(
                    { 'hover-border': 'edge' },
                    `<ui-button variant="${variant}" style="color-scheme: ${scheme}">Save</ui-button>`,
                    { '--ui-color-accent': 'rgb(0, 0, 255)', ...edge },
                );
                const band = line(element);

                inner(element).style.setProperty('--ui-fx-pointer-x', '10px');
                inner(element).style.setProperty('--ui-fx-pointer-y', '20px');

                expect(band.backgroundImage).toBe(
                    `linear-gradient(${colour(inside)} 0px, ${colour(inside)} 0px)`,
                );
                // A third pixel of band for it, the light taking the outer two, and both of them fading
                // from where the pointer is.
                expect(band.paddingTop).toBe('3px');
                expect(band.boxShadow).toMatch(/ 0px 0px 0px 2px inset$/);
                expect(band.maskImage).toMatch(
                    /^radial-gradient\(100% 100% at 10px 20px, rgb\(0, 0, 0\), rgba\(0, 0, 0, 0\)\), /,
                );
                expect(band.maskClip).toBe('border-box, content-box, border-box');
                expect(band.maskComposite).toBe('intersect, exclude, add');
            }
        },
    );

    it('draws neither that light nor the line inside it in forced colours', async () => {
        const element = await chosen(
            { 'hover-border': 'edge' },
            '<ui-button style="color-scheme: dark">Save</ui-button>',
            {},
        );
        const band = line(element);

        await cdp().send('Emulation.setEmulatedMedia', {
            features: [{ name: 'forced-colors', value: 'active' }],
        });

        try {
            expect([band.boxShadow, band.backgroundImage]).toEqual(['none', 'none']);
            expect(band.backgroundColor, 'nor a colour forced in its place').toMatch(/, 0\)$/);
        } finally {
            await cdp().send('Emulation.setEmulatedMedia', { features: [] });
        }
    });

    it.each(lines)("draws a line round a %s button's edge and back", async (variant, drawn) => {
        const element = await chosen(
            { 'hover-border': 'trace' },
            `<ui-button variant="${variant}">Save</ui-button>`,
        );
        const layer = line(element);
        const round = (): string => layer.getPropertyValue('--ui-fx-trace');

        expect([layer.content, layer.opacity], 'there at rest').toEqual(['""', '1']);
        expect(round(), 'drawn no way round').toBe('0deg');

        await userEvent.hover(inner(element));

        expect(round()).toBe('360deg');
        expect(layer.backgroundImage).toBe(
            `conic-gradient(${colour(drawn)} 360deg, rgba(0, 0, 0, 0) 0deg)`,
        );
        // Cut to the band, as the light on the edge is.
        expect(layer.maskImage).not.toBe('none');

        await away();

        expect(round(), 'and back').toBe('0deg');
    });

    it.each([
        ['underline', 'ltr', '50% 100%'],
        ['underline', 'rtl', '50% 100%'],
        ['sweep', 'ltr', '0px 100%'],
        ['sweep', 'rtl', '100% 100%'],
    ])(
        "draws the %s along a button's foot, in a page that reads %s from there",
        async (effect, direction, from) => {
            for (const [variant, drawn] of lines) {
                const element = await chosen(
                    { 'hover-border': effect },
                    `<ui-button variant="${variant}" dir="${direction}">Save</ui-button>`,
                );
                const layer = line(element);

                expect([layer.content, layer.opacity], 'there at rest').toEqual(['""', '1']);
                expect(layer.backgroundSize, 'of no length').toBe('0px 2px');

                await userEvent.hover(inner(element));

                expect(layer.backgroundSize, 'the whole of it').toBe('100% 2px');
                expect(layer.backgroundImage, variant).toBe(
                    `linear-gradient(${colour(drawn)} 0px, ${colour(drawn)} 0px)`,
                );
                expect([layer.backgroundPosition, layer.backgroundRepeat]).toEqual([
                    from,
                    'no-repeat',
                ]);

                await away();

                expect(layer.backgroundSize, 'and back').toBe('0px 2px');
            }
        },
    );

    /** Each moment that draws a line on the edge, the layer it draws it on, and what brings it. */
    const drawing = [
        ['hover-border', '.edge', (element: UiButton) => userEvent.hover(inner(element))],
        ['focus-border', '.focal', () => userEvent.tab()],
    ] as const;

    it.each(
        drawing.flatMap(([moment, layer]) =>
            (
                [
                    ['trace', '--ui-fx-trace', '0.3s', 'cubic-bezier(0.3, 0, 1, 1)'],
                    ['underline', 'background-size', '0.1s', 'cubic-bezier(0.2, 0, 1, 1)'],
                    ['sweep', 'background-size', '0.1s', 'cubic-bezier(0.2, 0, 1, 1)'],
                ] as const
            ).map(([effect, ...timing]) => [moment, effect, layer, timing] as const),
        ),
    )(
        "draws the %s's %s over a time and a curve of its own",
        async (moment, effect, where, timing) => {
            const element = await chosen({ [moment]: effect }, undefined, {
                '--ui-duration-state': '7ms',
                '--ui-duration-effect': '100ms',
                '--ui-duration-flourish': '200ms',
                '--ui-easing-state': 'cubic-bezier(0.1, 0, 1, 1)',
                '--ui-easing-enter': 'cubic-bezier(0.2, 0, 1, 1)',
                '--ui-easing-move': 'cubic-bezier(0.3, 0, 1, 1)',
            });
            const layer = line(element, where);

            expect([
                layer.transitionProperty,
                layer.transitionDuration,
                layer.transitionTimingFunction,
            ]).toEqual(timing);
        },
    );

    it.each(
        drawing.flatMap(([moment, layer, arrive]) =>
            ['trace', 'underline', 'sweep'].map(
                (effect) => [moment, effect, layer, arrive] as const,
            ),
        ),
    )(
        "draws the %s's %s in no forced colours, where the platform keeps no picture of a colour",
        async (moment, effect, where, arrive) => {
            const element = await chosen({ [moment]: effect });

            await arrive(element);

            expect(line(element, where).backgroundImage).not.toBe('none');

            await cdp().send('Emulation.setEmulatedMedia', {
                features: [{ name: 'forced-colors', value: 'active' }],
            });

            try {
                expect(line(element, where).backgroundImage).toBe('none');
            } finally {
                await cdp().send('Emulation.setEmulatedMedia', { features: [] });
            }
        },
    );

    /** What a sunk button is drawn with on a dark page, beside the shadow itself. */
    describe('and the hollow a sunk button lies in on a dark page', () => {
        /**
         * The surface a secondary is filled with, the label's colour its edge is in, the pointer's
         * fill and edge and a press's fill, each its own.
         */
        const colours = {
            ...own,
            '--ui-color-surface': 'rgb(4, 5, 6)',
            '--ui-color-text': 'rgb(200, 210, 220)',
            '--ui-color-hover': 'rgb(40, 50, 60)',
            '--ui-color-pressed': 'rgb(70, 80, 90)',
            '--ui-color-primary': 'rgb(100, 110, 120)',
            '--ui-color-border-button': 'currentColor',
            '--ui-color-border-button-hover': 'rgb(250, 240, 230)',
        } as const;

        /** Mounts a button on a dark page, with those colours and the effects `choices` names. */
        async function dark(
            choices: Readonly<Record<string, string>>,
            markup = secondary,
        ): Promise<UiButton> {
            const element = await chosen(choices, markup, colours);
            element.style.colorScheme = 'dark';

            return element;
        }

        /** The pointer on the button, the focus or a press, as a reader brings each. */
        const reach = {
            hover: (element: UiButton): Promise<void> => userEvent.hover(inner(element)),
            focus: (): Promise<void> => userEvent.tab(),
            press: (element: UiButton): Promise<void> => press(inner(element), true),
        } as const;

        /** The upper side of the edge, and the three others where they are all of one colour. */
        function edge(element: UiButton): readonly [string, string] {
            const { borderTopColor, borderRightColor, borderBottomColor, borderLeftColor } =
                getComputedStyle(inner(element), '::after');

            expect([borderRightColor, borderLeftColor], 'the two sides').toEqual([
                borderBottomColor,
                borderBottomColor,
            ]);

            return [borderTopColor, borderBottomColor];
        }

        /** A colour of the edge as the sunk shadow leaves it, `amount`% of it in the black. */
        function shaded(value: string, amount = 55): string {
            return colour(`color-mix(in oklab, ${value} ${String(amount)}%, black)`);
        }

        /** The numbers of a colour, to the third decimal: a mix of a mix is rounded on the way. */
        function numbers(value: string): readonly string[] {
            return [...value.matchAll(/-?[\d.]+/g)].map(([number]) => Number(number).toFixed(3));
        }

        it.each([
            ['hover', 'rgb(250, 240, 230)'],
            ['focus', 'rgb(200, 210, 220)'],
            ['press', 'rgb(250, 240, 230)'],
        ] as const)(
            'lays a secondary on the hover colour for the %s, the top of its edge in the shade',
            async (moment, rim) => {
                const element = await dark({
                    'hover-fill': 'none',
                    'press-fill': 'none',
                    [`${moment}-shadow`]: 'sink',
                });

                expect(background(element), 'at rest').toBe('rgb(4, 5, 6)');
                expect(edge(element)).toEqual(['rgb(200, 210, 220)', 'rgb(200, 210, 220)']);

                await reach[moment](element);

                expect(background(element)).toBe('rgb(40, 50, 60)');
                expect(edge(element)).toEqual([shaded(rim), rim]);

                element.style.colorScheme = 'light';

                expect(background(element), 'on a light page').toBe('rgb(4, 5, 6)');
                expect(edge(element)).toEqual([rim, rim]);
            },
        );

        it('leaves a filled button its own fill, and shades the top of its edge the same', async () => {
            const element = await dark({ 'focus-shadow': 'sink' }, '<ui-button>Save</ui-button>');

            await userEvent.tab();

            expect(background(element)).toBe('rgb(100, 110, 120)');
            // Its edge is no colour at all, so what is left of it along the top is the shade.
            expect(edge(element)).toEqual([shaded('transparent'), 'rgba(0, 0, 0, 0)']);
        });

        it('is the shadow alone on a fill a theme names apart, and beside an edge it softens', async () => {
            const element = await dark({ 'focus-shadow': 'sink' });

            await userEvent.tab();

            expect([background(element), moved(element)[0]]).toEqual([
                'rgb(40, 50, 60)',
                'rgb(0, 0, 0) 0px 2px 5px 0px inset',
            ]);

            element.style.setProperty('--ui-color-surface-control', 'rgb(7, 8, 9)');

            expect([background(element), moved(element)[0]], 'its own fill').toEqual([
                'rgb(7, 8, 9)',
                'rgba(0, 0, 0, 0.7) 0px 2px 5px 0px inset',
            ]);
            expect(edge(element)[0], 'the edge as it comes').toBe(shaded('rgb(200, 210, 220)'));

            element.style.setProperty('--ui-color-border-button', 'rgb(11, 12, 13)');

            expect(edge(element), 'a softened one').toEqual(['rgb(11, 12, 13)', 'rgb(11, 12, 13)']);
        });

        it.each([
            ['the default theme', 'the hollow', undefined],
            ['Matrix', 'the hollow', matrix],
            ['Glass', 'the shadow alone', glass],
        ] as const)('is, under %s, %s', async (_name, drawn, theme) => {
            const hollow = drawn === 'the hollow';
            const style = document.createElement('style');
            style.textContent =
                tokenStyleSheet() + (theme === undefined ? '' : themeStyleSheet(theme));
            document.body.append(style);

            const element = await still(secondary);
            element.parentElement?.setAttribute('data-ui-theme', theme?.name ?? '');
            element.style.colorScheme = 'dark';

            for (const [moment, effect] of [
                ['move', 'none'],
                ['fill', 'none'],
                ['shadow', 'sink'],
                ['border', 'none'],
            ] as const) {
                element.style.setProperty(`--ui-motion-focus-${moment}`, effect);
            }

            const [rest, whole] = [background(element), edge(element)];

            expect(whole[0], 'one colour all round at rest').toBe(whole[1]);

            await userEvent.tab();

            expect(moved(element)[0]).toBe(
                `${hollow ? 'rgb(0, 0, 0)' : 'rgba(0, 0, 0, 0.7)'} 0px 2px 5px 0px inset`,
            );
            expect(background(element) === rest, 'its fill as it rests').toBe(!hollow);
            expect(edge(element)).toEqual([hollow ? shaded(whole[1]) : whole[1], whole[1]]);
        });

        it('leaves a fill that answers the pointer or a press as it is', async () => {
            const element = await dark({ 'hover-shadow': 'sink', 'press-shadow': 'sink' });

            await userEvent.hover(inner(element));

            expect(background(element), 'the hover colour already').toBe('rgb(40, 50, 60)');

            await press(inner(element), true);

            expect(background(element), 'the pressed one').toBe('rgb(70, 80, 90)');
        });

        it('tints what a sunk secondary lies on, rather than the fill it hides', async () => {
            const element = await dark({ 'focus-shadow': 'sink', 'focus-fill': 'tint' });

            await userEvent.tab();

            expect(background(element)).toBe(
                colour(
                    'oklch(from color-mix(in oklab, rgb(40, 50, 60) 90%, rgb(10, 20, 30)) l c h / max(alpha, 0.6))',
                ),
            );
        });

        it.each([
            ['hover-fill', 'shimmer'],
            ['hover-fill', 'flood'],
            ['focus-fill', 'shimmer'],
            ['focus-fill', 'flood'],
        ])('keeps the fill as it rests beside the %s %s', async (moment, effect) => {
            const element = await dark({ 'focus-shadow': 'sink', [moment]: effect });

            await userEvent.tab();

            expect(background(element)).toBe('rgb(4, 5, 6)');
            expect(edge(element)[0], 'the shade all the same').toBe(shaded('rgb(200, 210, 220)'));
        });

        it.each([
            ['focus', 'none'],
            ['focus', 'highlight'],
            ['focus', 'accent'],
            ['hover', 'none'],
            ['hover', 'accent'],
        ] as const)('shades the edge the %s draws, chosen %s', async (moment, effect) => {
            const plain = await dark({ [`${moment}-border`]: effect });

            await reach[moment](plain);

            const [rim] = edge(plain);

            plain.remove();
            await away();

            const element = await dark({
                [`${moment}-border`]: effect,
                [`${moment}-shadow`]: 'sink',
            });

            await reach[moment](element);

            const [top, bottom] = edge(element);

            expect(numbers(top)).toEqual(numbers(shaded(rim)));
            expect(bottom).toBe(rim);
        });

        it('lets a press that raises the button take it out of there, and puts it back', async () => {
            const element = await dark({
                'hover-fill': 'none',
                'hover-border': 'none',
                'press-fill': 'none',
                'focus-shadow': 'sink',
                'press-shadow': 'raise',
            });
            const hollow = ['rgb(40, 50, 60)', shaded('rgb(200, 210, 220)')];

            await userEvent.tab();

            expect([background(element), edge(element)[0]]).toEqual(hollow);

            await press(inner(element), true);

            expect([background(element), edge(element)[0]], 'raised').toEqual([
                'rgb(4, 5, 6)',
                shaded('rgb(200, 210, 220)', 100),
            ]);

            await press(inner(element), false);

            expect([background(element), edge(element)[0]], 'let go').toEqual(hollow);
        });

        it('keeps the edge whole for a reader who asks for more contrast', async () => {
            const element = await dark({ 'focus-shadow': 'sink' });

            await userEvent.tab();
            await under('prefers-contrast', 'more', () => {
                expect(edge(element)).toEqual(['rgb(200, 210, 220)', 'rgb(200, 210, 220)']);

                return Promise.resolve();
            });

            expect(edge(element)[0], 'and shaded for the rest').toBe(shaded('rgb(200, 210, 220)'));
        });
    });

    /** What the focus holds: each drawn as the pointer draws the effect of that name. */
    describe('and what the focus holds', () => {
        const stays = [
            ['move', 'lift'],
            ['move', 'zoom'],
            ['fill', 'blur'],
            ['shadow', 'raise'],
            ['shadow', 'sink'],
            ['shadow', 'halo'],
            ['shadow', 'glow'],
            ['shadow', 'inner'],
            ['border', 'accent'],
            ['border', 'trace'],
            ['border', 'underline'],
            ['border', 'sweep'],
        ] as const;

        it.each(stays)(
            'holds the %s %s as the pointer does, and lets it go',
            async (part, effect) => {
                const other = await chosen({ [`hover-${part}`]: effect });

                await userEvent.hover(inner(other));

                const hovered = picture(other);

                await away();
                other.remove();

                const element = await chosen({ [`focus-${part}`]: effect });
                const rest = picture(element, '.focal');

                expect(hovered, 'something to see').not.toEqual(rest);

                await userEvent.tab();

                expect(picture(element, '.focal'), 'at the focus').toEqual(hovered);

                await userEvent.hover(inner(element));

                expect(picture(element, '.focal'), 'the pointer resting on it').toEqual(hovered);

                inner(element).blur();

                expect(picture(element, '.focal'), 'under the pointer alone').toEqual(rest);
            },
        );

        it.each(stays)(
            'draws the %s %s on no button the page marks aria-disabled',
            async (part, effect) => {
                const element = await chosen(
                    { [`focus-${part}`]: effect },
                    '<ui-button variant="secondary" aria-disabled="true">Cancel</ui-button>',
                );
                const rest = picture(element, '.focal');

                await userEvent.tab();

                expect(inner(element).matches(':focus-visible'), 'reached').toBe(true);
                expect(picture(element, '.focal')).toEqual(rest);
            },
        );

        it.each([
            ['underline', 'ltr', '50% 100%'],
            ['underline', 'rtl', '50% 100%'],
            ['sweep', 'ltr', '0px 100%'],
            ['sweep', 'rtl', '100% 100%'],
        ])(
            "draws the %s along a button's foot, in a page that reads %s from there",
            async (effect, direction, from) => {
                const element = await chosen(
                    { 'focus-border': effect },
                    `<ui-button variant="secondary" dir="${direction}">Cancel</ui-button>`,
                );
                const layer = line(element, '.focal');

                await userEvent.tab();

                expect([layer.backgroundPosition, layer.backgroundRepeat]).toEqual([
                    from,
                    'no-repeat',
                ]);
            },
        );

        it("cuts its line to the band on the edge, as it cuts the pointer's", async () => {
            const element = await chosen({ 'hover-border': 'underline', 'focus-border': 'trace' });
            const band = (layer: Layer): readonly string[] => {
                const { inset, padding, borderRadius, maskImage, maskComposite, pointerEvents } =
                    line(element, layer);

                return [inset, padding, borderRadius, maskImage, maskComposite, pointerEvents];
            };

            expect(band('.focal')).toEqual(band('.edge'));
            expect(line(element, '.focal').maskImage, 'cut at all').not.toBe('none');
        });

        /** Each line, and what draws it. */
        const drawn = [
            ['trace', '--ui-fx-trace'],
            ['underline', 'background-size'],
            ['sweep', 'background-size'],
        ] as const;

        /** Gives the lines a time to be drawn in, once the button is as a test wants it. */
        function slowly(element: UiButton): void {
            element.style.setProperty('--ui-duration-effect', '10s');
            element.style.setProperty('--ui-duration-flourish', '10s');
        }

        /** What is on its way on one of the two layers. */
        function going(element: UiButton, layer: Layer): readonly string[] {
            return piece(element, layer)
                .getAnimations({ subtree: true })
                .filter((animation) => animation instanceof CSSTransition)
                .map(({ transitionProperty }) => transitionProperty);
        }

        it.each(drawn)(
            'undraws the %s as the focus leaves, whatever the pointer draws on the edge',
            async (effect, moves) => {
                const element = await chosen({ 'hover-border': 'edge', 'focus-border': effect });

                await userEvent.tab();

                const held = picture(element, '.focal');

                slowly(element);
                inner(element).blur();

                expect(going(element, '.focal'), 'on its way back').toEqual([moves]);
                expect(picture(element, '.focal'), 'from where it was').toEqual(held);
            },
        );

        it.each(drawn)(
            'draws the %s once where the pointer chose it too, and holds it from one to the other',
            async (effect, moves) => {
                const element = await chosen({ 'hover-border': effect, 'focus-border': effect });
                const rest = picture(element);

                await userEvent.hover(inner(element));

                const held = picture(element);

                expect(held, 'drawn').not.toEqual(rest);

                slowly(element);
                await userEvent.tab();

                expect(picture(element), 'the focus on it').toEqual(held);
                expect(going(element, '.edge'), 'nothing drawn again').toEqual([]);
                expect(line(element, '.focal').content, 'nor twice').toBe('none');

                await away();

                expect(picture(element), 'the focus alone').toEqual(held);
                expect(going(element, '.edge'), 'and nothing undrawn').toEqual([]);

                inner(element).blur();

                expect(going(element, '.edge'), 'until both have gone').toEqual([moves]);
            },
        );

        it("draws its line as the pointer's other one is undrawn", async () => {
            const element = await chosen({ 'hover-border': 'underline', 'focus-border': 'sweep' });
            const lengths = (): readonly string[] =>
                (['.edge', '.focal'] as const).map((layer) => line(element, layer).backgroundSize);

            await userEvent.hover(inner(element));

            expect(lengths(), 'under the pointer').toEqual(['100% 2px', '0px 2px']);

            await userEvent.tab();

            expect(lengths(), 'at the focus').toEqual(['0px 2px', '100% 2px']);
        });

        /** Gives a theme's edge under the pointer a colour of its own. */
        const edged = { ...own, '--ui-color-border-button-hover': 'rgb(4, 5, 6)' } as const;

        /** The colour of the button's edge. */
        function edge(element: UiButton): string {
            return getComputedStyle(inner(element), '::after').borderTopColor;
        }

        it.each([
            'none',
            'edge',
            'trace',
            'underline',
            'sweep',
            'rainbow',
            'orbit',
            'comet',
            'pulse',
            'explode',
            'shockwave',
            'bloom',
        ])(
            "puts the edge a theme gives the pointer aside at the focus where the focus's is %s",
            async (effect) => {
                const element = await chosen({ 'focus-border': effect }, undefined, edged);

                await userEvent.tab();
                await userEvent.hover(inner(element));

                expect(edge(element)).toBe('rgb(1, 2, 3)');
            },
        );

        it("leaves that edge the pointer's where nobody chose, and holds it as the highlight", async () => {
            const element = await chosen({}, undefined, edged);

            await userEvent.tab();

            expect(edge(element), 'the focus alone').toBe('rgb(1, 2, 3)');

            await userEvent.hover(inner(element));

            expect(edge(element), 'the pointer on it').toBe('rgb(4, 5, 6)');

            await away();
            element.style.setProperty('--ui-motion-focus-border', 'highlight');

            expect(edge(element), 'the highlight').toBe('rgb(4, 5, 6)');

            inner(element).blur();

            expect(edge(element), 'once it has gone').toBe('rgb(1, 2, 3)');
        });

        it('holds the accent over the edge a theme gives the pointer', async () => {
            const element = await chosen({ 'focus-border': 'accent' }, undefined, edged);

            await userEvent.tab();
            await userEvent.hover(inner(element));

            expect(edge(element)).toBe(colour(lines[1][1]));
        });
    });

    /**
     * What goes on for as long as the pointer rests there, or follows it while it is near. What loops
     * is read held at a point of its round, since it lands nowhere.
     */
    describe('and what the pointer keeps going', () => {
        /** The time taken out of all but the loop, on a straight clock, so a time in it is a part. */
        const looped = {
            ...own,
            '--ui-duration-loop': '1000ms',
            '--ui-easing-state': 'linear',
        } as const;

        /** Each time and each curve its own, so a read says which one an effect takes. */
        const timed = {
            ...own,
            '--ui-duration-state': '7ms',
            '--ui-duration-effect': '100ms',
            '--ui-duration-flourish': '200ms',
            '--ui-duration-loop': '1000ms',
            '--ui-duration-follow': '30ms',
            '--ui-easing-state': 'cubic-bezier(0.1, 0, 1, 1)',
            '--ui-easing-enter': 'cubic-bezier(0.2, 0, 1, 1)',
            '--ui-easing-move': 'cubic-bezier(0.3, 0, 1, 1)',
            '--ui-easing-exit': 'cubic-bezier(0.4, 0, 1, 1)',
            '--ui-easing-emphasis': 'cubic-bezier(0.5, 0, 1, 1)',
        } as const;

        /** What follows the pointer caught up with it at once, and the rest over a time. */
        const followed = { ...timed, '--ui-duration-follow': '0s' } as const;

        /** The layer over the button's fill and under its label: the flood, and the light round it. */
        function under(element: UiButton): CSSStyleDeclaration {
            return getComputedStyle(piece(element, '.edge'), '::after');
        }

        /** The layer its lights are drawn on under the label. */
        function lights(element: UiButton): CSSStyleDeclaration {
            return getComputedStyle(inner(element), '::after');
        }

        /** What loops on the button and on its layers. */
        function loops(element: UiButton): readonly CSSAnimation[] {
            return inner(element)
                .getAnimations({ subtree: true })
                .filter((animation) => animation instanceof CSSAnimation);
        }

        /** Holds it at `time` of its run. */
        function hold(element: UiButton, time: number): void {
            for (const loop of loops(element)) {
                loop.pause();
                loop.currentTime = time;
            }
        }

        /** Lands what is on its way there, and leaves what loops. */
        function land(element: UiButton): void {
            for (const animation of inner(element).getAnimations({ subtree: true })) {
                if (animation instanceof CSSTransition) {
                    animation.finish();
                }
            }
        }

        /** Gives the next button a box of its own, `width` by `height` pixels. */
        function sized(width: number, height: number): void {
            const style = document.createElement('style');
            style.textContent = `ui-button::part(button) { box-sizing: border-box; width: ${String(width)}px; height: ${String(height)}px; }`;
            document.body.append(style);
        }

        /** What the browser computes a transform to, on an element of the page. */
        function transformed(value: string): string {
            const probe = document.createElement('div');
            probe.style.transform = value;
            document.body.append(probe);

            try {
                return getComputedStyle(probe).transform;
            } finally {
                probe.remove();
            }
        }

        /** Holds one computed transform or colour to another, each of its numbers to a thousandth. */
        function alike(found: string, wanted: string): void {
            const [mine, theirs] = [found, wanted].map((value) =>
                [...value.replace('matrix3d', '').matchAll(/-?\d+(?:\.\d+)?(?:e-?\d+)?/g)].map(
                    ([figure]) => Number(figure),
                ),
            );

            expect(mine, found).toHaveLength(theirs?.length ?? 0);

            for (const [index, figure] of (theirs ?? []).entries()) {
                expect(mine?.[index], `${found} at ${String(index)}`).toBeCloseTo(figure, 3);
            }
        }

        it.each([
            ['hover-move', 'breathe', 'ui-swell', null, 1000, 'alternate'],
            ['hover-shadow', 'neon', 'ui-swell', '::after', 1000, 'alternate'],
            ['hover-shadow', 'breathe', 'ui-swell', '::after', 1000, 'alternate'],
            ['hover-fill', 'shimmer', 'ui-hover-shimmer', '::after', 1250, 'normal'],
            ['hover-border', 'rainbow', 'ui-turn', '::before', 2000, 'normal'],
            ['hover-border', 'orbit', 'ui-turn', '::before', 4000 / 3, 'normal'],
            ['hover-border', 'comet', 'ui-turn', '::before', 2000, 'normal'],
        ] as const)(
            'loops the %s %s while the pointer rests there, held where it was once it has gone',
            async (moment, effect, name, layer, duration, direction) => {
                const element = await chosen({ [moment]: effect }, undefined, timed);
                const [loop, ...others] = loops(element);
                const drawn = loop?.effect as KeyframeEffect;
                const swells = direction === 'alternate';

                expect(others, 'one loop').toEqual([]);
                expect([loop?.animationName, drawn.pseudoElement]).toEqual([name, layer]);
                expect(drawn.getTiming()).toMatchObject({ direction, iterations: Infinity });
                expect(Number(drawn.getTiming().duration), 'a round').toBeCloseTo(duration, 1);
                expect(drawn.getKeyframes()[0]?.easing, 'its curve').toBe(
                    swells ? timed['--ui-easing-state'] : 'linear',
                );
                expect(loop?.playState, 'at rest').toBe('paused');

                await userEvent.hover(inner(element));

                expect(loop?.playState, 'under the pointer').toBe('running');

                if (loop !== undefined) {
                    loop.currentTime = 400;
                }

                await press(inner(element), true);

                // What swells holds the size it had under the pointer that pressed it.
                expect(loop?.playState, 'pressed').toBe(swells ? 'paused' : 'running');

                await press(inner(element), false);
                await away();

                expect(loop?.playState, 'once it has gone').toBe('paused');
                expect(loops(element), 'the same one').toEqual([loop]);
                expect(Number(loop?.currentTime), 'where it was').toBeGreaterThan(399);

                element.style.setProperty('--ui-iteration-loop', '3');

                expect(
                    getComputedStyle(inner(element)).animationIterationCount +
                        lights(element).animationIterationCount +
                        under(element).animationIterationCount +
                        line(element).animationIterationCount,
                    'as many rounds as a host asks for',
                ).toContain('3');
            },
        );

        it('swells the button and settles it, never smaller than it rests', async () => {
            const element = await chosen({ 'hover-move': 'breathe' }, undefined, looped);
            const size = (): string => getComputedStyle(inner(element)).transform;
            const by = (part: number): string =>
                `matrix(${String(part)}, 0, 0, ${String(part)}, 0, 0)`;

            hold(element, 1000);

            expect(size(), 'at rest').toBe(by(1));

            await userEvent.hover(inner(element));

            for (const [time, part] of [
                [0, 1],
                [500, 1.03],
                [1000, 1.06],
                [1500, 1.03],
            ] as const) {
                hold(element, time);

                expect(size(), String(time)).toBe(by(part));
            }

            await away();

            expect(size(), 'once it has gone').toBe(by(1));
        });

        it.each([
            [
                'neon',
                `${lit}) 0px 0px 0px 1px, ${lit} / 0.7) 0px 0px 4px 1px, ${lit} / 0.35) 0px 0px 10px 2px`,
                `${lit}) 0px 0px 0px 1px, ${lit}) 0px 0px 8px 2px, ${lit} / 0.5) 0px 0px 24px 6px`,
            ],
            ['breathe', `${lit} / 0) 0px 0px 0px 0px`, `${lit}) 0px 0px 15px 0px`],
        ])(
            'lights the button from round it by the %s, which swells and settles',
            async (effect, settled, swelled) => {
                const element = await chosen({ 'hover-shadow': effect }, undefined, looped);
                const strengths = (): readonly string[] =>
                    [...under(element).boxShadow.matchAll(/ \/ ([\d.]+)\)/g)].map(
                        ([, strength]) => strength ?? '',
                    );

                hold(element, 1000);

                expect(under(element).content, 'there at rest').toBe('""');
                expect(new Set(strengths()), 'at nothing').toEqual(new Set(['0']));

                await userEvent.hover(inner(element));
                hold(element, 0);

                expect(under(element).boxShadow, 'settled').toBe(settled);

                hold(element, 1000);

                expect(under(element).boxShadow, 'swelled').toBe(swelled);
                expect(moved(element)[0], "the button's own shadow as it was").toBe('none');

                await away();

                expect(new Set(strengths()), 'once it has gone').toEqual(new Set(['0']));
            },
        );

        it.each([
            ['raise', '0'],
            ['sink', '0'],
            ['none', '1'],
        ])(
            'leaves the light round it to a press that brings the %s: %s of it stays',
            async (effect, stays) => {
                const element = await chosen({ 'hover-shadow': 'neon', 'press-shadow': effect });

                await userEvent.hover(inner(element));

                expect(under(element).getPropertyValue('--ui-fx-lit'), 'under the pointer').toBe(
                    '1',
                );

                await press(inner(element), true);

                expect(under(element).getPropertyValue('--ui-fx-lit'), 'pressed').toBe(stays);
            },
        );

        it("lays the flood's circle and the light round it on the button's own box", async () => {
            sized(100, 40);
            const element = await chosen({ 'hover-fill': 'flood', 'hover-shadow': 'neon' });
            const layer = under(element);

            // By a border as wide as the button's, laid by its middle: a screen of parts of a pixel
            // rounds the two alike, where it rounds a border and an inset apart.
            expect([
                layer.width,
                layer.height,
                layer.borderTopWidth,
                layer.borderTopColor,
                layer.boxSizing,
                layer.top,
                layer.left,
                layer.placeSelf,
            ]).toEqual([
                '98px',
                '38px',
                '1px',
                'rgba(0, 0, 0, 0)',
                'content-box',
                '-1px',
                '-1px',
                'unsafe center',
            ]);
            expect([layer.zIndex, layer.pointerEvents, layer.borderRadius]).toEqual([
                '-1',
                'none',
                getComputedStyle(inner(element)).borderRadius,
            ]);
            expect([layer.backgroundOrigin, layer.backgroundClip]).toEqual([
                'border-box',
                'border-box',
            ]);
            expect([layer.backgroundImage === 'none', layer.boxShadow === 'none']).toEqual([
                false,
                false,
            ]);
        });

        it('moves what is drawn on that layer each on its own time and curve', async () => {
            const element = await chosen({ 'hover-fill': 'flood' }, undefined, timed);
            const layer = under(element);

            expect(layer.transitionProperty).toBe(
                '--ui-fx-flood, --ui-fx-flood-x, --ui-fx-flood-y, --ui-fx-ink, --ui-fx-lit',
            );
            expect(layer.transitionDuration, 'the middle at once').toBe(
                '0.2s, 0s, 0s, 0.007s, 0.1s',
            );
            expect(layer.transitionTimingFunction).toBe(
                [
                    timed['--ui-easing-move'],
                    timed['--ui-easing-move'],
                    timed['--ui-easing-move'],
                    timed['--ui-easing-state'],
                    timed['--ui-easing-enter'],
                ].join(', '),
            );

            await press(inner(element), true);

            expect(layer.transitionDuration, 'its colour at once under a press').toBe(
                '0.2s, 0s, 0s, 0s, 0.1s',
            );

            inner(element).toggleAttribute('data-gliding', true);

            expect(layer.transitionDuration, 'and gliding').toBe('0.2s, 0.2s, 0.2s, 0s, 0.1s');

            await press(inner(element), false);

            expect(layer.transitionDuration, 'let go').toBe('0.2s, 0.2s, 0.2s, 0.007s, 0.1s');
        });

        it.each([
            ['primary', '--ui-color-primary-hover', '--ui-color-primary-pressed'],
            ['danger', '--ui-color-danger-button-hover', '--ui-color-danger-button-pressed'],
            ['secondary', '--ui-color-hover', '--ui-color-pressed'],
        ])(
            'floods a %s button with its hover colour, and with the pressed one where a press brings it',
            async (variant, hover, pressed) => {
                const colours = {
                    ...own,
                    [hover]: 'rgb(7, 8, 9)',
                    [pressed]: 'rgb(11, 12, 13)',
                };
                // A primary's is worked out from it, and comes to the same where it is opaque.
                const brought = colour(
                    variant === 'secondary' ? 'rgb(7, 8, 9)' : 'oklab(from rgb(7, 8, 9) l a b)',
                );

                for (const [fill, held] of [
                    ['', 'rgb(11, 12, 13)'],
                    ['none', brought],
                ] as const) {
                    const element = await chosen(
                        { 'hover-fill': 'flood', 'press-fill': fill },
                        `<ui-button variant="${variant}">Save</ui-button>`,
                        colours,
                    );
                    const circle = (colour: string, from: string, to: string): string =>
                        `radial-gradient(circle, ${colour} calc(${from}), rgba(0, 0, 0, 0) ${to})`;
                    const whole = ['100% + 1px', 'calc(100% + 2px)'] as const;

                    expect(under(element).content, 'there at rest').toBe('""');
                    expect(under(element).backgroundImage, 'of no size').toBe(
                        circle(brought, '0% - 1px', '0%'),
                    );

                    await userEvent.hover(inner(element));

                    expect(under(element).backgroundImage, 'the whole of it').toBe(
                        circle(brought, ...whole),
                    );

                    await press(inner(element), true);

                    expect(under(element).backgroundImage, `pressed, ${fill}`).toBe(
                        circle(held, ...whole),
                    );

                    await press(inner(element), false);
                    await away();

                    expect(under(element).getPropertyValue('--ui-fx-flood'), 'and back').toBe('0');
                    element.remove();
                }
            },
        );

        it.each([
            ['a light one toward black', '', 'primary', 'rgb(160 174 192 / 0.8)', 'calc(l * 0.85)'],
            [
                'a dark one toward white',
                '',
                'primary',
                'rgb(41 53 70 / 0.8)',
                'calc(l + (1 - l) * 0.15)',
            ],
            [
                'and by more of it where more shows',
                '',
                'primary',
                'rgb(160 174 192 / 0.4)',
                'calc(l * 0.55)',
            ],
            [
                'but not what floods a pressed toggle, more of its own tint',
                'toggle pressed',
                'selected',
                'rgb(51 65 85 / 0.2)',
                'l',
            ],
        ])(
            'moves what floods a primary toward its label where the page shows through it, %s',
            async (_which, attributes, name, given, lightness) => {
                const element = await chosen(
                    { 'hover-fill': 'flood' },
                    `<ui-button ${attributes}>Save</ui-button>`,
                    { ...own, [`--ui-color-${name}-hover`]: given },
                );
                const probe = document.createElement('i');
                probe.style.color = `oklab(from ${under(element).getPropertyValue('--ui-fx-ink')} l a b / alpha)`;
                document.body.append(probe);

                alike(
                    getComputedStyle(probe).color,
                    colour(`oklab(from ${given} ${lightness} a b / alpha)`),
                );
            },
        );

        it('floods from where the pointer came in, and drains to where it leaves', async () => {
            sized(100, 40);
            const element = await chosen({ 'hover-fill': 'flood' }, undefined, timed);
            const box = inner(element).getBoundingClientRect();
            const point = (type: string, x: number, y: number): void => {
                inner(element).dispatchEvent(
                    new PointerEvent(type, { clientX: box.left + x, clientY: box.top + y }),
                );
            };
            const middle = (): readonly string[] =>
                ['x', 'y'].map((axis) => under(element).getPropertyValue(`--ui-fx-flood-${axis}`));

            expect(middle(), 'nowhere yet').toEqual(['50%', '50%']);

            point('pointerenter', 30, 10);

            expect(middle(), 'in').toEqual(['30%', '25%']);
            expect(under(element).backgroundImage).toMatch(/^radial-gradient\(circle at 30% 25%, /);

            point('pointerleave', 80, 30);

            expect(middle(), 'out').toEqual(['80%', '75%']);
        });

        it('sweeps a sheen across the button under the pointer, and lets it go from there', async () => {
            const element = await chosen({ 'hover-fill': 'shimmer' }, undefined, looped);
            const painted = document.createElement('i');
            inner(element).append(painted);
            /** The picture with that much of the sheen, as the browser writes it. */
            const sheen = (part: string): string => {
                painted.style.color = `rgb(from var(--ui-fx-sheen) r g b / calc(alpha * ${part}))`;

                return `linear-gradient(100deg, rgba(0, 0, 0, 0) 35%, ${getComputedStyle(painted).color} 50%, rgba(0, 0, 0, 0) 65%)`;
            };

            expect(lights(element).backgroundImage, 'at nothing at rest').toBe(sheen('0'));

            await userEvent.hover(inner(element));

            expect(lights(element).backgroundImage).toBe(sheen('1'));
            expect([lights(element).backgroundSize, lights(element).backgroundRepeat]).toEqual([
                '250% 100%',
                'no-repeat',
            ]);

            for (const [time, at] of [
                [0, '150% 0px'],
                [250, '110% 0px'],
                [1000, '-10% 0px'],
            ] as const) {
                hold(element, time);

                expect(lights(element).backgroundPosition, String(time)).toBe(at);
            }

            await away();

            expect(lights(element).backgroundImage, 'once it has gone').toBe(sheen('0'));
            expect(lights(element).backgroundPosition, 'where it was').toBe('-10% 0px');
        });

        it("brings that sheen in and out over the effect, and the edge's colour as it was", async () => {
            const element = await chosen({ 'hover-fill': 'shimmer' }, undefined, timed);
            const { transitionProperty, transitionDuration, transitionTimingFunction } =
                lights(element);

            expect([transitionProperty, transitionDuration, transitionTimingFunction]).toEqual([
                'border-color, --ui-fx-lit',
                '0.007s, 0.1s',
                `${timed['--ui-easing-state']}, ${timed['--ui-easing-enter']}`,
            ]);
        });

        it.each([
            ['its pressed colour', '', 'none'],
            ['no colour', 'none', 'linear-gradient'],
        ])('puts the sheen out under a press that brings %s', async (_what, fill, drawn) => {
            const element = await chosen({ 'hover-fill': 'shimmer', 'press-fill': fill });

            await userEvent.hover(inner(element));
            await press(inner(element), true);

            expect(lights(element).backgroundImage.startsWith(drawn)).toBe(true);
        });

        it("sweeps the focus's own sheen, whole, where both moments chose one", async () => {
            const element = await chosen(
                { 'hover-fill': 'shimmer', 'focus-fill': 'shimmer' },
                undefined,
                looped,
            );
            const painted = document.createElement('i');
            inner(element).append(painted);
            painted.style.color = 'rgb(from var(--ui-fx-sheen) r g b / alpha)';

            await userEvent.tab();

            expect(loops(element).map(({ animationName }) => animationName)).toEqual([
                'ui-shimmer',
            ]);

            // Resolved the same way, whichever of the two notations the sheen itself is in.
            const [, drawn = ''] = / 35%, (.+) 50%, /.exec(lights(element).backgroundImage) ?? [];
            const whole = getComputedStyle(painted).color;
            painted.style.color = `rgb(from ${drawn} r g b / alpha)`;

            expect(getComputedStyle(painted).color).toBe(whole);
        });

        /** The hues of the light that runs round the edge, from its tail to its head, off blue's. */
        const hues = [264.051, 294.051, 354.051, 54.0509, 114.051, 174.051, 234.051] as const;

        it.each([
            ['light', '0.66'],
            ['dark', '0.8'],
        ])(
            'turns the edge round the colours under the pointer, in the %s scheme',
            async (scheme, lightness) => {
                const element = await chosen({ 'hover-border': 'rainbow' }, undefined, {
                    ...looped,
                    '--ui-color-accent': 'rgb(0, 0, 255)',
                });
                element.style.colorScheme = scheme;
                const drawn = (hue: number): string => {
                    const colour = `oklch(${lightness} 0.25 ${String(hue)})`;

                    return `linear-gradient(${colour} 0px, ${colour} 0px)`;
                };

                expect([line(element).content, line(element).opacity], 'at rest').toEqual([
                    '""',
                    '0',
                ]);

                await userEvent.hover(inner(element));

                expect(line(element).opacity, 'under the pointer').toBe('1');

                for (const [time, hue] of [
                    [0, 264.051],
                    [500, 354.051],
                    [1500, 174.051],
                ] as const) {
                    hold(element, time);

                    expect(line(element).backgroundImage, String(time)).toBe(drawn(hue));
                }

                await away();

                expect(line(element).opacity, 'once it has gone').toBe('0');
                expect(line(element).backgroundImage, 'the colour it had').toBe(drawn(174.051));
            },
        );

        /** The light that runs round the edge, `turned` degrees round. */
        function running(turned: number): string {
            const stops = hues.map(
                (hue, at) =>
                    `oklch(0.66 0.25 ${String(hue)}) ${String(at === 0 ? 75 : 75 + 3.5 * at)}%`,
            );

            return `conic-gradient(from ${String(turned)}deg in oklch, rgba(0, 0, 0, 0) 0deg, rgba(0, 0, 0, 0) 55%, ${stops.join(', ')}, rgba(0, 0, 0, 0))`;
        }

        // Each with the loop that takes its light round in a second.
        it.each([
            ['orbit', 'on the edge itself', '750ms', ['-1px', '-1px', '2px', '9px']],
            [
                'comet',
                'on a track that stands clear of it',
                '500ms',
                ['-6px', '-6px', '3px', '14px'],
            ],
        ] as const)(
            'runs a light round the button for the %s, %s',
            async (effect, _where, loop, box) => {
                const element = await chosen({ 'hover-border': effect }, undefined, {
                    ...looped,
                    '--ui-duration-loop': loop,
                    '--ui-color-accent': 'rgb(0, 0, 255)',
                    '--ui-radius': '9px',
                });
                const track = line(element);

                expect([track.top, track.left, track.paddingTop, track.borderRadius]).toEqual(box);
                expect(track.opacity, 'at rest').toBe('0');

                await userEvent.hover(inner(element));

                expect(track.opacity, 'under the pointer').toBe('1');

                for (const [time, turned] of [
                    [0, -720],
                    [250, -630],
                    [500, -540],
                ] as const) {
                    hold(element, time);

                    expect(track.backgroundImage, String(time)).toBe(running(turned));
                }

                await away();

                expect(track.opacity, 'once it has gone').toBe('0');
                expect(track.backgroundImage, 'where it was').toBe(running(-540));
            },
        );

        it.each(['rainbow', 'orbit', 'comet'])(
            'fades the %s in and out over the effect',
            async (effect) => {
                const { transitionProperty, transitionDuration, transitionTimingFunction } = line(
                    await chosen({ 'hover-border': effect }, undefined, timed),
                );

                expect([transitionProperty, transitionDuration, transitionTimingFunction]).toEqual([
                    'opacity',
                    '0.1s',
                    timed['--ui-easing-state'],
                ]);
            },
        );

        it.each([
            [75, 10, '3px -2px', '-3px 2px'],
            [0, 40, '-6px 4px', '6px -4px'],
        ])(
            'draws the button toward a pointer at %i, %i, and what it answers over the other way',
            async (x, y, drawn, back) => {
                sized(100, 40);
                const element = await chosen({ 'hover-move': 'magnetic' }, undefined, followed);

                await pointTo(inner(element), x, y);

                expect(moved(element)[1]).toBe(drawn);
                expect(getComputedStyle(piece(element, '.edge > span')).translate).toBe(back);
            },
        );

        it('goes on answering over its box at rest while the pointer draws it, and no further in', async () => {
            sized(100, 40);
            const element = await chosen({ 'hover-move': 'magnetic' }, undefined, followed);
            const box = inner(element).getBoundingClientRect();
            /** What is hit that far in from the button's end at rest. */
            const hit = (inset: number): boolean =>
                element.shadowRoot?.elementFromPoint(box.right - inset, box.top + 20) ===
                piece(element, '.edge > span');

            await pointTo(inner(element), 0, 20);

            expect(inner(element).getBoundingClientRect().right, 'drawn').toBeCloseTo(
                box.right - 6,
                3,
            );
            expect([hit(0.5), hit(5.5)], 'where it was').toEqual([true, true]);
            expect([hit(-1), hit(8)], 'past it, and further in').toEqual([false, false]);
        });

        it.each([
            ['a wide button', 100, 40],
            ['a tall one', 40, 120],
        ])(
            'turns %s toward the pointer, seen from five times its longer side',
            async (_shape, width, height) => {
                sized(width, height);
                const element = await chosen({ 'hover-move': 'tilt' }, undefined, followed);
                const turned = (): string => getComputedStyle(inner(element)).transform;

                land(element);
                alike(turned(), transformed('perspective(9999px) scale(1)'));

                await pointTo(inner(element), width * 0.75, height * 0.25);

                alike(
                    turned(),
                    transformed(
                        `perspective(${String(Math.max(width, height) * 5)}px) rotateY(6deg) rotateX(6deg) scale(1.06)`,
                    ),
                );
            },
        );

        it('turns it from far off until the engine has measured it, never from no distance', async () => {
            const element = await chosen({ 'hover-move': 'tilt' }, undefined, followed);

            land(element);
            inner(element).style.setProperty('--ui-fx-pointer-near', '1');
            inner(element).style.setProperty('--ui-fx-pointer-nx', '1');

            alike(
                getComputedStyle(inner(element)).transform,
                transformed('perspective(500vw) rotateY(12deg) scale(1.06)'),
            );
        });

        it('turns it there over the time of what follows the pointer, every part of it alike', async () => {
            sized(100, 40);
            const element = await chosen({ 'hover-move': 'tilt' }, undefined, {
                ...followed,
                '--ui-duration-follow': '10s',
            });

            await pointTo(inner(element), 75, 10);

            for (const animation of inner(element).getAnimations()) {
                if (animation instanceof CSSTransition) {
                    animation.pause();
                    animation.currentTime = animation.transitionProperty.startsWith('--ui-fx-tilt')
                        ? 5000
                        : 100;
                }
            }

            alike(
                getComputedStyle(inner(element)).transform,
                transformed('perspective(500px) rotateY(3deg) rotateX(3deg) scale(1.03)'),
            );
        });

        it.each([
            ['zoom', '0.1s', 'cubic-bezier(0.2, 0, 1, 1)'],
            ['magnetic', '0.03s', 'linear'],
            ['tilt', '0.1s', 'cubic-bezier(0.2, 0, 1, 1)'],
        ])(
            "moves the button's place on the time the %s gives it, and its turn on the pointer's",
            async (effect, place, curve) => {
                const element = await chosen({ 'hover-move': effect }, undefined, timed);
                const { transitionDuration, transitionTimingFunction } = getComputedStyle(
                    inner(element),
                );

                expect(transitionDuration).toBe(
                    `0.007s, 0.1s, ${place}, 0.1s, 0.007s, 0.03s, 0.03s, 0.03s, 0.1s, 0.1s`,
                );
                expect(transitionTimingFunction).toBe(
                    [
                        timed['--ui-easing-state'],
                        timed['--ui-easing-enter'],
                        curve,
                        timed['--ui-easing-emphasis'],
                        timed['--ui-easing-state'],
                        'linear',
                        'linear',
                        'linear',
                        timed['--ui-easing-enter'],
                        timed['--ui-easing-enter'],
                    ].join(', '),
                );
            },
        );

        it.each(['flip-vertical', 'flip-horizontal', 'glitch'])(
            'lets go of what the pointer does to its shape while a press plays the %s',
            async (effect) => {
                for (const move of ['tilt', 'breathe']) {
                    const element = await chosen(
                        { 'hover-move': move, 'press-move': effect },
                        undefined,
                        timed,
                    );
                    const held = (): string => {
                        land(element);

                        return getComputedStyle(inner(element)).getPropertyValue('--ui-fx-held');
                    };

                    await userEvent.hover(inner(element));

                    expect(held(), `${move}, under the pointer`).toBe('1');

                    inner(element).click();

                    expect(held(), `${move}, while it plays`).toBe('0');

                    await away();
                    element.remove();
                }
            },
        );

        it.each(['flip-vertical', 'flip-horizontal', 'glitch'])(
            "keeps it let go while the focus's %s plays, wherever the focus has gone since",
            async (effect) => {
                const element = await chosen(
                    { 'hover-move': 'tilt', 'focus-move': effect },
                    undefined,
                    timed,
                );
                const held = (): string => {
                    land(element);

                    return getComputedStyle(inner(element)).getPropertyValue('--ui-fx-held');
                };

                await userEvent.hover(inner(element));

                expect(held(), 'under the pointer').toBe('1');

                inner(element).focus({ focusVisible: true });

                const [turn] = inner(element)
                    .getAnimations()
                    .filter((one) => one instanceof CSSAnimation);

                expect(turn?.animationName).toBe(`ui-focus-${effect}`);
                expect(held(), 'as the focus arrives').toBe('0');

                inner(element).blur();

                expect(held(), 'the focus gone, and the pointer still there').toBe('0');

                turn?.finish();

                await expect.poll(held, { message: 'once it is over' }).toBe('1');
            },
        );

        it("flies the explode's ring off the button's own edge over a comet, which goes on", async () => {
            const element = await chosen(
                { 'hover-border': 'comet', 'press-border': 'explode' },
                undefined,
                { ...timed, '--ui-radius': '9px' },
            );
            const [comet] = loops(element);

            await userEvent.hover(inner(element));
            await press(inner(element), true);

            const ring = line(element);

            expect([ring.top, ring.borderRadius, ring.maskImage]).toEqual(['-1px', '9px', 'none']);
            expect(loops(element)[0], 'the same comet').toBe(comet);
            expect(loops(element).map(({ animationName }) => animationName)).toEqual([
                'ui-turn',
                'ui-explode',
            ]);
        });

        it('keeps the breath it had as a burst arrives with the focus, so the size settles', async () => {
            const element = await chosen(
                { 'hover-move': 'breathe', 'focus-shadow': 'burst' },
                undefined,
                timed,
            );
            const [breath] = loops(element);

            await userEvent.tab();

            expect(loops(element).map(({ animationName }) => animationName)).toEqual([
                'ui-burst',
                'ui-swell',
            ]);
            expect(loops(element)[1]).toBe(breath);
        });

        /** Where the button is on the page, which each of its moves changes. */
        const place = (element: UiButton): string => {
            const { left, top, width, height } = inner(element).getBoundingClientRect();

            return [left, top, width, height].map((figure) => figure.toFixed(3)).join(' ');
        };

        /** Each of the ten, with what shows it is there: a place, or how much of it there is. */
        const going: readonly (readonly [string, string, (element: UiButton) => string])[] = [
            ['hover-move', 'magnetic', place],
            ['hover-move', 'tilt', place],
            ['hover-move', 'breathe', place],
            ['hover-fill', 'flood', (element) => under(element).getPropertyValue('--ui-fx-flood')],
            ['hover-fill', 'shimmer', (element) => lights(element).getPropertyValue('--ui-fx-lit')],
            ['hover-shadow', 'neon', (element) => under(element).getPropertyValue('--ui-fx-lit')],
            [
                'hover-shadow',
                'breathe',
                (element) => under(element).getPropertyValue('--ui-fx-lit'),
            ],
            ['hover-border', 'rainbow', (element) => line(element).opacity],
            ['hover-border', 'orbit', (element) => line(element).opacity],
            ['hover-border', 'comet', (element) => line(element).opacity],
        ];

        it.each(going)(
            'lets the focus win over the %s %s, and draws it on nothing that cannot be used',
            async (moment, effect, shown) => {
                const element = await chosen({ [moment]: effect }, undefined, followed);
                /** What shows once the breath is as large as it gets, and the rest has landed. */
                const shows = (): string => {
                    hold(element, 1000);
                    land(element);

                    return shown(element);
                };
                const rest = shows();

                await userEvent.tab();
                await userEvent.hover(inner(element));
                await pointTo(inner(element), 10, 10);

                expect(shows(), 'the focus seen on it').toBe(rest);

                inner(element).blur();

                expect(shows(), 'under the pointer alone').not.toBe(rest);

                element.toggleAttribute('disabled', true);
                await element.updateComplete;

                expect(inner(element).matches(':hover'), 'the pointer still on it').toBe(true);
                expect(loops(element), 'nothing looping').toEqual([]);
                expect(shows(), 'disabled').toBe(rest);
            },
        );

        it.each([
            ['hover-move', 'breathe'],
            ['hover-shadow', 'neon'],
            ['hover-shadow', 'breathe'],
            ['hover-fill', 'shimmer'],
            ['hover-border', 'rainbow'],
            ['hover-border', 'orbit'],
            ['hover-border', 'comet'],
        ])(
            'ends the %s %s at once under reduced motion, and leaves no light standing',
            async (moment, effect) => {
                await cdp().send('Emulation.setEmulatedMedia', {
                    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
                });

                try {
                    sheet();
                    const element = await chosen({ [moment]: effect }, undefined, {});
                    const [loop] = loops(element);

                    expect(loop?.effect?.getTiming().iterations, 'one round').toBe(1);
                    expect(Number(loop?.effect?.getTiming().duration), 'of no time').toBeLessThan(
                        0.1,
                    );

                    await userEvent.hover(inner(element));
                    await loop?.finished;

                    expect(loops(element), 'over').toEqual([]);
                    // Where it rests: before the button's start, at its size, or at no turn at all.
                    expect([
                        lights(element).getPropertyValue('--ui-fx-shimmer'),
                        under(element).getPropertyValue('--ui-fx-swell'),
                        getComputedStyle(inner(element)).getPropertyValue('--ui-fx-swell'),
                        line(element).getPropertyValue('--ui-fx-turn'),
                    ]).toEqual(['150%', '0', '0', '0']);

                    if (['orbit', 'comet'].includes(effect)) {
                        expect(line(element).backgroundImage, 'the light it turned').toMatch(
                            /oklch\([^/)]+ \/ 0\) 75%/,
                        );
                    }
                } finally {
                    await cdp().send('Emulation.setEmulatedMedia', { features: [] });
                }
            },
        );

        it.each([
            ['hover-fill', 'flood', (element: UiButton) => under(element).backgroundImage],
            ['hover-fill', 'shimmer', (element: UiButton) => lights(element).backgroundImage],
            ['hover-shadow', 'neon', (element: UiButton) => under(element).boxShadow],
            ['hover-shadow', 'breathe', (element: UiButton) => under(element).boxShadow],
            ['hover-border', 'rainbow', (element: UiButton) => line(element).backgroundImage],
            ['hover-border', 'orbit', (element: UiButton) => line(element).backgroundImage],
            ['hover-border', 'comet', (element: UiButton) => line(element).backgroundImage],
        ] as const)(
            'draws the %s %s in no forced colours, where the platform keeps no picture of a colour',
            async (moment, effect, drawn) => {
                const element = await chosen({ [moment]: effect });

                await userEvent.hover(inner(element));

                expect(drawn(element)).not.toBe('none');

                await cdp().send('Emulation.setEmulatedMedia', {
                    features: [{ name: 'forced-colors', value: 'active' }],
                });

                try {
                    expect(drawn(element)).toBe('none');
                } finally {
                    await cdp().send('Emulation.setEmulatedMedia', { features: [] });
                }
            },
        );

        /**
         * The same at the focus, from the middle of the button, since the focus is nowhere on it. What
         * goes on without end under the pointer runs here for the rounds of a loop that settles.
         */
        describe('and the focus, until it settles', () => {
            /** Those rounds of a swell, and the turn that goes round for as long as they take. */
            const rounds = (name: string, layer: string | null): readonly unknown[] => [
                name,
                layer,
                1000,
                4,
                'alternate',
            ];
            const turn = (layer: string): readonly unknown[] => [
                'ui-focus-turn',
                layer,
                4000,
                1,
                'normal',
            ];

            /** What loops there, by the effect that starts it. */
            const settles: readonly (readonly [string, string, readonly (readonly unknown[])[]])[] =
                [
                    ['focus-move', 'breathe', [rounds('ui-focus-swell', null)]],
                    ['focus-shadow', 'neon', [rounds('ui-swell', '::after'), turn('::after')]],
                    // In at its strongest, so a round fewer comes to nothing.
                    [
                        'focus-shadow',
                        'breathe',
                        [['ui-swell', '::after', 1000, 3, 'alternate-reverse']],
                    ],
                    ['focus-border', 'rainbow', [turn('::before')]],
                    ['focus-border', 'orbit', [turn('::before')]],
                    ['focus-border', 'comet', [turn('::before')]],
                ];

            /** The layer the focus lights the button from: round it, and under its label. */
            function round(element: UiButton): CSSStyleDeclaration {
                return getComputedStyle(piece(element, '.focal'), '::after');
            }

            /** What each loop is: its name, its layer, and the time, the count and the way of a round. */
            function told(element: UiButton): readonly (readonly unknown[])[] {
                return loops(element).map(({ animationName, effect }) => {
                    const { duration, iterations, direction } = effect?.getTiming() ?? {};

                    return [
                        animationName,
                        (effect as KeyframeEffect).pseudoElement,
                        duration,
                        iterations,
                        direction,
                    ];
                });
            }

            /** The states its loops are in, one where they agree. */
            function going(element: UiButton): readonly string[] {
                return [...new Set(loops(element).map(({ playState }) => playState))];
            }

            /** The focus seen on the button at once, wherever the last one went from. */
            function see(element: UiButton): void {
                inner(element).focus({ focusVisible: true });
            }

            /** Space held on the button, or let go: a press the pointer has no part in. */
            async function space(down: boolean): Promise<void> {
                await cdp().send('Input.dispatchKeyEvent', {
                    type: down ? 'keyDown' : 'keyUp',
                    key: ' ',
                    code: 'Space',
                    windowsVirtualKeyCode: 32,
                });
            }

            /** Holds what is on its way there at its start, where it is what it was. */
            function begun(element: UiButton): void {
                for (const animation of inner(element).getAnimations({ subtree: true })) {
                    if (animation instanceof CSSTransition) {
                        animation.pause();
                        animation.currentTime = 0;
                    }
                }
            }

            it.each(settles)(
                'loops the %s %s from its start at each arrival, and holds it where it was as the focus leaves',
                async (moment, effect, wanted) => {
                    const element = await chosen({ [moment]: effect }, undefined, timed);

                    expect(told(element), 'nothing until the focus comes').toEqual([]);

                    see(element);

                    expect(told(element)).toEqual(wanted);
                    expect(going(element), 'at the focus').toEqual(['running']);

                    const first = loops(element);

                    for (const loop of first) {
                        loop.currentTime = 1400;
                    }

                    await space(true);

                    try {
                        expect(inner(element).matches(':active'), 'pressed by Space').toBe(true);
                        // What swells holds the size it had, as under the pointer.
                        expect(going(element), 'pressed').toEqual([
                            moment === 'focus-border' ? 'running' : 'paused',
                        ]);
                    } finally {
                        await space(false);
                    }

                    inner(element).blur();

                    expect(going(element), 'once it has gone').toEqual(['paused']);
                    expect(loops(element), 'the same ones').toEqual(first);

                    // Where it was put or later, but for what the browser rounds a time by.
                    for (const loop of first) {
                        expect(Number(loop.currentTime), 'where it was').toBeGreaterThan(1399);
                    }

                    see(element);

                    expect(told(element), 'and again').toEqual(wanted);
                    expect(going(element)).toEqual(['running']);

                    for (const loop of loops(element)) {
                        expect(first, 'another').not.toContain(loop);
                        expect(Number(loop.currentTime), 'from its start').toBeLessThan(1400);
                    }

                    await expectAccessible(element.parentElement ?? element);
                },
            );

            it.each([
                ['1', 2],
                ['3', 4],
                ['4', 4],
                ['6', 6],
            ])(
                'takes a count of %s for %i rounds, so a swell comes back and a turn ends where it starts',
                async (count, whole) => {
                    const element = await chosen(
                        {
                            'focus-move': 'breathe',
                            'focus-shadow': 'neon',
                            'focus-border': 'comet',
                        },
                        undefined,
                        { ...looped, '--ui-iteration-settle': count },
                    );

                    see(element);

                    expect(told(element)).toEqual([
                        ['ui-focus-swell', null, 1000, whole, 'alternate'],
                        ['ui-focus-turn', '::before', whole * 1000, 1, 'normal'],
                        ['ui-swell', '::after', 1000, whole, 'alternate'],
                        ['ui-focus-turn', '::after', whole * 1000, 1, 'normal'],
                    ]);

                    // Half a turn a round, so the pace is the same whatever the count.
                    hold(element, 0);

                    expect(line(element, '.focal').backgroundImage).toContain(
                        `from ${String(-180 * whole)}deg `,
                    );

                    element.style.setProperty('--ui-motion-focus-shadow', 'breathe');

                    expect(told(element), 'a breath, which comes in swelled').toContainEqual([
                        'ui-swell',
                        '::after',
                        1000,
                        whole - 1,
                        'alternate-reverse',
                    ]);
                },
            );

            it('starts none where a click brought the focus, which draws no ring', async () => {
                const element = await chosen(
                    { 'focus-move': 'breathe', 'focus-shadow': 'neon', 'focus-border': 'orbit' },
                    undefined,
                    timed,
                );

                await userEvent.click(inner(element));

                expect(element.shadowRoot?.activeElement, 'focused').toBe(inner(element));
                expect(loops(element)).toEqual([]);
            });

            it('swells the button as the pointer does, and leaves it as it rests', async () => {
                const element = await chosen({ 'focus-move': 'breathe' }, undefined, looped);
                const size = (): string => getComputedStyle(inner(element)).transform;
                const by = (part: number): string =>
                    `matrix(${String(part)}, 0, 0, ${String(part)}, 0, 0)`;

                expect(size(), 'at rest').toBe(by(1));

                see(element);

                for (const [time, part] of [
                    [0, 1],
                    [500, 1.03],
                    [1000, 1.06],
                    [1500, 1.03],
                    [3000, 1.06],
                ] as const) {
                    hold(element, time);

                    expect(size(), String(time)).toBe(by(part));
                }

                inner(element).blur();

                expect(size(), 'once it has gone').toBe(by(1));

                see(element);

                for (const loop of loops(element)) {
                    loop.finish();
                }

                expect(loops(element), 'settled').toEqual([]);
                expect(size(), 'as it rests').toBe(by(1));
            });

            it.each(['tilt', 'breathe'])(
                "goes from the pointer's %s to its own breath and back, from the size the button had",
                async (move) => {
                    sized(100, 40);
                    const element = await chosen(
                        { 'hover-move': move, 'focus-move': 'breathe' },
                        undefined,
                        { ...followed, '--ui-duration-effect': '10s' },
                    );
                    const shape = (): string => getComputedStyle(inner(element)).transform;

                    // Its one loop so far is the pointer's breath, at its largest.
                    await pointTo(inner(element), 75, 10);
                    hold(element, 1000);
                    land(element);

                    const pointed = shape();

                    see(element);
                    hold(element, 0);
                    begun(element);
                    alike(shape(), pointed);

                    hold(element, 1000);
                    land(element);

                    const breathing = shape();

                    // Seen from as far as the tilt sees it, turned by nothing.
                    alike(
                        breathing,
                        transformed(`${move === 'tilt' ? 'perspective(500px) ' : ''}scale(1.06)`),
                    );

                    inner(element).blur();
                    begun(element);
                    alike(shape(), breathing);
                },
            );

            it.each(['flip-vertical', 'flip-horizontal', 'glitch'])(
                'lets go of its breath while a click, or a pointer that came first, plays the %s',
                async (effect) => {
                    for (const moment of ['press-move', 'hover-move']) {
                        const element = await chosen(
                            { 'focus-move': 'breathe', [moment]: effect },
                            undefined,
                            timed,
                        );
                        const held = (): string => {
                            land(element);

                            return getComputedStyle(inner(element)).getPropertyValue(
                                '--ui-fx-held-focus',
                            );
                        };

                        if (moment === 'press-move') {
                            see(element);

                            expect(held(), 'at the focus').toBe('1');

                            inner(element).click();
                        } else {
                            inner(element).dispatchEvent(
                                new PointerEvent('pointerenter', { pointerType: 'mouse' }),
                            );
                            see(element);
                        }

                        const [played] = loops(element).filter(
                            ({ animationName }) => animationName !== 'ui-focus-swell',
                        );

                        expect(played, `${moment} plays`).toBeDefined();
                        expect(held(), `${moment}, while it plays`).toBe('0');

                        played?.finish();

                        await expect.poll(held, { message: 'once it is over' }).toBe('1');
                        element.remove();
                    }
                },
            );

            it.each([
                [
                    'neon',
                    `${lit}) 0px 0px 0px 1px, ${lit} / 0.7) 0px 0px 4px 1px, ${lit} / 0.35) 0px 0px 10px 2px`,
                    `${lit}) 0px 0px 0px 1px, ${lit}) 0px 0px 8px 2px, ${lit} / 0.5) 0px 0px 24px 6px`,
                    [0, 1000, 3875],
                    // An eighth swelled, and half as strong halfway through its last eighth of a turn.
                    [0.5, 0.36875, 0.184375],
                ],
                [
                    'breathe',
                    `${lit} / 0) 0px 0px 0px 0px`,
                    `${lit}) 0px 0px 15px 0px`,
                    // At its strongest as the focus comes, or a round would go by before it showed.
                    [1000, 0, 2875],
                    [0.125],
                ],
            ] as const)(
                'lights the button from round it by the %s, which is out by the time it settles',
                async (effect, settled, swelled, [low, high, late], last) => {
                    const element = await chosen({ 'focus-shadow': effect }, undefined, looped);
                    const strengths = (): readonly number[] =>
                        [...round(element).boxShadow.matchAll(/ \/ ([\d.]+)\)/g)].map(
                            ([, strength]) => Number(strength),
                        );

                    expect(round(element).content, 'there at rest').toBe('""');
                    expect(new Set(strengths()), 'at nothing').toEqual(new Set([0]));

                    see(element);
                    hold(element, low);

                    expect(round(element).boxShadow, 'settled').toBe(settled);

                    hold(element, high);

                    expect(round(element).boxShadow, 'swelled').toBe(swelled);
                    expect(moved(element)[0], "the button's own shadow as it was").toBe('none');

                    hold(element, late);

                    for (const [index, strength] of strengths().entries()) {
                        expect(strength, `on its way out, ${String(index)}`).toBeCloseTo(
                            last[index] ?? Number.NaN,
                            4,
                        );
                    }

                    expect(strengths()).toHaveLength(last.length);

                    inner(element).blur();

                    expect(new Set(strengths()), 'once it has gone').toEqual(new Set([0]));

                    see(element);

                    for (const loop of loops(element)) {
                        loop.finish();
                    }

                    expect(new Set(strengths()), 'settled, the focus still on it').toEqual(
                        new Set([0]),
                    );
                },
            );

            it.each([
                ['raise', '0'],
                ['sink', '0'],
                ['none', '1'],
            ])(
                'leaves that light to a press that brings the %s: %s of it stays',
                async (effect, stays) => {
                    const element = await chosen({
                        'focus-shadow': 'neon',
                        'press-shadow': effect,
                    });

                    see(element);

                    expect(round(element).getPropertyValue('--ui-fx-lit'), 'at the focus').toBe(
                        '1',
                    );

                    await space(true);

                    try {
                        expect(round(element).getPropertyValue('--ui-fx-lit'), 'pressed').toBe(
                            stays,
                        );
                    } finally {
                        await space(false);
                    }
                },
            );

            it("lays that light on the button's own box, as the pointer's is laid", async () => {
                sized(100, 40);
                const element = await chosen(
                    { 'hover-shadow': 'neon', 'focus-shadow': 'neon', 'focus-fill': 'spotlight' },
                    undefined,
                    timed,
                );
                const laid = (layer: CSSStyleDeclaration): readonly string[] => [
                    layer.width,
                    layer.height,
                    layer.borderTopWidth,
                    layer.boxSizing,
                    layer.top,
                    layer.left,
                    layer.placeSelf,
                    layer.zIndex,
                    layer.pointerEvents,
                    layer.borderRadius,
                    layer.transitionProperty,
                    layer.transitionDuration,
                    layer.transitionTimingFunction,
                ];

                expect(laid(round(element))).toEqual(laid(under(element)));
                expect([round(element).width, round(element).backgroundClip]).toEqual([
                    '98px',
                    'border-box',
                ]);
            });

            it.each([
                ['light', '0.66'],
                ['dark', '0.8'],
            ])(
                'turns the edge round the colours and back to its own, in the %s scheme',
                async (scheme, lightness) => {
                    const element = await chosen({ 'focus-border': 'rainbow' }, undefined, {
                        ...looped,
                        '--ui-color-accent': 'rgb(0, 0, 255)',
                    });
                    element.style.colorScheme = scheme;
                    const band = line(element, '.focal');
                    const drawn = (hue: number): string => {
                        const colour = `oklch(${lightness} 0.25 ${String(hue)})`;

                        return `linear-gradient(${colour} 0px, ${colour} 0px)`;
                    };

                    expect([band.content, band.opacity], 'at rest').toEqual(['""', '0']);

                    see(element);

                    expect(band.opacity, 'at the focus').toBe('1');

                    for (const [time, hue] of [
                        [0, 264.051],
                        [500, 354.051],
                        [1500, 174.051],
                    ] as const) {
                        hold(element, time);

                        expect(band.backgroundImage, String(time)).toBe(drawn(hue));
                    }

                    for (const loop of loops(element)) {
                        loop.finish();
                    }

                    expect(band.backgroundImage, 'settled').toBe(drawn(264.051));
                    expect(band.opacity, 'and there while the focus stays').toBe('1');

                    inner(element).blur();

                    expect(band.opacity, 'once it has gone').toBe('0');
                },
            );

            // Each with the loop that takes its light round in a second, and the turns it goes.
            it.each([
                ['orbit', 'on the edge itself', '750ms', 3, ['-1px', '-1px', '2px', '9px']],
                [
                    'comet',
                    'on a track that stands clear of it',
                    '500ms',
                    2,
                    ['-6px', '-6px', '3px', '14px'],
                ],
            ] as const)(
                'runs a light round the button for the %s, %s, out as it comes back to the top',
                async (effect, _where, loop, turns, box) => {
                    const element = await chosen({ 'focus-border': effect }, undefined, {
                        ...looped,
                        '--ui-duration-loop': loop,
                        '--ui-color-accent': 'rgb(0, 0, 255)',
                        '--ui-radius': '9px',
                    });
                    const track = line(element, '.focal');
                    /** How strong its colours are drawn, one figure where they agree. */
                    const strengths = (): readonly string[] => [
                        ...new Set(
                            [
                                ...track.backgroundImage.matchAll(
                                    /oklch\([^/)]+(?: \/ ([\d.]+))?\)/g,
                                ),
                            ].map(([, strength]) => Number(strength ?? '1').toFixed(3)),
                        ),
                    ];

                    expect([track.top, track.left, track.paddingTop, track.borderRadius]).toEqual(
                        box,
                    );
                    expect(track.opacity, 'at rest').toBe('0');

                    see(element);

                    expect(track.opacity, 'at the focus').toBe('1');

                    for (const [time, turned] of [
                        [0, 0],
                        [250, 90],
                        [500, 180],
                    ] as const) {
                        hold(element, time);

                        expect(track.backgroundImage, String(time)).toBe(
                            running(turned - 360 * turns),
                        );
                    }

                    for (const [left, strength] of [
                        [125, '1.000'],
                        [62.5, '0.500'],
                        [31.25, '0.250'],
                    ] as const) {
                        hold(element, turns * 1000 - left);

                        expect(strengths(), `${String(left)}ms left`).toEqual([strength]);
                    }

                    for (const loop of loops(element)) {
                        loop.finish();
                    }

                    expect(strengths(), 'settled, the focus still on it').toEqual(['0.000']);

                    inner(element).blur();

                    expect(track.opacity, 'once it has gone').toBe('0');
                },
            );

            it("lights the whole edge from the middle, half as strong again as the pointer's, for as long as the focus stays", async () => {
                const element = await chosen({ 'focus-border': 'edge' }, undefined, looped);
                const band = line(element, '.focal');
                // From the middle, which the browser writes no place for, and whole for a third of
                // the way: three quarters as strong halfway out, where the pointer's is half.
                const middle = /^radial-gradient\(100% 100%, .+ 33\.3333%, rgba\(0, 0, 0, 0\)\)$/;

                expect([band.content, band.opacity], 'at rest').toEqual(['""', '0']);

                see(element);

                expect(band.opacity, 'at the focus').toBe('1');
                expect(band.backgroundImage).toMatch(middle);
                expect(loops(element), 'which nothing loops').toEqual([]);

                // The pointer's own light where both chose it, drawn from where the pointer is.
                element.style.setProperty('--ui-motion-hover-border', 'edge');
                inner(element).style.setProperty('--ui-fx-pointer-x', '10px');
                inner(element).style.setProperty('--ui-fx-pointer-y', '20px');

                expect(band.backgroundImage, 'wherever the pointer is').toMatch(middle);
                expect(line(element).backgroundImage).toBe(
                    band.backgroundImage
                        .replace('100% 100%', '100% 100% at 10px 20px')
                        .replace(' 33.3333%', ''),
                );

                inner(element).blur();

                expect(band.opacity, 'once it has gone').toBe('0');
            });

            it.each([
                ['three quarters as strong on a light page', 'light', 'rgba(0, 0, 0, 0.75)'],
                ['whole on a dark one', 'dark', 'rgb(0, 0, 0)'],
            ])(
                "lights an edge in the button's own colour %s, set apart as the pointer's light is",
                async (_which, scheme, strength) => {
                    const element = await chosen(
                        { 'focus-border': 'edge', 'hover-border': 'edge' },
                        `<ui-button style="color-scheme: ${scheme}">Save</ui-button>`,
                        { '--ui-color-accent': 'rgb(0, 0, 255)' },
                    );
                    const drawn = (layer: Layer): readonly string[] => {
                        const { paddingTop, boxShadow, backgroundImage, maskClip, maskComposite } =
                            line(element, layer);

                        return [paddingTop, boxShadow, backgroundImage, maskClip, maskComposite];
                    };

                    expect(drawn('.focal')).toEqual(drawn('.edge'));
                    expect(line(element, '.focal').maskImage).toContain(
                        `radial-gradient(100% 100%, rgb(0, 0, 0) 33.3333%, ${strength} 50%, rgba(0, 0, 0, 0)), `,
                    );
                },
            );

            it.each(['edge', 'rainbow', 'orbit', 'comet'])(
                'fades the %s in and out over the effect',
                async (effect) => {
                    const { transitionProperty, transitionDuration, transitionTimingFunction } =
                        line(await chosen({ 'focus-border': effect }, undefined, timed), '.focal');

                    expect([
                        transitionProperty,
                        transitionDuration,
                        transitionTimingFunction,
                    ]).toEqual(['opacity', '0.1s', timed['--ui-easing-state']]);
                },
            );

            it("shines the pointer's spotlight from the middle, half as strong again, for as long as the focus stays", async () => {
                sized(100, 40);
                const pointed = await chosen({ 'hover-fill': 'spotlight' }, undefined, followed);

                await pointTo(inner(pointed), 50, 20);

                const theirs = lights(pointed).backgroundImage;

                expect(theirs, 'a light at all').toMatch(
                    /^radial-gradient\(64px at 50px 20px, .+ \/ 0\.24\)/,
                );

                pointed.remove();

                const element = await chosen({ 'focus-fill': 'spotlight' });

                expect(round(element).content, 'there at rest').toBe('""');
                expect(round(element).backgroundImage, 'of nothing').toBe(
                    'radial-gradient(64px, rgba(0, 0, 0, 0), rgba(0, 0, 0, 0))',
                );

                see(element);

                // From the middle, which the browser writes no place for.
                expect(round(element).backgroundImage).toMatch(/^radial-gradient\(64px, /);
                alike(
                    round(element).backgroundImage,
                    theirs.replace(' at 50px 20px', '').replace(' / 0.24)', ' / 0.36)'),
                );

                inner(element).blur();

                expect(round(element).getPropertyValue('--ui-fx-ink'), 'once it has gone').toBe(
                    'rgba(0, 0, 0, 0)',
                );
            });

            it('shines it no stronger than the label can take', async () => {
                const element = await chosen(
                    { 'focus-fill': 'spotlight' },
                    '<ui-button>Save</ui-button>',
                    {
                        ...own,
                        '--ui-color-accent': '#334155',
                    },
                );

                see(element);

                // A slate's label is white with room to give, as under the pointer.
                expect(round(element).getPropertyValue('--ui-fx-ink')).toMatch(/ \/ 0\.15\)$/);
            });

            it.each([
                ['press-fill', 'data-press', 'pointerdown'],
                ['hover-fill', 'data-enter', 'pointerenter'],
            ])(
                'puts it out while a band the %s sends crosses the button',
                async (moment, mark, event) => {
                    const element = await chosen(
                        { 'focus-fill': 'spotlight', [moment]: 'scan' },
                        undefined,
                        { ...own, '--ui-duration-effect': '10s', '--ui-duration-flourish': '10s' },
                    );
                    const ink = (): string => round(element).getPropertyValue('--ui-fx-ink');
                    const bring = (): void => {
                        inner(element).dispatchEvent(
                            new PointerEvent(event, {
                                bubbles: true,
                                pointerType: 'mouse',
                                button: event === 'pointerdown' ? 0 : -1,
                            }),
                        );
                    };

                    // What the pointer sends starts before the focus comes, which wins over it.
                    if (event === 'pointerenter') {
                        bring();
                        see(element);
                    } else {
                        see(element);

                        expect(ink(), 'at the focus').not.toBe('rgba(0, 0, 0, 0)');

                        bring();
                    }

                    expect(inner(element).hasAttribute(mark), 'crossing').toBe(true);
                    expect(ink(), 'while it does').toBe('rgba(0, 0, 0, 0)');

                    for (const scan of loops(element)) {
                        scan.finish();
                    }

                    await expect
                        .poll(ink, { message: 'and there again' })
                        .not.toBe('rgba(0, 0, 0, 0)');
                },
            );

            it.each([
                ['primary', '--ui-color-primary-hover', '--ui-color-primary-pressed'],
                ['danger', '--ui-color-danger-button-hover', '--ui-color-danger-button-pressed'],
                ['secondary', '--ui-color-hover', '--ui-color-pressed'],
            ])(
                'floods a %s button from the middle, the pressed colour where a press brings it',
                async (variant, hover, pressed) => {
                    const brought = colour(
                        variant === 'secondary' ? 'rgb(7, 8, 9)' : 'oklab(from rgb(7, 8, 9) l a b)',
                    );

                    for (const [fill, held] of [
                        ['', 'rgb(11, 12, 13)'],
                        ['none', brought],
                    ] as const) {
                        const element = await chosen(
                            { 'focus-fill': 'flood', 'press-fill': fill },
                            `<ui-button variant="${variant}">Save</ui-button>`,
                            { ...own, [hover]: 'rgb(7, 8, 9)', [pressed]: 'rgb(11, 12, 13)' },
                        );
                        const circle = (inked: string): string =>
                            `radial-gradient(circle, ${inked} calc(100% + 1px), rgba(0, 0, 0, 0) calc(100% + 2px))`;

                        expect(under(element).content, 'there at rest').toBe('""');
                        expect(under(element).getPropertyValue('--ui-fx-flood')).toBe('0');

                        see(element);

                        expect(under(element).backgroundImage, 'the whole of it').toBe(
                            circle(brought),
                        );

                        await space(true);

                        try {
                            expect(under(element).backgroundImage, `pressed, ${fill}`).toBe(
                                circle(held),
                            );
                        } finally {
                            await space(false);
                        }

                        inner(element).blur();

                        expect(under(element).getPropertyValue('--ui-fx-flood'), 'and back').toBe(
                            '0',
                        );
                        element.remove();
                    }
                },
            );

            it('spreads that flood from the middle whatever the pointer said before, over the flourish', async () => {
                sized(100, 40);
                const element = await chosen(
                    { 'hover-fill': 'flood', 'focus-fill': 'flood' },
                    undefined,
                    timed,
                );
                const box = inner(element).getBoundingClientRect();
                const middle = (): readonly string[] =>
                    ['x', 'y'].map((axis) =>
                        under(element).getPropertyValue(`--ui-fx-flood-${axis}`),
                    );

                for (const type of ['pointerenter', 'pointerleave']) {
                    inner(element).dispatchEvent(
                        new PointerEvent(type, { clientX: box.left + 30, clientY: box.top + 10 }),
                    );
                }

                expect(middle(), 'where the pointer left').toEqual(['30%', '25%']);

                see(element);

                expect(middle(), 'where the focus is').toEqual(['50%', '50%']);

                const [spread, ...others] = piece(element, '.edge')
                    .getAnimations({ subtree: true })
                    .filter((animation) => animation instanceof CSSTransition)
                    .filter(({ transitionProperty }) => transitionProperty === '--ui-fx-flood');

                expect(others).toEqual([]);
                expect(spread?.effect?.getTiming().duration).toBe(200);
            });

            it('keeps a button full from one flood to the other, until both have gone', async () => {
                const element = await chosen({ 'hover-fill': 'flood', 'focus-fill': 'flood' });
                const spread = (): string => under(element).getPropertyValue('--ui-fx-flood');
                const seen: string[] = [];

                await userEvent.hover(inner(element));
                element.style.setProperty('--ui-duration-flourish', '10s');
                seen.push(spread());
                see(element);
                seen.push(spread());
                await away();
                seen.push(spread());

                expect(seen, 'the pointer, both, the focus').toEqual(['1', '1', '1']);
                expect(
                    piece(element, '.edge')
                        .getAnimations({ subtree: true })
                        .filter((animation) => animation instanceof CSSTransition),
                    'and nothing on its way',
                ).toEqual([]);

                inner(element).blur();
                land(element);

                expect(spread(), 'both gone').toBe('0');
            });

            /** Each of the nine, with what shows how much of it there is. */
            const shown: readonly (readonly [string, string, (element: UiButton) => string])[] = [
                [
                    'focus-move',
                    'breathe',
                    (element) =>
                        getComputedStyle(inner(element)).getPropertyValue('--ui-fx-held-focus'),
                ],
                [
                    'focus-fill',
                    'flood',
                    (element) => under(element).getPropertyValue('--ui-fx-flood'),
                ],
                [
                    'focus-fill',
                    'spotlight',
                    (element) => round(element).getPropertyValue('--ui-fx-ink'),
                ],
                [
                    'focus-shadow',
                    'neon',
                    (element) => round(element).getPropertyValue('--ui-fx-lit'),
                ],
                [
                    'focus-shadow',
                    'breathe',
                    (element) => round(element).getPropertyValue('--ui-fx-lit'),
                ],
                ['focus-border', 'edge', (element) => line(element, '.focal').opacity],
                ['focus-border', 'rainbow', (element) => line(element, '.focal').opacity],
                ['focus-border', 'orbit', (element) => line(element, '.focal').opacity],
                ['focus-border', 'comet', (element) => line(element, '.focal').opacity],
            ];

            it.each(shown)(
                'draws the %s %s whatever the pointer does, and on no button the page marks aria-disabled',
                async (moment, effect, much) => {
                    const element = await chosen({ [moment]: effect });
                    const rest = much(element);

                    see(element);

                    const focused = much(element);

                    expect(focused, 'at the focus').not.toBe(rest);

                    await userEvent.hover(inner(element));

                    expect(much(element), 'the pointer resting on it').toBe(focused);

                    element.setAttribute('aria-disabled', 'true');
                    await element.updateComplete;

                    expect(inner(element).matches(':focus-visible'), 'still there').toBe(true);
                    expect(much(element), 'unusable').toBe(rest);

                    inner(element).blur();
                    see(element);

                    expect(loops(element), 'and nothing begun on it').toEqual([]);
                },
            );

            it.each(settles)(
                'starts no %s %s under reduced motion, and leaves no light standing',
                async (moment, effect) => {
                    await cdp().send('Emulation.setEmulatedMedia', {
                        features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
                    });

                    try {
                        sheet();
                        const element = await chosen({ [moment]: effect }, undefined, {
                            '--ui-color-accent': 'rgb(0, 0, 255)',
                        });
                        const drawn = (): readonly string[] => [
                            round(element).boxShadow,
                            getComputedStyle(inner(element)).transform,
                        ];
                        const rest = drawn();

                        see(element);

                        expect(loops(element)).toEqual([]);
                        expect(drawn(), 'as it rests').toEqual(rest);

                        if (['orbit', 'comet'].includes(effect)) {
                            expect(line(element, '.focal').backgroundImage).toMatch(
                                /oklch\([^/)]+ \/ 0\) 75%/,
                            );
                        }
                    } finally {
                        await cdp().send('Emulation.setEmulatedMedia', { features: [] });
                    }
                },
            );

            it.each([
                ['focus-fill', 'flood', (element: UiButton) => under(element).backgroundImage],
                ['focus-fill', 'spotlight', (element: UiButton) => round(element).backgroundImage],
                ['focus-shadow', 'neon', (element: UiButton) => round(element).boxShadow],
                ['focus-shadow', 'breathe', (element: UiButton) => round(element).boxShadow],
                [
                    'focus-border',
                    'edge',
                    (element: UiButton) => line(element, '.focal').backgroundImage,
                ],
                [
                    'focus-border',
                    'rainbow',
                    (element: UiButton) => line(element, '.focal').backgroundImage,
                ],
                [
                    'focus-border',
                    'orbit',
                    (element: UiButton) => line(element, '.focal').backgroundImage,
                ],
                [
                    'focus-border',
                    'comet',
                    (element: UiButton) => line(element, '.focal').backgroundImage,
                ],
            ] as const)(
                'draws the %s %s in no forced colours, where the platform keeps no picture of a colour',
                async (moment, effect, drawn) => {
                    const element = await chosen({ [moment]: effect });

                    see(element);

                    expect(drawn(element)).not.toBe('none');

                    await cdp().send('Emulation.setEmulatedMedia', {
                        features: [{ name: 'forced-colors', value: 'active' }],
                    });

                    try {
                        expect(drawn(element)).toBe('none');
                    } finally {
                        await cdp().send('Emulation.setEmulatedMedia', { features: [] });
                    }
                },
            );
        });
    });
});

describe('the effects that play once', () => {
    /** What those effects are timed and coloured by, each its own value, so none reads another's. */
    const own = {
        '--ui-duration-effect': '100ms',
        '--ui-duration-flourish': '200ms',
        '--ui-easing-state': 'cubic-bezier(0.1, 0, 1, 1)',
        '--ui-easing-enter': 'cubic-bezier(0.2, 0, 1, 1)',
        '--ui-color-accent': 'rgb(0, 0, 255)',
        '--ui-color-danger': 'rgb(255, 0, 0)',
        '--ui-color-info': 'rgb(0, 255, 255)',
        '--ui-color-focus': 'rgb(255, 0, 255)',
    } as const;

    /** Mounts `markup` with those values and the effects `choices` names. */
    async function chosen(
        choices: Readonly<Record<string, string>>,
        markup = '<ui-button>Save</ui-button>',
        values: Readonly<Record<string, string>> = own,
    ): Promise<UiButton> {
        const element = await mount(markup);

        for (const [name, value] of Object.entries(values)) {
            element.style.setProperty(name, value);
        }

        for (const [moment, effect] of Object.entries(choices)) {
            element.style.setProperty(`--ui-motion-${moment}`, effect);
        }

        return element;
    }

    /** The control a button renders: its button, or its link. */
    function control(element: UiButton): HTMLElement {
        return element.shadowRoot?.querySelector<HTMLElement>('button, a') ?? inner(element);
    }

    /** The one part of the button's own tree `selector` finds, which is there to be found. */
    function piece(element: UiButton, selector: string): HTMLElement {
        const found = element.shadowRoot?.querySelector<HTMLElement>(selector);

        if (found === null || found === undefined) {
            throw new Error(`no ${selector} in the button`);
        }

        return found;
    }

    /** A press landing on the button, by the pointer's primary button or another. */
    function strike(element: UiButton, button = 0): void {
        control(element).dispatchEvent(
            new PointerEvent('pointerdown', { bubbles: true, composed: true, button }),
        );
    }

    /** The pointer arriving on the button, which each engine says once an arrival. */
    function arrive(element: UiButton): void {
        control(element).dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
    }

    /** The focus arriving on the button, where the reader can see it unless told otherwise. */
    function focus(element: UiButton, focusVisible = true): void {
        control(element).blur();
        control(element).focus({ focusVisible });
    }

    /**
     * What is playing on the button, on its layers and on what is laid under it — but for the span it
     * goes on answering over, which draws nothing.
     */
    function playing(element: UiButton): readonly CSSAnimation[] {
        return [
            control(element),
            ...(element.shadowRoot?.querySelectorAll<HTMLElement>('.wave') ?? []),
        ].flatMap((one) =>
            one
                .getAnimations({ subtree: true })
                .filter((animation) => animation instanceof CSSAnimation)
                .filter(({ animationName }) => !animationName.startsWith('ui-still-')),
        );
    }

    /** The names of what is playing there, each layer's in the order it is drawn. */
    function names(element: UiButton): readonly string[] {
        return playing(element).map(({ animationName }) => animationName);
    }

    /** Presses the button and lets it go, and holds what `name` plays at `part` of its way. */
    function held(element: UiButton, name: string, part: number): CSSAnimation {
        if (!playing(element).some((animation) => animation.animationName === name)) {
            strike(element);
            control(element).click();
        }

        const found = playing(element).find((animation) => animation.animationName === name);

        if (found === undefined) {
            throw new Error(`no ${name} is playing`);
        }

        found.pause();
        found.currentTime = part * Number(found.effect?.getComputedTiming().duration);

        return found;
    }

    /** What the browser computes `value` to for `property`, on an element of the page. */
    function resolved(property: string, value: string): string {
        const probe = document.createElement('div');
        probe.style.setProperty(property, value);
        document.body.append(probe);

        try {
            return getComputedStyle(probe).getPropertyValue(property);
        } finally {
            probe.remove();
        }
    }

    /** The numbers in a computed value, for one that no two ways of reaching it write alike. */
    function numbers(value: string): readonly number[] {
        return [...value.replace('matrix3d', '').matchAll(/-?\d+(?:\.\d+)?(?:e-?\d+)?/g)].map(
            ([figure]) => Number(figure),
        );
    }

    /** Holds one list of numbers to another, each to a thousandth. */
    function close(found: readonly number[], wanted: readonly number[], what: string): void {
        expect(found, what).toHaveLength(wanted.length);

        for (const [index, value] of wanted.entries()) {
            expect(found[index], what).toBeCloseTo(value, 3);
        }
    }

    /** What `value`, a length or a part of `whole` pixels, comes to in pixels. */
    function pixels(value: string, whole: number): number {
        const room = document.createElement('div');
        const probe = document.createElement('div');
        room.style.width = `${String(whole)}px`;
        probe.style.marginLeft = value;
        room.append(probe);
        document.body.append(room);

        try {
            return Number.parseFloat(getComputedStyle(probe).marginLeft);
        } finally {
            room.remove();
        }
    }

    /** Every effect: its moment, what starts it, what plays, for how long and on which curve. */
    const effects = [
        ['press-move', 'heartbeat', 'press', 'ui-heartbeat', 150, 'cubic-bezier(0.1, 0, 1, 1)'],
        ['press-move', 'rubber', 'click', 'ui-rubber', 200, 'linear'],
        [
            'press-move',
            'flip-vertical',
            'click',
            'ui-flip-vertical',
            300,
            'cubic-bezier(0.2, 0, 1, 1)',
        ],
        [
            'press-move',
            'flip-horizontal',
            'click',
            'ui-flip-horizontal',
            300,
            'cubic-bezier(0.2, 0, 1, 1)',
        ],
        ['press-move', 'glitch', 'click', 'ui-glitch', 100, 'linear'],
        ['press-fill', 'scan', 'press', 'ui-scan', 200, 'cubic-bezier(0.1, 0, 1, 1)'],
        ['press-shadow', 'burst', 'press', 'ui-press-burst', 200, 'cubic-bezier(0.2, 0, 1, 1)'],
        ['press-border', 'pulse', 'press', 'ui-pulse', 200, 'cubic-bezier(0.2, 0, 1, 1)'],
        ['press-border', 'explode', 'press', 'ui-explode', 200, 'cubic-bezier(0.1, 0, 1, 1)'],
        ['press-border', 'shockwave', 'press', 'ui-shockwave', 200, 'cubic-bezier(0.2, 0, 1, 1)'],
        ['press-border', 'bloom', 'press', 'ui-bloom', 200, 'cubic-bezier(0.2, 0, 1, 1)'],
    ] as const;

    it.each(effects)(
        'starts the %s %s on the %s, and nothing before or after it',
        async (moment, effect, start, name, time, curve) => {
            const element = await chosen({ [moment]: effect });

            arrive(element);

            expect(names(element), 'as the pointer arrives').toEqual([]);

            strike(element);

            expect(names(element), 'as the press lands').toEqual(start === 'press' ? [name] : []);

            for (const animation of playing(element)) {
                animation.finish();
                await animation.finished;
            }

            control(element).click();

            expect(names(element), 'as it is let go').toEqual(start === 'click' ? [name] : []);

            const played = held(element, name, 0).effect as KeyframeEffect;

            expect(played.getComputedTiming().duration).toBeCloseTo(time, 3);
            expect(played.getKeyframes()[0]?.easing).toBe(curve);
        },
    );

    /**
     * The same effects as the pointer arrives: the moment, the effect, what plays, for how long and on
     * which curve, and what a press plays of it. Under a name of its own wherever the two moments
     * share an element; a circle has one to itself.
     */
    const arrivals = effects.map(
        ([moment, effect, , name, time, curve]) =>
            [
                moment.replace('press', 'hover'),
                effect,
                ['shockwave', 'bloom'].includes(effect) ? name : `ui-hover-${effect}`,
                time,
                curve,
                moment,
                name,
            ] as const,
    );

    it.each(arrivals)(
        'starts the %s %s as the pointer arrives, and nothing at a press',
        async (moment, effect, name, time, curve) => {
            const element = await chosen({ [moment]: effect });

            expect(names(element), 'at rest').toEqual([]);

            arrive(element);

            expect(names(element), 'as it arrives').toEqual([name]);

            const [played] = playing(element);

            expect(played?.effect?.getComputedTiming().duration).toBeCloseTo(time, 3);
            expect((played?.effect as KeyframeEffect).getKeyframes()[0]?.easing).toBe(curve);

            played?.finish();
            await played?.finished;
            strike(element);
            control(element).click();

            // But for the band, which a press that goes to its own colour puts out.
            expect(names(element), 'at a press').toEqual(effect === 'scan' ? ['ui-unlit'] : []);
        },
    );

    /**
     * And as the focus arrives, but for the burst, which the sheet plays on its own: the same, under
     * names of the focus's.
     */
    const landings = arrivals
        .filter(([, effect]) => effect !== 'burst')
        .map(
            ([moment, effect, name, time, curve, press, pressName]) =>
                [
                    moment.replace('hover', 'focus'),
                    effect,
                    name.replace('hover', 'focus'),
                    time,
                    curve,
                    press,
                    pressName,
                ] as const,
        );

    it.each(landings)(
        'starts the %s %s as the reader sees the focus arrive, and nothing at another moment',
        async (moment, effect, name, time, curve) => {
            const element = await chosen({ [moment]: effect });

            arrive(element);
            focus(element, false);

            expect(names(element), 'under the pointer, and at a focus nobody sees').toEqual([]);

            focus(element);

            expect(names(element), 'as it is seen').toEqual([name]);

            const [played] = playing(element);

            expect(played?.effect?.getComputedTiming().duration).toBeCloseTo(time, 3);
            expect((played?.effect as KeyframeEffect).getKeyframes()[0]?.easing).toBe(curve);

            control(element).blur();

            expect(playing(element), 'playing on once the focus has gone').toEqual([played]);

            focus(element);
            played?.finish();

            const [again, ...others] = playing(element);

            expect([again?.animationName, others], 'started over as it comes back').toEqual([
                name,
                [],
            ]);
            expect(again).not.toBe(played);

            again?.finish();
            await again?.finished;
            strike(element);
            control(element).click();

            // But for the band, which a press that goes to its own colour puts out.
            expect(names(element), 'at a press').toEqual(effect === 'scan' ? ['ui-unlit'] : []);
        },
    );

    /** Everything these effects draw a button with: on it, on its two layers and under it. */
    function picture(element: UiButton): readonly string[] {
        const wave = element.shadowRoot?.querySelector('.wave');
        const drawn = [
            [control(element), ['boxShadow', 'scale', 'transform', 'textShadow', 'transformStyle']],
            [
                control(element),
                ['backgroundImage', 'backgroundSize', 'backgroundPosition', 'backgroundRepeat'],
                '::after',
            ],
            [
                piece(element, '.edge'),
                ['content', 'outline', 'outlineOffset', 'opacity', 'filter', 'backgroundImage'],
                '::before',
            ],
            ...(wave === null || wave === undefined
                ? []
                : [
                      [
                          wave,
                          ['clipPath', 'outline', 'outlineOffset', 'boxShadow', 'opacity', 'width'],
                      ] as const,
                  ]),
        ] as const;

        return drawn.flatMap(([one, properties, layer]) => {
            const styles = getComputedStyle(one, layer);

            return properties.map((name) => `${name}: ${styles[name]}`);
        });
    }

    it.each([
        ...arrivals,
        // The focus's pulse is in the colour of its ring, which a test below holds it to.
        ...landings.filter(([, effect]) => effect !== 'pulse'),
    ])(
        'draws the %s %s as a press draws it',
        async (moment, effect, name, _time, _curve, press, pressName) => {
            const arrived = await chosen({ [moment]: effect });
            const pressed = await chosen({ [press]: effect });
            const resting = picture(arrived);

            if (moment.startsWith('focus')) {
                focus(arrived);
            } else {
                arrive(arrived);
            }

            for (const part of [0, 0.5]) {
                held(arrived, name, part);
                held(pressed, pressName, part);

                expect(picture(arrived), String(part)).toEqual(picture(pressed));
                expect(picture(arrived), `${String(part)}, something drawn`).not.toEqual(resting);
            }
        },
    );

    it.each(arrivals)(
        'starts the %s %s from its start at a press, over what the arrival still plays of it',
        async (moment, effect, name, _time, _curve, press, pressName) => {
            const element = await chosen({ [moment]: effect, [press]: effect });

            arrive(element);

            const first = held(element, name, 0.5);

            strike(element);
            control(element).click();

            const [arrived, landed, ...others] = [...playing(element)].sort(
                (one, other) => Number(other === first) - Number(one === first),
            );

            expect([arrived, others], 'the same one, still there').toEqual([first, []]);
            expect(landed?.animationName).toBe(pressName);
            expect(landed?.currentTime).toBe(0);
        },
    );

    it.each([
        ['heartbeat', 'move'],
        ['rubber', 'move'],
        ['flip-vertical', 'move'],
        ['flip-horizontal', 'move'],
        ['glitch', 'move'],
        ['scan', 'fill'],
        ['explode', 'border'],
    ] as const)(
        "draws a press's %s over the focus's, and the focus's over the pointer's",
        async (effect, kind) => {
            const element = await chosen({
                [`hover-${kind}`]: effect,
                [`focus-${kind}`]: effect,
                [`press-${kind}`]: effect,
            });
            const alone = await chosen({ [`press-${kind}`]: effect });
            /** What a press alone draws at `part` of its way, where the frames say all they draw. */
            const drawn = (part: number): readonly string[] => {
                held(alone, `ui-${effect}`, part);

                return picture(alone);
            };

            arrive(element);
            focus(element);
            held(element, `ui-hover-${effect}`, 0.1);

            const seen = held(element, `ui-focus-${effect}`, 0.3);
            const landed = held(element, `ui-${effect}`, 0.4);

            expect(picture(element), "the press's").toEqual(drawn(0.4));

            landed.finish();

            expect(picture(element), "the focus's").toEqual(drawn(0.3));

            seen.finish();

            expect(picture(element), "the pointer's").toEqual(drawn(0.1));
        },
    );

    it.each([...landings.map(([moment, effect]) => [moment, effect]), ['focus-fill', 'ripple']])(
        'plays the %s %s for no button that cannot be used, nor for less motion',
        async (moment = '', effect = '') => {
            for (const [why, markup, values] of [
                ['marked aria-disabled', '<ui-button aria-disabled="true">Save</ui-button>', own],
                [
                    "the collapse's time",
                    '<ui-button>Save</ui-button>',
                    { '--ui-duration-effect': '0.01ms', '--ui-duration-flourish': '0.01ms' },
                ],
            ] as const) {
                const element = await chosen({ [moment]: effect }, markup, values);

                focus(element);

                expect(control(element).matches(':focus-visible'), 'the focus seen').toBe(true);
                expect(names(element), why).toEqual([]);
                expect(control(element).hasAttribute('data-ripple'), why).toBe(false);
                expect(element.shadowRoot?.querySelector('.wave'), why).toBeNull();
            }
        },
    );

    it.each([...arrivals.map(([moment, effect]) => [moment, effect]), ['hover-fill', 'ripple']])(
        'plays the %s %s for no button that cannot be used, nor for less motion, nor over the focus',
        async (moment = '', effect = '') => {
            const nothing = (element: UiButton, why: string): void => {
                arrive(element);

                expect(names(element), why).toEqual([]);
                expect(control(element).hasAttribute('data-ripple'), why).toBe(false);
                expect(element.shadowRoot?.querySelector('.wave'), why).toBeNull();
            };

            nothing(
                await chosen(
                    { [moment]: effect },
                    '<ui-button aria-disabled="true">Save</ui-button>',
                ),
                'marked aria-disabled',
            );
            nothing(
                await chosen({ [moment]: effect }, undefined, {
                    '--ui-duration-effect': '0.01ms',
                    '--ui-duration-flourish': '0.01ms',
                }),
                "the collapse's time",
            );

            const focused = await chosen({ [moment]: effect });

            focused.parentElement?.replaceChildren(focused);
            control(focused).focus({ focusVisible: true });
            nothing(focused, 'the focus seen on it');
        },
    );

    /** What a press does over the band an arrival left, with what it plays and what is then drawn. */
    const over = [
        ['goes to the pressed colour', {}, 'ui-unlit', /^none$/],
        ['spreads a circle', { 'press-fill': 'ripple' }, undefined, /^radial-gradient\(/],
        ['sends a band across', { 'press-fill': 'scan' }, 'ui-scan', /^linear-gradient\(/],
        ['leaves the fill alone', { 'press-fill': 'none' }, undefined, /^linear-gradient\(/],
    ] as const;

    it.each([
        ...over.map((row) => [...row, 'hover'] as const),
        ...over.map((row) => [...row, 'focus'] as const),
    ])(
        'draws a press that %s over the band the arrival left crossing, $4',
        async (_what, choices, name, drawn, arrival) => {
            const element = await chosen({ [`${arrival}-fill`]: 'scan', ...choices });
            const layer = getComputedStyle(control(element), '::after');

            if (arrival === 'focus') {
                focus(element);
            } else {
                arrive(element);
            }

            const band = held(element, `ui-${arrival}-scan`, 0.5);
            const crossing = layer.backgroundPosition;

            strike(element);

            expect(names(element)).toEqual([
                `ui-${arrival}-scan`,
                ...(name === undefined ? [] : [name]),
            ]);
            expect(layer.backgroundImage).toMatch(drawn);
            expect(layer.backgroundPosition === crossing, 'the band where it was').toBe(
                'press-fill' in choices && choices['press-fill'] === 'none',
            );

            // As long as a whole band takes, so the one the press found crossing is over first.
            for (const { effect } of playing(element)) {
                expect(effect?.getComputedTiming().duration).toBeCloseTo(200, 3);
            }

            band.finish();
        },
    );

    it.each([
        ["the pointer's arrival", 'hover-fill', arrive],
        ["the focus's", 'focus-fill', focus],
    ] as const)(
        'puts out the circle %s is spreading where a press goes to the pressed colour',
        async (_whose, moment, come) => {
            const element = await chosen({ [moment]: 'ripple' });
            const layer = getComputedStyle(control(element), '::after');

            come(element);

            const circle = layer.backgroundImage;

            expect(circle, 'spreading').toMatch(/^radial-gradient\(circle/);

            strike(element);

            expect(names(element)).toEqual(['ui-unlit']);
            expect(layer.backgroundImage, 'put out').toBe('none');

            // As long as a whole circle takes, so the one the press found spreading is over first.
            for (const { effect } of control(element).getAnimations({ subtree: true })) {
                if (effect?.getComputedTiming().duration !== 0) {
                    expect(effect?.getComputedTiming().duration).toBeCloseTo(200, 3);
                }
            }

            const alone = await chosen({ [moment]: 'ripple', 'press-fill': 'none' });

            come(alone);
            strike(alone);

            expect(
                getComputedStyle(control(alone), '::after').backgroundImage,
                'left spreading by a press that leaves the fill alone',
            ).toMatch(/^radial-gradient\(circle/);
        },
    );

    it("goes on with the arrival's ring under a press's, and never starts it over after that", async () => {
        const element = await chosen(
            { 'hover-border': 'explode', 'press-border': 'explode' },
            undefined,
            // Longer than the test, which the arrival's ring is still flying through.
            { ...own, '--ui-duration-flourish': '20s' },
        );

        arrive(element);

        const arrived = playing(element);

        strike(element);

        const [, landed] = playing(element);

        landed?.finish();
        await expect.poll(() => control(element).hasAttribute('data-press')).toBe(false);

        expect(playing(element), 'the same ring').toEqual(arrived);
    });

    /** The moves that take the button from under the pointer, and the parts of their way they turn at. */
    const taking = [
        ['rubber', [0, 0.3, 0.4, 0.5, 0.65, 0.75]],
        ['flip-vertical', [0, 0.2, 0.4, 0.7, 0.9]],
        ['flip-horizontal', [0, 0.2, 0.4, 0.7, 0.9]],
        ['glitch', [0, 0.2, 0.4, 0.6, 0.8]],
    ] as const;

    it.each(
        taking.flatMap(([effect, parts]) => [
            ['press-move', effect, `ui-${effect}`, parts] as const,
            ['hover-move', effect, `ui-hover-${effect}`, parts] as const,
            ['focus-move', effect, `ui-focus-${effect}`, parts] as const,
        ]),
    )(
        'goes on answering over its box at rest while the %s %s takes the button from there',
        async (moment, effect, name, parts) => {
            const element = await chosen({ [moment]: effect });
            const span = piece(element, '.edge > span');
            const rest = control(element).getBoundingClientRect();

            if (moment === 'hover-move') {
                arrive(element);
            } else if (moment === 'focus-move') {
                focus(element);
            }

            for (const part of parts) {
                held(element, name, part);

                const [still] = span.getAnimations();
                still?.pause();

                if (still !== undefined) {
                    still.currentTime = playing(element)[0]?.currentTime ?? null;
                }

                const box = span.getBoundingClientRect();

                close(
                    [box.x, box.y, box.width, box.height].map((side) => Number(side.toFixed(1))),
                    [rest.x, rest.y, rest.width, rest.height].map((side) =>
                        Number(side.toFixed(1)),
                    ),
                    String(part),
                );

                for (const [x, y] of [
                    [rest.x + 1.5, rest.y + rest.height / 2],
                    [rest.right - 1.5, rest.y + rest.height / 2],
                    [rest.x + rest.width / 2, rest.y + 1.5],
                    [rest.x + rest.width / 2, rest.bottom - 1.5],
                    [rest.x + rest.width / 2, rest.y + rest.height / 2],
                ] as const) {
                    expect(
                        control(element).contains(
                            element.shadowRoot?.elementFromPoint(x, y) ?? null,
                        ),
                        `${String(part)}, at ${String(x)}, ${String(y)}`,
                    ).toBe(true);
                }
            }
        },
    );

    it('plays nothing for a press by another button of the pointer', async () => {
        const element = await chosen({ 'press-shadow': 'burst' });

        strike(element, 2);

        expect(playing(element)).toEqual([]);
    });

    it('plays what a press starts by Space and by Enter on a button, and by Enter alone on a link', async () => {
        for (const [markup, keys] of [
            ['<ui-button>Save</ui-button>', [' ', 'Enter']],
            ['<ui-button href="#there">Go</ui-button>', ['Enter']],
        ] as const) {
            for (const key of [' ', 'Enter'] as const) {
                const element = await chosen({ 'press-shadow': 'burst' }, markup);

                control(element).dispatchEvent(
                    new KeyboardEvent('keydown', { bubbles: true, key }),
                );

                expect(playing(element).length, `${markup} by ${key}`).toBe(
                    (keys as readonly string[]).includes(key) ? 1 : 0,
                );

                element.remove();
            }
        }
    });

    it.each([
        [
            'heartbeat',
            'ui-heartbeat',
            [
                [0, [1]],
                [0.14, [1.24]],
                [0.28, [1]],
                [0.42, [1.18]],
                [0.7, [1]],
            ],
        ],
        [
            'rubber',
            'ui-rubber',
            [
                [0, [1]],
                [0.3, [1.25, 0.75]],
                [0.4, [0.75, 1.25]],
                [0.5, [1.15, 0.85]],
                [0.65, [0.95, 1.05]],
                [0.75, [1.05, 0.95]],
            ],
        ],
    ] as const)('sizes the button along the %s', async (effect, name, frames) => {
        const element = await chosen({ 'press-move': effect });

        for (const [part, sizes] of frames) {
            held(element, name, part);
            close(numbers(getComputedStyle(control(element)).scale), sizes, String(part));
        }
    });

    it.each([
        ['flip-vertical', 'ui-flip-vertical', 'rotateX', 'offsetHeight'],
        ['flip-horizontal', 'ui-flip-horizontal', 'rotateY', 'offsetWidth'],
    ] as const)(
        'turns the button in from edge-on along the %s, as deep as ten of the side that turns',
        async (effect, name, turn, side) => {
            const element = await chosen({ 'press-move': effect });
            const depth = `perspective(${String(control(element)[side] * 10)}px)`;

            for (const [part, angle] of [
                [0, 90],
                [0.4, -20],
                [0.7, 10],
                [0.9, -5],
            ] as const) {
                held(element, name, part);
                close(
                    numbers(getComputedStyle(control(element)).transform),
                    numbers(resolved('transform', `${depth} ${turn}(${String(angle)}deg)`)),
                    String(part),
                );
            }
        },
    );

    it('shakes the button and splits its label into the danger and the info along the glitch', async () => {
        const element = await chosen({ 'press-move': 'glitch' });

        for (const [part, transform, shadow] of [
            [0, 'translate(0)', undefined],
            [0.2, 'translate(-4px, 2px) skewX(-5deg)', 'rgb(255, 0, 0) 2px -2px 0px'],
            [0.4, 'translate(4px, -2px) skewX(5deg)', 'rgb(0, 255, 255) -2px 2px 0px'],
            [0.6, 'translate(-2px, -2px) skewX(0deg)', undefined],
            [0.8, 'translate(2px, 2px) skewX(3deg)', undefined],
        ] as const) {
            held(element, 'ui-glitch', part);

            const styles = getComputedStyle(control(element));

            close(
                numbers(styles.transform),
                numbers(resolved('transform', transform)),
                String(part),
            );

            if (shadow !== undefined) {
                expect(styles.textShadow, String(part)).toBe(shadow);
            }
        }
    });

    it.each([
        [30, 12],
        [100, 16],
    ])(
        'crosses a button %ipx tall with a band %ipx tall of its sheen, a tenth weaker, from above it to below it',
        async (tall, band) => {
            // The spotlight is drawn on the layer the band crosses, and steps aside for it.
            const element = await chosen(
                { 'press-fill': 'scan', 'hover-fill': 'spotlight' },
                '<ui-button variant="secondary">Cancel</ui-button>',
            );
            element.style.setProperty('--ui-easing-state', 'linear');
            control(element).style.cssText =
                `box-sizing: content-box; min-height: 0; padding-block: 0; height: ${String(tall)}px`;

            const layer = getComputedStyle(control(element), '::after');
            const sheen = getComputedStyle(control(element)).getPropertyValue('--ui-fx-sheen');
            const light = resolved('color', `rgb(from ${sheen} r g b / 0.45)`);
            const spotlight = layer.backgroundImage;

            expect(spotlight).toMatch(/^radial-gradient/);

            for (const part of [0, 0.5, 0.9]) {
                held(element, 'ui-scan', part);

                expect(layer.backgroundImage, String(part)).toBe(
                    `linear-gradient(rgba(0, 0, 0, 0), ${light}, rgba(0, 0, 0, 0))`,
                );
                expect(layer.backgroundRepeat, String(part)).toBe('no-repeat');

                // Interpolated, so each is written as a sum of its two ends.
                const [, size = ''] = /^100% (.+)$/.exec(layer.backgroundSize) ?? [];
                const [, place = ''] = /^0px (.+)$/.exec(layer.backgroundPosition) ?? [];

                expect(pixels(size, tall), `${String(part)}, how tall`).toBeCloseTo(band, 1);
                expect(pixels(place, tall - band), `${String(part)}, how far down`).toBeCloseTo(
                    -16 + part * (tall - band + 32),
                    1,
                );
            }

            held(element, 'ui-scan', 0).finish();

            expect(layer.backgroundImage, 'there again once it has crossed').toBe(spotlight);
        },
    );

    it('crosses over the sweep a shimmer is at, which goes on underneath and is there after it', async () => {
        const element = await chosen({ 'press-fill': 'scan', 'focus-fill': 'shimmer' }, undefined, {
            ...own,
            '--ui-duration-loop': '20s',
        });
        const layer = getComputedStyle(control(element), '::after');

        await userEvent.tab();

        const sweeping = playing(element);

        expect(sweeping.map(({ animationName }) => animationName)).toEqual(['ui-shimmer']);

        const scan = held(element, 'ui-scan', 0.5);

        expect(playing(element)[0], 'sweeping on').toBe(sweeping[0]);
        expect(layer.backgroundSize, 'the band').toMatch(/^100% /);

        scan.finish();
        await expect.poll(() => control(element).hasAttribute('data-press')).toBe(false);

        expect(playing(element), 'the same sweep').toEqual(sweeping);
        expect(layer.backgroundSize, "the sweep's own").toBe('250% 100%');
    });

    it.each([
        ['press-shadow', 'burst', 'ui-press-burst', 0.8, [15, 10], '0, 0, 255'],
        ['press-border', 'pulse', 'ui-pulse', 0.5, [0, 6], '0, 0, 255'],
        // In the colour of the ring, which it goes out across.
        ['focus-border', 'pulse', 'ui-focus-pulse', 0.5, [0, 6], '255, 0, 255'],
    ] as const)(
        'throws the light of the %s %s out round the button, and it fades as it goes',
        async (moment, effect, name, strength, [blur, spread], ink) => {
            const element = await chosen({ [moment]: effect });
            element.style.setProperty('--ui-easing-enter', 'linear');
            focus(element);
            const shadow = getComputedStyle(control(element));
            const lit = (alpha: number, soft: number, out: number): readonly number[] => [
                ...numbers(
                    resolved(
                        'color',
                        `color-mix(in oklab, rgb(${ink}) ${String(alpha * 100)}%, transparent)`,
                    ),
                ),
                0,
                0,
                soft,
                out,
            ];

            held(element, name, 0);
            close(numbers(shadow.boxShadow), lit(strength, 0, 0), 'at its start');

            held(element, name, 0.5);
            close(numbers(shadow.boxShadow), lit(strength / 2, blur, spread), 'halfway');
        },
    );

    it('adds every light to the shadow the button has, and keeps what the pointer and the focus threw', async () => {
        const element = await chosen(
            {
                'hover-move': 'rubber',
                'hover-shadow': 'burst',
                'hover-border': 'pulse',
                'focus-shadow': 'burst',
                'focus-border': 'pulse',
                'press-shadow': 'burst',
                'press-border': 'pulse',
                'press-move': 'heartbeat',
            },
            undefined,
            // Longer than the test, which the lights thrown first are still going through.
            { ...own, '--ui-duration-effect': '20s', '--ui-duration-flourish': '20s' },
        );

        arrive(element);

        const arrived = playing(element);

        expect(names(element)).toEqual(['ui-hover-rubber', 'ui-hover-burst', 'ui-hover-pulse']);

        await userEvent.tab();

        const [thrown, ...others] = playing(element);
        const seen = others.pop();

        expect([thrown?.animationName, seen?.animationName]).toEqual([
            'ui-burst',
            'ui-focus-pulse',
        ]);
        expect(others, 'the arrival still going').toEqual(arrived);

        strike(element);

        expect(names(element), "one of each kind, the press's over the rest").toEqual([
            'ui-burst',
            'ui-hover-rubber',
            'ui-hover-burst',
            'ui-hover-pulse',
            'ui-focus-pulse',
            'ui-heartbeat',
            'ui-press-burst',
            'ui-pulse',
        ]);
        expect(playing(element).slice(0, 5), 'the same ones, still going').toEqual([
            thrown,
            ...arrived,
            seen,
        ]);

        for (const { animationName } of playing(element)) {
            held(element, animationName, animationName === 'ui-hover-rubber' ? 0.3 : 0);
        }

        // The focus's burst takes the place of the button's shadow, as it does alone; the others add.
        expect(
            getComputedStyle(control(element)).boxShadow.match(/\/ 0\.\d+\)/g),
            'six lights, one shadow',
        ).toEqual(['/ 0.8)', '/ 0.8)', '/ 0.5)', '/ 0.5)', '/ 0.8)', '/ 0.5)']);
        expect(
            getComputedStyle(control(element)).scale,
            'and the press beats from the size the arrival has it at',
        ).toBe('1.25 0.75');

        held(element, 'ui-heartbeat', 0.14);

        close(numbers(getComputedStyle(control(element)).scale), [1.24], 'to its own');
    });

    it('raises the button for as long as it is held, and throws its light over the raise', async () => {
        const element = await chosen(
            { 'press-shadow': 'raise', 'press-border': 'pulse' },
            undefined,
            {
                '--ui-duration-state': '0s',
                '--ui-duration-effect': '1ms',
                '--ui-duration-flourish': '10s',
                '--ui-color-accent': 'rgb(0, 0, 255)',
            },
        );
        const raise = 'rgba(0, 0, 0, 0.25) 0px 2px 4px -1px, rgba(0, 0, 0, 0.35) 0px 6px 14px -4px';

        await press(inner(element), true);

        const shadow = (): string => getComputedStyle(inner(element)).boxShadow;

        expect(shadow().startsWith(raise), 'held').toBe(true);
        expect(shadow().length, 'the ring after it').toBeGreaterThan(raise.length);

        await press(inner(element), false);

        await expect.poll(() => shadow().includes('14px'), { message: 'let go' }).toBe(false);
    });

    it('flies a soft ring of the accent out from the edge, in the place of the band the pointer lights', async () => {
        const element = await chosen({ 'press-border': 'explode', 'hover-border': 'edge' });
        element.style.setProperty('--ui-easing-state', 'linear');
        const layer = getComputedStyle(piece(element, '.edge'), '::before');

        expect(layer.boxShadow, 'the band').toMatch(/ 2px inset$/);
        expect(layer.maskImage, 'cut to it').not.toBe('none');

        for (const [part, offset, opacity, blur] of [
            [0, -4, 1, 4],
            [0.4, 16.8, 0.85, 9.333],
            [0.9, 42.8, 0, 16],
        ] as const) {
            held(element, 'ui-explode', part);

            expect(layer.outlineStyle).toBe('solid');
            expect(layer.outlineWidth).toBe('8px');
            expect(layer.outlineColor).toBe('rgb(0, 0, 255)');
            // Which Chromium keeps to whole pixels.
            expect(Math.abs(Number.parseFloat(layer.outlineOffset) - offset)).toBeLessThan(1);
            close(numbers(layer.opacity), [opacity], `${String(part)}, how strong`);
            close(numbers(layer.filter), [blur], `${String(part)}, how soft`);
        }

        expect(
            [layer.backgroundImage, layer.boxShadow, layer.maskImage],
            'the band put away',
        ).toEqual(['none', 'none', 'none']);

        // Over while another effect of the press goes on: nothing of the ring is left.
        held(element, 'ui-explode', 0).finish();

        expect(layer.opacity).toBe('0');
    });

    it.each([
        ['shockwave', 'ui-shockwave', [1, 0.7]],
        ['bloom', 'ui-bloom', [0.45, 0.225]],
    ] as const)(
        'throws a circle of the accent out from under the middle of the button for the %s',
        async (effect, name, [start, half]) => {
            // The page stretches the button's host, and the circle keeps to the button it draws.
            const element = await chosen(
                { 'press-border': effect },
                '<ui-button style="display: block; width: 400px">Save</ui-button>',
            );
            element.style.setProperty('--ui-easing-enter', 'linear');

            const { offsetWidth: width, offsetHeight: height } = control(element);
            const near = height / 2;
            const far = Math.hypot(width, height) / 2 + 72;

            for (const [part, reach, opacity] of [
                [0, near, start],
                [0.5, (near + far) / 2, half],
            ] as const) {
                held(element, name, part);

                const wave = piece(element, '.wave');
                const styles = getComputedStyle(wave);

                if (effect === 'shockwave') {
                    const [side, end] = [`${String(width / 2)}px`, `${String(height / 2)}px`];

                    // Cut out where the button stands, so no fill shows it passing under a label.
                    expect(styles.clipPath).toBe(
                        resolved(
                            'clip-path',
                            `polygon(evenodd, -100vmax -100vmax, 100vmax -100vmax, 100vmax 100vmax, -100vmax 100vmax, -100vmax -100vmax, calc(50% - ${side}) calc(50% - ${end}), calc(50% + ${side}) calc(50% - ${end}), calc(50% + ${side}) calc(50% + ${end}), calc(50% - ${side}) calc(50% + ${end}), calc(50% - ${side}) calc(50% - ${end}))`,
                        ),
                    );
                    expect(styles.outlineStyle).toBe('solid');
                    expect(styles.outlineWidth).toBe('2px');
                    expect(styles.outlineColor).toBe('rgb(0, 0, 255)');
                    // Which Chromium keeps to whole pixels.
                    expect(Math.abs(Number.parseFloat(styles.outlineOffset) - reach)).toBeLessThan(
                        1,
                    );
                } else {
                    const [red, green, blue, ...shape] = numbers(styles.boxShadow);

                    expect([red, green, blue]).toEqual([0, 0, 255]);
                    close(shape, [0, 0, 0, reach], 'how far');
                }

                close(numbers(styles.opacity), [opacity], 'how strong');

                const dot = wave.getBoundingClientRect();
                const box = control(element).getBoundingClientRect();

                // Round a dot of two pixels at the button's middle, before it in the tree, so under it.
                expect([dot.width, dot.height, styles.borderRadius]).toEqual([2, 2, '1px']);
                expect(dot.left + 1).toBeCloseTo(box.left + box.width / 2, 1);
                expect(dot.top + 1).toBeCloseTo(box.top + box.height / 2, 1);
                expect(wave.nextElementSibling).toBe(control(element));
                expect(styles.pointerEvents).toBe('none');
            }
        },
    );

    it('gives what is laid under the button no place in a host laid out as a row', async () => {
        const element = await chosen(
            { 'press-shadow': 'burst' },
            '<ui-button style="display: flex; gap: 20px">Save</ui-button>',
        );
        const before = control(element).getBoundingClientRect().x;

        strike(element);

        expect(getComputedStyle(piece(element, '.wave')).pointerEvents).toBe('none');
        expect(control(element).getBoundingClientRect().x).toBe(before);

        await expectAccessible(element.parentElement ?? element);
    });

    it('throws one circle a press, where the button moves on its click too', async () => {
        const element = await chosen({ 'press-border': 'bloom', 'press-move': 'flip-vertical' });

        strike(element);
        control(element).click();

        expect(
            playing(element)
                .map(({ animationName }) => animationName)
                .sort(),
        ).toEqual(['ui-bloom', 'ui-flip-vertical']);
    });

    it('plays none of them under reduced motion, which takes the time they are handed', async () => {
        await cdp().send('Emulation.setEmulatedMedia', {
            features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
        });

        try {
            sheet();

            const element = await chosen(
                {
                    'hover-move': 'rubber',
                    'hover-fill': 'ripple',
                    'hover-shadow': 'burst',
                    'hover-border': 'bloom',
                    'focus-move': 'rubber',
                    'focus-fill': 'ripple',
                    'focus-border': 'bloom',
                    'press-move': 'rubber',
                    'press-fill': 'scan',
                    'press-shadow': 'burst',
                    'press-border': 'bloom',
                },
                undefined,
                {},
            );

            arrive(element);
            focus(element);
            strike(element);
            control(element).click();

            expect(playing(element)).toEqual([]);
            expect(control(element).hasAttribute('data-ripple')).toBe(false);
            expect(element.shadowRoot?.querySelector('.wave')).toBeNull();
        } finally {
            await cdp().send('Emulation.setEmulatedMedia', { features: [] });
        }
    });

    it('throws no ring in forced colours, which would draw it in one solid colour', async () => {
        await cdp().send('Emulation.setEmulatedMedia', {
            features: [{ name: 'forced-colors', value: 'active' }],
        });

        try {
            for (const effect of ['explode', 'shockwave', 'bloom']) {
                const element = await chosen({
                    'hover-border': effect,
                    'focus-border': effect,
                    'press-border': effect,
                });

                arrive(element);
                focus(element);
                strike(element);

                expect(playing(element), effect).toEqual([]);
            }
        } finally {
            await cdp().send('Emulation.setEmulatedMedia', { features: [] });
        }
    });

    it.each(['rubber', 'flip-vertical', 'flip-horizontal', 'glitch'])(
        'follows a link pressed at its edge, which the %s takes from under the pointer',
        async (effect) => {
            const element = await chosen(
                { 'press-move': effect },
                '<ui-button href="#there">Go to the next page</ui-button>',
            );
            const followed: Event[] = [];

            control(element).addEventListener('click', (event) => {
                event.preventDefault();
                followed.push(event);
            });

            await userEvent.click(control(element), { position: { x: 2, y: 3 } });

            expect(followed).toHaveLength(1);
            expect(names(element)).toEqual([`ui-${effect}`]);
        },
    );

    it.each(['rubber', 'flip-vertical', 'flip-horizontal', 'glitch'])(
        'plays the %s once under a pointer that rests on the button, which it never leaves',
        async (effect) => {
            const element = await chosen(
                { 'hover-move': effect },
                '<ui-button href="#there">Go to the next page</ui-button>',
            );
            const heard: string[] = [];

            for (const type of ['pointerenter', 'pointerleave', 'pointerover'] as const) {
                control(element).addEventListener(type, () => heard.push(type));
            }

            await userEvent.hover(control(element), { position: { x: 2, y: 3 } });

            expect(names(element)).toEqual([`ui-hover-${effect}`]);

            await expect.poll(() => names(element)).toEqual([]);

            expect(heard.filter((type) => type !== 'pointerover')).toEqual(['pointerenter']);
        },
    );

    it.each(['flip-vertical', 'flip-horizontal'])(
        'keeps to that box while a press holds the button smaller in the middle of the %s',
        async (effect) => {
            const element = await chosen(
                { 'hover-move': effect, 'press-move': 'squish' },
                undefined,
                { ...own, '--ui-duration-state': '0s' },
            );
            const target = control(element);
            const span = piece(element, '.edge > span');
            const rest = target.getBoundingClientRect();

            arrive(element);

            for (const animation of target.getAnimations({ subtree: true })) {
                animation.pause();
                animation.currentTime = 0;
            }

            await press(target, true);

            expect(getComputedStyle(target).scale, 'held smaller').toBe('0.96');

            const box = span.getBoundingClientRect();

            close(
                [box.x, box.y, box.width, box.height].map((side) => Math.round(side)),
                [rest.x, rest.y, rest.width, rest.height].map((side) => Math.round(side)),
                'edge-on, and squeezed',
            );
        },
    );

    /** What a press can throw out from under the button's edge. */
    const throws = ['sparks', 'beams', 'confetti', 'fragments'] as const;

    /** Less than an eye sees: lengths and places are kept to 64ths of a pixel, and rounded to one. */
    const hair = 1 / 32;

    /** The flock a press just threw, held where each particle starts from. */
    function threw(element: UiButton): readonly HTMLElement[] {
        strike(element);

        const flock = piece(element, '.flock');

        for (const flight of flock.getAnimations({ subtree: true })) {
            flight.pause();
        }

        return [...flock.querySelectorAll('span')];
    }

    it.each(throws)('throws %s as a press lands, over the time of a flourish', async (effect) => {
        const element = await chosen({ 'press-shadow': effect });
        const handed = getComputedStyle(control(element));

        expect(handed.getPropertyValue('--ui-fx-throw')).toBe(effect);
        expect(handed.getPropertyValue('--ui-fx-throw-time')).toBe('200ms');

        strike(element, 2);

        expect(element.shadowRoot?.querySelector('.flock'), 'the other button').toBeNull();

        strike(element);

        expect(piece(element, '.flock').dataset['thrown']).toBe(effect);

        control(element).click();

        expect(element.shadowRoot?.querySelectorAll('.flock'), 'once a press').toHaveLength(1);
    });

    it.each(throws)('throws no %s from a button that cannot be used', async (effect) => {
        for (const markup of [
            '<ui-button disabled>Save</ui-button>',
            '<ui-button aria-disabled="true">Save</ui-button>',
        ]) {
            const element = await chosen({ 'press-shadow': effect }, markup);

            strike(element);

            expect(element.shadowRoot?.querySelector('.flock'), markup).toBeNull();
        }
    });

    it('lays what it throws on its own middle, a box of nothing no pointer finds', async () => {
        const element = await chosen({ 'press-shadow': 'sparks' });
        const [first] = threw(element);
        const flock = piece(element, '.flock');
        const styles = getComputedStyle(flock);
        /** How far the flock is from the button's middle. */
        const off = (): number => {
            const at = flock.getBoundingClientRect();
            const box = control(element).getBoundingClientRect();

            return Math.hypot(at.x - box.x - box.width / 2, at.y - box.y - box.height / 2);
        };

        expect([styles.position, styles.pointerEvents, styles.overflow]).toEqual([
            'fixed',
            'none',
            'visible',
        ]);
        expect([flock.offsetWidth, flock.offsetHeight], 'with nothing of its own').toEqual([0, 0]);
        expect(styles.backgroundColor).toBe('rgba(0, 0, 0, 0)');
        expect(off(), 'on its middle').toBeLessThan(hair);
        expect(getComputedStyle(first ?? flock).pointerEvents).toBe('none');

        const spacer = document.createElement('div');
        spacer.style.height = '300vh';
        document.body.append(spacer);
        scrollTo(0, 9);
        await new Promise<void>((resolve) => {
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    resolve();
                });
            });
        });

        expect(scrollY, 'scrolled').toBe(9);
        expect(off(), 'and stays there').toBeLessThan(hair);
        scrollTo(0, 0);
    });

    it('widens no page and is cut by nothing, thrown from its edge', async () => {
        const element = await chosen({ 'press-shadow': 'beams' });
        const holder = element.parentElement;

        holder?.style.setProperty('overflow', 'hidden');
        element.style.setProperty('position', 'fixed');
        element.style.setProperty('right', '0');

        const wide = document.documentElement.scrollWidth;

        threw(element);

        expect(piece(element, '.flock').matches(':popover-open'), 'in the top layer').toBe(true);
        expect(document.documentElement.scrollWidth).toBe(wide);
        await expectAccessible(holder ?? element);
    });

    /** Four of the tokens confetti is coloured by, beside the accent, each its own. */
    const colours = {
        ...own,
        '--ui-color-success': 'rgb(0, 255, 0)',
        '--ui-color-warning': 'rgb(255, 255, 0)',
    } as const;
    const [accent, info, success, warning, danger] = [
        'rgb(0, 0, 255)',
        'rgb(0, 255, 255)',
        'rgb(0, 255, 0)',
        'rgb(255, 255, 0)',
        'rgb(255, 0, 0)',
    ];

    it('draws a spark as a round light, one in three of them in the info', async () => {
        const element = await chosen({ 'press-shadow': 'sparks' });
        const sparks = threw(element);
        const tones = [info, accent, accent];

        for (const [index, spark] of sparks.entries()) {
            const styles = getComputedStyle(spark);
            const [size = 0] = numbers(spark.style.getPropertyValue('--ui-fx-size'));
            const [width = 0, height = 0] = numbers(`${styles.width} ${styles.height}`);
            const tone = tones[index % 3];

            expect(Math.hypot(width - size, height - size), 'its size').toBeLessThan(hair);
            expect([styles.borderRadius, styles.translate]).toEqual(['50%', '-50% -50%']);
            expect(styles.backgroundColor).toBe(tone);
            expect(styles.boxShadow).toBe(`${String(tone)} 0px 0px 6px 1px`);
        }

        // The first leaves from the button's right, on its edge, wherever its share of the turn
        // started, and its middle is what is there. A flight counts from the button's size in whole
        // pixels, which a word's width is not in every font, so the button is given one.
        vi.spyOn(Math, 'random').mockReturnValue(0);

        const other = await chosen({ 'press-shadow': 'sparks' });
        control(other).style.width = '120px';

        const [first] = threw(other);
        const [spark, box] = [first ?? other, control(other)].map((one) =>
            one.getBoundingClientRect(),
        );

        vi.restoreAllMocks();
        expect((spark?.x ?? 0) + (spark?.width ?? 0) / 2).toBeCloseTo(box?.right ?? 0, 1);
        expect((spark?.y ?? 0) + (spark?.height ?? 0) / 2).toBeCloseTo(
            (box?.y ?? 0) + (box?.height ?? 0) / 2,
            1,
        );
    });

    it('draws a beam as a line faded in from its tail, which it turns about', async () => {
        const element = await chosen({ 'press-shadow': 'beams' });
        const tones = [info, accent, accent];

        for (const [index, beam] of threw(element).entries()) {
            const styles = getComputedStyle(beam);
            const [size = 0] = numbers(beam.style.getPropertyValue('--ui-fx-size'));
            const tone = String(tones[index % 3]);

            expect(
                Math.abs(Number.parseFloat(styles.width) - size),
                'as long as it goes',
            ).toBeLessThan(hair);
            expect([styles.height, styles.translate, styles.borderRadius]).toEqual([
                '2px',
                '0px -50%',
                '1px',
            ]);
            expect(styles.transformOrigin).toMatch(/^0px 1px/);
            expect(styles.backgroundImage).toBe(
                `linear-gradient(to right, rgba(0, 0, 0, 0), ${tone} 40%)`,
            );
            expect(styles.boxShadow).toBe(`${tone} 0px 0px 4px 0px`);
        }
    });

    it('cuts confetti four ways and colours it five, so each comes in each', async () => {
        const element = await chosen({ 'press-shadow': 'confetti' }, undefined, colours);
        const tones = [accent, info, success, warning, danger];
        const kinds = new Set<string>();

        for (const [index, scrap] of threw(element).entries()) {
            const styles = getComputedStyle(scrap);
            const [size = 0] = numbers(scrap.style.getPropertyValue('--ui-fx-size'));
            const [width = 0, height = 0] = numbers(`${styles.width} ${styles.height}`);
            const triangle = resolved('clip-path', 'polygon(50% 0, 100% 100%, 0 100%)');
            const [shape, across, down, corner, cut] = (
                [
                    ['strip', 1.4, 0.6, '1px', 'none'],
                    ['square', 1, 1, '0px', 'none'],
                    ['disc', 1, 1, '50%', 'none'],
                    ['triangle', 1, 1, '0px', triangle],
                ] as const
            )[index % 4] ?? ['', 0, 0, '', ''];

            close(
                [width / size, height / size].map((part) => Number(part.toFixed(2))),
                [across, down],
                shape,
            );
            expect([styles.borderRadius, styles.clipPath], shape).toEqual([corner, cut]);
            expect(styles.backgroundColor, String(index)).toBe(tones[index % 5]);
            kinds.add(`${shape} ${styles.backgroundColor}`);
        }

        expect(kinds.size, 'every cut in every colour').toBe(20);
    });

    it('cuts a fragment to its own outline, some a little lighter or darker', async () => {
        const element = await chosen({ 'press-shadow': 'fragments' });
        const tones = ['calc(l + 0.08)', 'calc(l - 0.08)'].map((light) =>
            resolved('background-color', `oklch(from rgb(0, 0, 255) ${light} c h)`),
        );
        const outlines = new Set<string>();

        for (const [index, fragment] of threw(element).entries()) {
            const styles = getComputedStyle(fragment);
            const outline = fragment.style.getPropertyValue('--ui-fx-outline');

            expect(numbers(styles.clipPath).length).toBe(numbers(outline).length);
            expect(numbers(styles.clipPath).length).toBeGreaterThanOrEqual(6);
            expect(styles.backgroundColor).toBe([...tones, accent][index % 3]);
            outlines.add(styles.clipPath);
        }

        expect(outlines.size, 'no two alike').toBe(18);
    });

    it.each([
        ['press-border', 'shockwave'] as const,
        ['press-border', 'bloom'] as const,
        ...throws.map((effect) => ['press-shadow', effect] as const),
    ])(
        'draws what the %s %s sends out from a danger button as from a primary, in the danger',
        async (moment, effect) => {
            /** The colours of all that left a button pressed twice, the second while the first is out. */
            const left = async (markup: string, accent: string): Promise<readonly string[]> => {
                const element = await chosen({ [moment]: effect }, markup, {
                    ...colours,
                    '--ui-color-accent': accent,
                });

                strike(element);
                strike(element);

                for (const animation of playing(element)) {
                    animation.pause();
                    animation.currentTime = 0;
                }

                return [...(element.shadowRoot?.querySelectorAll('.wave, .flock span') ?? [])].map(
                    (one) => {
                        const { backgroundColor, backgroundImage, boxShadow, outlineColor } =
                            getComputedStyle(one);

                        return [backgroundColor, backgroundImage, boxShadow, outlineColor].join(
                            ' ',
                        );
                    },
                );
            };

            const [primary, other] = [
                await left('<ui-button>Delete</ui-button>', danger),
                await left('<ui-button variant="danger">Delete</ui-button>', accent),
            ];

            expect(primary.length, 'out at once').toBeGreaterThanOrEqual(2);
            expect(other).toEqual(primary);
        },
    );

    it('hides a particle before it flies and after, so none is left on the button', async () => {
        const element = await chosen({ 'press-shadow': 'sparks' });
        const [first] = threw(element);

        expect(getComputedStyle(first ?? element).opacity, 'as it leaves').toBe('1');

        for (const flight of first?.getAnimations() ?? []) {
            flight.cancel();
        }

        expect(getComputedStyle(first ?? element).opacity).toBe('0');
    });

    it.each([
        ['forced-colors', 'active', 'in forced colours, which would draw each in one colour'],
        ['prefers-reduced-motion', 'reduce', 'under reduced motion, which takes its time'],
    ])('throws nothing with %s: %s, %s', async (name, value) => {
        await cdp().send('Emulation.setEmulatedMedia', { features: [{ name, value }] });

        try {
            sheet();

            for (const effect of throws) {
                const element = await chosen({ 'press-shadow': effect }, undefined, {});

                strike(element);

                expect(element.shadowRoot?.querySelector('.flock'), effect).toBeNull();
            }
        } finally {
            await cdp().send('Emulation.setEmulatedMedia', { features: [] });
        }
    });

    it('leaves nothing on the button once what the pointer, the focus and a press played is over', async () => {
        const element = await chosen({
            'hover-move': 'flip-vertical',
            'hover-fill': 'scan',
            'hover-shadow': 'burst',
            'hover-border': 'bloom',
            'focus-move': 'flip-horizontal',
            'focus-fill': 'scan',
            'focus-border': 'shockwave',
            'press-move': 'rubber',
            'press-fill': 'scan',
            'press-shadow': 'burst',
            'press-border': 'bloom',
        });
        const resting = getComputedStyle(control(element));
        const look = (): readonly string[] => [
            resting.boxShadow,
            resting.scale,
            resting.transform,
            resting.transformStyle,
            resting.isolation,
            resting.animationName,
        ];
        const before = look();

        arrive(element);
        focus(element);
        strike(element);
        control(element).click();

        expect(look()).not.toEqual(before);
        await expect.poll(() => playing(element).length).toBe(0);
        await expect
            .poll(() => [
                ...['enter', 'focus', 'press', 'click'].map((moment) =>
                    control(element).hasAttribute(`data-${moment}`),
                ),
                element.shadowRoot?.querySelectorAll('.wave').length,
            ])
            .toEqual([false, false, false, false, 0]);

        expect(look()).toEqual(before);
        await expectAccessible(element.parentElement ?? element);
    });
});

describe('the ring the focus draws another way', () => {
    /** The colours a ring is drawn in, and the times and the curves it moves by, each its own. */
    const own = {
        '--ui-color-focus': 'rgb(0, 0, 255)',
        '--ui-color-text': 'rgb(4, 5, 6)',
        '--ui-color-primary-contrast': 'rgb(7, 8, 9)',
        '--ui-color-danger-button-contrast': 'rgb(10, 11, 12)',
        '--ui-duration-state': '0s',
        '--ui-duration-effect': '100ms',
        '--ui-duration-flourish': '200ms',
        '--ui-duration-loop': '1000ms',
        '--ui-easing-state': 'cubic-bezier(0.1, 0, 1, 1)',
        '--ui-easing-enter': 'cubic-bezier(0.2, 0, 1, 1)',
        '--ui-easing-move': 'cubic-bezier(0.3, 0, 1, 1)',
    } as const;

    /** Those, on straight clocks, so a time is a part of the way. */
    const straight = {
        ...own,
        '--ui-easing-enter': 'linear',
        '--ui-easing-move': 'linear',
    } as const;

    const focus = own['--ui-color-focus'];

    /** The ring each effect draws and holds: its width, its style and how far off it is. */
    const drawings = [
        ['slim', '1px', 'solid', '4px'],
        ['bold', '3px', 'solid', '2px'],
        ['tight', '2px', 'solid', '0px'],
        ['dashed', '2px', 'dashed', '2px'],
        ['double', '4px', 'double', '2px'],
    ] as const;

    /** Every effect of the ring's that this sheet draws, or hands over. */
    const every = [
        ...drawings.map(([effect]) => effect),
        'inset',
        'breathe',
        'implode',
        'rainbow',
        'trace',
    ] as const;

    /** Mounts `markup` with the ring drawn by `effect`, and those values. */
    async function chosen(
        effect: string,
        markup = '<ui-button>Save</ui-button>',
        values: Readonly<Record<string, string>> = own,
    ): Promise<UiButton> {
        const element = await mount(markup);

        for (const [name, value] of Object.entries(values)) {
            element.style.setProperty(name, value);
        }

        element.style.setProperty('--ui-motion-focus-ring', effect);

        return element;
    }

    /** What the button renders: its button, or its link. */
    function control(element: UiButton): HTMLElement {
        return element.shadowRoot?.querySelector('a') ?? inner(element);
    }

    /** Puts the focus on the button where the reader sees it. */
    function see(element: UiButton): void {
        control(element).focus({ focusVisible: true });
    }

    /** The ring on the button now: its width, its style, how far off it is, and its colour. */
    function ring(element: UiButton): readonly string[] {
        const { outlineWidth, outlineStyle, outlineOffset, outlineColor } = getComputedStyle(
            control(element),
        );

        return [outlineWidth, outlineStyle, outlineOffset, outlineColor];
    }

    /** What plays on the button itself. */
    function playing(element: UiButton): readonly CSSAnimation[] {
        return control(element)
            .getAnimations()
            .filter((animation) => animation instanceof CSSAnimation);
    }

    /** Holds what plays there at `time` of its run. */
    function hold(element: UiButton, time: number): void {
        for (const animation of playing(element)) {
            animation.pause();
            animation.currentTime = time;
        }
    }

    it.each(drawings)(
        'draws it %s at once: %s wide, %s and %s off, in its own colour',
        async (effect, width, style, offset) => {
            for (const variant of ['primary', 'danger', 'secondary']) {
                const element = await chosen(
                    effect,
                    `<ui-button variant="${variant}">Save</ui-button>`,
                );

                expect(ring(element)[1], 'nothing until the focus comes').toBe('none');

                see(element);

                expect(ring(element), variant).toEqual([width, style, offset, focus]);
                expect(playing(element), 'and nothing plays').toEqual([]);
            }
        },
    );

    it.each(every)(
        'draws no %s ring where a click brought the focus, nor any but the plain one on a button marked aria-disabled',
        async (effect) => {
            const element = await chosen(effect);

            await userEvent.click(inner(element));

            expect(element.shadowRoot?.activeElement, 'focused').toBe(inner(element));
            expect(ring(element)[1]).toBe('none');
            expect(playing(element)).toEqual([]);

            const refused = await chosen(
                effect,
                '<ui-button aria-disabled="true">Save</ui-button>',
            );

            see(refused);

            expect(ring(refused)).toEqual(['2px', 'solid', '2px', focus]);
            expect(playing(refused)).toEqual([]);
            expect(
                getComputedStyle(inner(refused)).getPropertyValue('--ui-fx-ring'),
                'no flight handed over',
            ).toBe('');
        },
    );

    it.each(every)("draws a link's %s ring as the button's, in each variant", async (effect) => {
        for (const variant of ['primary', 'danger', 'secondary']) {
            const [linked, mine] = [
                await chosen(effect, `<ui-button variant="${variant}" href="#x">Save</ui-button>`),
                await chosen(effect, `<ui-button variant="${variant}">Save</ui-button>`),
            ].map((element) => {
                see(element);
                hold(element, 40);

                const { animationName, animationDuration } = getComputedStyle(control(element));

                return [
                    ...ring(element),
                    getComputedStyle(control(element), '::after').borderTopColor,
                    animationName,
                    animationDuration,
                    getComputedStyle(control(element)).getPropertyValue('--ui-fx-ring'),
                ];
            });

            expect(linked, variant).toEqual(mine);
        }
    });

    it.each([
        ['primary', '-4px', own['--ui-color-primary-contrast'], own['--ui-color-primary-contrast']],
        [
            'danger',
            '-4px',
            own['--ui-color-danger-button-contrast'],
            own['--ui-color-danger-button-contrast'],
        ],
        ['secondary', '-5px', focus, own['--ui-color-text']],
    ])(
        "draws it inside the edge, as a %s button, two pixels in: %s off, and in its label's colour but where the edge is",
        async (variant, offset, colour, label) => {
            const element = await chosen(
                'inset',
                `<ui-button variant="${variant}">Save</ui-button>`,
            );

            see(element);

            expect(ring(element)).toEqual(['2px', 'solid', offset, colour]);

            // The same where a host has the tokens, whose edge is the button's own colour.
            sheet();

            expect(ring(element), 'with the tokens').toEqual(['2px', 'solid', offset, colour]);

            // And where a theme draws every button an edge, two pixels inside it on them all.
            element.style.setProperty('--ui-color-border-button', 'rgb(13, 14, 15)');

            expect(ring(element), "inside a theme's edge").toEqual(['2px', 'solid', '-5px', label]);
        },
    );

    it("parts a tight ring from a fill of its own colour, by the label's on a primary's edge", async () => {
        const edge = (element: UiButton): string =>
            getComputedStyle(inner(element), '::after').borderTopColor;

        for (const [variant, label] of [
            ['primary', own['--ui-color-primary-contrast']],
            ['danger', own['--ui-color-danger-button-contrast']],
        ] as const) {
            const element = await chosen(
                'tight',
                `<ui-button variant="${variant}">Save</ui-button>`,
            );

            expect(edge(element), 'none at rest').toBe('rgba(0, 0, 0, 0)');

            see(element);

            expect(edge(element), variant).toBe(label);

            await userEvent.hover(inner(element));

            expect(edge(element), 'and under the pointer').toBe(label);

            sheet();

            expect(edge(element), 'with the tokens').toBe(label);

            // An edge the focus chose, or a theme draws, is there already.
            element.style.setProperty('--ui-motion-focus-border', 'accent');

            const accent = edge(element);

            element.style.setProperty('--ui-motion-focus-ring', 'solid');

            expect(accent, 'the accent').not.toBe(label);
            expect(edge(element)).toBe(accent);

            element.style.setProperty('--ui-motion-focus-ring', 'tight');
            element.style.setProperty('--ui-motion-focus-border', 'edge');

            expect(edge(element), 'under a light all round it').toBe('rgba(0, 0, 0, 0)');

            element.style.setProperty('--ui-motion-focus-border', 'none');

            expect(edge(element), 'and back').toBe(label);

            element.style.setProperty('--ui-color-border-button', 'rgb(13, 14, 15)');
            element.style.setProperty('--ui-color-border-button-hover', 'rgb(13, 14, 15)');

            expect(edge(element), "a theme's").toBe('rgb(13, 14, 15)');
        }

        const element = await chosen('tight', '<ui-button variant="secondary">Save</ui-button>');
        const mine = edge(element);

        see(element);

        expect(edge(element), "a secondary's own").toBe(mine);
    });

    it.each([
        // Seven halves of a round, so it closes four times and ends closed.
        ['breathe', 'ui-ring-breathe', 500, 7, 'alternate-reverse', own['--ui-easing-move']],
        ['implode', 'ui-ring-implode', 200, 1, 'normal', own['--ui-easing-enter']],
        ['rainbow', 'ui-focus-turn', 4000, 1, 'normal', 'linear'],
    ] as const)(
        'plays the %s ring from its start each time the reader sees the focus arrive',
        async (effect, name, duration, iterations, direction, curve) => {
            const element = await chosen(effect);

            expect(playing(element), 'nothing until the focus comes').toEqual([]);

            see(element);

            const first = playing(element);

            expect(
                first.map(({ animationName, effect: played }) => {
                    const timing = played?.getTiming();

                    return [animationName, timing?.duration, timing?.iterations, timing?.direction];
                }),
            ).toEqual([[name, duration, iterations, direction]]);
            expect((first[0]?.effect as KeyframeEffect).getKeyframes()[0]?.easing).toBe(curve);

            hold(element, 150);
            inner(element).blur();

            expect(playing(element), 'gone with the focus').toEqual([]);

            see(element);

            const [again] = playing(element);

            expect(first, 'another').not.toContain(again);
            expect(again?.playState).toBe('running');
            expect(Number(again?.currentTime), 'from its start').toBeLessThan(150);

            again?.finish();

            expect(playing(element), 'over').toEqual([]);
        },
    );

    it('breathes: in at its widest, closed at each half round, and at rest once it settles', async () => {
        const element = await chosen('breathe', undefined, straight);

        see(element);

        // An outline is laid on whole pixels, so it is read where it stands on one.
        for (const [time, offset] of [
            [0, '6px'],
            [250, '4px'],
            [499.9, '2px'],
            [750, '4px'],
            [1000, '6px'],
            [3499.9, '2px'],
        ] as const) {
            hold(element, time);

            expect(ring(element), String(time)).toEqual(['2px', 'solid', offset, focus]);
        }

        for (const animation of playing(element)) {
            animation.finish();
        }

        expect(ring(element), 'settled').toEqual(['2px', 'solid', '2px', focus]);
    });

    it('closes in from further out, faint, to the ring as it is', async () => {
        const element = await chosen('implode', undefined, straight);

        see(element);

        for (const [time, offset, alpha] of [
            [0, '14px', 0.4],
            [100, '8px', 0.7],
        ] as const) {
            hold(element, time);

            const [width, style, off, colour] = ring(element);

            expect([width, style, off], String(time)).toEqual(['2px', 'solid', offset]);
            expect(Number(/\/ ([\d.]+)\)$/u.exec(colour ?? '')?.[1]), 'its strength').toBeCloseTo(
                alpha,
                3,
            );
        }

        for (const animation of playing(element)) {
            animation.finish();
        }

        expect(ring(element), 'closed').toEqual(['2px', 'solid', '2px', focus]);
    });

    it.each([
        ['light', focus, 0.55],
        // A darker ring is for a darker page, so what it turns to is little lighter than it is.
        ['light', 'rgb(0, 0, 128)', 0.371],
        ['dark', focus, 0.8],
        ['dark', 'rgb(0, 0, 128)', 0.8],
    ])(
        'turns the ring round the hue wheel twice and leaves it on its own hue: on a %s page, from %s',
        async (scheme, colour, light) => {
            const element = await chosen('rainbow', undefined, {
                ...own,
                '--ui-color-focus': colour,
            });
            element.style.setProperty('color-scheme', scheme);

            see(element);

            /** Its lightness, its chroma and its hue, that last from the focus colour's own. */
            const hue = (): readonly number[] => {
                const [l = 0, c = 0, h = 0] = [
                    ...(ring(element)[3] ?? '').matchAll(/[\d.]+/gu),
                ].map(Number);

                return [Number(l.toFixed(3)), c, Math.round((h - 264.05 + 360) % 360)];
            };

            for (const [time, round] of [
                [0, 0],
                [500, 90],
                [1000, 180],
                [3000, 180],
                [3500, 270],
            ] as const) {
                hold(element, time);

                expect(ring(element).slice(0, 3), String(time)).toEqual(['2px', 'solid', '2px']);
                expect(ring(element)[3]).toMatch(/^oklch\(/u);
                expect(hue(), String(time)).toEqual([light, 0.25, round]);
            }

            for (const animation of playing(element)) {
                animation.finish();
            }

            expect(hue(), 'settled').toEqual([light, 0.25, 0]);
        },
    );

    it.each(['rgb(0, 0, 0)', 'rgb(255, 255, 255)'])(
        'turns no ring of no colour: %s, which more contrast asks for, stays as it is',
        async (colour) => {
            const element = await chosen('rainbow', undefined, {
                ...own,
                '--ui-color-focus': colour,
            });
            const lightness = colour === 'rgb(0, 0, 0)' ? 0 : 1;

            see(element);

            for (const time of [0, 700, 2300]) {
                hold(element, time);

                const [l = -1, c = -1] = [...(ring(element)[3] ?? '').matchAll(/[\d.e-]+/gu)]
                    .map(Number)
                    .filter((part) => !Number.isNaN(part));

                // White, by the browser's own sums, has a trace of a hue.
                expect(l, String(time)).toBeCloseTo(lightness, 2);
                expect(c, String(time)).toBeCloseTo(0, 2);
            }
        },
    );

    it('plays it beside what the focus plays on the button in another moment', async () => {
        const element = await chosen('breathe');
        element.style.setProperty('--ui-motion-focus-move', 'rubber');
        element.style.setProperty('--ui-motion-focus-shadow', 'burst');

        see(element);

        const names = playing(element).map(({ animationName }) => animationName);

        expect(names).toHaveLength(3);
        expect(names).toContain('ui-ring-breathe');

        // One way of adding for each name in the list, or the browser starts over from the first.
        const { animationName, animationComposition } = getComputedStyle(inner(element));
        const [listed, added] = [animationName, animationComposition].map((list) =>
            list.split(', '),
        );

        expect(added).toHaveLength(listed?.length ?? 0);
        expect(added?.at(-1), 'the ring where its own animation has it').toBe('replace');
    });

    it("hands the ring the trace, a flourish's time and the curve of what is drawn along a way", async () => {
        const element = await chosen('trace');

        see(element);

        const styles = getComputedStyle(inner(element));

        expect(
            ['', '-time', '-curve'].map((name) => styles.getPropertyValue(`--ui-fx-ring${name}`)),
        ).toEqual(['trace', '200ms', own['--ui-easing-move']]);
    });

    it("draws the ring round on the page's first focus, and gives the button its own back", async () => {
        const element = await chosen('trace', undefined, {
            ...own,
            '--ui-duration-flourish': '10s',
        });
        const flown = (): HTMLElement | null =>
            document.querySelector<HTMLElement>('[data-ui-ring]:popover-open');

        await userEvent.tab();

        expect(flown(), "the page's ring in the air").not.toBeNull();
        expect(ring(element)[1], "the button's own put away").toBe('none');

        const [flight] = flown()?.getAnimations() ?? [];

        flight?.finish();
        await flight?.finished;

        expect(flown(), 'landed').toBeNull();
        expect(ring(element)).toEqual(['2px', 'solid', '2px', focus]);
    });

    it.each([matrix, glass])(
        "is the plain ring where solid is chosen, in the place of a theme's flight: $name",
        async (theme) => {
            const style = document.createElement('style');
            style.textContent = tokenStyleSheet() + themeStyleSheet(theme);
            document.body.append(style);

            const element = await mount('<ui-button>Save</ui-button>');
            element.parentElement?.setAttribute('data-ui-theme', theme.name);
            see(element);

            const flown = (): boolean =>
                document.querySelector('[data-ui-ring]:popover-open') !== null;

            expect(flown(), "the theme's").toBe(true);

            inner(element).blur();
            element.style.setProperty('--ui-motion-focus-ring', 'solid');
            element.style.setProperty('--ui-color-focus', focus);
            see(element);

            expect(getComputedStyle(inner(element)).getPropertyValue('--ui-fx-ring')).toBe('');
            expect(ring(element)).toEqual(['2px', 'solid', '2px', focus]);
        },
    );

    it('collapses every movement of it under reduced motion, to the ring at once', async () => {
        await under('prefers-reduced-motion', 'reduce', async () => {
            sheet();

            for (const effect of ['breathe', 'implode', 'rainbow', 'trace']) {
                const element = await chosen(effect, undefined, {
                    '--ui-color-focus': focus,
                });

                see(element);

                for (const animation of playing(element)) {
                    expect(
                        Number(animation.effect?.getComputedTiming().endTime),
                        effect,
                    ).toBeLessThan(0.1);
                    animation.finish();
                }

                const [width, style, offset, colour] = ring(element);

                expect([width, style, offset], effect).toEqual(['2px', 'solid', '2px']);
                expect(colour, effect).toMatch(
                    effect === 'rainbow' ? /^oklch\(0\.55 0\.25 264\./u : /^rgb\(0, 0, 255\)$/u,
                );
                expect(document.querySelector('[data-ui-ring]:popover-open'), effect).toBeNull();
            }
        });
    });

    it("keeps its shape and its breath in forced colours, in the system's colour, and flies nothing", async () => {
        await under('forced-colors', 'active', async () => {
            const plain = await chosen('solid');

            see(plain);

            const [, , , system] = ring(plain);

            for (const [effect, width, style, offset] of [
                ...drawings,
                ['breathe', '2px', 'solid', '4px'],
                ['implode', '2px', 'solid', '8px'],
                ['rainbow', '2px', 'solid', '2px'],
                ['trace', '2px', 'solid', '2px'],
            ] as const) {
                const element = await chosen(effect, undefined, straight);

                see(element);
                // Halfway through a half round of the breath, and through the way in of the implode.
                hold(element, effect === 'breathe' ? 250 : 100);

                expect(ring(element), effect).toEqual([width, style, offset, system]);
                expect(document.querySelector('[data-ui-ring]:popover-open'), effect).toBeNull();
            }
        });
    });

    it('draws it inside the edge the mode gives every button, in a colour that shows on what it fills', async () => {
        await under('forced-colors', 'active', async () => {
            const paired = document.createElement('div');
            paired.style.color = 'HighlightText';
            document.body.append(paired);

            const text = getComputedStyle(paired).color;
            const plain = await chosen('solid');

            see(plain);

            const [, , , system] = ring(plain);

            expect(system, 'or this reads nothing').not.toBe(text);

            for (const [markup, colour] of [
                ['<ui-button>Save</ui-button>', system],
                ['<ui-button variant="secondary">Save</ui-button>', system],
                ['<ui-button toggle>Save</ui-button>', system],
                ['<ui-button toggle pressed>Save</ui-button>', text],
                ['<ui-button current="page">Save</ui-button>', text],
                ['<ui-button current="false">Save</ui-button>', system],
            ] as const) {
                const element = await chosen('inset', markup);

                see(element);

                expect(ring(element), markup).toEqual(['2px', 'solid', '-5px', colour]);
            }
        });
    });

    describe('asked for none', () => {
        /** The plain ring, whole and where it is. */
        const whole = ['2px', 'solid', '2px', focus];

        /** What the focus holds on the button, for as long as it stays, in the ring's place. */
        const held = [
            ['focus-shadow', 'halo'],
            ['focus-shadow', 'glow'],
            ['focus-shadow', 'inner'],
            ['focus-shadow', 'raise'],
            ['focus-border', 'trace'],
            ['focus-border', 'edge'],
            ['focus-border', 'underline'],
            ['focus-border', 'sweep'],
        ] as const;

        /** What it throws or sends round until it settles, and how long the ring is given for it. */
        const going = [
            ['focus-shadow', 'burst', 400 / 3],
            ['focus-border', 'pulse', 400 / 3],
            ['focus-border', 'shockwave', 400 / 3],
            ['focus-border', 'bloom', 400 / 3],
            ['focus-border', 'explode', 400 / 3],
            ['focus-shadow', 'breathe', 3000],
            ['focus-shadow', 'neon', 4000],
            ['focus-border', 'orbit', 4000],
            ['focus-border', 'comet', 4000],
        ] as const;

        /** All that takes the ring's place, for good or for a time. */
        const either = [
            ...held,
            ...going.map(([moment, effect]) => [moment, effect] as const),
        ] as const;

        /** Mounts `markup` with the ring asked for none, and `effect` beside it. */
        async function beside(
            moment: string,
            effect: string,
            markup?: string,
            values?: Readonly<Record<string, string>>,
        ): Promise<UiButton> {
            const element = await chosen('none', markup, values);

            element.style.setProperty(`--ui-motion-${moment}`, effect);

            return element;
        }

        /** What takes the ring out of sight on the button while something plays. */
        function aside(element: UiButton): readonly CSSAnimation[] {
            return playing(element).filter(
                ({ animationName }) => animationName === 'ui-ring-aside',
            );
        }

        /** How much of the ring there is to see, of one. */
        function strength(element: UiButton): number {
            const [, , , colour = ''] = ring(element);

            return colour.startsWith('rgba(')
                ? Number(colour.slice(colour.lastIndexOf(' '), -1))
                : 1;
        }

        it.each(held)(
            'takes the ring away for as long as the focus holds something in its place: %s: %s',
            async (moment, effect) => {
                for (const markup of [
                    '<ui-button>Save</ui-button>',
                    '<ui-button variant="danger">Save</ui-button>',
                    '<ui-button variant="secondary">Save</ui-button>',
                    '<ui-button href="#x">Save</ui-button>',
                ]) {
                    const element = await beside(moment, effect, markup);

                    see(element);

                    expect(ring(element)[1], markup).toBe('none');
                    expect(aside(element), 'and for no time of its own').toEqual([]);

                    element.style.setProperty('--ui-motion-focus-ring', 'solid');

                    expect(ring(element), 'beside it, asked for').toEqual(whole);
                }
            },
        );

        it.each([
            ['focus-shadow', 'none'],
            ['focus-shadow', 'highlight'],
            ['focus-shadow', 'sink'],
            ['focus-border', 'none'],
            ['focus-border', 'highlight'],
            ['focus-border', 'accent'],
            ['focus-border', 'rainbow'],
            ['focus-move', 'breathe'],
            ['focus-fill', 'spotlight'],
        ])(
            'keeps the ring where nothing would say the focus is there without it: %s: %s',
            async (moment, effect) => {
                const element = await beside(moment, effect);

                see(element);

                expect(ring(element)).toEqual(whole);
                expect(aside(element)).toEqual([]);
            },
        );

        it.each([
            ['raise', 'accent', 'none'],
            ['sink', 'underline', 'none'],
            ['sink', 'accent', 'solid'],
        ])('asks no more than one of two: a %s and an %s', async (shadow, border, drawn) => {
            const element = await beside('focus-shadow', shadow);
            element.style.setProperty('--ui-motion-focus-border', border);

            see(element);

            expect(ring(element)[1]).toBe(drawn);
        });

        it.each(going)(
            'keeps the ring out of sight while a light is there and has it back as that goes: %s: %s',
            async (moment, effect, time) => {
                const element = await beside(moment, effect);

                expect(aside(element), 'nothing until the focus comes').toEqual([]);

                see(element);

                const [first] = aside(element);

                if (first === undefined) {
                    throw new Error('nothing takes the ring out of sight');
                }

                expect(Number(first.effect?.getComputedTiming().endTime)).toBeCloseTo(time, 2);

                first.pause();

                for (const [part, there] of [
                    [0, 0],
                    [0.75, 0],
                    [0.875, 0.5],
                ] as const) {
                    first.currentTime = time * part;

                    expect(strength(element), String(part)).toBeCloseTo(there, 2);
                }

                first.finish();

                expect(ring(element), 'back').toEqual(whole);

                inner(element).blur();
                see(element);

                const [again] = aside(element);

                expect(again, 'another, for the next arrival').not.toBe(first);
                expect(again?.playState).toBe('running');
                expect(Number(again?.currentTime), 'from its start').toBeLessThan(time * 0.75);
            },
        );

        it.each([
            ['burst', 'bloom', 400 / 3],
            ['burst', 'orbit', 4000],
            ['breathe', 'pulse', 3000],
            ['breathe', 'comet', 4000],
            ['neon', 'explode', 4000],
        ])('gives it back by the longer of two: a %s and a %s', async (shadow, border, time) => {
            const element = await beside('focus-shadow', shadow);
            element.style.setProperty('--ui-motion-focus-border', border);

            see(element);

            const [only, ...others] = aside(element);

            expect(others, 'one, so neither shows the ring while the other plays').toEqual([]);
            expect(Number(only?.effect?.getComputedTiming().endTime)).toBeCloseTo(time, 2);
        });

        it.each(going.filter(([, effect]) => effect !== 'burst'))(
            'keeps the ring where its light did not start, as where a key shows the focus a click brought: %s: %s',
            async (moment, effect) => {
                const element = await beside(moment, effect);

                await userEvent.click(inner(element));

                expect(ring(element)[1], 'none for a click').toBe('none');

                await userEvent.keyboard('{Shift}');

                expect(inner(element).matches(':focus-visible'), 'or this asks nothing').toBe(true);
                expect(ring(element)).toEqual(whole);
            },
        );

        it.each(going.filter(([, , time]) => time >= 3000))(
            'holds it where a loop is held as the focus leaves, and never past it: %s: %s',
            async (moment, effect) => {
                const element = await beside(moment, effect);

                see(element);
                inner(element).blur();

                const [left] = aside(element);

                expect(left?.playState).toBe('paused');
            },
        );

        it.each(either)(
            'gives it back at once on a button marked aria-disabled under the focus: %s: %s',
            async (moment, effect) => {
                const element = await beside(moment, effect);

                see(element);

                expect(ring(element), 'or this asks nothing').not.toEqual(whole);

                element.setAttribute('aria-disabled', 'true');
                await element.updateComplete;

                expect(ring(element)).toEqual(whole);
            },
        );

        it.each([
            ['the default theme gives it to the drop under the button', undefined, 'none', 0],
            ['Matrix has it back after its burst', matrix, 'solid', 1],
            ['Glass gives it to a light along the inside', glass, 'none', 0],
        ])(
            "is the theme's to answer where nothing else is chosen: %s",
            async (_what, theme, drawn, waiting) => {
                const style = document.createElement('style');
                style.textContent =
                    tokenStyleSheet() + (theme === undefined ? '' : themeStyleSheet(theme));
                document.body.append(style);

                const element = await mount('<ui-button>Save</ui-button>');
                element.parentElement?.setAttribute('data-ui-theme', theme?.name ?? '');
                element.style.setProperty('--ui-motion-focus-ring', 'none');
                see(element);

                expect(ring(element)[1]).toBe(drawn);
                expect(aside(element)).toHaveLength(waiting);
            },
        );

        it.each([
            ['forced colours', 'forced-colors', 'active'],
            ['more contrast', 'prefers-contrast', 'more'],
        ])('keeps the ring for a reader who asks for %s', async (_setting, name, value) => {
            await under(name, value, async () => {
                for (const [moment, effect] of either) {
                    const element = await beside(moment, effect);

                    see(element);

                    expect(ring(element).slice(0, 3), effect).toEqual(whole.slice(0, 3));
                    expect(aside(element), effect).toEqual([]);
                }
            });
        });

        it('keeps the ring under reduced motion beside what plays, which is over at once, and not beside what stays', async () => {
            await under('prefers-reduced-motion', 'reduce', async () => {
                sheet();

                for (const [moment, effect] of either) {
                    const element = await beside(moment, effect, undefined, {
                        '--ui-color-focus': focus,
                        // Or the theme's own raise would hold the ring's place beside every border.
                        '--ui-motion-focus-shadow': 'none',
                    });

                    see(element);

                    for (const animation of aside(element)) {
                        expect(
                            Number(animation.effect?.getComputedTiming().endTime),
                            effect,
                        ).toBeLessThan(0.1);
                        animation.finish();
                    }

                    expect(ring(element)[1], effect).toBe(
                        held.some(([, one]) => one === effect) ? 'none' : 'solid',
                    );
                    expect(strength(element), effect).toBe(1);
                }
            });
        });
    });
});

describe('ui-button stories', () => {
    it.each([
        ['Primary', Primary],
        ['Secondary', Secondary],
        ['Danger', Danger],
        ['Toggle', Toggle],
        ['AriaDisabled', AriaDisabled],
        ['Busy', Busy],
        ['Disabled', Disabled],
        ['States', States],
    ] as const)('%s renders a real button and meets the bar', async (name, story) => {
        const container = await mountStory(story, meta, name);

        expect(inner(only(container)).tagName).toBe('BUTTON');
        await expectAccessible(container);
    });

    it('renders the disabled story disabled, so the story shows the state it names', async () => {
        const container = await mountStory(Disabled, meta, 'Disabled');

        expect(inner(only(container)).disabled).toBe(true);
    });

    it('renders the link story as links where a page has an address, the current one marked', async () => {
        const container = await mountStory(Link, meta, 'Link');
        const controls = Array.from(container.querySelectorAll('ui-button'), (element) =>
            element.shadowRoot?.querySelector('a, button'),
        );

        expect(controls.map((control) => control?.localName)).toEqual([
            'a',
            'a',
            'button',
            'a',
            'a',
            'a',
            'a',
        ]);
        expect(controls.map((control) => control?.getAttribute('aria-current') ?? '')).toEqual([
            '',
            '',
            '',
            'page',
            '',
            '',
            '',
        ]);
        await expectAccessible(container);
    });
});

/** Mounts markup in a form of its own and waits for each button in it to render. */
async function inForm(markup: string): Promise<HTMLFormElement> {
    const form = document.createElement('form');
    form.innerHTML = markup;
    document.body.append(form);

    for (const element of form.querySelectorAll('ui-button')) {
        await element.updateComplete;
    }

    return form;
}

/** The one `<ui-button>` in a form. */
function button(form: HTMLFormElement): UiButton {
    const element = form.querySelector('ui-button');

    if (element === null) {
        throw new Error('no ui-button in the form');
    }

    return element;
}

/** An element in a form, by its id. */
function byId(form: HTMLFormElement, id: string): HTMLElement {
    const element = form.querySelector<HTMLElement>(`#${id}`);

    if (element === null) {
        throw new Error(`no #${id} in the form`);
    }

    return element;
}

/** The plain field a form starts with, which the reset tests type into. */
function field(form: HTMLFormElement): HTMLInputElement {
    const element = form.querySelector('input');

    if (element === null) {
        throw new Error('no input in the form');
    }

    return element;
}

/** The fieldset a form holds its button in. */
function fieldset(form: HTMLFormElement): HTMLFieldSetElement {
    const element = form.querySelector('fieldset');

    if (element === null) {
        throw new Error('no fieldset in the form');
    }

    return element;
}

/** A task's turn, which is how long the button takes to act on a click. */
async function turn(): Promise<void> {
    await new Promise((resolve) => {
        setTimeout(resolve, 0);
    });
}

/** A click a script dispatches on the element, which no disabled inner button can refuse. */
function dispatchClick(element: Element): void {
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));
}

/**
 * What a form was submitted with and when it was reset while `run` ran, with nothing escaping on
 * the way: a submission as who submitted it and the entries it carried.
 */
async function acted(form: HTMLFormElement, run: () => Promise<void> | void): Promise<string[]> {
    const heard: string[] = [];
    const submitted = (event: SubmitEvent): void => {
        event.preventDefault();
        const by = event.submitter === null ? 'none' : event.submitter.id;
        heard.push(`submit by ${by} ${JSON.stringify([...new FormData(form)])}`);
    };
    const reset = (): void => {
        heard.push('reset');
    };

    form.addEventListener('submit', submitted);
    form.addEventListener('reset', reset);

    const thrown = await escaped(async () => {
        await run();
        await turn();
    });

    form.removeEventListener('submit', submitted);
    form.removeEventListener('reset', reset);
    expect(thrown, 'nothing escaped').toEqual([]);

    return heard;
}

describe('in a form', () => {
    it('submits the form it is in when clicked, being a submit button until told otherwise', async () => {
        const form = await inForm('<input name="a" value="1" /><ui-button>Send</ui-button>');
        const element = button(form);

        expect(element.type).toBe('submit');
        expect(element.getAttribute('type'), 'reflected').toBe('submit');
        expect(element.form).toBe(form);
        expect(await acted(form, () => userEvent.click(element))).toEqual([
            'submit by none [["a","1"]]',
        ]);
    });

    it('submits from the keyboard, since Enter and Space click the button it draws', async () => {
        const form = await inForm('<input name="a" value="1" /><ui-button>Send</ui-button>');
        inner(button(form)).focus();

        expect(await acted(form, () => userEvent.keyboard('{Enter}'))).toEqual([
            'submit by none [["a","1"]]',
        ]);
        expect(await acted(form, () => userEvent.keyboard(' '))).toEqual([
            'submit by none [["a","1"]]',
        ]);
    });

    it('resets the form as type reset, and submits nothing', async () => {
        const form = await inForm(
            '<input name="a" value="1" /><ui-button type="reset">Clear</ui-button>',
        );
        field(form).value = 'changed';

        expect(await acted(form, () => userEvent.click(button(form)))).toEqual(['reset']);
        expect(field(form).value).toBe('1');
    });

    it('leaves the form alone as type button', async () => {
        const form = await inForm(
            '<input name="a" value="1" /><ui-button type="button">Plain</ui-button>',
        );
        field(form).value = 'changed';

        expect(await acted(form, () => userEvent.click(button(form)))).toEqual([]);
        expect(field(form).value).toBe('changed');
    });

    it('submits under a type the platform does not know, as a button does', async () => {
        const form = await inForm(
            '<input name="a" value="1" /><ui-button type="go">Send</ui-button>',
        );

        expect(await acted(form, () => userEvent.click(button(form)))).toEqual([
            'submit by none [["a","1"]]',
        ]);
    });

    it('reflects its type, its name and its value', async () => {
        const form = await inForm('<ui-button>Send</ui-button>');
        const element = button(form);
        element.type = 'reset';
        element.name = 'action';
        element.value = 'save';
        await element.updateComplete;

        expect(['type', 'name', 'value'].map((name) => element.getAttribute(name))).toEqual([
            'reset',
            'action',
            'save',
        ]);
    });

    it('puts its name and value among the entries while it is the one submitting, and only then', async () => {
        const form = await inForm(`
            <input name="a" value="1" />
            <ui-button name="action" value="save">Save</ui-button>
            <button id="other">Other</button>
        `);

        expect(await acted(form, () => userEvent.click(button(form)))).toEqual([
            'submit by none [["a","1"],["action","save"]]',
        ]);
        expect(await acted(form, () => userEvent.click(byId(form, 'other')))).toEqual([
            'submit by other [["a","1"]]',
        ]);
        expect([...new FormData(form)], 'outside a submission').toEqual([['a', '1']]);
    });

    it('puts in no entry of its own without a name, as a button does', async () => {
        const form = await inForm(
            '<input name="a" value="1" /><ui-button value="save">Save</ui-button>',
        );

        expect(await acted(form, () => userEvent.click(button(form)))).toEqual([
            'submit by none [["a","1"]]',
        ]);
    });

    it('submits an empty value under its name where it was given none, as a button does', async () => {
        const form = await inForm('<ui-button name="action">Go</ui-button>');

        expect(await acted(form, () => userEvent.click(button(form)))).toEqual([
            'submit by none [["action",""]]',
        ]);
    });

    it('names its entry by a name set as a property, which the form reads off the attribute', async () => {
        const form = await inForm('<ui-button value="save">Save</ui-button>');
        button(form).name = 'action';
        await button(form).updateComplete;

        expect(await acted(form, () => userEvent.click(button(form)))).toEqual([
            'submit by none [["action","save"]]',
        ]);
    });

    it("runs the form's validation, so an invalid field stops it", async () => {
        const form = await inForm('<input name="a" required /><ui-button>Send</ui-button>');

        expect(await acted(form, () => userEvent.click(button(form)))).toEqual([]);
    });

    it('does nothing when a listener cancelled the click, wherever the listener sits', async () => {
        const form = await inForm('<input name="a" /><ui-button>Send</ui-button>');
        const element = button(form);
        const cancel = (event: Event): void => {
            event.preventDefault();
        };

        element.addEventListener('click', cancel);
        expect(await acted(form, () => userEvent.click(element)), 'on the button').toEqual([]);
        element.removeEventListener('click', cancel);

        // Further out, so it hears the click after the button's own listener has.
        form.addEventListener('click', cancel);
        expect(await acted(form, () => userEvent.click(element)), 'on the form').toEqual([]);
        form.removeEventListener('click', cancel);

        expect(await acted(form, () => userEvent.click(element)), 'uncancelled').toEqual([
            'submit by none [["a",""]]',
        ]);
    });

    it('does nothing while disabled, even on a click a script dispatches on it', async () => {
        const form = await inForm('<input name="a" /><ui-button disabled>Send</ui-button>');
        const element = button(form);

        expect(
            await acted(form, () => {
                dispatchClick(element);
            }),
        ).toEqual([]);

        element.disabled = false;
        await element.updateComplete;

        expect(
            await acted(form, () => {
                dispatchClick(element);
            }),
            'enabled again',
        ).toEqual(['submit by none [["a",""]]']);
    });

    it('is disabled by a fieldset above it and enabled with it again, its own attribute untouched', async () => {
        const form = await inForm(
            '<input name="a" /><fieldset><ui-button>Send</ui-button></fieldset>',
        );
        const element = button(form);

        fieldset(form).disabled = true;
        await element.updateComplete;

        expect(inner(element).disabled, 'the inner button refuses a click').toBe(true);
        expect(element.matches(':disabled'), 'the platform holds it disabled').toBe(true);
        expect(element.hasAttribute('disabled'), 'and the attribute is the host’s').toBe(false);
        expect(
            await acted(form, () => {
                dispatchClick(element);
            }),
        ).toEqual([]);

        fieldset(form).disabled = false;
        await element.updateComplete;

        expect(inner(element).disabled, 'enabled again').toBe(false);
        expect(await acted(form, () => userEvent.click(element))).toEqual([
            'submit by none [["a",""]]',
        ]);
    });

    it('acts on the form its form attribute names, from outside it', async () => {
        const far = await inForm('<input name="a" value="1" />');
        far.id = 'far';
        const element = await mount('<ui-button form="far">Send</ui-button>');

        expect(element.form).toBe(far);
        expect(await acted(far, () => userEvent.click(element))).toEqual([
            'submit by none [["a","1"]]',
        ]);
    });

    it('answers for no form outside one, where a click does nothing and throws nothing', async () => {
        const element = await mount('<ui-button>Send</ui-button>');

        expect(element.form).toBeNull();

        const thrown = await escaped(async () => {
            await userEvent.click(element);
            await turn();
        });

        expect(thrown).toEqual([]);
    });
});
