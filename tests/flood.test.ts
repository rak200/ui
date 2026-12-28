import { afterEach, describe, expect, it } from 'vitest';
import { flood } from '../src/flood.js';

/**
 * A control 100px by 40px a sheet chose the flood for, over `time`, as a component's sheet hands it
 * over, with the layer the circle is drawn on, spread as far as `spread` has it. Laid away from the
 * page's corner, so where the pointer is in the control's box is not where it is in the page.
 */
function mount(time = '520ms', spread = '0'): HTMLButtonElement {
    const style = document.createElement('style');
    style.textContent = 'button .edge::after { content: ""; --ui-fx-flood: var(--spread); }';
    document.body.append(style);

    const control = document.createElement('button');
    control.innerHTML = 'Floods<span class="edge"></span>';
    control.style.cssText =
        'display: block; box-sizing: border-box; width: 100px; height: 40px; margin: 20px 0 0 30px';
    control.style.setProperty('--ui-fx-flood-time', time);
    control.style.setProperty('--spread', spread);
    control.addEventListener('pointerenter', flood);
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
        control.style.setProperty('--ui-fx-flood-time', '');
        point(control, 'pointerenter', 50, 20);
        point(control, 'pointerleave', 10, 0);

        expect(middle(control)).toEqual(['80%', '75%']);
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

        expect(middle(control)).toEqual(['', '']);
        expect(control.hasAttribute('data-gliding')).toBe(false);
    });
});
