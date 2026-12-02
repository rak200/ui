import { afterEach, describe, expect, it } from 'vitest';
import { cdp } from 'vitest/browser';
// The playwright provider is what puts `send` on `CDPSession` — see `button.test.ts`, which needs
// the same line for the same reason.
import type {} from '@vitest/browser-playwright';
import { expectAccessible } from './a11y.js';
import { mountStory } from './stories.js';
import meta, { Avatar, BesideItsName, Failed, Initials, Sizes } from '../stories/avatar.stories.js';
import '../src/avatar.js';
import type { UiAvatar } from '../src/avatar.js';

/** A picture that loads anywhere: a square of grey. */
const picture = `data:image/svg+xml,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><rect width="1" height="1" fill="#888"/></svg>',
)}`;

/** A picture that fails to load: bytes that are no picture. */
const broken = 'data:image/png;base64,bm90IGEgcGljdHVyZQ==';

/** A value of its own for every token the sheet reads, each told apart from the rest. */
const tuned = [
    '--ui-space: 10px',
    '--ui-font: Georgia',
    '--ui-color-accent: rgb(1, 2, 3)',
    '--ui-color-accent-contrast: rgb(4, 5, 6)',
    '--ui-color-surface-muted: rgb(7, 8, 9)',
].join('; ');

afterEach(async () => {
    await cdp().send('Emulation.setEmulatedMedia', { features: [] });
    document.body.replaceChildren();
});

/** Mounts `markup` in a container with `style`, and waits for every avatar to draw. */
async function mount(markup: string, style = ''): Promise<HTMLElement> {
    const container = document.createElement('div');
    container.setAttribute('style', style);
    container.innerHTML = markup;
    document.body.append(container);

    for (const element of container.querySelectorAll('ui-avatar')) {
        await element.updateComplete;
    }

    return container;
}

/** The avatar in a fixture, the first where it holds several. */
function avatar(container: ParentNode): UiAvatar {
    const found = container.querySelector('ui-avatar');

    if (found === null) {
        throw new Error('no avatar in the fixture');
    }

    return found;
}

/** Every avatar in a fixture, in order. */
function avatars(container: ParentNode): UiAvatar[] {
    return [...container.querySelectorAll('ui-avatar')];
}

/** What the avatar draws: its picture or its initials, by the part each is. */
function drawn(element: UiAvatar, part: 'picture' | 'initials'): HTMLElement | null {
    return element.renderRoot.querySelector<HTMLElement>(`[part="${part}"]`);
}

/** The picture an avatar draws, which a test expects there. */
function img(element: UiAvatar): HTMLImageElement {
    const found = drawn(element, 'picture');

    if (!(found instanceof HTMLImageElement)) {
        throw new Error('the avatar drew no picture');
    }

    return found;
}

/** The initials an avatar draws, which a test expects there. */
function initials(element: UiAvatar): HTMLElement {
    const found = drawn(element, 'initials');

    if (found === null) {
        throw new Error('the avatar drew no initials');
    }

    return found;
}

/** Waits for the picture an avatar draws to fail, and for the avatar to draw what stands in. */
async function failed(element: UiAvatar): Promise<void> {
    const picture = img(element);

    await new Promise((resolve) => {
        picture.addEventListener('error', resolve, { once: true });
    });
    await element.updateComplete;
}

/** Waits for the picture an avatar draws to load. */
async function loaded(element: UiAvatar): Promise<void> {
    const picture = img(element);

    if (!picture.complete) {
        await new Promise((resolve) => {
            picture.addEventListener('load', resolve, { once: true });
        });
    }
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

describe('<ui-avatar>', () => {
    it('registers the element', () => {
        expect(customElements.get('ui-avatar')).toBeDefined();
    });

    it('draws the picture, named by the name', async () => {
        const container = await mount(`<ui-avatar src="${picture}" name="Ana Souza"></ui-avatar>`);
        const element = avatar(container);

        expect(img(element).getAttribute('src')).toBe(picture);
        expect(img(element).alt).toBe('Ana Souza');
        expect(drawn(element, 'initials')).toBeNull();
    });

    it('names the picture by its alt where a page writes one, and by nothing where it is empty', async () => {
        const container = await mount(`
            <ui-avatar src="${picture}" name="Ana Souza" alt="Ana, smiling"></ui-avatar>
            <ui-avatar src="${picture}" name="Ana Souza" alt=""></ui-avatar>
        `);
        const [written, empty] = avatars(container);

        expect(written === undefined ? '' : img(written).alt).toBe('Ana, smiling');
        expect(empty === undefined ? null : img(empty).getAttribute('alt')).toBe('');
    });

    it('draws the initials where it has no picture, named by the name', async () => {
        const container = await mount('<ui-avatar name="Ana Souza"></ui-avatar>');
        const element = avatar(container);

        expect(drawn(element, 'picture')).toBeNull();
        expect(initials(element).textContent).toBe('AS');
        expect(initials(element).getAttribute('role')).toBe('img');
        expect(initials(element).getAttribute('aria-label')).toBe('Ana Souza');
        expect(initials(element).hasAttribute('aria-hidden')).toBe(false);
    });

    it.each([
        ['a name of three words', 'Ana Maria Souza', 'AS'],
        ['a name of one', 'Ana', 'A'],
        ['spaces round and between the words', '  ana   souza  ', 'as'],
        ['a letter and its accent written apart', 'Ícaro Souza', 'ÍS'],
        ['an emoji', '\u{1F98A} Fox', '\u{1F98A}F'],
        ['no name', '', ''],
    ])(
        'draws as initials, from %s, the first of the first word and of the last',
        async (_, name, expected) => {
            const container = await mount('<ui-avatar></ui-avatar>');
            const element = avatar(container);

            element.name = name;
            await element.updateComplete;

            expect(initials(element).textContent).toBe(expected);
        },
    );

    it('draws the initials of a picture that fails, named as the picture was', async () => {
        const container = await mount(`<ui-avatar src="${broken}" name="Carla Dias"></ui-avatar>`);
        const element = avatar(container);

        expect(img(element).alt, 'the picture first').toBe('Carla Dias');

        await failed(element);

        expect(drawn(element, 'picture')).toBeNull();
        expect(initials(element).textContent).toBe('CD');
        expect(initials(element).getAttribute('aria-label')).toBe('Carla Dias');
    });

    it('tries a picture written again, after one failed', async () => {
        const container = await mount(`<ui-avatar src="${broken}" name="Carla Dias"></ui-avatar>`);
        const element = avatar(container);

        await failed(element);
        element.src = picture;
        await element.updateComplete;

        expect(img(element).getAttribute('src')).toBe(picture);
    });

    it('is heard by the name, as a picture and as initials, in Chromium’s tree', async () => {
        const container = await mount(`
            <ui-avatar src="${picture}" name="Ana Souza"></ui-avatar>
            <ui-avatar name="Bruno Lima"></ui-avatar>
        `);
        const [first] = avatars(container);

        if (first !== undefined) {
            await loaded(first);
        }

        expect(await heard()).toEqual(
            expect.arrayContaining(['image: Ana Souza', 'image: Bruno Lima']),
        );
    });

    it('says nothing where its alt is empty, standing beside its name, or where it is named nothing', async () => {
        const container = await mount(`
            <ui-avatar name="Ana Souza" alt=""></ui-avatar>
            <ui-avatar></ui-avatar>
        `);

        for (const element of avatars(container)) {
            expect(initials(element).getAttribute('aria-hidden')).toBe('true');
            expect(initials(element).hasAttribute('role')).toBe(false);
            expect(initials(element).hasAttribute('aria-label')).toBe(false);
        }
    });

    it('reflects what a host would style or read back, and writes no alt it was not given', async () => {
        const container = await mount('<ui-avatar></ui-avatar>');
        const element = avatar(container);

        expect(element.getAttribute('size')).toBe('medium');
        expect(element.hasAttribute('alt')).toBe(false);

        element.src = picture;
        element.alt = 'Ana, smiling';
        element.name = 'Ana Souza';
        element.size = 'large';
        await element.updateComplete;

        expect(['src', 'alt', 'name', 'size'].map((name) => element.getAttribute(name))).toEqual([
            picture,
            'Ana, smiling',
            'Ana Souza',
            'large',
        ]);
    });

    it('draws each size as a circle a number of spaces wide, from the token', async () => {
        const container = await mount(
            `<ui-avatar name="A B" size="small"></ui-avatar><ui-avatar name="A B"></ui-avatar><ui-avatar name="A B" size="large"></ui-avatar><ui-avatar src="${picture}" name="A B"></ui-avatar>`,
            tuned,
        );
        const sizes = avatars(container).map((element) => {
            const box = element.getBoundingClientRect();

            return [box.width, box.height];
        });

        expect(sizes).toEqual([
            [35, 35],
            [50, 50],
            [80, 80],
            [50, 50],
        ]);

        for (const element of avatars(container)) {
            const shape = drawn(element, 'initials') ?? img(element);

            expect(getComputedStyle(shape).borderTopLeftRadius).toBe('50%');
            expect(shape.getBoundingClientRect().width).toBe(element.getBoundingClientRect().width);
        }
    });

    it('keeps its circle at a size the page gives it, the initials two fifths of it', async () => {
        const container = await mount(
            '<ui-avatar name="A B" style="inline-size: 70px"></ui-avatar><ui-avatar name="A B"></ui-avatar>',
            tuned,
        );
        const [given, plain] = avatars(container);

        if (given === undefined || plain === undefined) {
            throw new Error('two avatars in the fixture');
        }

        expect([given.getBoundingClientRect().width, given.getBoundingClientRect().height]).toEqual(
            [70, 70],
        );
        expect(getComputedStyle(initials(given)).fontSize).toBe('28px');
        expect(getComputedStyle(initials(plain)).fontSize).toBe('20px');
    });

    it('draws the initials in the accent’s label on the accent, and the picture on the muted surface while it loads', async () => {
        const container = await mount(
            `<ui-avatar name="A B"></ui-avatar><ui-avatar src="${picture}" name="A B"></ui-avatar>`,
            tuned,
        );
        const [letters, photo] = avatars(container);

        if (letters === undefined || photo === undefined) {
            throw new Error('two avatars in the fixture');
        }

        const style = getComputedStyle(initials(letters));

        expect([style.backgroundColor, style.color, style.fontFamily]).toEqual([
            'rgb(1, 2, 3)',
            'rgb(4, 5, 6)',
            'Georgia',
        ]);
        expect(getComputedStyle(img(photo)).backgroundColor).toBe('rgb(7, 8, 9)');
    });

    it('edges the initials in the text under forced colours, inside the circle, and not otherwise', async () => {
        const plain = await mount('<ui-avatar name="A B"></ui-avatar>');

        expect(getComputedStyle(initials(avatar(plain))).outlineStyle).toBe('none');

        document.body.replaceChildren();
        await emulate('forced-colors', 'active');
        const forced = await mount('<ui-avatar name="A B"></ui-avatar>');
        const probe = document.createElement('i');
        probe.style.cssText = 'outline: 1px solid CanvasText';
        document.body.append(probe);
        const style = getComputedStyle(initials(avatar(forced)));

        expect([style.outlineStyle, style.outlineWidth, style.outlineOffset]).toEqual([
            'solid',
            '1px',
            '-1px',
        ]);
        expect(style.outlineColor).toBe(getComputedStyle(probe).outlineColor);
    });

    it.each([
        ['as a picture', Avatar, 'Avatar'],
        ['as initials', Initials, 'Initials'],
        ['where the picture fails', Failed, 'Failed'],
        ['in every size', Sizes, 'Sizes'],
        ['beside its name', BesideItsName, 'BesideItsName'],
    ] as const)('meets the bar %s', async (_, story, name) => {
        await expectAccessible(await mountStory(story, meta, name));
    });
});
