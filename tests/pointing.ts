/**
 * The pointer where the pointer engine hears it — `src/pointer.ts` — for a component's suite.
 *
 * **The engine follows an element once its observer has seen it on the window**, and hears the
 * pointer only from moves on the page. So a test waits for the observer's report before it moves
 * the pointer, and moves it by dispatching a move at the point it names rather than by driving it: a
 * driven pointer lands where the runner's scaled frame is drawn, off the point the test names.
 *
 * **A second reader is why it is a module**: the report arrives in a task of its own, after a frame,
 * and every component the engine follows has a suite that has to wait for it in the same way.
 */

import { follow } from '../src/pointer.js';

/**
 * Once the engine's observer has reported `target` as it is now, or an element handed to the engine
 * before it was. An observer of the test's own is reported to in the same task as the engine's, but
 * first, and with a microtask checkpoint between the two — measured in Chromium — so the engine's
 * report is in once that task is over.
 */
export async function seen(target: Element): Promise<void> {
    await new Promise<void>((resolve) => {
        const watcher = new IntersectionObserver(() => {
            watcher.disconnect();
            setTimeout(resolve, 0);
        });

        watcher.observe(target);
    });
}

/**
 * The pointer come over `target` at `x`, `y` in its own pixels once the engine has seen it, and a
 * frame let pass, after which the engine has written where the pointer is. A `pointerover` on it
 * first, as a real pointer arriving gives one, which has the engine read its sheet again: a test that
 * chose a theme or a time after the element was drawn did so with no action of a reader's. Both are
 * sent to `target`, as the platform sends them to what is under the pointer, since the engine reads
 * off their path what the pointer is on.
 */
export async function pointTo(target: Element, x: number, y: number): Promise<void> {
    await seen(target);

    const box = target.getBoundingClientRect();
    const at = { bubbles: true, composed: true, clientX: box.left + x, clientY: box.top + y };

    target.dispatchEvent(new PointerEvent('pointerover', at));
    target.dispatchEvent(new PointerEvent('pointermove', at));
    await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
            resolve();
        });
    });
}

/**
 * A light that follows the pointer, 10px square on the page under the middle of `box`, handed to the
 * engine: what a component's suite lays under a surface the component draws, to see it go out there.
 * Pointed at itself, so nothing on the event's path tells the engine of the surface but the component
 * that handed it over; and fixed, so it moves nothing the surface is placed by.
 */
export function lightUnder(box: DOMRect): HTMLElement {
    const light = document.createElement('div');

    light.style.cssText = `
        position: fixed; width: 10px; height: 10px; --ui-fx-follow: 240ms;
        left: ${String(box.left + box.width / 2 - 5)}px;
        top: ${String(box.top + box.height / 2 - 5)}px`;
    document.body.append(light);
    follow(light);

    return light;
}

/** How near the engine last said the pointer is to `element`: 1 over it, and 0 where it lights nothing. */
export function near(element: HTMLElement): number {
    return Number(element.style.getPropertyValue('--ui-fx-pointer-near'));
}

/** The pointer far off every light, and a frame let pass, so the engine lets go of each. */
export async function pointAway(): Promise<void> {
    document.dispatchEvent(new PointerEvent('pointermove', { clientX: -10000, clientY: -10000 }));
    await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
            resolve();
        });
    });
}
