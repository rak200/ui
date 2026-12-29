import { afterEach, describe, expect, it } from 'vitest';
import { flood } from '../src/flood.js';

/**
 * A control 100px by 40px a sheet chose the flood for at both moments, over `time`, as a component's
 * sheet hands it over, with the layer the circle is drawn on, spread as far as `spread` has it. Laid
 * away from the page's corner, so where the pointer is in the control's box is not where it is in the
 * page.
 */
function mount(time = '520ms', spread = '0'): HTMLButtonElement {
    const style = document.createElement('style');
    style.textContent = 'button .edge::after { content: ""; --ui-fx-flood: var(--spread); }';
    document.body.append(style);

    const control = document.createElement('button');
    control.innerHTML = 'Floods<span class="edge"></span>';
    control.style.cssText =
        'display: block; box-sizing: border-box; width: 100px; height: 40px; margin: 20px 0 0 30px';
    control.style.setProperty('--ui-fx-flood-enter', time);
    control.style.setProperty('--ui-fx-flood-focus', time);
    control.style.setProperty('--spread', spread);
    control.addEventListener('pointerenter', (event) => {
        flood(event, 'enter');
    });
    control.addEventListener('focus', (event) => {
        flood(event, 'focus');
    });
    document.body.append(control);

    return control;
}

/** The pointer come in over the control, or gone from it, at `x`, `y` in its own pixels. */
function point(
    control: HTMLElement,
    type: 'pointerenter' | 'pointerleave',
    x: number,
    y: number,
): void {
    const box = control.getBoundingClientRect();

    control.dispatchEvent(new PointerEvent(type, { clientX: box.left + x, clientY: box.top + y }));
}

/** The focus come to the control, or gone from it. */
function see(control: HTMLElement, type: 'focus' | 'blur'): void {
    control.dispatchEvent(new FocusEvent(type));
}

/** Where the circle's middle is, as the control was handed it. */
function middle(control: HTMLElement): readonly string[] {
    return ['x', 'y'].map((axis) => control.style.getPropertyValue(`--ui-fx-flood-${axis}`));
}

afterEach(() => {
    document.body.replaceChildren();
});

describe('the flood', () => {
    it('spreads from where the pointer came in and drains toward where it leaves, as parts of the box', () => {
        const control = mount();

        point(control, 'pointerenter', 5, 10);

        expect(middle(control), 'in').toEqual(['5%', '25%']);

        point(control, 'pointerleave', 80, 30);

        expect(middle(control), 'out').toEqual(['80%', '75%']);
    });

    it('holds the point to the box, past which a fast pointer is first seen', () => {
        const control = mount();

        point(control, 'pointerenter', -400, -7);

        expect(middle(control), 'before it').toEqual(['0%', '0%']);

        point(control, 'pointerleave', 900, 41);

        expect(middle(control), 'past it').toEqual(['100%', '100%']);
    });

    it('reads the point off the box as it is drawn, so a move that scales the control leaves it', () => {
        const control = mount();
        control.style.scale = '2';

        point(control, 'pointerenter', 60, 20);

        expect(middle(control)).toEqual(['30%', '25%']);
    });

    it('says once an arrival where the pointer left, and nothing of the next one', () => {
        const control = mount();

        point(control, 'pointerenter', 5, 10);
        point(control, 'pointerleave', 80, 30);

        // Not chosen any more: the arrival writes nothing, and neither does the leaving after it.
        control.style.setProperty('--ui-fx-flood-enter', '');
        point(control, 'pointerenter', 50, 20);
        point(control, 'pointerleave', 10, 0);

        expect(middle(control)).toEqual(['80%', '75%']);
    });

    it('spreads from the middle for the focus and drains back to it, wherever the pointer is', () => {
        const control = mount();

        point(control, 'pointerenter', 5, 10);
        point(control, 'pointerleave', 80, 30);
        see(control, 'focus');

        expect(middle(control), 'in').toEqual(['50%', '50%']);

        point(control, 'pointerenter', 5, 10);

        expect(middle(control), 'the pointer over it').toEqual(['5%', '25%']);

        see(control, 'blur');

        expect(middle(control), 'out').toEqual(['50%', '50%']);

        // Not chosen any more: once an arrival, as the pointer's is.
        control.style.setProperty('--ui-fx-flood-focus', '');
        point(control, 'pointerenter', 5, 10);
        see(control, 'focus');
        see(control, 'blur');

        expect(middle(control), 'nothing of the next one').toEqual(['5%', '25%']);
    });

    it('says nothing at the moment a sheet chose none for, and all it says at the other', () => {
        const focused = mount();
        focused.style.setProperty('--ui-fx-flood-enter', '');

        point(focused, 'pointerenter', 5, 10);
        point(focused, 'pointerleave', 80, 30);

        expect(middle(focused), "the pointer's, not chosen").toEqual(['', '']);

        see(focused, 'focus');

        expect(middle(focused), "the focus's").toEqual(['50%', '50%']);

        const pointed = mount();
        pointed.style.setProperty('--ui-fx-flood-focus', '');

        see(pointed, 'focus');
        see(pointed, 'blur');

        expect(middle(pointed), "the focus's, not chosen").toEqual(['', '']);
    });

    it('glides the middle back from where the pointer left it as the focus leaves', () => {
        const control = mount(undefined, '1');

        see(control, 'focus');
        point(control, 'pointerenter', 5, 10);
        control.removeAttribute('data-gliding');
        see(control, 'blur');

        expect(control.hasAttribute('data-gliding')).toBe(true);
    });

    it('glides the middle of a circle that shows, and moves one that does not at once', () => {
        const empty = mount();

        point(empty, 'pointerenter', 5, 10);

        expect(empty.hasAttribute('data-gliding'), 'an empty one').toBe(false);

        // Partway as the pointer leaves, so it goes from where it is to where it drains.
        empty.style.setProperty('--spread', '0.4');
        point(empty, 'pointerleave', 80, 30);

        expect(empty.hasAttribute('data-gliding'), 'one that shows').toBe(true);

        empty.style.setProperty('--spread', '0');
        point(empty, 'pointerenter', 5, 10);

        expect(empty.hasAttribute('data-gliding'), 'and an empty one again').toBe(false);
    });

    it.each([
        ['a sheet that chose no flood', ''],
        ['the collapse, which took its time to 0.01ms', '0.01ms'],
        ['a host who took its time to nothing', '0s'],
    ])('says nothing under %s', (_where, time) => {
        const control = mount(time, '1');

        point(control, 'pointerenter', 5, 10);
        point(control, 'pointerleave', 80, 30);
        see(control, 'focus');
        see(control, 'blur');

        expect(middle(control)).toEqual(['', '']);
        expect(control.hasAttribute('data-gliding')).toBe(false);
    });
});
