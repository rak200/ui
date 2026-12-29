/**
 * The pointer engine — RFC 0004's: where the pointer is, for the lights that follow it.
 *
 * **A light comes in as the pointer nears, as it goes as the pointer leaves.** A component hands the
 * engine each element it draws a light that follows the pointer on — {@link followed} in its
 * template, or {@link follow} — and the engine follows one from the moment the pointer comes within
 * {@link reach} pixels of its box until it is that far off again, so each light rises over the
 * distance it fades over. Followed from its `pointerover`, a light came on only once the pointer was
 * over the element, and at its full strength.
 *
 * **It measures only the elements that draw a light.** An observer keeps the elements handed over
 * that are on the window, the only ones the pointer can be near, and the engine reads whether each
 * one's sheet chose a light that follows the pointer, keeping the answer for {@link kept}
 * milliseconds. Each frame the pointer moved in, or the page scrolled or resized under it, it
 * measures the elements that draw one, and only then writes each the pointer is near: where the
 * pointer is, in the element's own pixels and as a fraction of the way from its middle to its edges,
 * and how near it is. Every read comes before every write, so no write lays the page out again for
 * the next read. Where no sheet chose a light, as under the default theme, it measures no box, and
 * reads each sheet once a second while the pointer moves.
 *
 * **An answer is kept a second because nothing says when it changes.** A theme switched, an effect
 * chosen, a control disabled, the reader's setting for reduced motion: nothing tells a page that a
 * sheet chose otherwise, and a script can do any of them with no action of the reader's. So a light
 * chosen meanwhile is followed, and one taken away let go of, within a second, and at once for an
 * element that comes onto the window or that the pointer comes over, whose sheet is read again then.
 * Kept for good, an answer read under one theme outlived the switch to another: the lights a theme
 * chose followed the pointer under one that chose none.
 *
 * **Nothing behind a modal dialog takes a light.** While one is open the platform makes the rest of
 * the page inert, so a pointer event reaches the dialog or what it holds: one over the backdrop is
 * the dialog's, and an inert element is passed over. The dialog is on the path of every move, and
 * of the `pointerover` each engine sends as it opens under a pointer that has not moved — measured
 * in Chromium, Firefox and WebKit. So the engine lights only what is drawn in that dialog, across
 * the slots and shadow roots between, and lets go of what it lit behind. Measured by distance
 * alone, a control behind the dialog lit as the pointer passed over the backdrop near it.
 *
 * **Nothing a surface covers takes a light.** A menu's panel, a popover's, a tip, a toast and the
 * list of a select lie over the page and leave it live, so an element under one was as near the
 * pointer as before, and under Glass its light showed through: a field's changed 14 to 50% of the
 * pixels of the surface over it, with the pointer on the surface and with it 8px beside it alike —
 * measured in Chromium. So a component hands the engine each surface it lays over the page, with
 * {@link cover}, and an element takes no light while one lies over the pixel of it nearest the
 * pointer. That takes the light of what is under a surface, wherever the pointer is, and leaves it
 * to what stands beside one, its trigger first, since the pointer may be on its way back there. A
 * popover the page opens itself is one while the pointer is over it, when it is on the event's path:
 * nothing else tells the engine of it.
 *
 * **The sheet decides, and this only reads.** A component declares `--ui-fx-follow` on the element,
 * a duration, under the queries of the lights it draws, where the pointer can hover and the control
 * can be used. So nothing follows a pointer that cannot hover, or a control that cannot be used, and
 * under reduced motion the duration is the collapse's and nothing follows: the engine reads no other
 * duration, so it finds the collapse in this one, never in the media query.
 *
 * Internal — it is not re-exported from `src/index.ts`.
 */

import { noChange } from 'lit';
import { Directive, directive, type ElementPart } from 'lit/directive.js';
import { kinds, milliseconds } from './motion.js';
import { drawnIn } from './reach.js';

/** How far from an element the pointer is near it, in pixels: its light comes in and goes over this. */
const reach = 96;

/** The time under which the collapse took the following: reduced motion's 0.01ms, or none. */
const collapsed = 0.01;

/** The elements handed over that are on the window: the only ones the pointer can be near. */
const around = new Set<HTMLElement>();

/**
 * The elements followed now, which the pointer was near at the last frame. Held weakly, so one taken
 * off the page while it was followed goes with the page, and is let go of as it comes back.
 */
const following = new WeakSet<HTMLElement>();

/** How long an answer read off a sheet is kept, in milliseconds: a reading, and so no token. */
const kept = 1000;

/** Whether each element's sheet chose a light that follows the pointer, as last read. */
const known = new WeakMap<HTMLElement, boolean>();

/** When each element's sheet was last read, on the page's clock. */
const read = new WeakMap<HTMLElement, number>();

/** Where the pointer was last, across, in the page's pixels: near nothing until it moves. */
let x = Number.NEGATIVE_INFINITY;

/** Where the pointer was last, down. */
let y = Number.NEGATIVE_INFINITY;

/** Whether a frame is already asked for, so a frame writes once however many moves it follows. */
let pending = false;

/** The surfaces handed over that are on the window: each one open, and each select drawn there. */
const over = new Set<Element>();

/**
 * Where the pointer can reach a light: the modal dialog on the path of the last pointer event,
 * which leaves the rest of the page inert behind its backdrop, or the whole page.
 */
let scope: Element = document.documentElement;

/**
 * The surface the pointer is on, by the path of the last pointer event: one handed over, or a popover
 * the page opened itself. Or the page, which covers nothing, since everything is drawn in it.
 */
let topmost: Element = document.documentElement;

/**
 * Reads off `event`'s path where the pointer can reach, into the modal dialog on it or anywhere, and
 * the surface it is on. The innermost surface is the one: a toaster is a popover round its toasts,
 * and covers nothing where it holds none.
 */
function reached(event: PointerEvent): void {
    const path = event.composedPath().filter((target) => target instanceof Element);

    scope = path.find((target) => target.matches(':modal')) ?? document.documentElement;
    topmost =
        path.find((target) => over.has(target) || target.matches(':popover-open')) ??
        document.documentElement;
}

/**
 * Whether `element` is drawn in `container`, or is it, across every slot and shadow root between.
 * The step is the loop's own, as the walk in `src/reach.ts` keeps its own.
 */
function drawnWithin(element: Element, container: Element): boolean {
    for (let node: unknown = element; node instanceof Element; node = drawnIn(node)) {
        if (node === container) {
            return true;
        }
    }

    return false;
}

/** What `element` is drawn on: the popover or the modal dialog that holds it, or the page. */
function layer(element: Element): Element {
    for (let node: unknown = element; node instanceof Element; node = drawnIn(node)) {
        if (node.matches(':popover-open, :modal')) {
            return node;
        }
    }

    return document.documentElement;
}

/** A number held between two others. */
function between(value: number, least: number, most: number): number {
    return Math.max(least, Math.min(most, value));
}

/** How far a point is outside `box`, in pixels: nothing in it and on its edge. */
function outside(box: DOMRect, across: number, down: number): number {
    return Math.hypot(
        Math.max(box.left - across, 0, across - box.right),
        Math.max(box.top - down, 0, down - box.bottom),
    );
}

/**
 * The surfaces open over the page now: each handed over that is on the window, and the one the
 * pointer is on. A select is one only while its list is open, when its first choice is drawn; a
 * select of several choices draws them in the control, and opens no list.
 */
function opened(): readonly Element[] {
    return [...new Set([...over, topmost])].filter(
        (surface) =>
            !(surface instanceof HTMLSelectElement) ||
            (!surface.multiple && surface.firstElementChild?.checkVisibility() === true),
    );
}

/**
 * Whether `surface` lies over a point: where its box holds it, or for a select, where its list does.
 *
 * **The list is asked of the platform**, which draws it and gives no element to measure, under the
 * control in one engine and on the side with more room in another. What the platform finds at the
 * point is a choice, a group or the select itself, for the padding round them; and the select is
 * also what it finds in the control, which is no surface. Asked only while the list is open: to find
 * what is at a point costs Chromium from 40µs to 0.8ms by the size of the page, where a box costs
 * 1µs — measured.
 */
function lies(surface: Element, across: number, down: number): boolean {
    const held = outside(surface.getBoundingClientRect(), across, down) === 0;

    return surface instanceof HTMLSelectElement
        ? !held &&
              surface.contains((surface.getRootNode() as ShadowRoot).elementFromPoint(across, down))
        : held;
}

/**
 * Whether one of `surfaces` lies over the pixel of `element` nearest the pointer, a pixel in from the
 * edge of its `box`, so one that only touches it covers nothing.
 *
 * **Not one it is drawn in, nor one on a layer other than its own**: a control in a dialog or in a
 * popover's panel lies over the toast behind it, whose box says nothing of which is on top.
 */
function covered(element: Element, box: DOMRect, surfaces: readonly Element[]): boolean {
    const across = between(x, box.left + 1, box.right - 1);
    const down = between(y, box.top + 1, box.bottom - 1);

    return surfaces.some(
        (surface) =>
            lies(surface, across, down) &&
            !drawnWithin(element, surface) &&
            drawnWithin(surface, layer(element)),
    );
}

/**
 * Whether `element`'s sheet chose a light that follows the pointer: as last read, or read now where
 * it was never read, or not for {@link kept} milliseconds.
 */
function draws(element: HTMLElement): boolean {
    const now = performance.now();

    if (now - (read.get(element) ?? Number.NEGATIVE_INFINITY) >= kept) {
        known.set(
            element,
            milliseconds(getComputedStyle(element).getPropertyValue(`${kinds.animated}follow`)) >
                collapsed,
        );
        read.set(element, now);
    }

    return known.get(element) === true;
}

/** How near the pointer is to `box`: 1 over it, less the further out, nothing {@link reach} away. */
function nearness(box: DOMRect): number {
    return Math.max(0, 1 - outside(box, x, y) / reach);
}

/** An element as a frame measured it. */
interface Measured {
    /** Where it is drawn, in the page's pixels, whatever a transform makes of its size. */
    readonly box: DOMRect;
    /** How wide it is in its own, which no transform changes. */
    readonly width: number;
    /** How tall. */
    readonly height: number;
    /** How near the pointer is to it. */
    readonly near: number;
}

/**
 * Hands `element` how near the pointer is, and where it is from its box: in the element's own pixels,
 * since a light is drawn in those and a transform enlarges it with the element. In the page's, on a
 * button zoomed by a twentieth, it was drawn that much further from the button's start than the
 * pointer was: 29px on one 600px wide. And how wide and tall it is, under the names `src/play.ts`
 * hands them over by, since a turn is seen from as far off as the side it turns is long, and a sheet
 * cannot measure.
 */
function write(element: HTMLElement, { box, width, height, near }: Measured): void {
    element.style.setProperty(`${kinds.animated}pointer-near`, String(near));
    element.style.setProperty(
        `${kinds.animated}pointer-nx`,
        String(between((x - box.left - box.width / 2) / (box.width / 2), -1, 1)),
    );
    element.style.setProperty(
        `${kinds.animated}pointer-ny`,
        String(between((y - box.top - box.height / 2) / (box.height / 2), -1, 1)),
    );
    element.style.setProperty(
        `${kinds.animated}pointer-x`,
        `${String((x - box.left) * (width / box.width))}px`,
    );
    element.style.setProperty(
        `${kinds.animated}pointer-y`,
        `${String((y - box.top) * (height / box.height))}px`,
    );
    element.style.setProperty(`${kinds.animated}width`, `${String(width)}px`);
    element.style.setProperty(`${kinds.animated}height`, `${String(height)}px`);
}

/**
 * Measures each element on the window that draws a light, and each that drew one at the last frame,
 * then writes each the pointer is near, and once more each it has gone far enough from, or whose
 * light was taken away or covered, which it lets go of. The surfaces open are read once, and only
 * where the pointer is near something one could cover.
 */
function frame(): void {
    pending = false;

    const measured = new Map<HTMLElement, Measured>();
    let surfaces: readonly Element[] | undefined;

    for (const element of around) {
        const chosen = draws(element);

        if (chosen || following.has(element)) {
            const box = element.getBoundingClientRect();
            const near = chosen && drawnWithin(element, scope) ? nearness(box) : 0;

            measured.set(element, {
                box,
                width: element.offsetWidth,
                height: element.offsetHeight,
                near: near > 0 && covered(element, box, (surfaces ??= opened())) ? 0 : near,
            });
        }
    }

    for (const [element, found] of measured) {
        if (found.near > 0) {
            following.add(element);
            write(element, found);
        } else if (following.delete(element)) {
            write(element, found);
        }
    }
}

/** Asks for a frame, unless one is asked for already. */
function schedule(): void {
    if (!pending) {
        pending = true;
        requestAnimationFrame(frame);
    }
}

/** Where the pointer moved to, and where it can reach from there. */
function moved(event: PointerEvent): void {
    reached(event);
    x = event.clientX;
    y = event.clientY;
    schedule();
}

/**
 * Has what the sheet chose read again, at the next frame, for each element the pointer has come
 * over, and reads where the pointer can reach from there. It asks for that frame itself: a modal
 * dialog opened under a pointer that has not moved sends this with no move, and the frame lets go
 * of what was lit behind it.
 */
function entered(event: PointerEvent): void {
    reached(event);

    for (const target of event.composedPath()) {
        read.delete(target as HTMLElement);
    }

    schedule();
}

/**
 * Keeps {@link around} to the elements on the window, reading again what the sheet chose for each
 * that comes onto it, and draws from there, so one that comes onto it under a pointer that has not
 * moved is followed as it arrives.
 */
function observed(entries: readonly IntersectionObserverEntry[]): void {
    for (const { target, isIntersecting } of entries) {
        if (isIntersecting) {
            read.delete(target as HTMLElement);
            around.add(target as HTMLElement);
        } else {
            around.delete(target as HTMLElement);
        }
    }

    schedule();
}

/** The one observer every element handed over is observed by. */
const observer = new IntersectionObserver(observed);

/**
 * Keeps {@link over} to the surfaces on the window, and draws from there: what one covers lets go as
 * it opens, and lights again once it has gone, under a pointer that has not moved.
 */
function laid(entries: readonly IntersectionObserverEntry[]): void {
    for (const { target, isIntersecting } of entries) {
        if (isIntersecting) {
            over.add(target);
        } else {
            over.delete(target);
        }
    }

    schedule();
}

/** The one observer every surface handed over is observed by. */
const watcher = new IntersectionObserver(laid);

/**
 * Hands the engine a surface a component lays over the page, so nothing it covers takes a light while
 * it is open: a panel, a tip or a toast, or a select, for the list it opens. Handed over once, as it
 * is made, whether it is open or not, and a second call adds nothing: a surface that is closed is not
 * drawn, so the observer keeps it off the window.
 */
export function cover(surface: Element): void {
    watcher.observe(surface);
}

/**
 * Follows the pointer for `element` from as it comes within {@link reach} pixels of its box, where
 * its sheet chose a light that follows it. A component hands it each element it draws such a light
 * on, and a second call adds nothing: an element observed twice is observed once, and a listener
 * added twice is one. The engine's own listeners go on the page with the first. A scroll is heard
 * capturing, so a column's own, which does not reach the window, is heard too. And a click, which
 * opens and closes a select's list, since the platform says neither.
 */
export function follow(element: HTMLElement): void {
    observer.observe(element);
    document.addEventListener('pointermove', moved);
    document.addEventListener('pointerover', entered);
    document.addEventListener('click', schedule);
    addEventListener('scroll', schedule, true);
    addEventListener('resize', schedule);
}

/** Hands the engine the element it is written on, each time the template it is in is drawn. */
class Follow extends Directive {
    /** Nothing, which nothing reads. */
    override render(): void {
        // An element's directive is drawn by update(), which never asks this for anything.
    }

    /** Follows the element, which adds nothing once it is followed. */
    override update(part: ElementPart): typeof noChange {
        follow(part.element as HTMLElement);

        return noChange;
    }
}

/**
 * Follows the element it is written on, as {@link follow} does — `<span ${followed()}>` — so a
 * component hands over an element its template draws as the template draws it.
 */
export const followed = directive(Follow);
