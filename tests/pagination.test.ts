import { afterEach, describe, expect, it } from 'vitest';
import { cdp, userEvent } from 'vitest/browser';
// The playwright provider is what puts `send` on `CDPSession` — see `button.test.ts`, which needs
// the same line for the same reason.
import type {} from '@vitest/browser-playwright';
import { expectAccessible } from './a11y.js';
import { mountStory } from './stories.js';
import meta, {
    Buttons,
    FewPages,
    InThePagesLanguage,
    Links,
    RightToLeft,
} from '../stories/pagination.stories.js';
import '../src/pagination.js';
import type { UiButton } from '../src/button.js';
import type { UiPagination } from '../src/pagination.js';

/** Where the page was before a test followed a link, which every test starts from. */
const address = location.href;

/** A value of its own for every token the sheet reads, each told apart from the rest. */
const tuned = [
    '--ui-space: 10px',
    '--ui-font: Georgia',
    '--ui-color-text: rgb(1, 2, 3)',
    '--ui-color-text-muted: rgb(4, 5, 6)',
].join('; ');

afterEach(async () => {
    await cdp().send('Emulation.setEmulatedMedia', { features: [] });
    document.body.replaceChildren();
    history.replaceState(history.state, '', address);
});

/** Mounts `markup` in a container with `style`, and waits for its pagination and every page. */
async function mount(markup: string, style = ''): Promise<UiPagination> {
    const container = document.createElement('div');

    container.setAttribute('style', style);
    container.innerHTML = markup;
    document.body.append(container);

    return found(container);
}

/** The pagination in `container`, once it and every page in it have drawn. */
async function found(container: ParentNode): Promise<UiPagination> {
    const element = container.querySelector('ui-pagination');

    if (element === null) {
        throw new Error('no ui-pagination in the fixture');
    }

    await drawn(element);

    return element;
}

/**
 * A task, in which the pagination moves to a page asked for, and its update and every page's after
 * it.
 */
async function drawn(element: UiPagination): Promise<void> {
    await new Promise((resolve) => {
        setTimeout(resolve, 0);
    });
    await element.updateComplete;

    for (const each of pages(element)) {
        await each.updateComplete;
    }
}

/** Every page the pagination renders, the page back first and the page on last. */
function pages(element: UiPagination): UiButton[] {
    return Array.from(element.shadowRoot?.querySelectorAll('ui-button') ?? []);
}

/** What a page draws: its number, or the page back's or on's label. */
function drawing(each: UiButton): string {
    return (each.querySelector('.number') ?? each).textContent.trim();
}

/** The page drawn as `text`. */
function page(element: UiPagination, text: string): UiButton {
    const each = pages(element).find((candidate) => drawing(candidate) === text);

    if (each === undefined) {
        throw new Error(`no page drawn as ${text}`);
    }

    return each;
}

/** What the list draws, item by item: a page's number or label, and … for a gap. */
function list(element: UiPagination): string[] {
    return Array.from(element.shadowRoot?.querySelectorAll('li') ?? [], (item) => {
        const each = item.querySelector('ui-button');

        return each === null ? (item.querySelector('.number')?.textContent ?? '') : drawing(each);
    });
}

/** The control a page renders: its link, or its button. */
function control(each: UiButton): HTMLElement {
    const rendered = each.shadowRoot?.querySelector<HTMLElement>('a, button');

    if (rendered === null || rendered === undefined) {
        throw new Error('the page rendered no control');
    }

    return rendered;
}

/** The page marked as the current one. */
function here(element: UiPagination): UiButton {
    const each = element.shadowRoot?.querySelector<UiButton>('ui-button[current]');

    if (each === null || each === undefined) {
        throw new Error('no page is the current one');
    }

    return each;
}

/** One element the pagination's shadow root holds. */
function one(element: UiPagination, selector: string): HTMLElement {
    const held = element.shadowRoot?.querySelector<HTMLElement>(selector);

    if (held === null || held === undefined) {
        throw new Error(`no ${selector} in the pagination`);
    }

    return held;
}

/** Every page announced on `target` as the reader asks for it, from now on. */
function asked(target: EventTarget): number[] {
    const heard: number[] = [];

    target.addEventListener('ui-page', (event) => {
        heard.push((event as CustomEvent<{ page: number }>).detail.page);
    });

    return heard;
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

describe('<ui-pagination>', () => {
    it('registers the element', () => {
        expect(customElements.get('ui-pagination')).toBeDefined();
    });

    it('names a navigation round a list of the pages, the current one a primary marked as the current page', async () => {
        const element = await mount('<ui-pagination pages="20" current="7"></ui-pagination>');

        expect(one(element, 'nav').getAttribute('aria-label')).toBe('Pagination');
        expect(list(element)).toEqual(['Previous', '1', '…', '6', '7', '8', '…', '20', 'Next']);
        expect(pages(element).map((each) => each.variant)).toEqual([
            'secondary',
            'secondary',
            'secondary',
            'primary',
            'secondary',
            'secondary',
            'secondary',
        ]);
        expect(pages(element).map((each) => each.current)).toEqual([
            null,
            null,
            null,
            'page',
            null,
            null,
            null,
        ]);
        expect(control(page(element, '7')).getAttribute('aria-current')).toBe('page');
        expect(
            Array.from(
                element.shadowRoot?.querySelectorAll('li:not(:has(ui-button))') ?? [],
                (gap) => `${gap.className} ${String(gap.getAttribute('aria-hidden'))}`,
            ),
            'the gaps, hidden from the tree',
        ).toEqual(['gap true', 'gap true']);
    });

    it.each([
        [1, 1, ['1']],
        [5, 3, ['1', '2', '3', '4', '5']],
        [6, 1, ['1', '2', '3', '4', '5', '6']],
        [7, 4, ['1', '2', '3', '4', '5', '6', '7']],
        [8, 1, ['1', '2', '3', '4', '5', '…', '8']],
        [8, 5, ['1', '…', '4', '5', '6', '7', '8']],
        [20, 1, ['1', '2', '3', '4', '5', '…', '20']],
        [20, 4, ['1', '2', '3', '4', '5', '…', '20']],
        [20, 5, ['1', '…', '4', '5', '6', '…', '20']],
        [20, 16, ['1', '…', '15', '16', '17', '…', '20']],
        [20, 17, ['1', '…', '16', '17', '18', '19', '20']],
        [20, 20, ['1', '…', '16', '17', '18', '19', '20']],
    ])('shows, of %i pages round the page %i, %j', async (count, current, expected) => {
        const element = await mount(
            `<ui-pagination pages="${String(count)}" current="${String(current)}"></ui-pagination>`,
        );

        expect(list(element)).toEqual(['Previous', ...expected, 'Next']);
    });

    it.each([
        ['pages="12.7" current="3.9"', '12', '3'],
        ['pages="12" current="99"', '12', '12'],
        ['pages="12" current="0"', '12', '1'],
        ['pages="12" current="many"', '12', '1'],
        ['pages="0"', '1', '1'],
        ['pages="many"', '1', '1'],
    ])(
        'reads %s as whole pages, the current one within them',
        async (attributes, last, current) => {
            const element = await mount(`<ui-pagination ${attributes}></ui-pagination>`);

            expect(list(element).at(-2), 'the last page').toBe(last);
            expect(drawing(here(element)), 'the current one').toBe(current);
        },
    );

    it('draws the current page within the pages, and leaves what was written as it was', async () => {
        const element = await mount('<ui-pagination pages="12" current="99"></ui-pagination>');

        expect(element.current).toBe(99);

        element.removeAttribute('current');
        await drawn(element);

        expect(drawing(here(element)), 'none written').toBe('1');
    });

    it('makes every page within reach a link to its address, {page} written wherever it stands', async () => {
        const element = await mount(
            '<ui-pagination pages="20" current="1" href="/invoices/{page}?page={page}"></ui-pagination>',
        );

        expect(pages(element).map((each) => control(each).localName)).toEqual([
            'button',
            'a',
            'a',
            'a',
            'a',
            'a',
            'a',
            'a',
        ]);
        expect(pages(element).map((each) => each.href)).toEqual([
            null,
            '/invoices/1?page=1',
            '/invoices/2?page=2',
            '/invoices/3?page=3',
            '/invoices/4?page=4',
            '/invoices/5?page=5',
            '/invoices/20?page=20',
            '/invoices/2?page=2',
        ]);
        expect(control(page(element, 'Previous')).matches(':disabled'), 'out of reach').toBe(true);
    });

    it('makes every page a button where the address is none or empty, and the one out of reach disabled', async () => {
        for (const markup of [
            '<ui-pagination pages="20" current="20"></ui-pagination>',
            '<ui-pagination pages="20" current="20" href=""></ui-pagination>',
        ]) {
            const element = await mount(markup);

            expect(
                pages(element).map((each) => control(each).localName),
                markup,
            ).toEqual(Array.from({ length: 8 }, () => 'button'));
            expect(
                pages(element).map((each) => each.type),
                'buttons that send no form',
            ).toEqual(Array.from({ length: 8 }, () => 'button'));
            expect(control(page(element, 'Next')).matches(':disabled'), markup).toBe(true);
            expect(control(page(element, 'Previous')).matches(':disabled'), markup).toBe(false);
        }
    });

    it('announces the page asked for and moves to it, the page back, the page on and the current one among them', async () => {
        const element = await mount('<ui-pagination pages="20" current="7"></ui-pagination>');
        const heard = asked(element);

        await userEvent.click(control(page(element, '8')));
        await drawn(element);

        expect(element.current).toBe(8);
        expect(list(element)).toEqual(['Previous', '1', '…', '7', '8', '9', '…', '20', 'Next']);

        await userEvent.click(control(page(element, 'Previous')));
        await drawn(element);

        expect(element.current).toBe(7);

        await userEvent.click(control(page(element, 'Next')));
        await drawn(element);

        expect(element.current).toBe(8);

        await userEvent.click(control(page(element, '8')));
        await drawn(element);

        expect(element.current, 'the current one, asked for again').toBe(8);
        expect(heard).toEqual([8, 7, 8, 8]);
        expect(element.getAttribute('current'), 'reflected').toBe('8');
    });

    it('announces the page asked for to the document, from inside another root', async () => {
        const host = document.createElement('div');
        const root = host.attachShadow({ mode: 'open' });

        root.innerHTML = '<ui-pagination pages="12" current="1"></ui-pagination>';
        document.body.append(host);

        const element = await found(root);
        const heard = asked(document);

        await userEvent.click(control(page(element, 'Next')));

        expect(heard).toEqual([2]);
    });

    it.each([
        ['buttons', ''],
        ['links', ' href="#page-{page}"'],
    ])(
        'stays where it is, and follows no link, where a listener cancels the page asked for, among %s',
        async (_kind, written) => {
            const element = await mount(
                `<ui-pagination pages="20" current="7"${written}></ui-pagination>`,
            );
            const before = location.hash;

            element.addEventListener('ui-page', (event) => {
                event.preventDefault();
            });
            await userEvent.click(control(page(element, '8')));
            await drawn(element);

            expect(element.current).toBe(7);
            expect(location.hash, 'followed nowhere').toBe(before);
        },
    );

    it('moves nowhere where a listener cancels the click itself, wherever it sits, having asked', async () => {
        const element = await mount('<ui-pagination pages="20" current="7"></ui-pagination>');
        const heard = asked(element);
        const cancel = (event: Event): void => {
            event.preventDefault();
        };

        document.addEventListener('click', cancel);

        try {
            await userEvent.click(control(page(element, '8')));
            await drawn(element);
        } finally {
            document.removeEventListener('click', cancel);
        }

        expect(heard, 'asked').toEqual([8]);
        expect(element.current, 'and stayed').toBe(7);
    });

    it('follows a link and moves to its page, and asks for nothing by a click that opens it elsewhere', async () => {
        const element = await mount(
            '<ui-pagination pages="20" current="7" href="#page-{page}"></ui-pagination>',
        );
        const heard = asked(element);

        await userEvent.click(control(page(element, '8')));
        await drawn(element);

        expect(location.hash).toBe('#page-8');
        expect(element.current).toBe(8);

        // Each held off where the page round it would have opened a tab or a window.
        const held = (event: Event): void => {
            event.preventDefault();
        };

        element.addEventListener('click', held);

        try {
            for (const modifier of ['ctrlKey', 'metaKey', 'shiftKey', 'altKey']) {
                control(page(element, '9')).dispatchEvent(
                    new MouseEvent('click', {
                        bubbles: true,
                        cancelable: true,
                        composed: true,
                        [modifier]: true,
                    }),
                );
            }
        } finally {
            element.removeEventListener('click', held);
        }

        await drawn(element);

        expect(heard, 'nothing asked by the four').toEqual([8]);
        expect(element.current).toBe(8);
    });

    it('asks for a page by a button with a modifier held, which opens nothing elsewhere', async () => {
        const element = await mount('<ui-pagination pages="20" current="7"></ui-pagination>');
        const heard = asked(element);

        control(page(element, '8')).dispatchEvent(
            new MouseEvent('click', {
                bubbles: true,
                cancelable: true,
                composed: true,
                ctrlKey: true,
            }),
        );
        await drawn(element);

        expect(heard).toEqual([8]);
        expect(element.current).toBe(8);
    });

    it('takes the focus to the page asked for, where the number pressed shows another once the list moves', async () => {
        const element = await mount('<ui-pagination pages="20" current="7"></ui-pagination>');

        control(page(element, '8')).focus();
        await userEvent.keyboard('{Enter}');
        await drawn(element);

        expect(element.current).toBe(8);
        expect(element.shadowRoot?.activeElement, 'on the page asked for').toBe(here(element));
        expect(drawing(here(element))).toBe('8');
    });

    it.each([
        ['buttons', ''],
        ['links', ' href="#page-{page}"'],
    ])(
        'keeps the focus on the page on as it moves, and takes it to the current page once the page on is the last, among %s',
        async (_kind, written) => {
            const element = await mount(
                `<ui-pagination pages="3" current="1"${written}></ui-pagination>`,
            );
            const next = page(element, 'Next');

            control(next).focus();
            await userEvent.keyboard('{Enter}');
            await drawn(element);

            expect(element.current).toBe(2);
            expect(element.shadowRoot?.activeElement, 'still on the page on').toBe(next);

            await userEvent.keyboard('{Enter}');
            await drawn(element);

            expect(element.current).toBe(3);
            expect(next.matches(':disabled'), 'the last page reached').toBe(true);
            expect(element.shadowRoot?.activeElement, 'on the current page').toBe(here(element));
        },
    );

    it('keeps the focus on the page back as it moves, and takes it to the current page once the page back is the first', async () => {
        const element = await mount('<ui-pagination pages="3" current="3"></ui-pagination>');
        const back = page(element, 'Previous');

        control(back).focus();
        await userEvent.keyboard('{Enter}');
        await drawn(element);

        expect(element.current).toBe(2);
        expect(element.shadowRoot?.activeElement, 'still on the page back').toBe(back);

        await userEvent.keyboard('{Enter}');
        await drawn(element);

        expect(element.current).toBe(1);
        expect(back.matches(':disabled'), 'the first page reached').toBe(true);
        expect(element.shadowRoot?.activeElement, 'on the current page').toBe(here(element));
    });

    it('leaves the focus where it is where the page asked for was not where it was', async () => {
        const element = await mount('<ui-pagination pages="20" current="7"></ui-pagination>');
        const outside = document.createElement('input');

        document.body.append(outside);
        outside.focus();
        control(page(element, '8')).click();
        await drawn(element);

        expect(element.current).toBe(8);
        expect(document.activeElement, 'still outside').toBe(outside);
    });

    it('is heard as a navigation named by its label, each page by its word and its number, and no gap', async () => {
        await mount(
            '<ui-pagination pages="20" current="7" href="#page-{page}" label="Invoices"></ui-pagination>',
        );

        const tree = await heard();

        expect(tree).toContain('navigation: Invoices');
        expect(tree).toContain('link: Previous');
        expect(tree).toContain('link: Page 1');
        expect(tree).toContain('link: Page 7');
        expect(tree).toContain('link: Page 20');
        expect(tree).toContain('link: Next');
        expect(
            tree.filter((line) => line.endsWith(': 7') || line.includes('…')),
            'no number heard bare, and no gap',
        ).toEqual([]);
    });

    it('names each page by page-label, {page} where the page language puts it, its number drawn and hidden', async () => {
        const element = await mount(
            '<ui-pagination pages="20" current="7" page-label="{page}ページ"></ui-pagination>',
        );
        const seventh = page(element, '7');

        expect(seventh.querySelector('.said')?.textContent).toBe('7ページ');
        expect(seventh.querySelector('.digits')?.getAttribute('aria-hidden')).toBe('true');
        expect(seventh.querySelector('.digits .number')?.textContent).toBe('7');
    });

    it('takes the words a reader hears from its attributes, and reflects every one', async () => {
        const element = await mount(`<ui-pagination
            pages="3"
            current="2"
            label="Faturas"
            page-label="Página {page}"
            previous-label="Anterior"
            next-label="Próxima"
        ></ui-pagination>`);

        expect(one(element, 'nav').getAttribute('aria-label')).toBe('Faturas');
        expect(list(element)).toEqual(['Anterior', '1', '2', '3', 'Próxima']);
        expect(page(element, '2').querySelector('.said')?.textContent).toBe('Página 2');

        const plain = await mount('<ui-pagination></ui-pagination>');

        expect([
            plain.pages,
            plain.current,
            plain.href,
            plain.label,
            plain.pageLabel,
            plain.previousLabel,
            plain.nextLabel,
        ]).toEqual([1, 1, null, 'Pagination', 'Page {page}', 'Previous', 'Next']);
        expect(plain.hasAttribute('href'), 'no address written').toBe(false);
        expect(page(plain, '1').querySelector('.said')?.textContent).toBe('Page 1');

        plain.pages = 12;
        plain.current = 3;
        plain.href = '#p{page}';
        plain.label = 'Results';
        plain.pageLabel = 'Página {page}';
        plain.previousLabel = 'Anterior';
        plain.nextLabel = 'Próxima';
        await drawn(plain);

        expect(
            ['pages', 'current', 'href', 'label', 'page-label', 'previous-label', 'next-label'].map(
                (name) => plain.getAttribute(name),
            ),
        ).toEqual(['12', '3', '#p{page}', 'Results', 'Página {page}', 'Anterior', 'Próxima']);
    });

    it('keeps every number and every gap as wide as the widest, and the page on where it was, as the current page moves', async () => {
        // Wide enough for one line, where a list that wraps would set the page on at the start of
        // the next in every state.
        const element = await mount(
            '<ui-pagination pages="20" current="1"></ui-pagination>',
            'inline-size: 60rem',
        );
        const next = page(element, 'Next');
        const at = next.getBoundingClientRect().left;
        const widths = new Set<number>();

        for (const current of Array.from({ length: 20 }, (_, index) => index + 1)) {
            element.current = current;
            await drawn(element);

            expect(list(element), `round the page ${String(current)}`).toHaveLength(9);
            expect(
                new Set(pages(element).map((each) => each.getBoundingClientRect().top)).size,
                'on one line',
            ).toBe(1);
            expect(next.getBoundingClientRect().left, `round the page ${String(current)}`).toBe(at);

            for (const each of [
                ...pages(element).slice(1, -1),
                ...(element.shadowRoot?.querySelectorAll('.gap') ?? []),
            ]) {
                widths.add(Math.round(each.getBoundingClientRect().width * 100));
            }
        }

        expect(widths.size, 'one width for every number and every gap').toBe(1);
    });

    it('counts the figures of the widest number, and draws the first page as wide as it', async () => {
        const few = await mount('<ui-pagination pages="5"></ui-pagination>');
        const many = await mount('<ui-pagination pages="120"></ui-pagination>');
        const first = (element: UiPagination): number =>
            page(element, '1').getBoundingClientRect().width;

        expect(one(few, '.widest').textContent, 'laid under each').toBe('5');
        expect(one(many, '.widest').textContent).toBe('120');
        expect(first(many), 'as wide as 120').toBeCloseTo(
            page(many, '120').getBoundingClientRect().width,
            1,
        );
        expect(first(many), 'wider than one figure needs').toBeGreaterThan(first(few));
    });

    it('wraps its pages onto another line where the line is narrow', async () => {
        const element = await mount(
            '<ui-pagination pages="20" current="7"></ui-pagination>',
            'inline-size: 12rem',
        );
        const tops = new Set(
            pages(element).map((each) => Math.round(each.getBoundingClientRect().top)),
        );

        expect(tops.size).toBeGreaterThan(1);
    });

    it('reads every token its sheet names', async () => {
        const element = await mount(
            '<ui-pagination pages="20" current="7"></ui-pagination>',
            tuned,
        );
        const gap = one(element, '.gap');
        const said = getComputedStyle(one(element, '.said'));

        expect(getComputedStyle(element).display).toBe('block');
        expect(getComputedStyle(element).color).toBe('rgb(1, 2, 3)');
        expect(getComputedStyle(element).fontFamily).toBe('Georgia');
        expect(getComputedStyle(one(element, 'ul')).columnGap).toBe('5px');
        expect(getComputedStyle(one(element, 'ul')).flexWrap).toBe('wrap');
        expect(getComputedStyle(gap).color).toBe('rgb(4, 5, 6)');
        expect(getComputedStyle(gap).paddingInlineStart, "the button's room").toBe('20px');
        expect(getComputedStyle(page(element, '7')).fontVariantNumeric).toBe('tabular-nums');
        expect(getComputedStyle(one(element, '.digits')).display).toBe('inline-grid');
        expect(getComputedStyle(one(element, '.widest')).visibility).toBe('hidden');
        expect([said.position, said.inlineSize, said.blockSize, said.overflow]).toEqual([
            'absolute',
            '1px',
            '1px',
            'hidden',
        ]);
    });

    it("draws the current page in the system's highlight in forced colours", async () => {
        await cdp().send('Emulation.setEmulatedMedia', {
            features: [{ name: 'forced-colors', value: 'active' }],
        });

        const element = await mount(
            '<ui-pagination pages="20" current="7" href="#page-{page}"></ui-pagination>',
        );
        const reference = document.createElement('div');

        reference.style.background = 'Highlight';
        document.body.append(reference);

        expect(getComputedStyle(control(page(element, '7'))).backgroundColor).toBe(
            getComputedStyle(reference).backgroundColor,
        );
    });

    it.each([
        [
            'links round the seventh of twenty',
            '<ui-pagination pages="20" current="7" href="#page-{page}"></ui-pagination>',
        ],
        [
            'the first page, the page back out of reach',
            '<ui-pagination pages="20" current="1" href="#page-{page}"></ui-pagination>',
        ],
        [
            'the last page, the page on out of reach',
            '<ui-pagination pages="20" current="20"></ui-pagination>',
        ],
        ['buttons', '<ui-pagination pages="12" current="5"></ui-pagination>'],
        ['one page', '<ui-pagination></ui-pagination>'],
    ])('has no accessibility violations: %s', async (_case, markup) => {
        await expectAccessible(markup);
    });
});

describe('ui-pagination stories', () => {
    it.each([
        ['Links', Links],
        ['Buttons', Buttons],
        ['FewPages', FewPages],
        ['InThePagesLanguage', InThePagesLanguage],
        ['RightToLeft', RightToLeft],
    ] as const)('%s renders its pages and meets the bar', async (name, story) => {
        const container = await mountStory(story, meta, name);
        const element = await found(container);

        expect(pages(element).length).toBeGreaterThan(2);
        await expectAccessible(container);
    });

    it('runs right to left where the story says so: the page back on the right', async () => {
        const container = await mountStory(RightToLeft, meta, 'RightToLeft');
        const element = await found(container);
        const back = page(element, 'السابق').getBoundingClientRect();
        const first = page(element, '1').getBoundingClientRect();

        expect(back.top, 'on one line').toBe(first.top);
        expect(back.left).toBeGreaterThan(first.left);
    });
});
