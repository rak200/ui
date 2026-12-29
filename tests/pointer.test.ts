import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cdp, userEvent } from 'vitest/browser';
// The playwright provider is what puts `send` on `CDPSession` — see `tokens.test.ts`.
import type {} from '@vitest/browser-playwright';
import { html, render } from 'lit';
import { seen } from './pointing.js';
import { cover, follow, followed } from '../src/pointer.js';

/**
 * A control 100px by 40px a sheet chose a light that follows the pointer for, as a component's
 * sheet hands it over, inside a column that scrolls — not yet handed to the engine. Laid away from
 * the page's corner, so where the pointer is in its own pixels is not where it is in the page's.
 */
function laid(handed = '240ms'): HTMLButtonElement {
    const column = document.createElement('div');
    column.style.cssText = 'height: 120px; overflow: auto; margin: 20px 0 0 30px';
    column.innerHTML = `
        <div style="height: 400px; padding-top: 10px">
            <button style="display: block; box-sizing: border-box; width: 100px; height: 40px; margin: 0">
                Follows
            </button>
        </div>`;
    document.body.append(column);

    const control = column.querySelector('button');

    if (control === null) {
        throw new Error('no button in the fixture');
    }

    control.style.setProperty('--ui-fx-follow', handed);

    return control;
}

/** The control laid and handed to the engine, once the engine has seen it on the window. */
async function mount(handed = '240ms'): Promise<HTMLButtonElement> {
    const control = laid(handed);

    follow(control);
    await seen(control);

    return control;
}

/** A frame, after which the engine has written what the moves before it asked for. */
async function frame(): Promise<void> {
    await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
            resolve();
        });
    });
}

/**
 * The pointer moving to `x`, `y` in the control's own pixels, as a move anywhere on the page, which
 * is all the engine listens to.
 */
function move(control: HTMLElement, x: number, y: number): void {
    const box = control.getBoundingClientRect();

    document.dispatchEvent(
        new PointerEvent('pointermove', {
            bubbles: true,
            clientX: box.left + x,
            clientY: box.top + y,
        }),
    );
}

/**
 * The pointer moving to `x`, `y` in `control`'s own pixels, sent to `target`, as the platform sends
 * a move to what is under the pointer: to a modal dialog over its backdrop.
 */
function moveOver(target: Element, control: HTMLElement, x: number, y: number): void {
    const box = control.getBoundingClientRect();

    target.dispatchEvent(
        new PointerEvent('pointermove', {
            bubbles: true,
            composed: true,
            clientX: box.left + x,
            clientY: box.top + y,
        }),
    );
}

/**
 * A modal dialog drawn as a component draws one: a `<dialog>` in a shadow root, opened with
 * `showModal()`, that slots what its host holds — a paragraph, and a control a sheet chose a light
 * for, drawn in a shadow root of its own as a button draws its control — handed to the engine.
 */
async function modal(): Promise<{
    readonly dialog: HTMLDialogElement;
    readonly text: HTMLElement;
    readonly held: HTMLButtonElement;
}> {
    const host = document.createElement('div');
    const tree = host.attachShadow({ mode: 'open' });
    const text = document.createElement('p');
    const drawn = document.createElement('div');
    const own = drawn.attachShadow({ mode: 'open' });

    tree.innerHTML = '<dialog><slot></slot></dialog>';
    own.innerHTML = '<button>Held</button>';
    text.textContent = 'Inside';
    host.append(text, drawn);
    document.body.append(host);

    const dialog = tree.querySelector('dialog');
    const held = own.querySelector('button');

    if (dialog === null || held === null) {
        throw new Error('the fixture drew no dialog');
    }

    held.style.cssText =
        'display: block; box-sizing: border-box; width: 100px; height: 40px; margin: 0';
    held.style.setProperty('--ui-fx-follow', '240ms');
    dialog.showModal();
    follow(held);
    await seen(held);

    return { dialog, text, held };
}

/** Where a surface is laid from the box of the control it is laid by, and its size. */
interface Laid {
    readonly left?: number;
    readonly top?: number;
    readonly width?: number;
    readonly height?: number;
}

/** Lays a popover at a place from `control`'s box, over the whole of it where none is said. */
function place(popover: HTMLElement, control: HTMLElement, at: Laid): void {
    const { left = 0, top = 0, width = 100, height = 40 } = at;
    const box = control.getBoundingClientRect();

    popover.popover = 'manual';
    popover.style.cssText = `
        position: fixed; inset: auto; box-sizing: border-box; margin: 0; padding: 0; border: 0;
        left: ${String(box.left + left)}px; top: ${String(box.top + top)}px;
        width: ${String(width)}px; height: ${String(height)}px`;
}

/**
 * A surface drawn as a component draws its panel, a popover in a shadow root that slots what its host
 * holds, handed to the engine and closed, in the page or in `within`.
 */
function surface(
    control: HTMLElement,
    at: Laid = {},
    within: Element = document.body,
): HTMLElement {
    const host = document.createElement('div');
    const panel = document.createElement('div');

    host.attachShadow({ mode: 'open' }).append(panel);
    panel.append(document.createElement('slot'));
    place(panel, control, at);
    within.append(host);
    cover(panel);

    return panel;
}

/** Shows `popover`, once the engine has seen it on the window and drawn from there. */
async function shown(popover: HTMLElement): Promise<void> {
    popover.showPopover();
    await seen(popover);
    await frame();
}

/** A control of the fixture's size a sheet chose a light for, handed to the engine, in `within`. */
async function heldIn(within: Element): Promise<HTMLButtonElement> {
    const control = document.createElement('button');

    control.style.cssText = `
        display: block; box-sizing: border-box; width: 100px; height: 40px; margin: 0;
        --ui-fx-follow: 240ms`;
    within.append(control);
    follow(control);
    await seen(control);

    return control;
}

/** What the engine has handed the control: how near, the offset across and down, and the point. */
function handed(control: HTMLElement): readonly string[] {
    return ['near', 'nx', 'ny', 'x', 'y'].map((name) =>
        control.style.getPropertyValue(`--ui-fx-pointer-${name}`),
    );
}

/** How wide and tall the engine has told the control it is. */
function size(control: HTMLElement): readonly string[] {
    return ['width', 'height'].map((side) => control.style.getPropertyValue(`--ui-fx-${side}`));
}

/** What a control the engine has never written holds. */
const nothing = ['', '', '', '', ''];

beforeEach(async () => {
    // The real pointer at the far corner of the page, where no fixture is laid: a move of its own
    // over a control would hand the engine the real pointer's point, which the tests' own
    // dispatched points would lose to.
    await cdp().send('Input.dispatchMouseEvent', {
        type: 'mouseMoved',
        x: innerWidth - 1,
        y: innerHeight - 1,
        buttons: 0,
    });
});

afterEach(async () => {
    // Far off every control, so the engine lets go of each before the next test.
    document.dispatchEvent(
        new PointerEvent('pointermove', { bubbles: true, clientX: -10000, clientY: -10000 }),
    );
    await frame();
    vi.restoreAllMocks();
    document.body.replaceChildren();
});

describe('the pointer engine', () => {
    it('hands a control where the pointer is over it: near, its offset from the middle, its pixels', async () => {
        const control = await mount();

        move(control, 30, 10);
        await frame();

        expect(handed(control)).toEqual(['1', '-0.4', '-0.5', '30px', '10px']);
    });

    it('hands the point in its own pixels to a control drawn larger than it is, as a zoomed one', async () => {
        const control = await mount();

        control.style.scale = '2 1.5';
        move(control, 60, 30);
        await frame();

        expect(handed(control)).toEqual(['1', '-0.4', '0', '30px', '20px']);
    });

    it('hands a control its own size, however large it is drawn', async () => {
        const control = await mount();

        expect(size(control), 'before the pointer is near').toEqual(['', '']);

        control.style.scale = '2 1.5';
        move(control, 60, 30);
        await frame();

        expect(size(control)).toEqual(['100px', '40px']);
    });

    it('follows the pointer as it nears the control, before it has come over it', async () => {
        const control = await mount();

        move(control, 300, 20);
        await frame();

        expect(handed(control), '200px off').toEqual(nothing);

        move(control, 148, 20);
        await frame();

        expect(handed(control), '48px off').toEqual(['0.5', '1', '0', '148px', '20px']);
    });

    it('fades how near over 96px outside the box, and holds the offset at its edges', async () => {
        const control = await mount();

        move(control, -24, -32);
        await frame();

        // 40px out from the corner: 24 across and 32 up.
        expect(handed(control), 'off its corner').toEqual([
            String(1 - 40 / 96),
            '-1',
            '-1',
            '-24px',
            '-32px',
        ]);
    });

    it('lets go of a control the pointer has gone far enough from, and follows it again as it nears', async () => {
        const control = await mount();

        move(control, 30, 10);
        await frame();
        move(control, 196, 20);
        await frame();

        expect(handed(control), 'gone').toEqual(['0', '1', '0', '196px', '20px']);

        move(control, 300, 20);
        await frame();

        expect(handed(control), 'written once as it went, and no more').toEqual([
            '0',
            '1',
            '0',
            '196px',
            '20px',
        ]);

        move(control, 148, 20);
        await frame();

        expect(handed(control), 'back').toEqual(['0.5', '1', '0', '148px', '20px']);
    });

    it('writes once a frame, however many moves it follows', async () => {
        const control = await mount();
        await frame();

        const asked = vi.spyOn(window, 'requestAnimationFrame');

        move(control, 30, 10);
        move(control, 40, 10);
        move(control, 50, 10);

        expect(asked).toHaveBeenCalledTimes(1);

        await frame();

        expect(handed(control)[3]).toBe('50px');
    });

    it("reads a control's sheet once, and again only once a second has passed", async () => {
        const clock = vi.spyOn(performance, 'now').mockReturnValue(5000);
        const control = await mount();

        move(control, 30, 10);
        await frame();

        const read = vi.spyOn(window, 'getComputedStyle');

        clock.mockReturnValue(5999);
        move(control, 40, 10);
        await frame();

        expect(read, 'within the second').not.toHaveBeenCalledWith(control);
        expect(handed(control)[3], 'followed all the same').toBe('40px');

        clock.mockReturnValue(6000);
        move(control, 50, 10);
        await frame();

        expect(read, 'a second on').toHaveBeenCalledWith(control);
    });

    it('measures no control whose sheet chose no light, wherever the pointer is', async () => {
        const control = await mount('');
        const box = control.getBoundingClientRect();
        const measured = vi.spyOn(control, 'getBoundingClientRect');

        document.dispatchEvent(
            new PointerEvent('pointermove', {
                bubbles: true,
                clientX: box.left + 30,
                clientY: box.top + 10,
            }),
        );
        await frame();

        expect(measured).not.toHaveBeenCalled();
    });

    it('measures the box again when its column scrolls, which only a capturing listener hears', async () => {
        const control = await mount();
        const column = control.parentElement?.parentElement;

        move(control, 30, 10);
        await frame();
        column?.scrollBy(0, 5);
        column?.dispatchEvent(new Event('scroll'));
        await frame();

        // The pointer has not moved, and the control has, 5px up under it: the scroll alone asks
        // for the frame that writes it.
        expect(handed(control)[4]).toBe('15px');
    });

    it('measures the box again on a resize', async () => {
        const control = await mount();

        move(control, 30, 10);
        await frame();
        control.style.marginLeft = '10px';
        window.dispatchEvent(new Event('resize'));
        await frame();

        // The resize alone asks for the frame that writes where the control moved to.
        expect(handed(control)[3]).toBe('20px');
    });

    it.each([
        ['a sheet that chose no light', ''],
        ['the collapse, which took its time to 0.01ms', '0.01ms'],
        ['a host who took its time to nothing', '0s'],
    ])('follows nothing under %s', async (_where, time) => {
        const control = await mount(time);

        move(control, 30, 10);
        await frame();

        expect(handed(control)).toEqual(nothing);
    });

    it('follows a light chosen meanwhile, and lets go of one taken away, a second on', async () => {
        // Chosen and taken away by a script, as a theme switched or a control disabled are, which
        // nothing on the page reports.
        const clock = vi.spyOn(performance, 'now').mockReturnValue(5000);
        const control = await mount('');

        move(control, 30, 10);
        await frame();
        control.style.setProperty('--ui-fx-follow', '240ms');
        move(control, 40, 10);
        await frame();

        expect(handed(control), 'chosen, as it was read').toEqual(nothing);

        clock.mockReturnValue(6000);
        move(control, 50, 10);
        await frame();

        expect(handed(control), 'chosen, read again').toEqual(['1', '0', '-0.5', '50px', '10px']);

        control.style.setProperty('--ui-fx-follow', '0s');
        move(control, 60, 10);
        await frame();

        expect(handed(control)[0], 'taken away, as it was read').toBe('1');

        clock.mockReturnValue(7000);
        move(control, 70, 10);
        await frame();

        expect(handed(control), 'taken away, read again').toEqual([
            '0',
            '0.4',
            '-0.5',
            '70px',
            '10px',
        ]);
    });

    it('reads the sheet of a control again as the pointer comes over it', async () => {
        const control = await mount('');

        move(control, 30, 10);
        await frame();
        control.style.setProperty('--ui-fx-follow', '240ms');
        control.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, composed: true }));
        move(control, 40, 10);
        await frame();

        expect(handed(control)).toEqual(['1', '-0.2', '-0.5', '40px', '10px']);
    });

    it('reads the sheet of a control again as it comes back onto the window', async () => {
        // Within the second the answer is kept for, so only the arrival has it read again.
        vi.spyOn(performance, 'now').mockReturnValue(5000);
        const control = await mount('');

        move(control, 30, 10);
        await frame();
        control.style.display = 'none';
        await seen(control);
        control.style.setProperty('--ui-fx-follow', '240ms');
        control.style.display = 'block';
        await seen(control);
        await frame();

        expect(handed(control)).toEqual(['1', '-0.4', '-0.5', '30px', '10px']);
    });

    it('follows a control that comes onto the page under a pointer that has not moved', async () => {
        const control = laid();
        const box = control.getBoundingClientRect();

        control.style.display = 'none';
        follow(control);
        await seen(control);
        document.dispatchEvent(
            new PointerEvent('pointermove', {
                bubbles: true,
                clientX: box.left + 30,
                clientY: box.top + 10,
            }),
        );
        await frame();

        expect(handed(control), 'not drawn').toEqual(nothing);

        control.style.display = 'block';
        await seen(control);
        await frame();

        expect(handed(control), 'drawn').toEqual(['1', '-0.4', '-0.5', '30px', '10px']);
    });

    it('writes nothing more to a control taken off the page, and lets go of it as it comes back', async () => {
        const control = await mount();
        const parent = control.parentElement;

        move(control, 30, 10);
        await frame();
        control.remove();
        // A frame for the engine's observer to find it gone, and one for the report to arrive.
        await frame();
        await frame();
        // Far off, where a control still measured would be written once more as it was let go of.
        document.dispatchEvent(
            new PointerEvent('pointermove', {
                bubbles: true,
                clientX: innerWidth - 1,
                clientY: innerHeight - 1,
            }),
        );
        await frame();

        expect(handed(control), 'off the page').toEqual(['1', '-0.4', '-0.5', '30px', '10px']);

        parent?.append(control);
        await seen(control);
        await frame();

        expect(handed(control)[0], 'back, and far from the pointer').toBe('0');
    });

    it('follows the element a template writes it on, as the template is drawn', async () => {
        const host = document.createElement('div');
        host.style.cssText = 'margin: 20px 0 0 30px';
        document.body.append(host);
        render(
            html`<span
                style="display: block; width: 100px; height: 40px; --ui-fx-follow: 240ms"
                ${followed()}
            ></span>`,
            host,
        );

        const span = host.querySelector('span');

        if (span === null) {
            throw new Error('the template drew no span');
        }

        await seen(span);
        move(span, 30, 10);
        await frame();

        expect(handed(span)).toEqual(['1', '-0.4', '-0.5', '30px', '10px']);
    });
});

describe('a modal dialog over the page', () => {
    it('lights nothing behind it, and lets go of what was lit there, however near the pointer is', async () => {
        const control = await mount();

        move(control, 30, 10);
        await frame();

        expect(handed(control)[0], 'lit before it opens').toBe('1');

        const { dialog } = await modal();

        // A move over the backdrop, which the platform sends to the dialog, at the control's point.
        moveOver(dialog, control, 30, 10);
        await frame();

        expect(handed(control)[0], 'behind it').toBe('0');
    });

    it('lights what it holds, across the slots and the shadow roots it is drawn through', async () => {
        const { text, held } = await modal();

        // Sent to the paragraph it holds, which lies deeper than the dialog on the event's path.
        moveOver(text, held, 30, 10);
        await frame();

        expect(handed(held)).toEqual(['1', '-0.4', '-0.5', '30px', '10px']);
    });

    it('lets go of what was lit behind it as it opens under a pointer that has not moved', async () => {
        const control = await mount();

        move(control, 30, 10);
        await frame();

        // A dialog with nothing in it the engine follows, so no element it observes coming onto the
        // window asks for a frame: only what the platform sends can.
        const dialog = document.createElement('dialog');
        document.body.append(dialog);
        dialog.showModal();
        await frame();
        await frame();

        // What each engine sends once the dialog is drawn under a still pointer, now over its
        // backdrop: no move.
        dialog.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, composed: true }));
        await frame();

        expect(handed(control)[0]).toBe('0');
    });

    it('lights the page again once it has closed', async () => {
        const control = await mount();
        const { dialog } = await modal();

        moveOver(dialog, control, 30, 10);
        await frame();
        dialog.close();
        move(control, 30, 10);
        await frame();

        expect(handed(control)).toEqual(['1', '-0.4', '-0.5', '30px', '10px']);
    });
});

describe('a surface over the page', () => {
    it.each([
        ['on it', 50, 20],
        ['beside it, at its left', -8, 20],
        ['beside it, at its right', 108, 20],
        ['above it', 50, -8],
        ['below it', 50, 48],
    ])('lights nothing it covers with the pointer %s', async (_where, x, y) => {
        const control = await mount();

        move(control, x, y);
        await frame();

        expect(Number(handed(control)[0]), 'lit before it opens').toBeGreaterThan(0.9);

        // Its box to the pixel, so the edge the pointer is nearest is under the surface's own.
        await shown(surface(control));
        move(control, x, y);
        await frame();

        expect(handed(control)[0], 'under it').toBe('0');
    });

    it.each([
        ['at its left', { left: -100 }, -48, 20],
        ['at its right', { left: 100 }, 148, 20],
        ['above it', { top: -80, height: 80 }, 50, -48],
        ['below it', { top: 40, height: 80 }, 50, 88],
    ])('lights a control it only touches, %s, as near as it is', async (_where, at, x, y) => {
        const control = await mount();

        await shown(surface(control, at));
        move(control, x, y);
        await frame();

        expect(handed(control)[0]).toBe('0.5');
    });

    it('lights a control it covers a part of while the pointer is on the rest', async () => {
        const control = await mount();

        await shown(surface(control, { left: 60 }));
        move(control, 30, 20);
        await frame();

        expect(handed(control)[0]).toBe('1');
    });

    it('lets go of what it covers as it opens, and lights it once it has closed, under a pointer that has not moved', async () => {
        const control = await mount();
        const panel = surface(control);

        await seen(panel);
        move(control, 30, 10);
        await frame();

        expect(handed(control)[0], 'closed').toBe('1');

        await shown(panel);

        expect(handed(control)[0], 'open').toBe('0');

        panel.hidePopover();
        await seen(panel);
        await frame();

        expect(handed(control)[0], 'closed again').toBe('1');
    });

    it('is measured only while it is open and the pointer is near something', async () => {
        const control = await mount();
        const panel = surface(control);

        await shown(panel);

        const measured = vi.spyOn(panel, 'getBoundingClientRect');

        move(control, 300, 20);
        await frame();

        expect(measured, 'the pointer near nothing').not.toHaveBeenCalled();

        move(control, 30, 10);
        await frame();

        expect(measured, 'the pointer near a control').toHaveBeenCalled();

        panel.hidePopover();
        await seen(panel);
        await frame();
        measured.mockClear();
        move(control, 40, 10);
        await frame();

        expect(measured, 'closed').not.toHaveBeenCalled();
    });

    it('lights what it holds, across the slots and the shadow roots it is drawn through', async () => {
        const control = await mount();
        const panel = surface(control);
        const root = panel.getRootNode() as ShadowRoot;

        await shown(panel);

        const held = await heldIn(root.host);

        moveOver(held, held, 30, 10);
        await frame();

        expect(handed(held)[0], 'in it').toBe('1');
    });

    it.each([
        [
            'a popover',
            'div',
            (over: HTMLElement): void => {
                over.showPopover();
            },
        ],
        [
            'a modal dialog',
            'dialog',
            (over: HTMLElement): void => {
                over.popover = null;
                (over as HTMLDialogElement).showModal();
            },
        ],
    ])('covers nothing in %s opened over it', async (_what, tag, open) => {
        const control = await mount();

        await shown(surface(control));

        // On top of the surface, at the same place, where its box says nothing of which is on top.
        const over = document.createElement(tag);

        document.body.append(over);
        place(over, control, {});
        open(over);

        const held = await heldIn(over);

        moveOver(held, held, 30, 10);
        await frame();

        expect(handed(held)[0]).toBe('1');
    });

    it('covers what is beside it in the popover it is drawn in', async () => {
        const control = await mount();
        const over = document.createElement('div');

        document.body.append(over);
        place(over, control, {});
        over.showPopover();

        const held = await heldIn(over);

        await shown(surface(held, {}, over));
        moveOver(held, held, 30, 10);
        await frame();

        expect(Number(handed(held)[0])).toBe(0);
    });

    it('is a popover of the page’s own too, while the pointer is over it', async () => {
        const control = await mount();
        const own = document.createElement('div');

        document.body.append(own);
        place(own, control, {});
        own.showPopover();
        moveOver(own, control, 30, 10);
        await frame();

        expect(Number(handed(control)[0]), 'on it').toBe(0);

        move(control, 148, 20);
        await frame();

        expect(handed(control)[0], 'off it').toBe('0.5');
    });

    it('is no other element the pointer is on, as what a control holds is', async () => {
        const control = await mount();
        const label = document.createElement('span');

        label.style.cssText = 'display: block; width: 100px; height: 40px';
        control.replaceChildren(label);
        moveOver(label, control, 30, 10);
        await frame();

        expect(handed(control)[0]).toBe('1');
    });

    it('is the innermost on the path, and not a popover round it, as a toaster is round its toasts', async () => {
        const control = await mount();
        const round = document.createElement('div');
        const inner = document.createElement('div');

        // The popover lies over the control, and what it holds beside it, 8px off.
        document.body.append(round);
        place(round, control, { left: -108, width: 308 });
        inner.style.cssText = 'width: 100px; height: 40px';
        round.append(inner);
        cover(inner);
        await shown(round);
        moveOver(inner, control, -48, 20);
        await frame();

        expect(handed(control)[0]).toBe('0.5');
    });
});

describe("a select's list over the page", () => {
    /**
     * A select of `choices` choices the page draws the list of, 12px of padding round them, handed to
     * the engine in a box of its own the engine follows, as a field is drawn, over a control the list
     * opens over and beside one it does not reach. In a shadow root, as a component draws it. `kind`
     * is the attributes the select takes.
     */
    async function field(
        choices: number,
        kind = '',
    ): Promise<{
        readonly select: HTMLSelectElement;
        readonly box: HTMLElement;
        readonly under: HTMLButtonElement;
        readonly beside: HTMLButtonElement;
    }> {
        const host = document.createElement('div');
        const root = host.attachShadow({ mode: 'open' });

        host.style.cssText = 'margin: 20px 0 0 30px';
        root.innerHTML = `
            <style>
                select, ::picker(select) { appearance: base-select; }
                select { display: block; box-sizing: border-box; width: 100px; height: 40px; margin: 0; }
                ::picker(select) { margin: 0; padding: 12px; border: 0; }
                option { height: 40px; }
                span { display: block; width: 100px; --ui-fx-follow: 240ms; }
                div { display: flex; }
            </style>
            <span><select ${kind}>${'<option>One</option>'.repeat(choices)}</select></span>
            <div></div>`;
        document.body.append(host);

        const select = root.querySelector('select');
        const box = root.querySelector('span');
        const row = root.querySelector('div');

        if (select === null || box === null || row === null) {
            throw new Error('the fixture drew no select');
        }

        cover(select);
        follow(box);

        const under = await heldIn(row);
        const between = document.createElement('i');

        // Clear of the list, which is as wide as the widest choice and its padding.
        between.style.cssText = 'width: 60px';
        row.append(between);

        return { select, box, under, beside: await heldIn(row) };
    }

    /** Opens the list by the keys, so no event of the pointer's is sent as it opens. */
    async function open(select: HTMLSelectElement): Promise<void> {
        select.focus();
        await userEvent.keyboard('{Enter}');

        expect(select.matches(':open'), 'the list is open').toBe(true);
    }

    it('lights nothing the list covers, on a choice and in the padding round them', async () => {
        const { select, under } = await field(3);

        move(under, 30, 30);
        await frame();

        expect(handed(under)[0], 'closed').toBe('1');

        await open(select);
        move(under, 30, 30);
        await frame();

        expect(handed(under)[0], 'under a choice').toBe('0');

        move(under, 4, 4);
        await frame();

        expect(handed(under)[0], 'under the padding').toBe('0');
    });

    it('lights the box of the select and what the list does not reach while it is open', async () => {
        const { select, box, beside } = await field(3);

        await open(select);
        move(box, 50, 88);
        await frame();

        expect(handed(box)[0], 'its own box, 48px off').toBe('0.5');

        move(beside, -48, 20);
        await frame();

        expect(handed(beside)[0], 'beside the list, 48px off').toBe('0.5');
    });

    it('asks the platform where the list is only while it is open', async () => {
        const { select, under } = await field(3);
        const asked = vi.spyOn(select.getRootNode() as ShadowRoot, 'elementFromPoint');

        move(under, 30, 30);
        await frame();

        expect(asked, 'closed').not.toHaveBeenCalled();

        await open(select);
        move(under, 40, 30);
        await frame();

        expect(asked, 'open').toHaveBeenCalled();
    });

    it('asks whether the list is open once a frame, however many controls the pointer is near', async () => {
        const { select, box, under, beside } = await field(3);
        const [first] = select.options;

        if (first === undefined) {
            throw new Error('the fixture drew no choice');
        }

        const asked = vi.spyOn(first, 'checkVisibility');

        move(under, 90, 5);
        await frame();

        expect(
            [box, under, beside].map((each) => Number(handed(each)[0]) > 0),
            'near all three',
        ).toEqual([true, true, true]);
        expect(asked).toHaveBeenCalledTimes(1);
    });

    it('asks the platform nothing for a select of several choices, which opens no list', async () => {
        const { select, under } = await field(3, 'multiple');
        const asked = vi.spyOn(select.getRootNode() as ShadowRoot, 'elementFromPoint');

        // Its choices are drawn in the control all the time, as a list's are only while it is open.
        expect(select.firstElementChild?.checkVisibility(), 'a choice is drawn').toBe(true);

        move(under, 30, 30);
        await frame();

        expect(asked).not.toHaveBeenCalled();
        expect(handed(under)[0]).toBe('1');
    });

    it('covers nothing where the select has no choice to open a list of', async () => {
        const { under } = await field(0);

        move(under, 30, 30);
        await frame();

        expect(handed(under)[0]).toBe('1');
    });

    it('lets go of what the list covers at the click that opened it, under a pointer that has not moved', async () => {
        const { select, under } = await field(3);

        move(under, 30, 30);
        await frame();
        await open(select);
        // What a press sends once the list is open, and all it sends: no engine says the list opened.
        select.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));
        await frame();

        expect(handed(under)[0]).toBe('0');
    });
});
