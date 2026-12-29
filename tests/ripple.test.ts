import { afterEach, describe, expect, it } from 'vitest';
import { spread } from '../src/ripple.js';

/**
 * A control 100px by 40px a sheet chose the ripple for, at a press, as the pointer arrives and as the
 * focus does, each over a time of its own, as a component's sheet hands them over, with the layer the circle is drawn
 * on. Laid away from the page's corner, so where it was pressed in its own box is not where it was
 * pressed in the page.
 */
function mount(
    press = '520ms',
    curve = 'linear',
    enter = '300ms',
    focus = '400ms',
): HTMLButtonElement {
    const style = document.createElement('style');
    style.textContent = 'button::after { content: ""; }';
    document.body.append(style);

    const control = document.createElement('button');
    control.textContent = 'Ripples';
    control.style.cssText =
        'display: block; box-sizing: border-box; width: 100px; height: 40px; margin: 20px 0 0 30px';
    control.style.setProperty('--ui-fx-ripple-press', press);
    control.style.setProperty('--ui-fx-ripple-enter', enter);
    control.style.setProperty('--ui-fx-ripple-focus', focus);
    control.style.setProperty('--ui-fx-ripple-curve', curve);

    for (const [type, moment] of [
        ['pointerdown', 'press'],
        ['keydown', 'press'],
        ['pointerenter', 'enter'],
        ['focus', 'focus'],
    ] as const) {
        control.addEventListener(type, (event) => {
            spread(event, moment);
        });
    }

    document.body.append(control);

    return control;
}

/** The pointer pressed on the control, or come in over it, at `x`, `y` in its own pixels. */
function point(
    control: HTMLElement,
    x: number,
    y: number,
    type: 'pointerdown' | 'pointerenter' = 'pointerdown',
): void {
    const box = control.getBoundingClientRect();

    control.dispatchEvent(new PointerEvent(type, { clientX: box.left + x, clientY: box.top + y }));
}

/** The circles running on the control. */
function ripples(control: HTMLElement): Animation[] {
    return control.getAnimations({ subtree: true });
}

/** Where the circle starts, as the control was handed it. */
function start(control: HTMLElement): readonly string[] {
    return ['x', 'y'].map((axis) => control.style.getPropertyValue(`--ui-fx-ripple-${axis}`));
}

/** How far the circle has spread on the layer it is drawn on. */
function spreadTo(control: HTMLElement): string {
    return getComputedStyle(control, '::after').getPropertyValue('--ui-fx-ripple');
}

afterEach(() => {
    for (const animation of document.getAnimations()) {
        animation.cancel();
    }

    document.body.replaceChildren();
});

describe('the ripple', () => {
    it('spreads from where the pointer was pressed, as fractions of the box', () => {
        const control = mount();

        point(control, 30, 10);

        expect(start(control)).toEqual(['30%', '25%']);
        expect(control.hasAttribute('data-ripple'), 'marked while it spreads').toBe(true);
        expect(
            ripples(control).map((animation) => (animation.effect as KeyframeEffect).pseudoElement),
            'one circle, on the layer it is drawn on',
        ).toEqual(['::after']);
    });

    it('reads the point off the box as it is drawn, so a press that scales the control leaves it', () => {
        const control = mount();
        control.style.scale = '0.5';

        const box = control.getBoundingClientRect();

        control.dispatchEvent(
            new PointerEvent('pointerdown', {
                bubbles: true,
                button: 0,
                clientX: box.left + box.width * 0.3,
                clientY: box.top + box.height * 0.25,
            }),
        );

        expect(start(control)).toEqual(['30%', '25%']);
    });

    it('spreads from the middle for a key', () => {
        const control = mount();

        control.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }));

        expect(start(control)).toEqual(['50%', '50%']);
        expect(ripples(control)).toHaveLength(1);
    });

    it('spreads from where the pointer came in, over the time that moment is handed', () => {
        const control = mount();

        point(control, 0, 30, 'pointerenter');

        expect(start(control)).toEqual(['0%', '75%']);
        expect(control.hasAttribute('data-ripple'), 'marked the same way').toBe(true);
        expect(ripples(control).map(({ effect }) => effect?.getTiming().duration)).toEqual([300]);
    });

    it('spreads from the middle as the focus arrives, over the time that moment is handed', () => {
        const control = mount();

        control.focus();

        expect(start(control)).toEqual(['50%', '50%']);
        expect(control.hasAttribute('data-ripple'), 'marked the same way').toBe(true);
        expect(ripples(control).map(({ effect }) => effect?.getTiming().duration)).toEqual([400]);
    });

    it('spreads as the focus arrives alone where that is the moment the sheet chose it for', () => {
        const control = mount('', 'linear', '');

        point(control, 30, 10);
        point(control, 30, 10, 'pointerenter');

        expect(ripples(control)).toEqual([]);

        control.focus();

        expect(ripples(control)).toHaveLength(1);
    });

    it.each([
        ['press', '520ms', '', ['pointerdown', 'pointerenter']],
        ['arrival', '', '300ms', ['pointerenter', 'pointerdown']],
    ] as const)(
        'spreads at the %s alone where that is the moment the sheet chose it for',
        (_moment, press, enter, [chosen, other]) => {
            const control = mount(press, 'linear', enter);

            point(control, 30, 10, other);

            expect(ripples(control)).toEqual([]);

            point(control, 30, 10, chosen);

            const [circle] = ripples(control);

            expect(circle?.playState).toBe('running');

            // The other moment, which spreads nothing, leaves the circle spreading.
            point(control, 75, 30, other);

            expect(ripples(control)).toEqual([circle]);
            expect(start(control)).toEqual(['30%', '25%']);
        },
    );

    it('runs from a point to the farthest corner over the time and on the curve it is handed', () => {
        const control = mount('400ms', 'ease-in');

        point(control, 30, 10);

        const [circle] = ripples(control);

        expect(circle?.effect?.getTiming()).toMatchObject({ duration: 400, easing: 'ease-in' });

        circle?.pause();

        if (circle !== undefined) {
            circle.currentTime = 0;
        }

        expect(spreadTo(control), 'a point').toBe('0');

        circle?.finish();

        // Over, and back at rest where the property rests: spread, and faded to nothing.
        expect(spreadTo(control), 'at rest').toBe('1');
    });

    it('spreads halfway at half its time on a straight curve', () => {
        const control = mount();

        point(control, 30, 10);

        const [circle] = ripples(control);

        circle?.pause();

        if (circle !== undefined) {
            circle.currentTime = 260;
        }

        expect(spreadTo(control)).toBe('0.5');
    });

    it.each([
        ['a sheet that chose no ripple', ''],
        ['the collapse, which took its time to 0.01ms', '0.01ms'],
        ['a host who took its time to nothing', '0s'],
    ])('spreads nothing under %s', (_where, time) => {
        const control = mount(time);

        point(control, 30, 10);

        expect(ripples(control)).toEqual([]);
        expect(control.hasAttribute('data-ripple')).toBe(false);
        expect(start(control)).toEqual(['', '']);
    });

    it('starts over from a press that lands while it is spreading, and keeps the mark', async () => {
        const control = mount();

        point(control, 30, 10);

        const [first] = ripples(control);
        // Read before it is given up: a cancelled animation hands out a new promise.
        const ending = first?.finished;

        point(control, 75, 30);

        expect(first?.playState, 'the first given up').toBe('idle');
        expect(ripples(control)).toHaveLength(1);
        expect(start(control)).toEqual(['75%', '75%']);

        // The first's end, a cancellation, has come and gone.
        await ending?.catch(() => undefined);

        expect(control.hasAttribute('data-ripple')).toBe(true);
    });

    it('takes the mark off once the circle has spread', async () => {
        const control = mount();

        point(control, 30, 10);

        const [circle] = ripples(control);

        circle?.finish();
        await circle?.finished;

        expect(control.hasAttribute('data-ripple')).toBe(false);
    });

    it('takes the mark off where something else cancels the circle', async () => {
        const control = mount();

        point(control, 30, 10);

        const [circle] = ripples(control);
        const ending = circle?.finished;

        circle?.cancel();
        await ending?.catch(() => undefined);

        expect(control.hasAttribute('data-ripple')).toBe(false);
    });
});
