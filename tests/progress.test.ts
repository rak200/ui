import { afterEach, describe, expect, it } from 'vitest';
import { cdp } from 'vitest/browser';
// The playwright provider is what puts `send` on `CDPSession` — see `button.test.ts`, which needs
// the same line for the same reason.
import type {} from '@vitest/browser-playwright';
import { expectAccessible } from './a11y.js';
import { mountStory } from './stories.js';
import meta, { Indeterminate, Meter, Progress, Spinner } from '../stories/progress.stories.js';
import { UiMeter, UiProgress } from '../src/progress.js';
import { reference } from '../src/reference.js';
import type { DerivedToken, Token } from '../src/tokens.js';

afterEach(async () => {
    await cdp().send('Emulation.setEmulatedMedia', { features: [] });
    document.body.replaceChildren();
});

/** Mounts `markup` and waits for every element in it to render. */
async function mount(markup: string): Promise<HTMLElement> {
    const container = document.createElement('div');
    container.innerHTML = markup;
    document.body.append(container);

    for (const element of container.querySelectorAll<UiProgress | UiMeter>(
        'ui-progress, ui-meter',
    )) {
        await element.updateComplete;
    }

    return container;
}

/** The progress or meter `container` is, or the one it holds. */
function host(container: ParentNode): UiProgress | UiMeter {
    const found =
        container instanceof UiProgress || container instanceof UiMeter
            ? container
            : container.querySelector<UiProgress | UiMeter>('ui-progress, ui-meter');

    if (found === null) {
        throw new Error('no progress or meter in the fixture');
    }

    return found;
}

/** The progress `container` is, or the one it holds, for a test that writes to it. */
function progressHost(container: ParentNode): UiProgress {
    const found = host(container);

    if (!(found instanceof UiProgress)) {
        throw new Error('the fixture holds a meter, not a progress');
    }

    return found;
}

/** What `selector` finds in the shadow root of the element `container` holds. */
function part(container: ParentNode, selector: string): HTMLElement {
    const found = host(container).shadowRoot?.querySelector<HTMLElement>(selector);

    if (found === null || found === undefined) {
        throw new Error(`no ${selector} in the shadow root`);
    }

    return found;
}

/** The platform's `<progress>` the component renders. */
function rendered(container: ParentNode): HTMLProgressElement {
    const found = part(container, 'progress');

    if (!(found instanceof HTMLProgressElement)) {
        throw new Error('no <progress> in the shadow root');
    }

    return found;
}

/** The platform's `<meter>` the component renders. */
function measured(container: ParentNode): HTMLMeterElement {
    const found = part(container, 'meter');

    if (!(found instanceof HTMLMeterElement)) {
        throw new Error('no <meter> in the shadow root');
    }

    return found;
}

/**
 * What `property` computes to with `value` written on a probe in the page, so a token's value is
 * compared as the page draws it rather than as a string. `extra` is anything the property needs
 * beside it to compute at all, as a border's width needs a style.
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

/** How wide the fill is drawn, as a share of its track. */
function drawn(container: ParentNode): number {
    return (
        part(container, '.fill').getBoundingClientRect().width /
        part(container, '.track').getBoundingClientRect().width
    );
}

/** Asks the page to answer as a reader's setting would, through the protocol the suite drives. */
async function emulate(name: string, value: string): Promise<void> {
    await cdp().send('Emulation.setEmulatedMedia', { features: [{ name, value }] });
}

describe('<ui-progress>', () => {
    it('renders its progress beside its label, which names it', async () => {
        const container = await mount('<ui-progress label="Uploading" value="0.4"></ui-progress>');
        const progress = rendered(container);

        expect([...progress.labels].map((label) => label.textContent)).toEqual(['Uploading']);
    });

    it('hands its progress the value and the max', async () => {
        const container = await mount(
            '<ui-progress label="Uploading" value="4" max="10"></ui-progress>',
        );
        const progress = rendered(container);

        expect([progress.value, progress.max]).toEqual([4, 10]);
    });

    it('fills the track as far as the value goes', async () => {
        const container = await mount(
            '<ui-progress label="Uploading" value="4" max="10"></ui-progress>',
        );

        expect(part(container, '.fill').style.getPropertyValue('--ui-fx-fill')).toBe('40%');
        expect(drawn(container)).toBeCloseTo(0.4, 2);
    });

    it.each([
        ['past the max', '2', '100%'],
        ['under nothing', '-1', '0%'],
    ])('holds a value %s within the track', async (_, value, share) => {
        const container = await mount(
            `<ui-progress label="Uploading" value="${value}"></ui-progress>`,
        );

        expect(part(container, '.fill').style.getPropertyValue('--ui-fx-fill')).toBe(share);
    });

    it.each([
        ['nothing', '0'],
        ['less', '-5'],
        ['no number', 'many'],
    ])('reads a max of %s as one, as the platform does', async (_, max) => {
        const container = await mount(
            `<ui-progress label="Uploading" value="0.5" max="${max}"></ui-progress>`,
        );

        expect(rendered(container).max).toBe(1);
        expect(part(container, '.fill').style.getPropertyValue('--ui-fx-fill')).toBe('50%');
    });

    it.each([
        ['no value', ''],
        ['a value that is no number', 'value="most"'],
        ['a value that is not finite', 'value="Infinity"'],
    ])('is indeterminate with %s', async (_, written) => {
        const container = await mount(`<ui-progress label="Checking" ${written}></ui-progress>`);
        const progress = rendered(container);

        expect(progress.hasAttribute('value')).toBe(false);
        expect(progress.matches(':indeterminate')).toBe(true);
        expect(host(container).matches(':state(indeterminate)')).toBe(true);
        expect(part(container, '.fill').style.getPropertyValue('--ui-fx-fill')).toBe('');
    });

    it('leaves the indeterminate state once a value arrives, and takes it again as it goes', async () => {
        const container = await mount('<ui-progress label="Checking"></ui-progress>');
        const element = progressHost(container);

        element.value = 0.5;
        await element.updateComplete;

        expect(element.matches(':state(indeterminate)')).toBe(false);
        expect(rendered(container).value).toBe(0.5);

        element.value = null;
        await element.updateComplete;

        expect(element.matches(':state(indeterminate)')).toBe(true);
        expect(
            part(container, '.fill').style.getPropertyValue('--ui-fx-fill'),
            'and its width goes with it',
        ).toBe('');
        expect(rendered(container).hasAttribute('value')).toBe(false);
    });

    it('crosses the track with a band of it while indeterminate, again and again', async () => {
        const container = await mount('<ui-progress label="Checking"></ui-progress>');
        const fill = getComputedStyle(part(container, '.fill'));

        expect([fill.animationName, fill.animationDuration, fill.animationIterationCount]).toEqual([
            'ui-progress-cross',
            '1.4s',
            'infinite',
        ]);
        expect(drawn(container)).toBeCloseTo(0.3, 2);
    });

    it('crosses toward the inline end, right to left as well', async () => {
        const container = await mount(
            '<div dir="rtl"><ui-progress label="Checking"></ui-progress></div>',
        );

        expect(getComputedStyle(part(container, '.fill')).animationName).toBe(
            'ui-progress-cross-rtl',
        );
    });

    it('draws the track, the fill and the label from the tokens', async () => {
        const container = await mount('<ui-progress label="Uploading" value="0.4"></ui-progress>');
        const element = getComputedStyle(host(container));
        const progress = getComputedStyle(part(container, 'progress'));

        expect(progress.backgroundColor).toBe(colour('--ui-color-surface-muted'));
        expect(progress.blockSize).toBe(
            computed('block-size', `calc(${String(reference('--ui-space'))} * 0.75)`),
        );
        expect(getComputedStyle(part(container, '.fill')).backgroundColor).toBe(
            colour('--ui-color-accent'),
        );
        expect(getComputedStyle(part(container, '.track')).borderStartStartRadius).toBe(
            computed('border-start-start-radius', String(reference('--ui-radius'))),
        );
        expect(element.rowGap).toBe(
            computed('row-gap', `calc(${String(reference('--ui-space'))} / 2)`),
        );
        expect(element.color).toBe(computed('color', String(reference('--ui-color-text'))));
        expect(element.fontFamily).toBe(computed('font-family', String(reference('--ui-font'))));

        const track = getComputedStyle(part(container, '.track'));

        expect([track.outlineStyle, track.outlineWidth, track.outlineOffset]).toEqual([
            'solid',
            '1px',
            '-1px',
        ]);
        expect(track.outlineColor).toBe(colour('--ui-color-border'));
    });

    it('draws a spinner beside its label where it is round and has no value', async () => {
        const container = await mount('<ui-progress label="Syncing" shape="round"></ui-progress>');
        const progress = getComputedStyle(part(container, 'progress'));
        const size = computed('inline-size', String(reference('--ui-icon-size')));
        const stroke = computed(
            'border-top-width',
            `calc(${String(reference('--ui-icon-size'))} * ${String(reference('--ui-icon-stroke'))} / 24)`,
            'border-top-style: solid',
        );

        expect([progress.inlineSize, progress.blockSize]).toEqual([size, size]);
        expect([progress.borderTopWidth, progress.borderRightWidth]).toEqual([stroke, stroke]);
        expect(progress.borderTopColor).toBe(colour('--ui-color-accent'));
        expect(progress.borderRightColor).toBe(colour('--ui-color-surface-muted'));
        expect(progress.borderTopLeftRadius).toBe('50%');
        expect([progress.animationName, progress.animationDuration]).toEqual([
            'ui-progress-turn',
            '0.9s',
        ]);
        expect(getComputedStyle(part(container, '.fill')).display).toBe('none');
        expect(getComputedStyle(part(container, '.track')).outlineStyle).toBe('none');
        expect(part(container, '.track').getBoundingClientRect().left).toBeLessThan(
            part(container, 'label').getBoundingClientRect().left,
        );
        expect(getComputedStyle(host(container)).columnGap).toBe(
            computed('column-gap', `calc(${String(reference('--ui-space'))} / 2)`),
        );
    });

    it('draws a round progress with a value as a bar, since a spinner says nothing of how far', async () => {
        const container = await mount(
            '<ui-progress label="Syncing" shape="round" value="0.5"></ui-progress>',
        );

        expect(getComputedStyle(part(container, 'progress')).borderTopWidth).toBe('0px');
        expect(drawn(container)).toBeCloseTo(0.5, 2);
    });

    it('reflects its shape', async () => {
        const container = await mount('<ui-progress label="Syncing"></ui-progress>');
        const element = progressHost(container);

        element.shape = 'round';
        await element.updateComplete;

        expect(element.getAttribute('shape')).toBe('round');
    });

    it('keeps crossing three times slower under the collapse, read off the count it takes to one', async () => {
        const container = await mount(
            '<div style="--ui-iteration-settle: 1"><ui-progress label="Checking"></ui-progress><ui-progress label="Syncing" shape="round"></ui-progress></div>',
        );
        const [bar, ring] = [...container.querySelectorAll('ui-progress')];

        expect(getComputedStyle(part(bar ?? container, '.fill')).animationDuration).toBe('4.2s');
        expect(getComputedStyle(part(ring ?? container, 'progress')).animationDuration).toBe(
            '2.7s',
        );
    });

    it("and under the reader's own setting, which an engine with no style query reaches", async () => {
        await emulate('prefers-reduced-motion', 'reduce');
        const container = await mount(
            '<div><ui-progress label="Checking"></ui-progress><ui-progress label="Syncing" shape="round"></ui-progress></div>',
        );
        const [bar, ring] = [...container.querySelectorAll('ui-progress')];

        expect(getComputedStyle(part(bar ?? container, '.fill')).animationDuration).toBe('4.2s');
        expect(getComputedStyle(part(ring ?? container, 'progress')).animationDuration).toBe(
            '2.7s',
        );
    });

    it("draws the fill and the spinner's arc in the highlight, and keeps the track's edge, under forced colours", async () => {
        await emulate('forced-colors', 'active');
        const container = await mount(
            '<div><ui-progress label="Uploading" value="0.4"></ui-progress><ui-progress label="Syncing" shape="round"></ui-progress></div>',
        );
        const [bar, ring] = [...container.querySelectorAll('ui-progress')];
        const highlight = computed('background-color', 'Highlight', 'forced-color-adjust: none');
        const track = getComputedStyle(part(bar ?? container, '.track'));

        expect(getComputedStyle(part(bar ?? container, '.fill')).backgroundColor).toBe(highlight);
        expect([track.outlineStyle, track.outlineWidth]).toEqual(['solid', '1px']);
        expect(track.outlineColor).toBe(
            computed('outline-color', 'CanvasText', 'outline-style: solid'),
        );
        expect(getComputedStyle(part(ring ?? container, 'progress')).borderTopColor).toBe(
            computed('border-top-color', 'Highlight', 'border-top-style: solid'),
        );
    });

    it('names nothing until it is given a label, and reflects the one it is given', async () => {
        const container = await mount('<ui-progress value="0.5"></ui-progress>');
        const element = host(container);

        expect(part(container, 'label').textContent).toBe('');
        expect(element.getAttribute('label')).toBe('');

        element.label = 'Uploading';
        await element.updateComplete;

        expect(part(container, 'label').textContent).toBe('Uploading');
        expect(element.getAttribute('label')).toBe('Uploading');
    });

    it('is a bar unless the host asks for a spinner, and reflects which it is', async () => {
        const container = await mount('<ui-progress label="Uploading" value="0.5"></ui-progress>');

        expect(host(container).getAttribute('shape')).toBe('bar');
    });

    it.each([
        ['with a value', '<ui-progress label="Uploading" value="0.4"></ui-progress>'],
        ['indeterminate', '<ui-progress label="Checking"></ui-progress>'],
        ['as a spinner', '<ui-progress label="Syncing" shape="round"></ui-progress>'],
    ])('meets the bar %s', async (_, markup) => {
        await expectAccessible(markup);
    });
});

describe('<ui-meter>', () => {
    it('renders its meter beside its label, which names it', async () => {
        const container = await mount('<ui-meter label="Storage" value="0.3"></ui-meter>');
        const meter = measured(container);

        expect([...meter.labels].map((label) => label.textContent)).toEqual(['Storage']);
    });

    it("reads the standard's defaults where the host wrote none", async () => {
        const container = await mount('<ui-meter label="Storage"></ui-meter>');
        const meter = measured(container);

        expect([meter.value, meter.min, meter.max, meter.low, meter.high, meter.optimum]).toEqual([
            0, 0, 1, 0, 1, 0.5,
        ]);
        expect(part(container, '.fill').style.getPropertyValue('--ui-fx-fill')).toBe('0%');
    });

    it("holds every number within the range, by the standard's clamps", async () => {
        const container = await mount(
            '<ui-meter label="Storage" min="2" max="8" value="12" low="1" high="9" optimum="-4"></ui-meter>',
        );
        const meter = measured(container);

        expect([meter.value, meter.min, meter.max, meter.low, meter.high, meter.optimum]).toEqual([
            8, 2, 8, 2, 8, 2,
        ]);
        expect(part(container, '.fill').style.getPropertyValue('--ui-fx-fill')).toBe('100%');
    });

    it('raises a max under the min to the min, and a high under the low to the low', async () => {
        const container = await mount(
            '<ui-meter label="Storage" min="5" max="2" low="5" high="1"></ui-meter>',
        );
        const meter = measured(container);

        expect([meter.max, meter.high]).toEqual([5, 5]);
        expect(part(container, '.fill').style.getPropertyValue('--ui-fx-fill')).toBe('0%');
    });

    it('reads a number that is no number as none', async () => {
        const container = await mount(
            '<ui-meter label="Storage" min="few" max="lots" value="some" low="x" high="y" optimum="z"></ui-meter>',
        );
        const meter = measured(container);

        expect([meter.value, meter.min, meter.max, meter.low, meter.high, meter.optimum]).toEqual([
            0, 0, 1, 0, 1, 0.5,
        ]);
    });

    it('fills the track by the share of its range the value stands at', async () => {
        const container = await mount(
            '<ui-meter label="Load" min="10" max="20" value="15"></ui-meter>',
        );

        expect(part(container, '.fill').style.getPropertyValue('--ui-fx-fill')).toBe('50%');
        expect(drawn(container)).toBeCloseTo(0.5, 2);
    });

    it('fills nothing where the range is empty', async () => {
        const container = await mount(
            '<ui-meter label="Load" min="3" max="3" value="3"></ui-meter>',
        );

        expect(part(container, '.fill').style.getPropertyValue('--ui-fx-fill')).toBe('0%');
    });

    // The HTML standard's reading of the three regions, each boundary on the side the standard
    // puts it, and each region in the outcome colour that says it.
    it.each([
        [
            'the low part best, a value in it',
            'low="0.6" high="0.85" optimum="0" value="0.3"',
            '--ui-color-success',
        ],
        [
            'the low part best, a value at its end',
            'low="0.6" high="0.85" optimum="0" value="0.6"',
            '--ui-color-success',
        ],
        [
            'the low part best, a value in the middle',
            'low="0.6" high="0.85" optimum="0" value="0.7"',
            '--ui-color-warning',
        ],
        [
            'the low part best, a value at the high end of the middle',
            'low="0.6" high="0.85" optimum="0" value="0.85"',
            '--ui-color-warning',
        ],
        [
            'the low part best, a value in the high part',
            'low="0.6" high="0.85" optimum="0" value="0.95"',
            '--ui-color-danger',
        ],
        [
            'the high part best, a value in it',
            'low="0.2" high="0.5" optimum="1" value="0.8"',
            '--ui-color-success',
        ],
        [
            'the high part best, a value at its start',
            'low="0.2" high="0.5" optimum="1" value="0.5"',
            '--ui-color-success',
        ],
        [
            'the high part best, a value in the middle',
            'low="0.2" high="0.5" optimum="1" value="0.3"',
            '--ui-color-warning',
        ],
        [
            'the high part best, a value at the low end of the middle',
            'low="0.2" high="0.5" optimum="1" value="0.2"',
            '--ui-color-warning',
        ],
        [
            'the high part best, a value in the low part',
            'low="0.2" high="0.5" optimum="1" value="0.1"',
            '--ui-color-danger',
        ],
        [
            'the middle best, a value in it',
            'low="0.3" high="0.7" optimum="0.5" value="0.5"',
            '--ui-color-success',
        ],
        [
            'the middle best, a value at its low end',
            'low="0.3" high="0.7" optimum="0.5" value="0.3"',
            '--ui-color-success',
        ],
        [
            'the middle best, a value at its high end',
            'low="0.3" high="0.7" optimum="0.5" value="0.7"',
            '--ui-color-success',
        ],
        [
            'the middle best, a value under it',
            'low="0.3" high="0.7" optimum="0.5" value="0.1"',
            '--ui-color-warning',
        ],
        [
            'the middle best, a value over it',
            'low="0.3" high="0.7" optimum="0.5" value="0.9"',
            '--ui-color-warning',
        ],
        [
            'the best at the low boundary, a value under it',
            'low="0.3" high="0.7" optimum="0.3" value="0.2"',
            '--ui-color-warning',
        ],
        [
            'the best at the high boundary, a value over it',
            'low="0.3" high="0.7" optimum="0.7" value="0.8"',
            '--ui-color-warning',
        ],
        [
            'the best left to the middle, a value under the low part',
            'min="0" max="10" low="2" high="8" value="1"',
            '--ui-color-warning',
        ],
    ] as const)('draws its fill by region: %s', async (_, written, token) => {
        const container = await mount(`<ui-meter label="Storage" ${written}></ui-meter>`);

        expect(getComputedStyle(part(container, '.fill')).backgroundColor).toBe(colour(token));
    });

    it('draws the fill in the highlight under forced colours, whatever its region', async () => {
        await emulate('forced-colors', 'active');
        const container = await mount(
            '<ui-meter label="Storage" low="0.6" high="0.85" optimum="0" value="0.95"></ui-meter>',
        );

        expect(getComputedStyle(part(container, '.fill')).backgroundColor).toBe(
            computed('background-color', 'Highlight', 'forced-color-adjust: none'),
        );
    });

    it('names nothing until it is given a label, and reflects the one it is given', async () => {
        const container = await mount('<ui-meter value="0.3"></ui-meter>');
        const element = host(container);

        expect(part(container, 'label').textContent).toBe('');
        expect(element.getAttribute('label')).toBe('');

        element.label = 'Storage';
        await element.updateComplete;

        expect(part(container, 'label').textContent).toBe('Storage');
        expect(element.getAttribute('label')).toBe('Storage');
    });

    it.each([
        [
            'at its best',
            '<ui-meter label="Storage, 30% used" value="0.3" low="0.6" high="0.85" optimum="0"></ui-meter>',
        ],
        [
            'a region away',
            '<ui-meter label="Storage, 75% used" value="0.75" low="0.6" high="0.85" optimum="0"></ui-meter>',
        ],
        [
            'at its worst',
            '<ui-meter label="Storage, 95% used" value="0.95" low="0.6" high="0.85" optimum="0"></ui-meter>',
        ],
    ])('meets the bar %s', async (_, markup) => {
        await expectAccessible(markup);
    });
});

describe('progress stories', () => {
    it.each([
        ['Progress', Progress],
        ['Indeterminate', Indeterminate],
        ['Spinner', Spinner],
        ['Meter', Meter],
    ] as const)('meets the bar in %s', async (name, story) => {
        await expectAccessible(await mountStory(story, meta, name));
    });
});
