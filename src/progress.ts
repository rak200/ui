import { LitElement, css, html, nothing, unsafeCSS, type TemplateResult } from 'lit';
import { reference } from './reference.js';
import { styled } from './styled.js';

/**
 * How long the indeterminate band takes to cross the track, and the spinner to turn once, in
 * seconds. **Neither is a token**, for the reason `src/toast.ts` gives its dwell: the token sheet
 * takes every `--ui-duration-*` to nothing under reduced motion, and a loop whose motion is the
 * message would stop, or spin at once, for the reader who asked for less movement. RFC 0013 settled
 * what that reader sees instead: the same loop, {@link slower} times slower.
 */
const period = { cross: 1.4, turn: 0.9 } as const;

/**
 * How many times slower the loop runs under less motion — RFC 0013's reading, chosen over a band
 * that fades, which fell under 3:1 against the track at its faintest.
 */
const slower = 3;

/** A period in seconds, as CSS writes it. */
function seconds(value: number): string {
    return `${String(value)}s`;
}

/**
 * The label above the element and the track under it, as a field draws its label above its
 * control, and the fill both elements draw on an element of their own.
 *
 * **The fill is the component's, not the engine's.** Each engine paints the value through
 * pseudo-elements of its own family — `::-webkit-progress-value` and `::-moz-progress-bar` among
 * them — and a selector list naming both families is dropped whole by an engine that knows one,
 * measured. Firefox lays its bar out rather than styling it, so a fill painted there jumps where
 * the other two would move it. So the engine's bar is drawn in nothing, over the track the element
 * still draws, and the fill is a box of the component's over it, as wide as the share it writes and
 * hidden from the tree, which hears the element. RFC 0013 settled it.
 */
const shared = css`
    :host {
        display: grid;
        gap: calc(${reference('--ui-space')} / 2);
        color: ${reference('--ui-color-text')};
        font-family: ${reference('--ui-font')};
    }

    /* The track's extent is what the share is read against, and the muted surface it is drawn in
       all but vanishes beside the page — 1.03 to 1.52:1 across the palettes, measured. So it is
       edged in a field's boundary colour, which clears 3:1 on one side of it, as WCAG 1.4.11 asks
       of what a reader needs to see to understand the value. */
    .track {
        position: relative;
        border-radius: ${reference('--ui-radius')};
        overflow: hidden;
        outline: 1px solid ${reference('--ui-color-border')};
        outline-offset: -1px;
    }

    progress,
    meter {
        appearance: none;
        display: block;
        box-sizing: border-box;
        inline-size: 100%;
        block-size: calc(${reference('--ui-space')} * 0.75);
        margin: 0;
        border: 0;
        border-radius: inherit;
        background: ${reference('--ui-color-surface-muted')};
    }

    /* The fill: as wide as the share the component writes, from the inline start. */
    .fill {
        position: absolute;
        inset-block: 0;
        inset-inline-start: 0;
        inline-size: var(--ui-fx-fill, 0%);
        border-radius: inherit;
        pointer-events: none;
    }
`;

/**
 * Forced colours keep the track's edge and draw the fill in the highlight, the colour the mode keeps
 * for what is chosen, since every colour of the component's is forced away. Adopted after each
 * component's own sheet, and weighing what a meter's region weighs, so it outweighs the fill's
 * colour in both.
 */
const forced = css`
    @media (forced-colors: active) {
        .track {
            outline-color: CanvasText;
        }

        .track > .fill {
            forced-color-adjust: none;
            background: Highlight;
        }
    }
`;

/** The share of a range `value` stands at, from 0 to 1, and 0 where the range is empty. */
function share(value: number, min: number, max: number): number {
    return max > min ? Math.min(1, Math.max(0, (value - min) / (max - min))) : 0;
}

/** The fill's width for a share, as the fill reads it, and none written where there is no share. */
function width(part: number | null): Readonly<Record<string, string>> {
    return { '--ui-fx-fill': part === null ? '' : `${String(part * 100)}%` };
}

/**
 * Whether a number a host wrote is one the platform would take, rather than none or a slip: a
 * none, as much as a NaN or an infinity, is not finite.
 */
function finite(value: number | null | undefined): value is number {
    return Number.isFinite(value);
}

/** The shapes a progress can be drawn in. */
export type ProgressShape = 'bar' | 'round';

/**
 * A progress: how far a task has got, as the platform's `<progress>` says it, beside its label.
 *
 * It renders the element and its `<label for>` in one shadow root, as every field here renders its
 * control, so the label names it and both ends of the reference are in one tree. **A progress with
 * no `value` is indeterminate**, as `<progress>` is: work goes on, and how much is left is not known.
 * A band of the accent crosses the track toward the inline end, and `shape="round"` draws it as a
 * spinner instead, a ring turning beside the label, its stroke an icon's, so it stands in a line of
 * text as a glyph does. A progress with a value is a bar, whatever its shape: a spinner says
 * nothing of how far.
 *
 * **The indeterminate loop is the component's drawing, not an effect**, RFC 0013's: its motion is
 * the message, so the collapse does not stop it, and under less motion the band crosses three times
 * slower and the spinner turns three times slower. It reads the collapse off the count the collapse
 * takes to one, as the toast's ring does, and the reader's setting off the media query as well,
 * which is how an engine with no container style query reaches it — Firefox before 151.
 *
 * It takes no effect of RFC 0004's catalogue: a moment of its own, the value's glide, is RFC 0013's,
 * in a pull request of its own.
 *
 * @example
 * ```html
 * <ui-progress label="Uploading the statements" value="0.4"></ui-progress>
 * <ui-progress label="Checking the archive" shape="round"></ui-progress>
 * ```
 */
export class UiProgress extends LitElement {
    /** The styles its shadow root adopts. */
    static override readonly styles = [
        shared,
        css`
            /* The engine's own bar, drawn in nothing: the fill is the component's. Each family's
               rule stands alone, since a selector list with a pseudo-element an engine does not
               know is dropped whole. */
            progress::-webkit-progress-bar {
                background: transparent;
            }

            progress::-webkit-progress-value {
                background: transparent;
            }

            progress::-moz-progress-bar {
                background: transparent;
            }

            .fill {
                background: ${reference('--ui-color-accent')};
            }

            /* No value: a stretch of the accent crossing the track toward the inline end, which
               says work goes on without saying how much is left. */
            progress:indeterminate + .fill {
                inline-size: 30%;
                animation: ui-progress-cross ${unsafeCSS(seconds(period.cross))} linear infinite;
            }

            :host(:dir(rtl)) progress:indeterminate + .fill {
                animation-name: ui-progress-cross-rtl;
            }

            @keyframes ui-progress-cross {
                from {
                    translate: -100% 0;
                }

                to {
                    translate: calc(100% / 0.3) 0;
                }
            }

            @keyframes ui-progress-cross-rtl {
                from {
                    translate: 100% 0;
                }

                to {
                    translate: calc(-100% / 0.3) 0;
                }
            }

            /* Round, where the host asks for a spinner and no value says how far: the same
               element, drawn as a ring beside its label rather than as a track under it. The ring
               is an icon's size, and its stroke an icon's, the icon set's stroke on its 24-unit
               grid. */
            :host([shape='round']:state(indeterminate)) {
                grid-template-columns: auto 1fr;
                align-items: center;
            }

            /* The ring needs no edge: a spinner says that work goes on, and no share is read off
               it. */
            :host([shape='round']:state(indeterminate)) .track {
                order: -1;
                border-radius: 50%;
                outline: none;
            }

            :host([shape='round']:state(indeterminate)) .fill {
                display: none;
            }

            :host([shape='round']:state(indeterminate)) progress {
                inline-size: ${reference('--ui-icon-size')};
                block-size: ${reference('--ui-icon-size')};
                border: calc(${reference('--ui-icon-size')} * ${reference('--ui-icon-stroke')} / 24)
                    solid ${reference('--ui-color-surface-muted')};
                border-block-start-color: ${reference('--ui-color-accent')};
                border-radius: 50%;
                background: none;
                animation: ui-progress-turn ${unsafeCSS(seconds(period.turn))} linear infinite;
            }

            @keyframes ui-progress-turn {
                to {
                    rotate: 1turn;
                }
            }

            /* Less motion, written by the collapse or asked for by the reader: the same loop, at a
               third of its pace. */
            @container style(--ui-iteration-settle: 1) {
                progress:indeterminate + .fill {
                    animation-duration: ${unsafeCSS(seconds(period.cross * slower))};
                }

                :host([shape='round']:state(indeterminate)) progress {
                    animation-duration: ${unsafeCSS(seconds(period.turn * slower))};
                }
            }

            @media (prefers-reduced-motion: reduce) {
                progress:indeterminate + .fill {
                    animation-duration: ${unsafeCSS(seconds(period.cross * slower))};
                }

                :host([shape='round']:state(indeterminate)) progress {
                    animation-duration: ${unsafeCSS(seconds(period.turn * slower))};
                }
            }

            @media (forced-colors: active) {
                :host([shape='round']:state(indeterminate)) progress {
                    border-block-start-color: Highlight;
                }
            }
        `,
        forced,
    ];

    /** The properties Lit observes on this element. */
    static override readonly properties = {
        value: { type: Number },
        max: { type: Number },
        label: { type: String, reflect: true },
        shape: { type: String, reflect: true },
    };

    /**
     * How much is done, against {@link max}, held between nothing and all of it. None, or one that
     * is no finite number, makes the progress indeterminate, as a `<progress>` with no value is.
     */
    value: number | null = null;

    /** What a full progress reaches; one where it is none, nothing or less, as `<progress>` has it. */
    max = 1;

    /** What the progress is of, which names it. Reflected, as a field's label is. */
    label = '';

    /** `bar`, the default, or `round` for a spinner while no value says how far. Reflected. */
    shape: ProgressShape = 'bar';

    readonly #internals = this.attachInternals();

    /**
     * Marks the element `indeterminate` while it has no value, which `:state(indeterminate)`
     * selects, here and in a host's sheet: the spinner is drawn only then.
     */
    override willUpdate(): void {
        if (finite(this.value)) {
            this.#internals.states.delete('indeterminate');
        } else {
            this.#internals.states.add('indeterminate');
        }
    }

    /** The element beside its label, and the fill over its track. */
    override render(): TemplateResult {
        const max = finite(this.max) && this.max > 0 ? this.max : 1;
        const value = finite(this.value) ? this.value : null;

        return html`
            <label for="element">${this.label}</label>
            <div class="track">
                <progress id="element" max=${max} value=${value ?? nothing}></progress>
                <span
                    class="fill"
                    aria-hidden="true"
                    ${styled(width(value === null ? null : share(value, 0, max)))}
                ></span>
            </div>
        `;
    }
}

/** The three regions a meter's value can fall in, as the HTML standard names them. */
type Region = 'optimum' | 'suboptimum' | 'worst';

/** `value` held between `from` and `to`. */
function clamp(value: number, from: number, to: number): number {
    return Math.min(to, Math.max(from, value));
}

/**
 * A meter: a measurement within a known range, as the platform's `<meter>` says it, beside its
 * label — how full a disk is, how strong a password, how far a budget has gone.
 *
 * It renders the element and its `<label for>` in one shadow root, as the progress does, and draws
 * its fill on an element of its own for the progress's reason. **The fill is drawn in the outcome
 * colours by the region the value falls in**, which the HTML standard reads off `low`, `high` and
 * `optimum`: the success where the value is where it is best, the warning a region away, and the
 * danger at the far end. No engine says which region a meter is in, so the component reads the
 * standard's rule itself, with the standard's defaults and its clamps.
 *
 * **The region is drawn in colour alone**, which forced colours take away and a reader who cannot
 * tell the outcomes apart does not see, so a meter's label says what the value means in words, as
 * `docs/progress.md` asks.
 *
 * @example
 * ```html
 * <ui-meter label="Storage, 75% used" value="0.75" high="0.8" optimum="0"></ui-meter>
 * ```
 */
export class UiMeter extends LitElement {
    /** The styles its shadow root adopts. */
    static override readonly styles = [
        shared,
        css`
            /* Chromium draws the bar inside an element of its own, which keeps a height of its own
               unless it is told the track's. */
            meter::-webkit-meter-inner-element {
                display: block;
                block-size: 100%;
            }

            /* The engine's own bars, drawn in nothing, each rule alone, as the progress's are. */
            meter::-webkit-meter-bar {
                block-size: 100%;
                border: 0;
                background: transparent;
            }

            meter::-webkit-meter-optimum-value {
                background: transparent;
            }

            meter::-webkit-meter-suboptimum-value {
                background: transparent;
            }

            meter::-webkit-meter-even-less-good-value {
                background: transparent;
            }

            meter::-moz-meter-bar {
                background: transparent;
            }

            /* The region the value falls in draws the fill: the outcome colours, which say good,
               worse and worst as the toasts do, each named by its region. */
            .fill.optimum {
                background: ${reference('--ui-color-success')};
            }

            .fill.suboptimum {
                background: ${reference('--ui-color-warning')};
            }

            .fill.worst {
                background: ${reference('--ui-color-danger')};
            }
        `,
        forced,
    ];

    /** The properties Lit observes on this element. */
    static override readonly properties = {
        value: { type: Number },
        min: { type: Number },
        max: { type: Number },
        low: { type: Number },
        high: { type: Number },
        optimum: { type: Number },
        label: { type: String, reflect: true },
    };

    /** The measurement, held within the range. */
    value = 0;

    /** The range's low end. */
    min = 0;

    /** The range's high end, which is never below its low one. */
    max = 1;

    /** Where the low part of the range ends; the range's low end where it is none. */
    low: number | null = null;

    /** Where the high part of the range starts; the range's high end where it is none. */
    high: number | null = null;

    /** The value that is best; the middle of the range where it is none. */
    optimum: number | null = null;

    /** What is measured, and what the value means, which names it. Reflected, as a field's is. */
    label = '';

    /** The element beside its label, and the fill over its track in its region's colour. */
    override render(): TemplateResult {
        const min = finite(this.min) ? this.min : 0;
        const max = Math.max(min, finite(this.max) ? this.max : 1);
        const value = clamp(finite(this.value) ? this.value : 0, min, max);
        const low = clamp(finite(this.low) ? this.low : min, min, max);
        const high = clamp(finite(this.high) ? this.high : max, low, max);
        const optimum = clamp(finite(this.optimum) ? this.optimum : (min + max) / 2, min, max);

        return html`
            <label for="element">${this.label}</label>
            <div class="track">
                <meter
                    id="element"
                    value=${value}
                    min=${min}
                    max=${max}
                    low=${low}
                    high=${high}
                    optimum=${optimum}
                ></meter>
                <span
                    class="fill ${region(value, low, high, optimum)}"
                    aria-hidden="true"
                    ${styled(width(share(value, min, max)))}
                ></span>
            </div>
        `;
    }
}

/**
 * Which region `value` is in, by the HTML standard's reading of `low`, `high` and `optimum`, each
 * already held within the range: where the optimum lies below `low`, the low part is best and the
 * high part worst; above `high`, the other way round; between them, the middle is best and either
 * end a region away.
 */
function region(value: number, low: number, high: number, optimum: number): Region {
    if (optimum < low) {
        return value <= low ? 'optimum' : value <= high ? 'suboptimum' : 'worst';
    }

    if (optimum > high) {
        return value >= high ? 'optimum' : value >= low ? 'suboptimum' : 'worst';
    }

    return value >= low && value <= high ? 'optimum' : 'suboptimum';
}

// Stryker disable next-line StringLiteral: the registration runs once, at import, inside the warm
// process Stryker switches mutants in — so by the time a mutant on this line is active the element
// is already defined under the original name, and no test can observe the change. Outside the
// runner's reach, not an equivalent mutant.
customElements.define('ui-progress', UiProgress);
// Stryker disable next-line StringLiteral: the same, for the same reason.
customElements.define('ui-meter', UiMeter);

declare global {
    interface HTMLElementTagNameMap {
        'ui-progress': UiProgress;
        'ui-meter': UiMeter;
    }
}
