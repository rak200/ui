/**
 * On a page whose policy refuses inline styles, nothing this package draws asks for one.
 *
 * Many sites send a content security policy whose `style-src` leaves out `'unsafe-inline'`, and the
 * browser then ignores every `style` attribute, one a script wrote included: a progress was empty,
 * and a tip's sentence was on the page. `src/styled.ts` is what a component writes instead, and this
 * holds it over every example in `docs/`, which `examples.ts` reads, and over the filters a script
 * lays in the page. #610
 *
 * **In a frame of its own**, since a policy belongs to a document for as long as it lives, and the
 * suite runs in one. The package is loaded there over again, so no mutant is switched on in it, and
 * what each module writes is held by its own tests too.
 *
 * A check that spans components rather than a unit, as `a11y.test.ts` is, so the mirror does not
 * cover it.
 */

import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { examples } from './examples.js';

/** The frame the policy is in force in, and everything it has refused since it was last asked. */
let page: Window & typeof globalThis;
let refused: string[] = [];

/** The component a fixture opens with, and the tree it draws in. */
function first(): [element: Element, tree: ShadowRoot] {
    const element = page.document.body.firstElementChild;

    if (element?.shadowRoot == null) {
        throw new Error('no component in the fixture');
    }

    return [element, element.shadowRoot];
}

/** Mounts `markup` in the frame, drawn, and gives the browser its turn to say what it refused. */
async function mount(markup: string): Promise<void> {
    page.document.body.innerHTML = markup;

    for (const element of page.document.body.querySelectorAll('*')) {
        if ('updateComplete' in element) {
            await element.updateComplete;
        }
    }

    await settled();
}

/** A frame and a turn of the page's queue, by which the browser has said what it refused. */
async function settled(): Promise<void> {
    await new Promise((resolve) => {
        requestAnimationFrame(() => {
            setTimeout(resolve);
        });
    });
}

beforeAll(async () => {
    const frame = document.createElement('iframe');
    const entry = new URL('../src/index.ts', import.meta.url).href;

    frame.srcdoc = `<!doctype html>
        <meta http-equiv="Content-Security-Policy" content="style-src 'none'">
        <script type="module" src="${entry}"></script>`;

    // The load event waits for the module, and for everything it imports.
    await new Promise((resolve) => {
        frame.addEventListener('load', resolve);
        document.body.append(frame);
    });

    page = frame.contentWindow as typeof page;
    page.document.addEventListener('securitypolicyviolation', (event) => {
        refused.push(`${event.violatedDirective} from ${event.sourceFile}`);
    });
});

afterEach(() => {
    refused = [];
    page.document.documentElement.removeAttribute('style');
    page.document.body.replaceChildren();
});

afterAll(() => {
    document.body.replaceChildren();
});

describe('under a policy that refuses inline styles', () => {
    it('has the package in it, and refuses a style written as an attribute', async () => {
        expect(page.customElements.get('ui-button')).toBeDefined();

        await mount('<p>Before</p>');
        page.document.querySelector('p')?.setAttribute('style', 'color: red');

        await expect.poll(() => refused).toEqual([expect.stringContaining('style-src-attr')]);
    });

    // One that writes a style of its own is refused that, and says nothing of the components.
    it.each(
        examples()
            .filter(({ markup }) => !/<style\b|\sstyle=/.test(markup))
            .map(({ where, markup }) => [where, markup] as const),
    )('%s asks for none', async (_where, markup) => {
        await mount(markup);

        expect(refused).toEqual([]);
    });

    it('draws a value, and keeps a sentence for a reader alone, all the same', async () => {
        await mount(`
            <ui-progress label="Uploading" value="0.7"></ui-progress>
            <ui-tooltip><ui-button>Save</ui-button><span slot="tip">Keeps the draft</span></ui-tooltip>
        `);

        const [progress, tree] = first();
        const fill = tree.querySelector('.fill')?.getBoundingClientRect();
        const sentence = page.document
            .querySelector('ui-button')
            ?.shadowRoot?.getElementById('description');

        expect(fill?.width).toBeCloseTo(progress.getBoundingClientRect().width * 0.7, -1);
        expect(sentence?.textContent).toBe('Keeps the draft');
        expect(sentence?.getBoundingClientRect().width).toBe(1);
    });

    it.each(['shatter', 'split'])(
        'breaks a button with %s, and moves nothing in the page',
        async (effect) => {
            await mount('<ui-button>Save</ui-button><p>After</p>');
            page.document.documentElement.style.setProperty('--ui-motion-press-move', effect);

            const [button, tree] = first();
            const before = page.document.querySelector('p')?.getBoundingClientRect().y;

            tree.querySelector('button')?.dispatchEvent(
                new page.PointerEvent('pointerdown', { bubbles: true, composed: true }),
            );
            await settled();

            expect(tree.querySelector('svg'), 'the filter is laid').not.toBeNull();
            expect(page.document.querySelector('p')?.getBoundingClientRect().y).toBe(before);
            expect(refused).toEqual([]);
            button.remove();
        },
    );

    it.each(['sparks', 'beams', 'confetti', 'fragments'])(
        'throws %s from a button, each particle the size it is handed',
        async (effect) => {
            await mount('<ui-button>Save</ui-button>');
            page.document.documentElement.style.setProperty('--ui-motion-press-shadow', effect);

            const [button, tree] = first();

            tree.querySelector('button')?.dispatchEvent(
                new page.PointerEvent('pointerdown', { bubbles: true, composed: true }),
            );

            const sizes = [...tree.querySelectorAll<HTMLElement>('.flock span')].map(
                (particle) => particle.offsetWidth,
            );

            await settled();

            expect(sizes.length).toBeGreaterThan(0);
            expect(Math.min(...sizes)).toBeGreaterThan(0);
            expect(refused).toEqual([]);
            button.remove();
        },
    );

    it('puts a card together from its pieces, and moves nothing in the page', async () => {
        page.document.documentElement.style.setProperty('--ui-motion-card-enter', 'materialize');
        await mount('<ui-card>Statements</ui-card>');

        const [card] = first();

        expect(page.document.querySelector('body > svg'), 'the filter is laid').not.toBeNull();
        expect(page.document.body.scrollHeight).toBeLessThan(
            card.getBoundingClientRect().height + 40,
        );
        expect(refused).toEqual([]);
    });
});
