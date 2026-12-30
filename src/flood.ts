/**
 * The flood — RFC 0004's: the hover colour spread over a button from where the pointer came in, and
 * drained toward where it leaves; or from the middle as the focus arrives, and back to it.
 *
 * **The sheet draws it, and this says where from.** The circle is a picture the sheet paints under the
 * label, by a registered number it runs from nothing to the whole of the button as the pointer rests
 * there, or the focus stays, and back as it leaves; what a sheet cannot know is the point, so it is
 * written here, as fractions of the button's box, once as the pointer comes in and once as it leaves.
 * Not followed between the two, so the circle's middle holds still while it grows. And held to the
 * box, since the first point a fast pointer is seen at outside it can be a long way off. The focus is
 * nowhere on the button, so it is the middle both ways, written all the same: the point the pointer
 * left last would be there otherwise.
 *
 * **A circle that shows glides to its new middle, and one that does not is moved at once.** The
 * pointer can leave before the button is full and come back before it is empty, and the circle caught
 * partway left one edge for the other between two frames; while an empty one, glided, set out from
 * where the pointer had left last — both measured for RFC 0004. So the button carries `data-gliding`
 * wherever the point is written over a circle that shows, and its sheet moves the middle there over
 * the time the circle takes.
 *
 * **The sheet decides, and this only reads.** A component declares the time the circle takes on its
 * control, `--ui-fx-flood-enter` and `--ui-fx-flood-focus`, under that moment's query, while it can be
 * used. So nothing is written for a moment the sheet chose none for, in an engine without style
 * queries, or under reduced motion, where the time is the collapse's and the button is full at once.
 *
 * Internal — it is not re-exported from `src/index.ts`.
 */

import { kinds, milliseconds } from './motion.js';

/** The time under which the collapse took the flood: reduced motion's 0.01ms, or none. */
const collapsed = 0.01;

/** Where `at` is along a side that starts at `start` and is `length` long, held to it. */
function along(at: number, start: number, length: number): string {
    return `${String(Math.max(0, Math.min(1, (at - start) / length)) * 100)}%`;
}

/** What takes away what each moment brought. */
const leaving = { enter: 'pointerleave', focus: 'blur' } as const;

/**
 * Moves the circle's middle to where the pointer is, or to the control's for the focus, gliding there
 * where the circle shows.
 */
function centre(event: PointerEvent | FocusEvent): void {
    const control = event.currentTarget as HTMLElement;
    const pointer = event instanceof PointerEvent;
    const { left, top, width, height } = control.getBoundingClientRect();

    // The one layer it is drawn on, walked as a list: asked for alone, it is typed as maybe absent.
    for (const edge of control.querySelectorAll('.edge')) {
        const spread = getComputedStyle(edge, '::after').getPropertyValue(`${kinds.animated}flood`);

        control.toggleAttribute('data-gliding', Number(spread) > 0);
    }

    control.style.setProperty(
        `${kinds.animated}flood-x`,
        pointer ? along(event.clientX, left, width) : '50%',
    );
    control.style.setProperty(
        `${kinds.animated}flood-y`,
        pointer ? along(event.clientY, top, height) : '50%',
    );
}

/**
 * The pointer arriving on a control, `enter`, or the focus, `focus`: has the flood spread from there,
 * and drain toward where the pointer leaves, or back to the middle, where the control's sheet chose it
 * for that moment.
 */
export function flood(event: PointerEvent | FocusEvent, moment: keyof typeof leaving): void {
    const control = event.currentTarget as HTMLElement;
    const time = getComputedStyle(control).getPropertyValue(`${kinds.animated}flood-${moment}`);

    if (milliseconds(time) > collapsed) {
        centre(event);
        control.addEventListener(leaving[moment], centre, { once: true });
    }
}
