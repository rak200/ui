import { afterEach, describe, expect, it } from 'vitest';
import { cdp } from 'vitest/browser';
// The playwright provider is what puts `send` on `CDPSession` — see `button.test.ts`, which needs
// the same line for the same reason.
import type {} from '@vitest/browser-playwright';
import { expectAccessible } from './a11y.js';
import { mountStory } from './stories.js';
import meta, { Breadcrumb, RightToLeft, Wrapped } from '../stories/breadcrumb.stories.js';
import { UiBreadcrumb } from '../src/breadcrumb.js';
import { reference } from '../src/reference.js';
import type { DerivedToken, Token } from '../src/tokens.js';

afterEach(() => {
    document.body.replaceChildren();
});

/** Four levels, the last the page the reader is on. */
const four = `
    <ui-breadcrumb>
        <a href="#home">Home</a>
        <a href="#clients">Clients</a>
        <a href="#acme">Acme</a>
        <a href="#invoice">Invoice 4207</a>
    </ui-breadcrumb>
`;

/** Mounts `markup` and waits for every breadcrumb in it to render. */
async function mount(markup: string): Promise<HTMLElement> {
    const container = document.createElement('div');
    container.innerHTML = markup;
    document.body.append(container);

    for (const element of container.querySelectorAll('ui-breadcrumb')) {
        await element.updateComplete;
    }

    return container;
}

/** The first breadcrumb `container` holds. */
function trail(container: ParentNode): UiBreadcrumb {
    const found = container.querySelector('ui-breadcrumb');

    if (!(found instanceof UiBreadcrumb)) {
        throw new Error('no breadcrumb in the fixture');
    }

    return found;
}

/** The host's links, in order. */
function links(container: ParentNode): HTMLAnchorElement[] {
    return [...container.querySelectorAll('a')];
}

/** The items the breadcrumb draws. */
function items(element: Element): HTMLLIElement[] {
    return [...(element.shadowRoot?.querySelectorAll('li') ?? [])];
}

/** What the item at `at` holds, as its slot was handed it. */
function held(element: Element, at: number): Element[] {
    return [...(items(element)[at]?.querySelector('slot')?.assignedElements() ?? [])];
}

/** What `selector` finds in the shadow root of `element`. */
function within(element: Element, selector: string): HTMLElement {
    const found = element.shadowRoot?.querySelector<HTMLElement>(selector);

    if (found === null || found === undefined) {
        throw new Error(`no ${selector} in the shadow root`);
    }

    return found;
}

/** The item at `at`, which the separator before its link is drawn in. */
function item(element: Element, at: number): HTMLLIElement {
    const found = items(element)[at];

    if (found === undefined) {
        throw new Error(`no item ${String(at)} in the shadow root`);
    }

    return found;
}

/** The link at `at`. */
function link(container: ParentNode, at: number): HTMLAnchorElement {
    const found = links(container)[at];

    if (found === undefined) {
        throw new Error(`no link ${String(at)} in the fixture`);
    }

    return found;
}

/**
 * What `property` computes to with `value` written on a probe in the page, so a token's value is
 * compared as the page draws it rather than as a string.
 */
function computed(property: string, value: string): string {
    const probe = document.createElement('i');
    probe.setAttribute('style', `display: block; ${property}: ${value}`);
    document.body.append(probe);
    const result = getComputedStyle(probe).getPropertyValue(property);
    probe.remove();

    return result;
}

/** A token as a colour, the way a component's `reference()` writes it. */
function colour(token: Token | DerivedToken): string {
    return computed('background-color', String(reference(token)));
}

/**
 * What Chromium's accessibility tree exposes in the test's own frame, as each node's role and
 * name, in the tree's order: what a screen reader is handed, short of the reader itself.
 */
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

describe('<ui-breadcrumb>', () => {
    it('draws a navigation named Breadcrumb, round a list with an item for each link, in order', async () => {
        const container = await mount(four);
        const element = trail(container);

        expect(within(element, 'nav').getAttribute('aria-label')).toBe('Breadcrumb');
        expect(items(element)).toHaveLength(4);

        for (const at of [0, 1, 2, 3]) {
            expect(held(element, at), `item ${String(at)}`).toEqual([link(container, at)]);
        }
    });

    it('hands a reader the navigation, the list and each link, and no separator', async () => {
        await mount(four);

        const tree = await heard();

        expect(tree).toEqual(
            expect.arrayContaining([
                'navigation: Breadcrumb',
                'link: Home',
                'link: Clients',
                'link: Acme',
                'link: Invoice 4207',
            ]),
        );
        expect(tree.filter((node) => node.startsWith('listitem'))).toHaveLength(4);
        expect(tree.filter((node) => node.startsWith('list:'))).toHaveLength(1);
        expect(
            tree.filter((node) => node.startsWith('StaticText')),
            'the text read is the links, and nothing between them',
        ).toEqual([
            'StaticText: Home',
            'StaticText: Clients',
            'StaticText: Acme',
            'StaticText: Invoice 4207',
        ]);
    });

    it('marks the last link as the page the reader is on, and no other, whatever the host wrote', async () => {
        const container = await mount(
            four.replace('href="#home"', 'href="#home" aria-current="page"'),
        );

        expect(links(container).map((each) => each.getAttribute('aria-current'))).toEqual([
            null,
            null,
            null,
            'page',
        ]);
    });

    it('names the navigation with label, and reflects it', async () => {
        const container = await mount(
            four.replace('<ui-breadcrumb>', '<ui-breadcrumb label="Caminho">'),
        );
        const element = trail(container);

        expect(within(element, 'nav').getAttribute('aria-label')).toBe('Caminho');

        element.label = 'Trail';
        await element.updateComplete;

        expect(within(element, 'nav').getAttribute('aria-label')).toBe('Trail');
        expect(element.getAttribute('label')).toBe('Trail');
    });

    it("draws only the links among the host's children", async () => {
        const container = await mount(
            four.replace('<a href="#acme">Acme</a>', '<span id="stray">Acme</span>'),
        );
        const element = trail(container);

        expect(items(element)).toHaveLength(3);
        expect(held(element, 2)).toEqual([link(container, 2)]);
        expect(container.querySelector('#stray')?.getBoundingClientRect().width, 'not drawn').toBe(
            0,
        );
    });

    it('draws the trail again as the host adds a link or takes one away', async () => {
        const container = await mount(four);
        const element = trail(container);
        const added = Object.assign(document.createElement('a'), {
            href: '#lines',
            textContent: 'Lines',
        });
        const settle = async (): Promise<void> => {
            await new Promise((resolve) => {
                requestAnimationFrame(resolve);
            });
            await element.updateComplete;
        };

        element.append(added);
        await settle();

        expect(items(element)).toHaveLength(5);
        expect(held(element, 4)).toEqual([added]);
        expect([
            link(container, 3).hasAttribute('aria-current'),
            added.getAttribute('aria-current'),
        ]).toEqual([false, 'page']);

        added.remove();
        await settle();

        expect(items(element)).toHaveLength(4);
        expect(link(container, 3).getAttribute('aria-current'), 'the last again').toBe('page');
    });

    it('separates each link from the one before by a slash no reader hears, in the muted text', async () => {
        const container = await mount(four);
        const element = trail(container);
        const space = computed('margin-left', `calc(${String(reference('--ui-space'))} * 0.75)`);

        expect(
            getComputedStyle(item(element, 0), '::before').content,
            'none before the first',
        ).toBe('none');

        for (const at of [1, 2, 3]) {
            const separator = getComputedStyle(item(element, at), '::before');

            expect(separator.content, `item ${String(at)}`).toBe('"/" / ""');
            expect(separator.color).toBe(colour('--ui-color-text-muted'));
            expect([separator.marginLeft, separator.marginRight]).toEqual([space, space]);
        }
    });

    it('lays each separator beside its link, so a long trail wraps between links and never inside one pair', async () => {
        const container = await mount(`
            <div style="inline-size: 14rem">
                <ui-breadcrumb label="Caminho">
                    <a href="#inicio">Início</a>
                    <a href="#configuracoes">Configurações</a>
                    <a href="#espaco">Espaço de trabalho</a>
                    <a href="#integracoes">Integrações com outros sistemas</a>
                    <a href="#banco">Banco do Brasil</a>
                </ui-breadcrumb>
            </div>
        `);
        const element = trail(container);
        const first = item(element, 0).getBoundingClientRect();

        expect(item(element, 4).getBoundingClientRect().top, 'wrapped').toBeGreaterThan(
            first.bottom - 1,
        );

        for (const at of [1, 2, 3, 4]) {
            const pair = item(element, at).getBoundingClientRect();
            const drawn = link(container, at).getBoundingClientRect();

            expect(
                Math.abs(drawn.top - pair.top),
                `link ${String(at)} on its separator's line`,
            ).toBeLessThan(2);
            expect(
                drawn.left - pair.left,
                `link ${String(at)} after its separator`,
            ).toBeGreaterThan(4);
        }
    });

    it('runs right to left, each separator on the right of its link', async () => {
        const container = await mount(`<div dir="rtl">${four}</div>`);
        const element = trail(container);

        for (const at of [1, 2, 3]) {
            const pair = item(element, at).getBoundingClientRect();
            const drawn = link(container, at).getBoundingClientRect();
            const before = link(container, at - 1).getBoundingClientRect();

            expect(
                pair.right - drawn.right,
                `separator ${String(at)} on the right`,
            ).toBeGreaterThan(4);
            expect(before.left, `link ${String(at - 1)} to the right of the next`).toBeGreaterThan(
                drawn.right,
            );
        }
    });

    it('draws the links in the text, the page the reader is on muted and plain, and rings a link in focus', async () => {
        const container = await mount(four);
        const element = trail(container);
        const [onward, here] = [
            getComputedStyle(link(container, 0)),
            getComputedStyle(link(container, 3)),
        ];

        expect(getComputedStyle(element).color).toBe(colour('--ui-color-text'));
        expect(getComputedStyle(element).fontFamily).toBe(
            computed('font-family', String(reference('--ui-font'))),
        );
        expect([onward.color, onward.textDecorationLine]).toEqual([
            colour('--ui-color-text'),
            'underline',
        ]);
        expect([here.color, here.textDecorationLine]).toEqual([
            colour('--ui-color-text-muted'),
            'none',
        ]);

        link(container, 1).focus({ focusVisible: true });

        const ring = getComputedStyle(link(container, 1));

        expect([ring.outlineStyle, ring.outlineWidth, ring.outlineOffset]).toEqual([
            'solid',
            '2px',
            '2px',
        ]);
        expect(ring.outlineColor).toBe(colour('--ui-color-focus'));
    });

    it('keeps each link a target no shorter than 24px, its text centred, however small the text', async () => {
        const container = await mount(`<div style="font-size: 10px">${four}</div>`);

        for (const at of [0, 1, 2, 3]) {
            const box = link(container, at).getBoundingClientRect();
            const range = document.createRange();

            range.selectNodeContents(link(container, at));
            const text = range.getBoundingClientRect();

            expect(box.height, `link ${String(at)}`).toBeGreaterThanOrEqual(24);
            expect(
                Math.abs(text.top - box.top - (box.bottom - text.bottom)),
                `link ${String(at)}'s text centred`,
            ).toBeLessThan(1.5);
        }
    });

    it.each([
        ['as drawn', four],
        [
            "named in the page's language",
            four.replace('<ui-breadcrumb>', '<ui-breadcrumb label="Caminho">'),
        ],
        ['right to left', `<div dir="rtl">${four}</div>`],
    ])('meets the bar %s', async (_, markup) => {
        await expectAccessible(markup);
    });
});

describe('breadcrumb stories', () => {
    it.each([
        ['Breadcrumb', Breadcrumb],
        ['Wrapped', Wrapped],
        ['RightToLeft', RightToLeft],
    ] as const)('meets the bar in %s', async (name, story) => {
        await expectAccessible(await mountStory(story, meta, name));
    });
});
