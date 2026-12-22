/**
 * Where the focus starts in a surface that takes it in as it opens — internal: a `<ui-dialog>`, and
 * a `<ui-popover>` that is a dialog. #492
 *
 * **It starts where Tab would first stop**, in the order things are drawn: through what each slot
 * was given and each component's shadow root, past what is written out of the tab order and past a
 * radio whose group has another checked. Where Tab stops at each of those was measured, and Chromium
 * 153, Firefox 155 and WebKit 26.5 agree.
 *
 * **The platform says what takes the focus**, by taking it or not: only what Tab could stop at is
 * asked, and a disabled control, a link with no address or anything hidden refuses, so the walk goes
 * on past it. It is read off the element's own tree, since `:focus` matches no frame, and nothing at
 * all while the reader is in another window.
 *
 * Internal — it is not re-exported from `src/index.ts`.
 */

/**
 * What an element draws, in order: what a slot was given, or falls back to; else what its shadow
 * root holds, or it does. Gone through from each to the next, since the `children` of a form with a
 * field of that name is the field, and a dialog of 2000 elements took up to half as long again to
 * open where `childNodes` read their text too, measured.
 */
function drawn(element: Element): Element[] {
    if (element instanceof HTMLSlotElement) {
        return element.assignedElements({ flatten: true });
    }

    const held: Element[] = [];

    for (
        let each = (element.shadowRoot ?? element).firstElementChild;
        each !== null;
        each = each.nextElementSibling
    ) {
        held.push(each);
    }

    return held;
}

/** Whether `test` holds for one of `elements` or of what they draw, each asked before what it draws. */
function some(elements: Iterable<Element>, test: (element: Element) => boolean): boolean {
    return Array.from(elements).some((element) => test(element) || some(drawn(element), test));
}

/** Whether an element has the focus, in its own tree. */
function focused(element: Element): boolean {
    return (element.getRootNode() as ShadowRoot).activeElement === element;
}

/** Asks an element to take the focus, and says whether it did. */
function takes(element: Element): boolean {
    (element as HTMLElement).focus();

    return focused(element);
}

/**
 * Whether an element is a radio Tab passes by for the one checked in its group: the radios of its
 * name, in its form and its tree. One with no name is in no group.
 */
function outranked(element: Element): boolean {
    const { form, name } = element as HTMLInputElement;
    const root = element.getRootNode() as ShadowRoot;

    return (
        element.matches('input[type="radio"]:not(:checked)') &&
        name !== '' &&
        Array.from(root.querySelectorAll<HTMLInputElement>('input[type="radio"]:checked')).some(
            (checked) => checked.name === name && checked.form === form,
        )
    );
}

/**
 * Whether Tab could stop at an element itself: at a `tabIndex` of its own, or an editable one,
 * which reads -1 in the three engines, and of a group of radios at the one checked. A box that
 * scrolls reads -1 too and is passed by, since Tab stops at one in Chromium and Firefox alone.
 */
function stops(element: Element): boolean {
    const { tabIndex, isContentEditable } = element as HTMLElement;

    return (tabIndex >= 0 || isContentEditable) && !outranked(element);
}

/**
 * Focuses the first of `elements`, or of what they draw, that Tab would stop at, and says whether
 * one took the focus.
 */
export function enter(elements: Iterable<Element>): boolean {
    return Array.from(elements).some((element) => {
        // Written out of the tab order, a component takes all it draws and was given out with it,
        // where any other element is passed by alone.
        if (Number(element.getAttribute('tabindex')) < 0) {
            return element.shadowRoot === null && enter(drawn(element));
        }

        return (stops(element) && takes(element)) || enter(drawn(element));
    });
}

/**
 * Whether an element is marked `autofocus` and took the focus: a component at the first stop it
 * draws, and any other itself, as a heading with `tabindex="-1"` does.
 */
function marked(element: Element): boolean {
    return (
        element.hasAttribute('autofocus') &&
        (enter(element.shadowRoot?.children ?? []) || takes(element))
    );
}

/** Whether an element is a component that has yet to draw, its shadow root holding nothing. */
function undrawn(element: Element): boolean {
    return element.shadowRoot?.hasChildNodes() === false;
}

/**
 * Moves the focus from a surface that has just taken it to where it starts inside: the first
 * element marked `autofocus` that takes it, else the first Tab would stop at. The surface keeps it
 * where nothing does.
 *
 * **A frame later where something in it has yet to draw**, as what joins the page along with the
 * surface has: a component draws after the surface does, and until then has no control to take the
 * focus, which went to one further on. It is moved then only from the surface, so a page that has
 * put it somewhere meanwhile is left alone.
 */
export function start(surface: Element): void {
    const move = (): void => {
        if (focused(surface) && !some(surface.children, marked)) {
            enter(surface.children);
        }
    };

    if (some(surface.children, undrawn)) {
        requestAnimationFrame(move);
    } else {
        move();
    }
}
