import { afterEach, describe, expect, it } from 'vitest';
import { cdp } from 'vitest/browser';
// The playwright provider is what puts `send` on `CDPSession` — see `button.test.ts`, which needs
// the same line for the same reason.
import type {} from '@vitest/browser-playwright';
import { expectAccessible } from './a11y.js';
import { mountStory } from './stories.js';
import meta, { InThePagesLanguage, RightToLeft, Stepper } from '../stories/stepper.stories.js';
import '../src/stepper.js';
import type { UiStepper } from '../src/stepper.js';

/** Four steps, the reader on the third. */
const checkout = `<ui-stepper label="Checkout" current="3">
    <span>Cart</span><span>Address</span><span>Payment</span><span>Review</span>
</ui-stepper>`;

/** A value of its own for every token the sheet reads, each told apart from the rest. */
const tuned = [
    '--ui-space: 10px',
    '--ui-font: Georgia',
    '--ui-color-text: rgb(1, 2, 3)',
    '--ui-color-text-muted: rgb(4, 5, 6)',
    '--ui-color-border: rgb(7, 8, 9)',
    '--ui-color-accent: rgb(10, 11, 12)',
    '--ui-color-accent-contrast: rgb(13, 14, 15)',
    '--ui-text-supporting: 11px',
    '--ui-icon-size: 19px',
    '--ui-icon-stroke: 3',
].join('; ');

afterEach(async () => {
    await cdp().send('Emulation.setEmulatedMedia', { features: [] });
    document.body.replaceChildren();
});

/** Mounts `markup` in a container with `style`, and waits for every stepper to draw. */
async function mount(markup: string, style = ''): Promise<HTMLElement> {
    const container = document.createElement('div');
    container.setAttribute('style', style);
    container.innerHTML = markup;
    document.body.append(container);

    for (const element of container.querySelectorAll('ui-stepper')) {
        await element.updateComplete;
    }

    return container;
}

/** The stepper in a fixture. */
function stepper(container: ParentNode): UiStepper {
    const found = container.querySelector('ui-stepper');

    if (found === null) {
        throw new Error('no stepper in the fixture');
    }

    return found;
}

/** What `selector` finds in the stepper's shadow root, every one. */
function all(element: UiStepper, selector: string): HTMLElement[] {
    return [...element.renderRoot.querySelectorAll<HTMLElement>(selector)];
}

/** What `selector` finds first in the stepper's shadow root. */
function one(element: UiStepper, selector: string): HTMLElement {
    const [found] = all(element, selector);

    if (found === undefined) {
        throw new Error(`no ${selector} in the shadow root`);
    }

    return found;
}

/** The list items, one for each step. */
function items(element: UiStepper): HTMLElement[] {
    return all(element, 'li');
}

/** Each item's state, in order. */
function states(element: UiStepper): (string | null)[] {
    return items(element).map((item) => item.getAttribute('data-state'));
}

/** The words each item says of its state, hidden from the eye; empty for the current step. */
function said(element: UiStepper): string[] {
    return items(element).map((item) => item.querySelector('.said')?.textContent ?? '');
}

/** The host's step that is marked as the current one. */
function marked(container: ParentNode): string[] {
    return [...container.querySelectorAll('[aria-current]')].map(
        (step) => `${step.textContent} ${String(step.getAttribute('aria-current'))}`,
    );
}

/** Asks the page to answer as a reader's setting would, through the protocol the suite drives. */
async function emulate(name: string, value: string): Promise<void> {
    await cdp().send('Emulation.setEmulatedMedia', { features: [{ name, value }] });
}

/** What Chromium's accessibility tree hands a reader in the test's frame: each role and its name. */
async function heard(): Promise<string[]> {
    const session = cdp();
    const { frameTree } = await session.send('Page.getFrameTree');
    const frame = (frameTree.childFrames ?? []).find((child) => child.frame.url === location.href);

    if (frame === undefined) {
        throw new Error("the test's frame is not in the frame tree");
    }

    const { nodes } = await session.send('Accessibility.getFullAXTree', {
        frameId: frame.frame.id,
    });

    return nodes
        .filter((node) => !node.ignored)
        .map((node) => `${String(node.role?.value)}: ${String(node.name?.value)}`);
}

describe('<ui-stepper>', () => {
    it('registers the element', () => {
        expect(customElements.get('ui-stepper')).toBeDefined();
    });

    it('draws a list named by its label, an item round each of the host’s steps', async () => {
        const container = await mount(checkout);
        const element = stepper(container);
        const steps = [...element.children];

        expect(one(element, 'ol').getAttribute('aria-label')).toBe('Checkout');
        expect(items(element)).toHaveLength(4);

        for (const [at, item] of items(element).entries()) {
            expect(item.querySelector('slot')?.assignedElements(), `step ${String(at)}`).toEqual([
                steps[at],
            ]);
        }
    });

    it('names the list Steps where the page names it nothing else', async () => {
        const container = await mount('<ui-stepper><span>One</span></ui-stepper>');

        expect(one(stepper(container), 'ol').getAttribute('aria-label')).toBe('Steps');
    });

    it('marks the steps before the current one done, the current one current, and the rest to come', async () => {
        const container = await mount(checkout);

        expect(states(stepper(container))).toEqual(['done', 'done', 'current', 'next']);
    });

    it('writes aria-current="step" on the host’s current step alone, and moves it with the reader', async () => {
        const container = await mount(checkout);
        const element = stepper(container);

        expect(marked(container)).toEqual(['Payment step']);

        element.current = 4;
        await element.updateComplete;

        expect(marked(container)).toEqual(['Review step']);
        expect(states(element)).toEqual(['done', 'done', 'done', 'current']);
    });

    it('says each other step’s state after its name, hidden from the eye', async () => {
        const container = await mount(checkout);

        expect(said(stepper(container))).toEqual([', done', ', done', '', ', to come']);
    });

    it('says the states in the words the page writes', async () => {
        const container = await mount(
            '<ui-stepper label="Cadastro" current="2" done-label="concluído" next-label="a seguir"><span>Conta</span><span>Empresa</span><span>Banco</span></ui-stepper>',
        );

        expect(said(stepper(container))).toEqual([', concluído', '', ', a seguir']);
    });

    it('hands a reader the list, each step and its state, and none of the marks', async () => {
        await mount(checkout);

        const tree = await heard();

        expect(tree).toEqual(
            expect.arrayContaining([
                'list: Checkout',
                'StaticText: Cart',
                'StaticText: , done',
                'StaticText: Payment',
                'StaticText: , to come',
            ]),
        );
        expect(
            tree.filter((line) => /^StaticText: \d$/u.test(line)),
            'no mark’s number',
        ).toEqual([]);
    });

    it('draws a tick in a done step’s mark and the number in every other’s, the marks unheard', async () => {
        const container = await mount(checkout);
        const element = stepper(container);
        const marks = all(element, '.mark');

        expect(marks.map((mark) => mark.getAttribute('aria-hidden'))).toEqual([
            'true',
            'true',
            'true',
            'true',
        ]);
        expect(
            [...(marks[0]?.querySelectorAll('path') ?? [])].map((path) => path.getAttribute('d')),
        ).toEqual(['M20 6 9 17l-5-5']);
        expect(marks.slice(2).map((mark) => mark.textContent.trim())).toEqual(['3', '4']);
    });

    it('draws again as the host adds a step or takes one away', async () => {
        const container = await mount(checkout);
        const element = stepper(container);
        const added = document.createElement('span');
        added.textContent = 'Done';

        element.append(added);
        await new Promise((resolve) => {
            setTimeout(resolve, 0);
        });
        await element.updateComplete;

        expect(items(element)).toHaveLength(5);

        element.firstElementChild?.remove();
        await new Promise((resolve) => {
            setTimeout(resolve, 0);
        });
        await element.updateComplete;

        expect(items(element)).toHaveLength(4);
        expect(marked(container)).toEqual(['Review step']);
    });

    it('marks every step done past the last, and every step to come before the first or for no number', async () => {
        const container = await mount(`
            <ui-stepper current="9"><span>A</span><span>B</span></ui-stepper>
            <ui-stepper current="0"><span>A</span><span>B</span></ui-stepper>
            <ui-stepper current="none"><span>A</span><span>B</span></ui-stepper>
        `);
        const [past, before, none] = [...container.querySelectorAll('ui-stepper')];

        expect(past === undefined ? [] : states(past)).toEqual(['done', 'done']);
        expect(before === undefined ? [] : states(before)).toEqual(['next', 'next']);
        expect(none === undefined ? [] : states(none)).toEqual(['next', 'next']);
        expect(marked(container)).toEqual([]);
    });

    it('reflects what a host would style or read back', async () => {
        const container = await mount('<ui-stepper><span>A</span></ui-stepper>');
        const element = stepper(container);

        expect(element.getAttribute('current')).toBe('1');

        element.current = 2;
        element.label = 'Checkout';
        element.doneLabel = 'feito';
        element.nextLabel = 'depois';
        await element.updateComplete;

        expect(
            ['current', 'label', 'done-label', 'next-label'].map((name) =>
                element.getAttribute(name),
            ),
        ).toEqual(['2', 'Checkout', 'feito', 'depois']);
    });

    it('draws the list, the steps, their marks and the lines between them from the tokens', async () => {
        const container = await mount(checkout, tuned);
        const element = stepper(container);
        const [done, , current, next] = items(element);

        if (done === undefined || current === undefined || next === undefined) {
            throw new Error('four steps in the fixture');
        }

        const host = getComputedStyle(element);
        const mark = (item: HTMLElement): CSSStyleDeclaration =>
            getComputedStyle(item.querySelector('.mark') ?? item);
        const line = (item: HTMLElement): CSSStyleDeclaration => getComputedStyle(item, '::before');

        expect([host.color, host.fontFamily]).toEqual(['rgb(1, 2, 3)', 'Georgia']);
        expect(getComputedStyle(one(element, 'ol')).columnGap).toBe('10px');
        expect(getComputedStyle(done).columnGap).toBe('5px');
        expect(getComputedStyle(next).color, 'a step to come').toBe('rgb(4, 5, 6)');
        expect(getComputedStyle(current).fontWeight, 'the current one').toBe('600');
        expect([line(next).width, line(next).borderTopColor], 'a line to a step to come').toEqual([
            '20px',
            'rgb(7, 8, 9)',
        ]);
        expect(line(items(element)[1] ?? next).borderTopColor, 'a line from a step done').toBe(
            'rgb(10, 11, 12)',
        );
        expect([mark(next).width, mark(next).height, mark(next).borderTopColor]).toEqual([
            '35px',
            '35px',
            'rgb(7, 8, 9)',
        ]);
        expect(mark(next).fontSize).toBe('11px');
        expect([mark(done).backgroundColor, mark(done).color, mark(done).borderTopColor]).toEqual([
            'rgb(10, 11, 12)',
            'rgb(13, 14, 15)',
            'rgb(10, 11, 12)',
        ]);
        expect(mark(current).borderTopColor, 'ringed in the accent').toBe('rgb(10, 11, 12)');

        const glyph = getComputedStyle(one(element, '.mark svg'));

        expect([glyph.width, glyph.strokeWidth]).toEqual(['19px', '3px']);
    });

    it('draws a step done and the current one in the highlight under forced colours', async () => {
        await emulate('forced-colors', 'active');
        const container = await mount(checkout);
        const element = stepper(container);
        const [done, second, current] = items(element);
        const probe = document.createElement('i');
        probe.style.cssText = 'border: 1px solid Highlight; color: HighlightText';
        document.body.append(probe);
        const highlight = getComputedStyle(probe).borderTopColor;
        const label = getComputedStyle(probe).color;

        if (done === undefined || second === undefined || current === undefined) {
            throw new Error('four steps in the fixture');
        }

        const mark = (item: HTMLElement): CSSStyleDeclaration =>
            getComputedStyle(item.querySelector('.mark') ?? item);

        expect([mark(done).backgroundColor, mark(done).color, mark(done).borderTopColor]).toEqual([
            highlight,
            label,
            highlight,
        ]);
        expect(mark(current).borderTopColor).toBe(highlight);
        expect(getComputedStyle(second, '::before').borderTopColor).toBe(highlight);
    });

    it('runs right to left in a page that does', async () => {
        const container = await mount(`<div dir="rtl">${checkout}</div>`);
        const [first, second] = items(stepper(container));

        expect(
            (first?.getBoundingClientRect().left ?? 0) >
                (second?.getBoundingClientRect().left ?? 0),
        ).toBe(true);
    });

    it.each([
        ['as the third of four steps', Stepper, 'Stepper'],
        ['in the page’s language', InThePagesLanguage, 'InThePagesLanguage'],
        ['right to left', RightToLeft, 'RightToLeft'],
    ] as const)('meets the bar %s', async (_, story, name) => {
        await expectAccessible(await mountStory(story, meta, name));
    });
});
