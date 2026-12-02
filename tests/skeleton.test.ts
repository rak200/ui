import { afterEach, describe, expect, it } from 'vitest';
import { cdp } from 'vitest/browser';
// The playwright provider is what puts `send` on `CDPSession` — see `button.test.ts`, which needs
// the same line for the same reason.
import type {} from '@vitest/browser-playwright';
import { expectAccessible } from './a11y.js';
import { mountStory } from './stories.js';
import meta, { Card, List, RightToLeft, Skeleton } from '../stories/skeleton.stories.js';
import '../src/skeleton.js';
import type { UiSkeleton } from '../src/skeleton.js';

/** A value of its own for every token the sheet reads, each told apart from the rest. */
const tuned = '--ui-space: 10px; --ui-radius: 7px; --ui-color-surface-muted: rgb(1, 2, 3)';

afterEach(async () => {
    await cdp().send('Emulation.setEmulatedMedia', { features: [] });
    document.body.replaceChildren();
});

/** Mounts `markup` in a container with `style`, and waits for every skeleton to draw. */
async function mount(markup: string, style = ''): Promise<HTMLElement> {
    const container = document.createElement('div');
    container.setAttribute('style', style);
    container.innerHTML = markup;
    document.body.append(container);

    for (const element of container.querySelectorAll('ui-skeleton')) {
        await element.updateComplete;
    }

    return container;
}

/** The skeleton in a fixture, the first where it holds several. */
function skeleton(container: ParentNode): UiSkeleton {
    const found = container.querySelector('ui-skeleton');

    if (found === null) {
        throw new Error('no skeleton in the fixture');
    }

    return found;
}

/** Every skeleton in a fixture, in order. */
function skeletons(container: ParentNode): UiSkeleton[] {
    return [...container.querySelectorAll('ui-skeleton')];
}

/** The shapes a skeleton draws. */
function shapes(element: UiSkeleton): HTMLElement[] {
    return [...element.renderRoot.querySelectorAll<HTMLElement>('[part="shape"]')];
}

/** The first shape a skeleton draws. */
function shape(element: UiSkeleton): HTMLElement {
    const [first] = shapes(element);

    if (first === undefined) {
        throw new Error('the skeleton drew no shape');
    }

    return first;
}

/** An element's box. */
function box(element: Element): DOMRect {
    return element.getBoundingClientRect();
}

/** Asks the page to answer as a reader's setting would, through the protocol the suite drives. */
async function emulate(name: string, value: string): Promise<void> {
    await cdp().send('Emulation.setEmulatedMedia', { features: [{ name, value }] });
}

/** One node of the protocol's DOM, as far as finding an element in it needs. */
interface Found {
    readonly backendNodeId: number;
    readonly attributes?: string[];
    readonly children?: Found[];
    readonly shadowRoots?: Found[];
    readonly contentDocument?: Found;
}

/** The node carrying `mark` among its attributes, wherever in the documents and roots it is. */
function marked(node: Found, mark: string): Found | undefined {
    if (node.attributes?.includes(mark) === true) {
        return node;
    }

    for (const next of [
        ...(node.children ?? []),
        ...(node.shadowRoots ?? []),
        ...(node.contentDocument === undefined ? [] : [node.contentDocument]),
    ]) {
        const found = marked(next, mark);

        if (found !== undefined) {
            return found;
        }
    }

    return undefined;
}

/**
 * Whether Chromium's accessibility tree leaves `element` out, and why: the element is found through
 * the protocol by a mark it is given, and its own node is read, as a screen reader is handed it.
 */
async function treeNode(element: Element): Promise<{ ignored: boolean; reasons: string[] }> {
    const session = cdp();
    const mark = 'data-sought-by-the-test';
    element.setAttribute(mark, '');

    try {
        const { root } = await session.send('DOM.getDocument', { depth: -1, pierce: true });
        const found = marked(root, mark);

        if (found === undefined) {
            throw new Error('the element is not in the protocol’s DOM');
        }

        const { nodes } = await session.send('Accessibility.getPartialAXTree', {
            backendNodeId: found.backendNodeId,
            fetchRelatives: false,
        });
        const [own] = nodes;

        return {
            ignored: own?.ignored ?? false,
            reasons: (own?.ignoredReasons ?? []).map((reason) => reason.name),
        };
    } finally {
        element.removeAttribute(mark);
    }
}

describe('<ui-skeleton>', () => {
    it('registers the element', () => {
        expect(customElements.get('ui-skeleton')).toBeDefined();
    });

    it('stands for a line of text unless it is told otherwise, and reflects what it stands for', async () => {
        const container = await mount('<ui-skeleton></ui-skeleton>');
        const element = skeleton(container);

        expect(shapes(element)).toHaveLength(1);
        expect(element.getAttribute('shape')).toBe('text');

        element.shape = 'circle';
        await element.updateComplete;

        expect(element.getAttribute('shape')).toBe('circle');
    });

    it('draws a line for each line of text it stands for, a whole number of them', async () => {
        const container = await mount(
            '<ui-skeleton lines="3"></ui-skeleton><ui-skeleton lines="2.7"></ui-skeleton>',
        );
        const [three, almost] = skeletons(container);

        expect(three === undefined ? 0 : shapes(three).length).toBe(3);
        expect(almost === undefined ? 0 : shapes(almost).length).toBe(2);

        if (three !== undefined) {
            three.lines = 5;
            await three.updateComplete;
        }

        expect(three === undefined ? 0 : shapes(three).length, 'and draws again').toBe(5);
    });

    it('draws one line where it is given less, or no number', async () => {
        const container = await mount(`
            <ui-skeleton lines="0"></ui-skeleton>
            <ui-skeleton lines="-2"></ui-skeleton>
            <ui-skeleton lines="many"></ui-skeleton>
        `);
        const infinite = skeleton(container);
        infinite.lines = Number.POSITIVE_INFINITY;
        await infinite.updateComplete;

        expect(skeletons(container).map((element) => shapes(element).length)).toEqual([1, 1, 1]);
    });

    it('draws one shape for a block or a circle, whatever lines it is given', async () => {
        const container = await mount(
            '<ui-skeleton shape="block" lines="3"></ui-skeleton><ui-skeleton shape="circle" lines="3"></ui-skeleton>',
        );

        expect(skeletons(container).map((element) => shapes(element).length)).toEqual([1, 1]);
    });

    it('stands for text where it is told of a shape it does not draw', async () => {
        const container = await mount('<ui-skeleton shape="square" lines="2"></ui-skeleton>');

        expect(shapes(skeleton(container))).toHaveLength(2);
    });

    it('is left out of the tree, hidden by its own internals and none of the page’s attributes', async () => {
        const container = await mount('<ui-skeleton lines="2"></ui-skeleton>');
        const element = skeleton(container);

        expect(await treeNode(element)).toEqual({
            ignored: true,
            reasons: ['ariaHiddenElement'],
        });
        expect(element.hasAttribute('aria-hidden'), 'the page’s attribute left alone').toBe(false);
    });

    it('takes what the lines of text it stands for will take, so they do not move as they arrive', async () => {
        const container = await mount(
            '<ui-skeleton lines="3"></ui-skeleton><p style="margin: 0">One<br />two<br />three</p>',
        );
        const paragraph = container.querySelector('p');

        if (paragraph === null) {
            throw new Error('no paragraph');
        }

        expect(box(skeleton(container)).height).toBeCloseTo(box(paragraph).height, 1);
    });

    it('draws each line three quarters of a line high, in the middle of it, the last of several shorter', async () => {
        const container = await mount(
            '<ui-skeleton lines="2"></ui-skeleton><ui-skeleton></ui-skeleton>',
            'line-height: 40px; inline-size: 300px',
        );
        const [two, one] = skeletons(container);

        if (two === undefined || one === undefined) {
            throw new Error('two skeletons in the fixture');
        }

        const [first, last] = shapes(two);
        const style = getComputedStyle(shape(two));

        expect([style.blockSize, style.marginTop, style.marginBottom]).toEqual([
            '30px',
            '5px',
            '5px',
        ]);
        expect(first === undefined ? 0 : box(first).width).toBe(300);
        expect(last === undefined ? 0 : box(last).width, 'the last line').toBe(180);
        expect(box(shape(one)).width, 'a line alone is whole').toBe(300);
    });

    it('starts the short line where the text starts, right to left as well', async () => {
        const container = await mount(
            '<div dir="rtl"><ui-skeleton lines="2"></ui-skeleton></div>',
            'inline-size: 300px',
        );
        const element = skeleton(container);
        const last = shapes(element).at(-1);

        expect(last === undefined ? 0 : box(last).right).toBeCloseTo(box(element).right, 1);
    });

    it('draws its shapes on the muted surface, at the radius, from the tokens', async () => {
        const container = await mount('<ui-skeleton></ui-skeleton>', tuned);
        const style = getComputedStyle(shape(skeleton(container)));

        expect([style.backgroundColor, style.borderTopLeftRadius]).toEqual(['rgb(1, 2, 3)', '7px']);
    });

    it('draws a block twelve spaces high until the page gives it a height, which it fills', async () => {
        const container = await mount(
            '<ui-skeleton shape="block"></ui-skeleton><ui-skeleton shape="block" style="block-size: 50px"></ui-skeleton>',
            tuned,
        );
        const [plain, sized] = skeletons(container);

        if (plain === undefined || sized === undefined) {
            throw new Error('two blocks in the fixture');
        }

        expect(box(plain).height).toBe(120);
        expect(box(shape(plain)).height, 'filled').toBe(120);
        expect(box(shape(sized)).height, 'as the page sized it').toBe(50);
        expect(getComputedStyle(shape(plain)).borderTopLeftRadius).toBe('7px');
    });

    it('draws a circle five spaces wide, round, which a row does not narrow', async () => {
        const container = await mount(
            '<div style="display: flex; inline-size: 60px"><ui-skeleton shape="circle"></ui-skeleton><ui-skeleton lines="1" style="flex: 1; min-inline-size: 40px"></ui-skeleton></div>',
            tuned,
        );
        const circle = skeleton(container);

        expect([box(circle).width, box(circle).height]).toEqual([50, 50]);
        expect([box(shape(circle)).width, box(shape(circle)).height], 'filled').toEqual([50, 50]);
        expect(getComputedStyle(shape(circle)).borderTopLeftRadius).toBe('50%');
    });

    it('edges every shape in the text under forced colours, inside its box, and none otherwise', async () => {
        const plain = await mount('<ui-skeleton></ui-skeleton>');

        expect(getComputedStyle(shape(skeleton(plain))).outlineStyle).toBe('none');

        document.body.replaceChildren();
        await emulate('forced-colors', 'active');
        const forced = await mount(
            '<ui-skeleton></ui-skeleton><ui-skeleton shape="circle"></ui-skeleton>',
        );
        const probe = document.createElement('i');
        probe.style.cssText = 'outline: 1px solid CanvasText';
        document.body.append(probe);
        const text = getComputedStyle(probe).outlineColor;

        for (const element of skeletons(forced)) {
            const style = getComputedStyle(shape(element));

            expect([style.outlineStyle, style.outlineWidth, style.outlineOffset]).toEqual([
                'solid',
                '1px',
                '-1px',
            ]);
            expect(style.outlineColor).toBe(text);
        }
    });

    it.each([
        ['as lines in a busy region', Skeleton, 'Skeleton'],
        ['as a card loading', Card, 'Card'],
        ['as a list loading', List, 'List'],
        ['right to left', RightToLeft, 'RightToLeft'],
    ] as const)('meets the bar %s', async (_, story, name) => {
        await expectAccessible(await mountStory(story, meta, name));
    });
});
