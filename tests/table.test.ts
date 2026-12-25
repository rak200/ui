import { afterEach, describe, expect, it } from 'vitest';
import { cdp, userEvent } from 'vitest/browser';
// The provider's own types, which give `cdp()` its Chromium commands.
import type {} from '@vitest/browser-playwright';
import { expectAccessible } from './a11y.js';
import { mountStory } from './stories.js';
import meta, {
    NoCaption,
    NumericColumns,
    RowHeaders,
    Scrolling,
    StickyHeaderAndColumn,
    Table,
} from '../stories/table.stories.js';
import '../src/table.js';
import { reference } from '../src/reference.js';
import type { DerivedToken, Token } from '../src/tokens.js';
import { veils, type UiTable } from '../src/table.js';
import { glass, matrix, themeStyleSheet } from '../src/theme.js';
import { tokenStyleSheet } from '../src/tokens.js';

/** The markup the tests use, unless one needs a different shape. */
const fixture = `
    <ui-table>
        <table>
            <caption>Every invoice raised this quarter.</caption>
            <thead>
                <tr><th scope="col">Number</th><th scope="col">Total</th></tr>
            </thead>
            <tbody>
                <tr><td>0001</td><td>R$ 1.200,00</td></tr>
                <tr><td>0002</td><td>R$ 840,50</td></tr>
                <tr><td>0003</td><td>R$ 2.310,00</td></tr>
            </tbody>
        </table>
    </ui-table>
`;

/** A table wider than its box, which is the one that needs the stop. */
const wide = `
    <ui-table style="inline-size: 10rem">
        <table style="inline-size: 40rem">
            <tbody>
                <tr><td>0001</td><td>R$ 1.200,00</td></tr>
            </tbody>
        </table>
    </ui-table>
`;

async function mount(markup: string): Promise<HTMLElement> {
    const host = document.createElement('div');
    host.innerHTML = markup;
    document.body.append(host);

    for (const element of host.querySelectorAll('ui-table')) {
        await element.updateComplete;
    }

    return host;
}

/** The one element a selector has to match, so a fixture typo fails where it happened. */
function only(host: ParentNode, selector: string): HTMLElement {
    const found = host.querySelector<HTMLElement>(selector);

    if (found === null) {
        throw new Error(`no ${selector} in the fixture`);
    }

    return found;
}

const table = (host: ParentNode): UiTable => only(host, 'ui-table') as UiTable;

/** One animation frame. */
function frame(): Promise<void> {
    return new Promise((resolve) => {
        requestAnimationFrame(() => {
            resolve();
        });
    });
}

/** Lets a change of size reach the element, whose observer answers it in the next frame. */
async function laidOut(): Promise<void> {
    await frame();
    await frame();
}

/**
 * What a token computes to here, so an assertion names the token rather than its value.
 *
 * Comparing against the literal would compare the component's CSS with the constant that
 * produced it — a check no change of value can fail.
 */
function resolved(token: Token | DerivedToken, property = 'color'): string {
    const probe = document.createElement('div');
    probe.style.setProperty(property, String(reference(token)));
    document.body.append(probe);

    try {
        return getComputedStyle(probe).getPropertyValue(property);
    } finally {
        probe.remove();
    }
}

/** A colour the browser has resolved, as the `rgb()` a computed style reports. */
function painted(element: Element): string {
    return getComputedStyle(element).backgroundColor;
}

afterEach(() => {
    document.body.replaceChildren();
});

describe('ui-table', () => {
    it('registers itself as a custom element', () => {
        expect(customElements.get('ui-table')).toBeDefined();
    });

    it('leaves the whole table in the light DOM, where it stays yours', async () => {
        const host = await mount(fixture);

        expect(only(host, 'table').parentElement).toBe(table(host));
        expect(table(host).shadowRoot?.querySelector('table')).toBeNull();
    });

    it('renders nothing but a slot, and claims no role', async () => {
        const host = await mount(fixture);
        const root = table(host).shadowRoot;

        expect(root?.querySelector('slot')).not.toBeNull();
        expect(table(host).hasAttribute('role'), 'the platform already has the element').toBe(
            false,
        );
    });

    it('is accessible', async () => {
        await expectAccessible(await mount(fixture));
    });
});

/**
 * The half that cannot live in the shadow root at all.
 *
 * `::slotted()` matches the top level of what a slot was given and nothing below it, so a
 * cell — a descendant of the slotted `<table>` — is unreachable from inside. These assert
 * that the rules arrive in the tree the table is actually in.
 */
describe('the rules that have to live in the host tree', () => {
    it('styles a cell, which no ::slotted() selector could have reached', async () => {
        const host = await mount(fixture);
        const cell = only(host, 'tbody td');

        expect(getComputedStyle(cell).paddingTop).toBe(resolved('--ui-space', 'padding-top'));
    });

    it('adopts into the document when the table is in it', async () => {
        await mount(fixture);

        expect(document.adoptedStyleSheets.length).toBeGreaterThan(0);
    });

    it('adopts once however many tables a tree holds', async () => {
        await mount(fixture);

        const before = document.adoptedStyleSheets.length;
        await mount(fixture);

        expect(document.adoptedStyleSheets.length).toBe(before);
    });

    it('adopts into a shadow root instead, when that is the tree it is in', async () => {
        // The case `document` would have missed: a table inside another component's shadow
        // root is styled in THAT root or it is bare, because a stylesheet does not reach
        // down through a boundary any more than a selector does.
        const outer = document.createElement('div');
        const root = outer.attachShadow({ mode: 'open' });
        document.body.append(outer);
        root.innerHTML = fixture;

        await table(root).updateComplete;

        expect(root.adoptedStyleSheets.length).toBe(1);
        expect(getComputedStyle(only(root, 'tbody td')).paddingTop).toBe(
            resolved('--ui-space', 'padding-top'),
        );
    });

    it('reaches no table the host wrote outside it', async () => {
        const host = await mount(`${fixture}<table><tbody><tr><td>loose</td></tr></tbody></table>`);
        host.style.setProperty('--ui-space', '17px');

        const inside = getComputedStyle(only(host, 'ui-table tbody td')).paddingTop;
        const loose = getComputedStyle(only(host, ':scope > table td')).paddingTop;

        // The token is in force on both — it inherits down the whole fixture — so what
        // separates them is only whether a rule reads it. Compared against each other
        // rather than against the platform's own `1px`, which is a default this assertion
        // has no business pinning.
        expect(inside).toBe('17px');
        expect(loose, 'every selector names the element').not.toBe(inside);
    });
});

describe('the scroll, and the tab stop it takes while it overflows', () => {
    it('scrolls on the element itself, which is what takes the stop', async () => {
        const host = await mount(fixture);

        expect(getComputedStyle(table(host)).overflowX).toBe('auto');
    });

    it('takes no stop while its table fits, and a click in a cell leaves the focus alone', async () => {
        const host = await mount(fixture);
        await laidOut();

        expect(table(host).hasAttribute('tabindex')).toBe(false);

        await userEvent.click(only(host, 'td'));

        expect(document.activeElement, 'nothing took the focus').toBe(document.body);
    });

    it('takes a stop while its table overflows, because a region nobody can reach is a region nobody can read', async () => {
        const host = await mount(wide);
        await laidOut();

        expect(table(host).getAttribute('tabindex')).toBe('0');
    });

    it('takes the stop as it renders, so a script that waits for it finds it there', async () => {
        // Twice, because the second render is the one a pass that never ended would miss.
        const first = await mount(wide);

        expect(table(first).getAttribute('tabindex'), 'before any frame has passed').toBe('0');

        const second = await mount(wide);

        expect(table(second).getAttribute('tabindex'), 'and again for the next').toBe('0');
    });

    it('takes no stop as it renders while its table fits', async () => {
        // Before any frame, where the observer has not answered yet and could not correct a
        // stop the first pass wrote by mistake.
        const host = await mount(fixture);

        expect(table(host).hasAttribute('tabindex'), 'before any frame has passed').toBe(false);
    });

    it('makes updateComplete itself wait for the stop, with nothing else awaited', async () => {
        const host = document.createElement('div');
        host.innerHTML = wide;
        document.body.append(host);

        await table(host).updateComplete;

        expect(table(host).getAttribute('tabindex')).toBe('0');
    });

    it('is accessible while it overflows', async () => {
        await expectAccessible(await mount(wide));
    });

    it('counts a box that overflows downwards as well', async () => {
        const host = await mount(`
            <ui-table style="block-size: 3rem">
                <table><tbody><tr><td>0001</td></tr><tr><td>0002</td></tr></tbody></table>
            </ui-table>
        `);
        await laidOut();

        expect(table(host).getAttribute('tabindex')).toBe('0');
    });

    it('takes the stop when its table grows past it, and gives it back when the table fits again', async () => {
        const host = await mount(fixture);
        const inner = only(host, 'table');
        await laidOut();

        inner.style.inlineSize = '60rem';
        await laidOut();

        expect(table(host).getAttribute('tabindex'), 'grown past the box').toBe('0');

        inner.style.inlineSize = '';
        await laidOut();

        expect(table(host).hasAttribute('tabindex'), 'back inside it').toBe(false);
    });

    it('follows the box as well, which can narrow under a table that stays put', async () => {
        const host = await mount(`
            <ui-table style="inline-size: 30rem">
                <table style="inline-size: 20rem"><tbody><tr><td>0001</td></tr></tbody></table>
            </ui-table>
        `);
        await laidOut();

        expect(table(host).hasAttribute('tabindex')).toBe(false);

        table(host).style.inlineSize = '10rem';
        await laidOut();

        expect(table(host).getAttribute('tabindex')).toBe('0');
    });

    it('keeps the stop while it has the focus, and gives it back once the focus has gone', async () => {
        // Taking the stop from the element that has the focus drops the focus on the page.
        const host = await mount(`${wide}<button type="button">After</button>`);
        const element = table(host);
        await laidOut();

        element.focus();
        only(host, 'table').style.inlineSize = '5rem';
        await laidOut();

        expect(document.activeElement, 'still where the reader put it').toBe(element);
        expect(element.getAttribute('tabindex'), 'kept for the focus').toBe('0');

        only(host, 'button').focus();
        await laidOut();

        expect(element.hasAttribute('tabindex'), 'given back once the focus left').toBe(false);
    });

    it('keeps the stop with something focusable inside, while it overflows', async () => {
        const host = await mount(`
            <ui-table style="inline-size: 10rem">
                <table style="inline-size: 40rem">
                    <tbody><tr><td><a href="#0001">0001</a></td><td>R$ 1.200,00</td></tr></tbody>
                </table>
            </ui-table>
        `);
        await laidOut();

        expect(table(host).getAttribute('tabindex')).toBe('0');
    });

    it('leaves a tabindex the host wrote alone, whether the table fits or not', async () => {
        const host = await mount(`
            ${wide.replace('<ui-table ', '<ui-table tabindex="-1" ')}
            ${fixture.replace('<ui-table>', '<ui-table tabindex="0">')}
        `);
        await laidOut();

        const [overflowing, fitting] = host.querySelectorAll('ui-table');

        expect(overflowing?.getAttribute('tabindex'), 'a host decision, not a default').toBe('-1');
        expect(fitting?.getAttribute('tabindex')).toBe('0');
    });

    it('leaves a tabindex the host writes later alone', async () => {
        const host = await mount(wide);
        const element = table(host);
        await laidOut();

        element.setAttribute('tabindex', '-1');
        only(host, 'table').style.inlineSize = '5rem';
        await laidOut();

        expect(element.getAttribute('tabindex')).toBe('-1');
    });

    it("takes the stop back once the host's tabindex is gone", async () => {
        const host = await mount(wide.replace('<ui-table ', '<ui-table tabindex="-1" '));
        const element = table(host);
        await laidOut();

        element.removeAttribute('tabindex');

        expect(element.getAttribute('tabindex'), 'weighed then and there').toBe('0');
    });

    it('keeps the stop it wrote across the reconnection a framework performs', async () => {
        const host = await mount(wide);
        const element = table(host);
        await laidOut();

        element.remove();
        host.append(element);
        await laidOut();

        expect(element.getAttribute('tabindex'), 'still there').toBe('0');

        only(host, 'table').style.inlineSize = '5rem';
        await laidOut();

        expect(element.hasAttribute('tabindex'), 'and still its own to take away').toBe(false);
    });

    it('watches a table that replaced the first', async () => {
        const host = await mount(fixture);
        const element = table(host);
        await laidOut();

        const replacement = document.createElement('table');
        replacement.style.inlineSize = '60rem';
        replacement.innerHTML = '<tbody><tr><td>0001</td></tr></tbody>';
        only(host, 'table').replaceWith(replacement);
        await laidOut();

        expect(element.getAttribute('tabindex'), 'wider than the box').toBe('0');

        replacement.style.inlineSize = '5rem';
        await laidOut();

        expect(element.hasAttribute('tabindex'), 'and watched as it narrows').toBe(false);
    });
});

/**
 * Every value the component paints, read back from the token it was written with.
 *
 * **Each assertion retunes the token and reads the property**, rather than comparing the
 * property against the default the layer already declares: comparing against the default
 * compares this package with itself, and passes for a rule that names the wrong token, or
 * no token at all.
 */
describe('the values, all of which come from the token layer', () => {
    it('takes the box around the table from the host', async () => {
        const host = await mount(fixture);
        const element = table(host);

        element.style.setProperty('--ui-color-border', 'rgb(1, 2, 3)');
        element.style.setProperty('--ui-radius', '9px');

        const styles = getComputedStyle(element);

        expect(styles.borderTopColor).toBe('rgb(1, 2, 3)');
        expect(styles.borderTopWidth).toBe('1px');
        expect(styles.borderTopStyle).toBe('solid');
        expect(styles.borderTopLeftRadius).toBe('9px');
    });

    it('takes the focus ring from the host', async () => {
        const host = await mount(wide);
        const element = table(host);
        await laidOut();

        element.style.setProperty('--ui-color-focus', 'rgb(4, 5, 6)');
        element.focus();

        const styles = getComputedStyle(element);

        expect(element.matches(':focus-visible'), 'a scroll box focused by script').toBe(true);
        expect(styles.outlineColor).toBe('rgb(4, 5, 6)');
        expect(styles.outlineWidth).toBe('2px');
        expect(styles.outlineStyle).toBe('solid');
        expect(styles.outlineOffset).toBe('2px');
    });

    it('takes the surface and the font from the host', async () => {
        const host = await mount(fixture);
        const element = table(host);

        element.style.setProperty('--ui-color-surface', 'rgb(7, 8, 9)');
        element.style.setProperty('--ui-color-text', 'rgb(10, 11, 12)');
        element.style.setProperty('--ui-font', 'Courier');

        const styles = getComputedStyle(only(host, 'table'));

        expect(styles.backgroundColor).toBe('rgb(7, 8, 9)');
        expect(styles.color).toBe('rgb(10, 11, 12)');
        expect(styles.fontFamily).toBe('Courier');
        expect(styles.borderCollapse, 'one rule per junction, not two').toBe('collapse');
    });

    it("takes its fill from the controls' own, which a theme may set apart from the surface", async () => {
        const host = await mount(fixture);
        table(host).style.setProperty('--ui-color-surface-control', 'rgb(7, 8, 9)');

        expect(getComputedStyle(only(host, 'table')).backgroundColor).toBe('rgb(7, 8, 9)');
    });

    it('takes a cell from the host', async () => {
        const host = await mount(fixture);
        const element = table(host);

        element.style.setProperty('--ui-space', '11px');
        element.style.setProperty('--ui-color-border', 'rgb(13, 14, 15)');

        const styles = getComputedStyle(only(host, 'tbody td'));

        expect(styles.paddingTop).toBe('11px');
        expect(styles.paddingLeft).toBe('11px');
        expect(styles.borderBottomColor).toBe('rgb(13, 14, 15)');
        expect(styles.borderBottomWidth).toBe('1px');
        expect(styles.verticalAlign).toBe('top');
    });

    it('starts a header where the column starts, which the platform does not', async () => {
        const host = await mount(fixture);

        // The platform centres a th and only a th, so a header would sit off the column it
        // heads. `start` rather than `left`, so a right-to-left page needs no second rule.
        expect(getComputedStyle(only(host, 'thead th')).textAlign).toBe('start');
        expect(getComputedStyle(only(host, 'tbody td')).textAlign).toBe('start');
    });

    it('rests the header and every other row on the second surface tone', async () => {
        const host = await mount(fixture);
        const element = table(host);

        element.style.setProperty('--ui-color-surface-muted', 'rgb(16, 17, 18)');

        const rows = [...host.querySelectorAll('tbody tr')];

        expect(painted(only(host, 'thead th'))).toBe('rgb(16, 17, 18)');
        expect(rows.map(painted), 'the second row and no other').toEqual([
            'rgba(0, 0, 0, 0)',
            'rgb(16, 17, 18)',
            'rgba(0, 0, 0, 0)',
        ]);
    });

    it('leaves a thead row unstriped, whatever its position', async () => {
        // Two header rows, so the second one is the `even` a tbody rule would have caught.
        const host = await mount(`
            <ui-table>
                <table>
                    <thead>
                        <tr><th scope="col">Number</th></tr>
                        <tr><th scope="col">All values in BRL</th></tr>
                    </thead>
                    <tbody><tr><td>0001</td></tr></tbody>
                </table>
            </ui-table>
        `);
        const element = table(host);

        element.style.setProperty('--ui-color-surface-muted', 'rgb(19, 20, 21)');

        const headers = [...host.querySelectorAll('thead tr')];

        expect(headers.map(painted), 'the row is bare; the cells carry the tone').toEqual([
            'rgba(0, 0, 0, 0)',
            'rgba(0, 0, 0, 0)',
        ]);
    });

    it('takes the caption from the host, below the table', async () => {
        const host = await mount(fixture);
        const element = table(host);

        element.style.setProperty('--ui-color-text-muted', 'rgb(22, 23, 24)');
        element.style.setProperty('--ui-text-100', '30px');
        element.style.setProperty('--ui-space', '12px');

        const styles = getComputedStyle(only(host, 'caption'));

        expect(styles.captionSide, 'a caption that explains reads after').toBe('bottom');
        expect(styles.textAlign).toBe('start');
        expect(styles.color).toBe('rgb(22, 23, 24)');
        expect(styles.fontSize, 'through the purpose, not the step').toBe('30px');
        expect(styles.paddingTop).toBe('12px');
        expect(styles.paddingBottom).toBe('12px');
    });

    it('reads the purpose rather than the step, so a host can retune either', async () => {
        const host = await mount(fixture);
        const element = table(host);

        element.style.setProperty('--ui-text-supporting', '27px');

        expect(getComputedStyle(only(host, 'caption')).fontSize).toBe('27px');
    });
});

/** The fixture under `choices`, written on the element round the table. */
async function chosen(choices: string): Promise<HTMLElement> {
    return mount(`<div style="${choices}">${fixture}</div>`);
}

/** The rows of the fixture's body, in order. */
function rows(host: ParentNode): HTMLTableRowElement[] {
    return [...host.querySelectorAll('tbody tr')] as HTMLTableRowElement[];
}

/** One row of the fixture's body, and a failure with a name where there is none. */
function row(host: ParentNode, place: number): HTMLTableRowElement {
    const found = rows(host)[place];

    if (found === undefined) {
        throw new Error(`no row ${String(place)} in the fixture`);
    }

    return found;
}

/** What `element` eases, as each transition's property, time and curve. */
function easing(element: Element): (string | number | undefined)[][] {
    return element
        .getAnimations()
        .map((each) => [
            each instanceof CSSTransition ? each.transitionProperty : 'something else',
            each.effect?.getTiming().duration as number | undefined,
            each.effect?.getTiming().easing,
        ]);
}

/** Puts the pointer on `target` and lets everything it eases there arrive. */
async function rested(target: Element): Promise<void> {
    await userEvent.hover(target);

    for (const each of target.getAnimations()) {
        each.finish();
    }
}

/** A row the host adds to the end of the fixture's body. */
function added(host: ParentNode): HTMLTableRowElement {
    const fresh = document.createElement('tr');
    fresh.innerHTML = '<td>0004</td><td>R$ 99,00</td>';
    only(host, 'tbody').append(fresh);

    return fresh;
}

/**
 * A colour as the pixel it paints, so two spellings of one colour compare equal: a transition
 * reports its ends in the space it interpolates in, never as they were written.
 */
function pixel(colour: string): number[] {
    const context = document.createElement('canvas').getContext('2d');

    for (const each of context === null ? [] : [context]) {
        each.fillStyle = colour;
        each.fillRect(0, 0, 1, 1);

        return [...each.getImageData(0, 0, 1, 1).data];
    }

    return [];
}

/** `value` written on the row's registered property `name`, as the browser computes it there. */
function registered(name: string, value: string): string {
    const probe = document.createElement('div');
    probe.style.setProperty(name, value);
    document.body.append(probe);

    try {
        return getComputedStyle(probe).getPropertyValue(name);
    } finally {
        probe.remove();
    }
}

/** The veil the sheet lays over a row, at `share` of the fixture's text. */
const veil = (share: number): string =>
    registered('--ui-fx-veil', `rgb(from rgb(10, 20, 30) r g b / ${String(share)})`);

/** Distinct times for each part, so a part read off the wrong one fails. */
const times =
    '--ui-duration-state: 0.6s; --ui-easing-state: steps(3); --ui-duration-flourish: 2s; --ui-easing-exit: steps(4)';

/**
 * A numeric column, RFC 0010's: each cell and its header marked `data-ui-numeric`, which the rules
 * the table adopts align to the end in tabular figures.
 */
describe('numeric columns, which the host marks cell by cell', () => {
    /** A table whose Total column is marked numeric, its header too, written in `direction`. */
    function priced(direction: 'ltr' | 'rtl' = 'ltr'): string {
        return `
            <ui-table dir="${direction}" style="inline-size: 24rem">
                <table>
                    <thead>
                        <tr><th scope="col">Client</th><th scope="col" data-ui-numeric>Total</th></tr>
                    </thead>
                    <tbody>
                        <tr><td>Papelaria Aurora</td><td data-ui-numeric>R$ 1.200,00</td></tr>
                        <tr><td>Studio Bergamota</td><td data-ui-numeric>R$ 96,00</td></tr>
                    </tbody>
                </table>
            </ui-table>
        `;
    }

    /** The box the text of a cell is drawn in. */
    function text(cell: Element): DOMRect {
        const range = document.createRange();

        range.selectNodeContents(cell);

        return range.getBoundingClientRect();
    }

    it('aligns a marked cell and the header over it to the end, in tabular figures', async () => {
        const host = await mount(priced());

        for (const cell of host.querySelectorAll('[data-ui-numeric]')) {
            const styles = getComputedStyle(cell);

            expect(styles.textAlign, cell.localName).toBe('end');
            expect(styles.fontVariantNumeric, cell.localName).toBe('tabular-nums');
        }
    });

    it('leaves a cell it is not told about as it was', async () => {
        const host = await mount(priced());

        for (const cell of host.querySelectorAll(':is(th, td):not([data-ui-numeric])')) {
            const styles = getComputedStyle(cell);

            expect(styles.textAlign, cell.localName).toBe('start');
            expect(styles.fontVariantNumeric, cell.localName).toBe('normal');
        }
    });

    it.each([
        ['left to right, at the right', 'ltr', 'right'],
        ['right to left, at the left', 'rtl', 'left'],
    ] as const)('lines a marked column up at its end, %s', async (_, direction, edge) => {
        const host = await mount(priced(direction));
        const cells = [...host.querySelectorAll<HTMLElement>('[data-ui-numeric]')];
        const padding = Number.parseFloat(getComputedStyle(only(host, 'td')).paddingLeft);

        for (const cell of cells) {
            const inside = cell.getBoundingClientRect();
            const end = edge === 'right' ? inside.right - padding : inside.left + padding;

            expect(text(cell)[edge], cell.textContent).toBeCloseTo(end, 0);
        }
    });

    it('is accessible with a row under the pointer', async () => {
        const host = await mount(priced());

        await userEvent.hover(only(host, 'tbody td[data-ui-numeric]'));
        await expectAccessible(table(host));
    });
});

/**
 * A header and a first column that stick, RFC 0010's: the header within a box given a height, and
 * the first cell of each row, under `sticky-column`, within the box that scrolls sideways already.
 */
describe('a header and a first column that stick', () => {
    /** A table of twelve rows and six columns, wider than its box, which `style` sizes. */
    function long(
        attributes = '',
        style = 'inline-size: 20rem; max-block-size: 10rem',
        direction: 'ltr' | 'rtl' = 'ltr',
    ): string {
        const head = ['Client', 'Number', 'Issued', 'Due', 'Status', 'Total']
            .map((name) => `<th scope="col">${name}</th>`)
            .join('');
        const body = Array.from(
            { length: 12 },
            (_, at) =>
                `<tr><th scope="row">Client ${String(at)}</th><td>${String(at)}</td><td>2026-01-01</td><td>2026-02-01</td><td>Open</td><td>R$ 1,00</td></tr>`,
        ).join('');

        return `
            <ui-table ${attributes} dir="${direction}" style="${style}">
                <table style="inline-size: 40rem">
                    <thead><tr>${head}</tr></thead>
                    <tbody>${body}</tbody>
                </table>
            </ui-table>
        `;
    }

    /** The box's padding edges, inside its border and its scrollbar, where what sticks lands. */
    function edges(box: UiTable): { top: number; left: number; right: number } {
        const outer = box.getBoundingClientRect();
        const left = outer.left + box.clientLeft;

        return { top: outer.top + box.clientTop, left, right: left + box.clientWidth };
    }

    /** Whether the box is marked as one that scrolls down. */
    function down(box: UiTable): boolean {
        return box.matches(':state(overflowing-block)');
    }

    it('sticks the header to the top of a box given a height, its rule drawn inside it', async () => {
        const host = await mount(long());
        const box = table(host);
        const header = only(host, 'thead th:nth-child(3)');

        box.scrollTop = 60;
        await laidOut();

        expect(header.getBoundingClientRect().top, 'at the top').toBeCloseTo(edges(box).top, 0);

        const styles = getComputedStyle(header);

        expect(styles.borderBottomWidth, 'no border left behind').toBe('0px');
        expect(styles.boxShadow, 'its rule').toBe(
            `${resolved('--ui-color-border')} 0px -1px 0px 0px inset`,
        );
    });

    it('leaves a header in a box with no height where it is, for the page to take with it', async () => {
        const host = await mount(
            `${long('', 'inline-size: 20rem')}<div style="block-size: 200vh"></div>`,
        );
        const header = only(host, 'thead th');
        const before = header.getBoundingClientRect().top;

        try {
            window.scrollBy(0, 40);
            await laidOut();

            expect(header.getBoundingClientRect().top).toBeCloseTo(before - 40, 0);
        } finally {
            window.scrollTo(0, 0);
        }
    });

    it.each([
        ['left to right, at the left', 'ltr'],
        ['right to left, at the right', 'rtl'],
    ] as const)(
        "keeps the first cell of each row at the box's start under sticky-column, %s",
        async (_, direction) => {
            const host = await mount(long('sticky-column', undefined, direction));
            const box = table(host);

            box.scrollLeft = direction === 'ltr' ? 100 : -100;
            box.scrollTop = 60;
            await laidOut();

            const start = direction === 'ltr' ? edges(box).left : edges(box).right;
            const at = (cell: Element): number =>
                direction === 'ltr'
                    ? cell.getBoundingClientRect().left
                    : cell.getBoundingClientRect().right;
            const corner = only(host, 'thead th:first-child');

            expect(at(only(host, 'tbody tr:nth-child(6) > th')), 'a row').toBeCloseTo(start, 0);
            expect(at(corner), 'the corner').toBeCloseTo(start, 0);
            expect(corner.getBoundingClientRect().top, 'the corner, at the top').toBeCloseTo(
                edges(box).top,
                0,
            );
        },
    );

    it('leaves the first column where it is without sticky-column', async () => {
        const host = await mount(long());
        const box = table(host);
        const cell = only(host, 'tbody tr:nth-child(2) > th');

        box.scrollLeft = 100;
        await laidOut();

        expect(getComputedStyle(cell).position).toBe('static');
        expect(cell.getBoundingClientRect().left, 'scrolled away').toBeCloseTo(
            edges(box).left - 100,
            0,
        );
        expect(painted(cell), 'with no fill of its own').toBe('rgba(0, 0, 0, 0)');
    });

    it('lifts the corner over the header, and the header over the column', async () => {
        const host = await mount(long('sticky-column'));
        const box = table(host);
        const corner = only(host, 'thead th:first-child');

        expect(
            [corner, only(host, 'thead th:nth-child(2)'), only(host, 'tbody th')].map(
                (cell) => getComputedStyle(cell).zIndex,
            ),
        ).toEqual(['3', '2', '1']);

        box.scrollLeft = 100;
        box.scrollTop = 60;
        await laidOut();

        const drawn = corner.getBoundingClientRect();

        expect(
            document.elementFromPoint(drawn.left + drawn.width / 2, drawn.top + drawn.height / 2),
            'over what passes under it',
        ).toBe(corner);
    });

    it("gives each cell that sticks its row's fill: the table's, the stripe, or the host's own", async () => {
        const host = await mount(long('sticky-column'));
        const first = (place: number): HTMLElement =>
            only(host, `tbody tr:nth-child(${String(place)}) > th`);

        expect(painted(first(1)), 'a row with no fill of its own').toBe(
            resolved('--ui-color-surface-control', 'background-color'),
        );
        expect(painted(first(2)), 'a striped row').toBe(
            resolved('--ui-color-surface-muted', 'background-color'),
        );

        only(host, 'tbody tr:nth-child(3)').style.backgroundColor = 'rgb(200, 10, 20)';

        expect(painted(first(3)), 'a fill the host wrote on the row').toBe('rgb(200, 10, 20)');
    });

    it('is a stacking context of its own, so what sticks is lifted inside it alone', async () => {
        const host = await mount(long());

        expect(getComputedStyle(table(host)).isolation).toBe('isolate');
    });

    it('marks its box as one that scrolls down as it renders, and as its height comes and goes', async () => {
        const tall = await mount(long());
        const fits = await mount(long('', 'inline-size: 20rem'));

        expect(down(table(tall)), 'given a height, as it renders').toBe(true);
        expect(down(table(fits)), 'given none, as it renders').toBe(false);

        table(fits).style.maxBlockSize = '10rem';
        await laidOut();

        expect(down(table(fits)), 'given one').toBe(true);

        table(fits).style.maxBlockSize = '';
        await laidOut();

        expect(down(table(fits)), 'its height taken back').toBe(false);
    });

    it('frosts the header while the box scrolls down, and a column made sticky, where the theme raises glass', async () => {
        const host = await mount(
            `<div style="--ui-backdrop-raised: blur(7px)">${long('sticky-column')}${long('', 'inline-size: 20rem')}</div>`,
        );
        const [tall, fits] = [...host.querySelectorAll('ui-table')];
        const frost = (box: Element | undefined, selector: string): string =>
            getComputedStyle(only(box ?? host, selector)).backdropFilter;

        expect(frost(tall, 'thead th:nth-child(2)'), 'the header, scrolling down').toBe(
            'blur(7px)',
        );
        expect(frost(tall, 'tbody tr:nth-child(2) > th'), 'the column').toBe('blur(7px)');
        expect(frost(tall, 'tbody tr:nth-child(2) > td'), 'a cell that does not stick').toBe(
            'none',
        );
        expect(frost(fits, 'thead th:nth-child(2)'), 'the header of a box that fits').toBe('none');
    });

    it('reflects sticky-column, and takes it from the attribute', async () => {
        const host = await mount(long());
        const box = table(host);

        box.stickyColumn = true;
        await box.updateComplete;

        expect(box.hasAttribute('sticky-column'), 'reflected').toBe(true);

        box.removeAttribute('sticky-column');

        expect(box.stickyColumn, 'taken away').toBe(false);

        box.setAttribute('sticky-column', '');

        expect(box.stickyColumn, 'written').toBe(true);
    });

    it('keeps the stop its own while sticky-column is written', async () => {
        const host = await mount(wide);
        const box = table(host);

        expect(box.getAttribute('tabindex'), 'its stop').toBe('0');

        box.setAttribute('sticky-column', '');
        only(host, 'table').style.inlineSize = '5rem';
        await laidOut();

        expect(box.hasAttribute('tabindex'), 'taken away by the element as the table fits').toBe(
            false,
        );
    });

    it("draws the header's rule as a border under forced colours, which take its shadow away", async () => {
        await cdp().send('Emulation.setEmulatedMedia', {
            features: [{ name: 'forced-colors', value: 'active' }],
        });

        try {
            const host = await mount(long());
            const styles = getComputedStyle(only(host, 'thead th'));

            expect(matchMedia('(forced-colors: active)').matches, 'the mode is on').toBe(true);
            expect([styles.borderBottomWidth, styles.borderBottomStyle]).toEqual(['1px', 'solid']);
        } finally {
            await cdp().send('Emulation.setEmulatedMedia', { features: [] });
        }
    });

    it('is accessible scrolled both ways, with the focus on its box', async () => {
        const host = await mount(long('sticky-column'));
        const box = table(host);

        box.scrollLeft = 100;
        box.scrollTop = 60;
        box.focus();
        await laidOut();

        await expectAccessible(box);
    });
});

describe("a row's motion, RFC 0004's", () => {
    it.each([0, 1])(
        'lays a veil of the text over the row under the pointer, over a state, striped or not: row %s',
        async (place) => {
            const host = await chosen(
                `--ui-motion-hover: highlight; --ui-color-text: rgb(10, 20, 30); ${times}`,
            );
            const target = row(host, place);
            const resting = painted(target);

            await userEvent.hover(target);

            expect(easing(target)).toEqual([['--ui-fx-veil', 600, 'steps(3)']]);

            await rested(target);

            const style = getComputedStyle(target);

            expect(
                [style.getPropertyValue('--ui-fx-veil'), painted(target)],
                "the veil, over the row's own colour",
            ).toEqual([veil(veils.highlight), resting]);
            expect(style.backgroundImage, 'laid as a picture of the one colour').toBe(
                `linear-gradient(rgba(0, 0, 0, 0), rgba(0, 0, 0, 0)), linear-gradient(${veil(veils.highlight)}, ${veil(veils.highlight)})`,
            );
            expect(
                getComputedStyle(row(host, 1 - place)).getPropertyValue('--ui-fx-veil'),
                'only the row under it',
            ).toBe('rgba(0, 0, 0, 0)');
        },
    );

    it('answers a choice written on the body of the table, which reads it for its rows', async () => {
        const host = await chosen(
            `--ui-motion-hover: none; --ui-color-text: rgb(10, 20, 30); ${times}`,
        );
        const target = row(host, 0);

        target.closest('tbody')?.style.setProperty('--ui-motion-hover', 'highlight');
        await userEvent.hover(target);
        await rested(target);

        expect(getComputedStyle(target).getPropertyValue('--ui-fx-veil')).toBe(
            veil(veils.highlight),
        );
    });

    it('lays the highlight under frost where there is no glass, or the glass stands down', async () => {
        for (const glassy of ['', '--ui-backdrop-raised: initial']) {
            const host = await chosen(
                `--ui-motion-hover: frost; --ui-color-text: rgb(10, 20, 30); ${glassy}`,
            );
            const target = row(host, 1);

            await rested(target);

            expect(
                [
                    getComputedStyle(target).getPropertyValue('--ui-fx-veil'),
                    getComputedStyle(target).backdropFilter,
                ],
                glassy,
            ).toEqual([veil(veils.highlight), 'none']);

            host.remove();
        }
    });

    it("turns the row under the pointer to the theme's glass under frost, its rules drawn again", async () => {
        const host = await chosen(
            '--ui-motion-hover: frost; --ui-backdrop-raised: blur(7px); --ui-color-text: rgb(10, 20, 30); --ui-color-border: rgb(40, 50, 60)',
        );
        const target = row(host, 1);

        await rested(target);

        expect([
            getComputedStyle(target).getPropertyValue('--ui-fx-veil'),
            getComputedStyle(target).backdropFilter,
        ]).toEqual([veil(veils.frost), 'blur(7px)']);

        for (const cell of target.children) {
            expect(getComputedStyle(cell).boxShadow).toBe(
                'rgb(40, 50, 60) 0px 1px 0px 0px inset, rgb(40, 50, 60) 0px -1px 0px 0px inset',
            );
        }

        expect(getComputedStyle(row(host, 0)).backdropFilter, 'only the row under it').toBe('none');
    });

    it('settles the table two frames after it joins the page, and unsettles it as it leaves', async () => {
        const host = await mount(fixture);
        const element = table(host);

        expect(element.matches(':state(settled)'), 'as it renders').toBe(false);

        await frame();

        expect(element.matches(':state(settled)'), 'once its rows are drawn').toBe(false);

        await frame();

        expect(element.matches(':state(settled)'), 'a frame later').toBe(true);

        element.remove();

        expect(element.matches(':state(settled)'), 'taken out').toBe(false);
    });

    it('leaves a table taken out before it settled unsettled', async () => {
        const host = await mount(fixture);
        const element = table(host);

        element.remove();
        await laidOut();
        await frame();

        expect(element.matches(':state(settled)')).toBe(false);
    });

    it('tints a row the host adds with the accent, and drains it over a flourish', async () => {
        const host = await chosen(
            `--ui-motion-enter: glow; --ui-color-accent: rgb(10, 20, 30); ${times}`,
        );

        await laidOut();

        const fresh = added(host);

        expect(easing(fresh)).toEqual([['--ui-fx-tint', 2000, 'steps(4)']]);

        // The tint as the sheet writes it, through the property it drains along.
        const probe = document.createElement('div');
        probe.style.setProperty('--ui-fx-tint', 'rgb(from rgb(10, 20, 30) r g b / 0.28)');
        document.body.append(probe);

        const [drain] = fresh.getAnimations();

        expect(
            (drain?.effect as KeyframeEffect | null)
                ?.getKeyframes()
                .map((frame) => pixel(String(frame['--ui-fx-tint']))),
            'from the tint to nothing',
        ).toEqual([pixel(getComputedStyle(probe).getPropertyValue('--ui-fx-tint')), [0, 0, 0, 0]]);

        drain?.pause();

        const now = getComputedStyle(fresh).getPropertyValue('--ui-fx-tint');

        expect(getComputedStyle(fresh).backgroundImage, 'laid as a picture of the one colour').toBe(
            `linear-gradient(${now}, ${now}), linear-gradient(rgba(0, 0, 0, 0), rgba(0, 0, 0, 0))`,
        );

        for (const each of fresh.getAnimations()) {
            each.finish();
        }

        expect(getComputedStyle(fresh).getPropertyValue('--ui-fx-tint')).toBe('rgba(0, 0, 0, 0)');
    });

    it('tints none of the rows a table came with, or is put back with', async () => {
        const host = await chosen(`--ui-motion-enter: glow; ${times}`);

        expect(rows(host).flatMap(easing), 'as it renders').toEqual([]);

        await laidOut();

        expect(rows(host).flatMap(easing), 'as it settles').toEqual([]);

        const element = table(host);

        element.remove();
        host.append(element);

        expect(rows(host).flatMap(easing), 'put back').toEqual([]);
    });

    it('eases nothing, and changes nothing under the pointer, where nobody chose', async () => {
        const host = await mount(fixture);

        await laidOut();

        const target = row(host, 0);
        const resting = painted(target);

        await userEvent.hover(target);

        expect([
            easing(target),
            easing(added(host)),
            painted(target),
            getComputedStyle(target).backgroundImage,
        ]).toEqual([[], [], resting, 'none']);
    });

    it.each([
        ['the default theme', '', 'none'],
        ['Matrix', themeStyleSheet(matrix), 'none'],
        ['Glass', themeStyleSheet(glass), 'blur(10px) saturate(1.7)'],
    ] as const)(
        "answers the pointer and a row added as %s's taste says",
        async (name, sheet, frost) => {
            const style = document.createElement('style');
            style.textContent = tokenStyleSheet() + sheet;
            document.body.append(style);
            const theme = sheet === '' ? '' : name.toLowerCase();
            const host = await mount(
                `<div data-ui-theme="${theme}" style="--ui-duration-flourish: 10s; --ui-duration-state: 10s">${fixture}</div>`,
            );

            await laidOut();

            const target = row(host, 0);

            await userEvent.hover(target);

            expect(
                easing(target).map(([property]) => property),
                'under the pointer',
            ).toEqual(['--ui-fx-veil']);

            await rested(target);

            expect(getComputedStyle(target).backdropFilter, 'frosted').toBe(frost);
            expect(
                easing(added(host)).map(([property]) => property),
                'added',
            ).toEqual(['--ui-fx-tint']);
        },
    );
});

describe('table stories', () => {
    it.each([
        ['Table', Table],
        ['NoCaption', NoCaption],
        ['Scrolling', Scrolling],
        ['RowHeaders', RowHeaders],
        ['NumericColumns', NumericColumns],
        ['StickyHeaderAndColumn', StickyHeaderAndColumn],
    ] as const)('renders %s accessibly', async (name, story) => {
        await expectAccessible(await mountStory(story, meta, name));
    });
});
