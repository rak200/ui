/**
 * What plays once — RFC 0004's: an effect started at its moment, and over when it is, whatever the
 * pointer or the press does after it.
 *
 * **A sheet cannot start one alone.** What it draws under `:hover` or `:active` goes when they do,
 * and a click is over in about 100ms — RFC 0004's S7 — so the control is marked from here, its sheet
 * declares each effect's animation under the mark, and the mark goes once everything it started is
 * over. What moves, how far and on which token stay the sheet's, so the collapse reaches them.
 *
 * **Four moments, each with a mark of its own.** `data-enter`, as the pointer arrives. `data-focus`,
 * as the focus does: a sheet could start that one under `:focus-visible`, and it would be cut short
 * where the reader tabs on. `data-press`, as a press lands, for what leaves the control under the
 * pointer. And `data-click`, as the press is let go, on the click it made, for what takes the control
 * from under the pointer: turned edge-on as the press lands, a control is not there for the pointer
 * that lets go, so the click falls on the element round it, from where no browser follows a link or
 * opens the panel a trigger names — measured in the three engines, by a mouse and by a finger. Holding
 * the pointer on the control, which the platform calls capture, saves a mouse's click and loses a
 * finger's, and clicks a button let go of far outside it.
 *
 * **What a sheet has no way to is done for it.** It cannot measure, so the control's size is handed
 * over in `--ui-fx-width` and `--ui-fx-height`, for a turn as deep as the side it turns and a circle
 * as wide as the control. And nothing in a control is drawn under the control's own fill, so an
 * empty span is laid before it, `.wave`, under the moment's mark and for as long as it plays.
 *
 * **The sheet decides, and this only reads.** A component declares `--ui-fx-play-enter`,
 * `--ui-fx-play-focus`, `--ui-fx-play-press` and `--ui-fx-play-click` on its control, under the query
 * of each effect that moment starts, while it can be used, and the focus's while the reader can see
 * it. So it plays exactly what the sheet chose, and nothing in an engine without style queries; under
 * reduced motion the time is the collapse's 0.01ms, and nothing plays, where one frame of a turn begun
 * edge-on would blink the control away.
 *
 * Internal — it is not re-exported from `src/index.ts`.
 */

import { kinds, milliseconds } from './motion.js';

/** The time under which the collapse took the effects: reduced motion's 0.01ms, or none. */
const collapsed = 0.01;

/** The span each control's moment last laid, so one started over leaves the mark to the next. */
const laid = {
    enter: new WeakMap<HTMLElement, HTMLElement>(),
    focus: new WeakMap<HTMLElement, HTMLElement>(),
    press: new WeakMap<HTMLElement, HTMLElement>(),
    click: new WeakMap<HTMLElement, HTMLElement>(),
} as const;

/**
 * Whether `event` is a press landing: the pointer's primary button going down, or Space or Enter —
 * whose click holds no press but is the reader pressing the control all the same. A key held
 * repeats its down, which lands nothing more.
 */
export function landed(event: PointerEvent | KeyboardEvent): boolean {
    return event instanceof PointerEvent
        ? event.button === 0
        : !event.repeat && (event.key === ' ' || event.key === 'Enter');
}

/**
 * Plays, from the start, what the control's sheet starts at that moment: `enter` as the pointer
 * arrives, `focus` as the focus does, `press` as a press lands, `click` as it is let go. A moment that
 * comes while its last is still playing starts it over.
 */
export function play(control: HTMLElement, moment: 'enter' | 'focus' | 'press' | 'click'): void {
    const time = getComputedStyle(control).getPropertyValue(`${kinds.animated}play-${moment}`);

    if (!(milliseconds(time) > collapsed)) {
        return;
    }

    const mark = `data-${moment}`;
    const wave = document.createElement('span');

    wave.className = 'wave';
    wave.toggleAttribute(mark, true);

    for (const { style } of [control, wave]) {
        style.setProperty(`${kinds.animated}width`, `${String(control.offsetWidth)}px`);
        style.setProperty(`${kinds.animated}height`, `${String(control.offsetHeight)}px`);
    }

    control.removeAttribute(mark);

    // Asked with the mark off, so the platform sees it gone: an animation whose name never left the
    // element goes on from where it was rather than starting over.
    const playing = control.getAnimations({ subtree: true });

    control.toggleAttribute(mark, true);
    control.before(wave);
    laid[moment].set(control, wave);

    const started = [control, wave]
        .flatMap((element) => element.getAnimations({ subtree: true }))
        .filter((animation) => !playing.includes(animation));

    // Over when each has ended, or was cancelled, as a control taken off the page cancels its own.
    void Promise.allSettled(started.map(({ finished }) => finished)).then(() => {
        wave.remove();

        if (laid[moment].get(control) === wave) {
            control.removeAttribute(mark);
        }
    });
}
