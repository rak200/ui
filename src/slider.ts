import { LitElement, css, html, nothing, type TemplateResult } from 'lit';
import { styleMap } from 'lit/directives/style-map.js';
import { Description } from './description.js';
import { reference } from './reference.js';
import { kept, restored } from './state.js';
import { implicit } from './submit.js';

/**
 * The size the thumb is drawn at, and a floor rather than a preference: WCAG 2.2's 2.5.8 asks 24px
 * of a target, and a drawn thumb gives up the exception a user agent's own control has, as the
 * checkbox's control does, whose size this is. It grows with the space, as that does.
 */
const size = css`max(24px, calc(${reference('--ui-space')} * 3))`;

/**
 * The label, the range, and the reading beside the label, which one shadow root holds.
 *
 * **What the thumb, the track and the run up to the value are drawn in is written on the range**,
 * as custom properties its pseudo-elements read. Each engine family draws them under pseudo-elements
 * of its own — `::-webkit-slider-thumb` and `::-webkit-slider-runnable-track`, `::-moz-range-thumb`,
 * `::-moz-range-track` and `::-moz-range-progress` — and a selector list naming both families is
 * dropped whole by an engine that knows one, as `src/progress.ts` measured. So every rule is written
 * once for each family, and a state, the pointer, an error or forced colours, writes the properties
 * once rather than a rule for each. They are also what a test can read: Chromium computes no style
 * for a range's pseudo-elements, and hands back the range's own, measured, so a token written there
 * would be drawn and never checked.
 *
 * **The run up to the value is the engine's in Firefox, and the component's in the other two.**
 * Firefox lays `::-moz-range-progress` out from the start to the thumb, which Chromium and WebKit
 * have no pseudo-element for. There the track is filled by an image as wide as the share the
 * component writes, `--ui-fx-share`, measured from the thumb's middle at either end, which is where
 * the platform puts the thumb: so the run ends under the thumb wherever it stands. Right to left, the
 * image is laid from the right, as the engine lays the thumb, measured in the three.
 */
const sheet = css`
    :host {
        display: block;
        font-family: ${reference('--ui-font')};
    }

    .stack {
        display: flex;
        flex-direction: column;
        gap: calc(${reference('--ui-space')} / 2);
    }

    /* The reading sits at the end of the label's line rather than beside the track, where a value
       that grew a digit would take that width from the track, and move the thumb from under the
       pointer dragging it. */
    .head {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: ${reference('--ui-space')};
        color: ${reference('--ui-color-text')};
    }

    output {
        font-variant-numeric: tabular-nums;
    }

    /* :disabled rather than [disabled], which is the host's own attribute and not a fieldset's. */
    :host(:disabled) .head {
        color: ${reference('--ui-color-text-muted')};
    }

    input {
        --ui-fx-thumb: ${reference('--ui-color-accent')};
        --ui-fx-thumb-face: ${reference('--ui-color-surface-raised')};
        /* The glow a theme lights a control with, none in the default palette, written in
           currentColor, which the thumb takes from its ring. */
        --ui-fx-thumb-shadow: ${reference('--ui-elevation-control')};
        --ui-fx-filled: ${reference('--ui-color-accent')};
        --ui-fx-track: ${reference('--ui-color-surface-muted')};
        /* The muted track all but vanishes beside the page, as the progress's does, so it is
           edged in a field's boundary colour, which clears 3:1 on one side of it. */
        --ui-fx-track-edge: ${reference('--ui-color-border')};
        --ui-fx-focus: ${reference('--ui-color-focus')};
        /* The track's thickness: a quarter of the thumb's, so it keeps the thumb's floor with it. */
        --ui-fx-track-size: calc(${size} / 4);

        appearance: none;
        display: block;
        box-sizing: border-box;
        inline-size: 100%;
        block-size: ${size};
        margin: 0;
        background: none;
        cursor: pointer;
    }

    /* The ring is drawn round the thumb, which is what the keys move. */
    input:focus-visible {
        outline: none;
    }

    /* The disabled guard is measured rather than assumed, as the checkbox's is: a disabled
       control still matches :hover. */
    input:hover:not(:disabled) {
        --ui-fx-thumb: ${reference('--ui-color-accent-hover')};
    }

    /* Read off the control's own aria-invalid, the source a screen reader uses, as every field's
       boundary is. The thumb's ring moves, and the glow with it; the run keeps the accent. Named
       under the pointer too, whose colour above outweighs the first. */
    input[aria-invalid='true'],
    input[aria-invalid='true']:hover:not(:disabled) {
        --ui-fx-thumb: ${reference('--ui-color-danger')};
    }

    /* Nothing that cannot be used glows: a glow says a control is there to be reached. */
    input:disabled {
        --ui-fx-thumb-shadow: none;

        cursor: not-allowed;
        opacity: 0.5;
    }

    input::-webkit-slider-runnable-track {
        box-sizing: border-box;
        block-size: var(--ui-fx-track-size);
        border: 1px solid var(--ui-fx-track-edge);
        border-radius: ${size};
        background: linear-gradient(var(--ui-fx-filled), var(--ui-fx-filled)) no-repeat
            var(--ui-fx-track);
        background-size: calc(${size} / 2 + var(--ui-fx-share) * (100% - ${size})) 100%;
    }

    :host(:dir(rtl)) input::-webkit-slider-runnable-track {
        background-position: right;
    }

    input::-moz-range-track {
        box-sizing: border-box;
        block-size: var(--ui-fx-track-size);
        border: 1px solid var(--ui-fx-track-edge);
        border-radius: ${size};
        background: var(--ui-fx-track);
    }

    /* Edged as the track is, which it lies over, edge and all. */
    input::-moz-range-progress {
        box-sizing: border-box;
        block-size: var(--ui-fx-track-size);
        border: 1px solid var(--ui-fx-track-edge);
        border-radius: ${size};
        background: var(--ui-fx-filled);
    }

    input::-webkit-slider-thumb {
        appearance: none;
        box-sizing: border-box;
        inline-size: ${size};
        block-size: ${size};
        /* Chromium and WebKit lay the thumb at the top of the track's content box, so it is
           brought up to the track's middle, past the track's border. */
        margin-block-start: calc((var(--ui-fx-track-size) - 2px - ${size}) / 2);
        border: 2px solid var(--ui-fx-thumb);
        border-radius: 50%;
        background: var(--ui-fx-thumb-face);
        color: var(--ui-fx-thumb);
        box-shadow: var(--ui-fx-thumb-shadow);
    }

    input::-moz-range-thumb {
        box-sizing: border-box;
        inline-size: ${size};
        block-size: ${size};
        border: 2px solid var(--ui-fx-thumb);
        border-radius: 50%;
        background: var(--ui-fx-thumb-face);
        color: var(--ui-fx-thumb);
        box-shadow: var(--ui-fx-thumb-shadow);
    }

    input:focus-visible::-webkit-slider-thumb {
        outline: 2px solid var(--ui-fx-focus);
        outline-offset: 2px;
    }

    input:focus-visible::-moz-range-thumb {
        outline: 2px solid var(--ui-fx-focus);
        outline-offset: 2px;
    }

    .help {
        color: ${reference('--ui-color-text')};
        font-size: ${reference('--ui-text-supporting')};
    }

    .error {
        color: ${reference('--ui-color-danger')};
        font-size: ${reference('--ui-text-supporting')};
    }
`;

/**
 * Forced colours take every colour of the component's away, and drop the image the run up to the
 * value is drawn with in Chromium, measured, which left the track one colour. So the range keeps
 * its own colours, which its pseudo-elements inherit, and writes the mode's into them: the run in
 * the highlight, the colour the mode keeps for what is chosen, the track and the thumb in the
 * canvas, edged in its text. Under the pointer the thumb takes the highlight; a control that cannot
 * be used is drawn in the mode's colour for that, rather than a veil, and an error leaves the thumb
 * as it was, the message saying it. Adopted after the sheet, so it outweighs each state there.
 */
const forced = css`
    @media (forced-colors: active) {
        input {
            --ui-fx-thumb: CanvasText;
            --ui-fx-thumb-face: Canvas;
            --ui-fx-thumb-shadow: none;
            --ui-fx-filled: Highlight;
            --ui-fx-track: Canvas;
            --ui-fx-track-edge: CanvasText;
            --ui-fx-focus: CanvasText;

            forced-color-adjust: none;
        }

        input:hover:not(:disabled) {
            --ui-fx-thumb: Highlight;
        }

        input[aria-invalid='true'] {
            --ui-fx-thumb: CanvasText;
        }

        input:disabled {
            --ui-fx-thumb: GrayText;
            --ui-fx-filled: GrayText;
            --ui-fx-track-edge: GrayText;

            opacity: 1;
        }
    }
`;

/**
 * Omitted rather than written blank, for the rule `src/input.ts` gives beside its own: an empty
 * attribute is not a neutral one on every control, so none is written on any.
 */
function attribute(value: string): string | typeof nothing {
    return value === '' ? nothing : value;
}

/**
 * Where a range's value stands along it, from 0 at its least to 1 at its most, as the platform
 * reads the two ends: the range is set to the least number there is and the most, with no step,
 * which would round its most down to the last step under it. 0 where the ends meet, as they do
 * where the most is under the least. It leaves the range at its most, with no step.
 */
function share(range: HTMLInputElement): number {
    const at = range.valueAsNumber;
    range.step = 'any';
    range.valueAsNumber = -Number.MAX_VALUE;
    const least = range.valueAsNumber;
    range.valueAsNumber = Number.MAX_VALUE;
    const most = range.valueAsNumber;

    return most > least ? (at - least) / (most - least) : 0;
}

/**
 * A slider: a number picked along a range, as the platform's `<input type="range">` picks it, beside
 * its label.
 *
 * **The range, its label and its reading are rendered in this element's shadow root**, as every
 * field here renders its control, so the `<label for>` names the range in one tree scope. The keys
 * are the range's own — the arrows, Page Up and Page Down, Home and End — and so is what a screen
 * reader hears of it: its role, its name and its value. The reading at the end of the label's line
 * is for the eye, and hidden from the tree, which hears the range.
 *
 * **The element is the form control**, through `ElementInternals`, as every field is: a range in a
 * shadow root has no form owner, so the value reaches a submit because this element passes it on. A
 * range is never invalid by its own constraints, since the platform holds its value within them, so
 * the only error is the one `error` writes.
 *
 * **The value is the platform's to settle.** A range holds its value within its bounds and on a
 * step, and at its midpoint where it was given none or no number. The element reads each value it
 * is given back off a range of the same bounds that the page never draws, before the render, so
 * `value` is always what the range holds, and the bounds written beside a value in markup apply to
 * it whatever their order. The same range reads the two ends the run up to the value is measured
 * between, as {@link share} says.
 *
 * It takes no effect of RFC 0004's catalogue: its motion is RFC 0013's, in a pull request of its
 * own.
 *
 * @example
 * ```html
 * <ui-slider label="Volume" name="volume" value="40"></ui-slider>
 * <ui-slider label="Monthly budget" name="budget" min="0" max="2000" step="50" value="750"></ui-slider>
 * ```
 */
export class UiSlider extends LitElement {
    /** Makes the element a form control, which its `ElementInternals` speaks for. */
    static readonly formAssociated = true;

    /**
     * Focus is delegated, so `focus()` and `reportValidity()` reach the range, for the reason
     * `src/checkbox.ts` gives beside its own.
     */
    static override readonly shadowRootOptions = {
        ...LitElement.shadowRootOptions,
        delegatesFocus: true,
    };

    /** The styles its shadow root adopts. */
    static override readonly styles = [sheet, forced];

    /** The properties Lit observes on this element. */
    static override readonly properties = {
        label: { type: String, reflect: true },
        help: { type: String, reflect: true },
        error: { type: String, reflect: true },
        name: { type: String, reflect: true },
        // Stryker disable next-line ObjectLiteral: `{}` is what Lit's default converter already
        // does for a string, as `src/input.ts` says beside its own `value`. The declaration is
        // written out to say which of the two `value` is, not to change it.
        value: { type: String },
        min: { type: String, reflect: true },
        max: { type: String, reflect: true },
        step: { type: String, reflect: true },
        // Written onto the attribute by `willUpdate()` rather than reflected, as a field's is.
        disabled: { type: Boolean },
    };

    /** What the slider sets, which names it and is drawn above it. Reflected, as a field's is. */
    label = '';

    /** An instruction under the range, announced with it after an error, as a field's help is. */
    help = '';

    /** The error message, which paints the thumb's ring and is announced with the range. */
    error = '';

    /**
     * The name the value is submitted under. Reflected, which a form needs, for the reason
     * `src/input.ts` gives.
     */
    name = '';

    /**
     * What the range holds, as the platform settled it: a number within the bounds and on a step,
     * or the midpoint where it was given none. Empty until the element first draws, since the
     * midpoint is the bounds'.
     *
     * **Not reflected**, as a native range's `value` is not: the attribute is the default a reset
     * returns to. A value written from script is settled as the element next draws, against the
     * bounds written beside it.
     */
    value = '';

    /** The least the value can be, as the attribute spells it; `0` where it is empty or no number. */
    min = '';

    /** The most the value can be, likewise; `100` where it is empty, and `min` where it is under it. */
    max = '';

    /** The steps the value moves in, from `min`, likewise; `1` where it is empty, and `any` for none. */
    step = '';

    /** Whether the range refuses interaction, and submits nothing. */
    disabled = false;

    readonly #internals = this.attachInternals();

    /**
     * The sentence a `<ui-tooltip>` hands over, rendered into this element's root, where the range
     * can be described by it. `src/description.ts` carries the whole of it, and the constructor is
     * where it has to be built.
     */
    readonly #description = new Description(this);

    /**
     * A range the page never draws, which the platform settles this element's numbers on before
     * the render: the drawn one is only rendered after it.
     */
    readonly #range = Object.assign(document.createElement('input'), { type: 'range' });

    /** Where the value stands along the track, which the run up to it is drawn to. */
    #share = 0;

    /** The range the page never draws, given this element's bounds and step. */
    #bounded(): HTMLInputElement {
        const range = this.#range;
        range.min = this.min;
        range.max = this.max;
        range.step = this.step;

        return range;
    }

    /**
     * Writes `disabled` onto the attribute, as a field does, for the reason `UiButton`'s
     * `willUpdate()` gives; then settles the value as the range holds it, and measures where it
     * stands, before the render draws either.
     */
    override willUpdate(): void {
        this.toggleAttribute('disabled', this.disabled);

        const range = this.#bounded();
        range.value = this.value;
        this.value = range.value;
        this.#share = share(range);
    }

    /** The form value and the validity, which move together here or disagree anywhere. */
    override updated(): void {
        this.#internals.setFormValue(this.value, kept(this, this.value));

        if (this.error === '') {
            this.#internals.setValidity({});
        } else {
            this.#internals.setValidity({ customError: true }, this.error);
        }
    }

    /**
     * A form reset, which returns to the content attribute, settled at once, as a native range's
     * value is: the range's default, and a usable one only because `value` is not reflected.
     */
    formResetCallback(): void {
        const range = this.#bounded();
        // Stryker disable next-line StringLiteral: the range settles any text that is no number at
        // its midpoint, as it settles none, and it is settled here, so no reading can tell them
        // apart.
        range.value = this.getAttribute('value') ?? '';
        this.value = range.value;
    }

    /**
     * A change to whether the platform holds the range disabled, which a `<fieldset disabled>`
     * above it makes as well as its own attribute. The render reads the new state.
     */
    formDisabledCallback(): void {
        this.requestUpdate();
    }

    /**
     * Restoring after a back-navigation, or a reload in Firefox, where the browser hands a state
     * back: taken only where this element saved it, for the reason `src/state.ts` gives.
     */
    formStateRestoreCallback(state: unknown): void {
        const held = restored(this, state);

        if (held !== undefined) {
            this.value = held;
        }
    }

    /** The form this element participates in, for a host that needs it. */
    get form(): HTMLFormElement | null {
        return this.#internals.form;
    }

    /** Whether the slider currently satisfies its constraints. */
    get validity(): ValidityState {
        return this.#internals.validity;
    }

    /** The message a form would report for it, empty while the slider is valid. */
    get validationMessage(): string {
        return this.#internals.validationMessage;
    }

    /**
     * What the reader moved the range to, mirrored back into the property. `input` is composed, so
     * it leaves the shadow root on its own, retargeted to this element.
     */
    readonly #moved = (event: Event): void => {
        this.value = (event.target as HTMLInputElement).value;
    };

    /**
     * The `change` the range fires as the reader lets go, re-dispatched: it is not composed, so it
     * stops at the shadow boundary, as a field's does.
     */
    readonly #changed = (): void => {
        this.dispatchEvent(new Event('change', { bubbles: true }));
    };

    /**
     * <kbd>Enter</kbd>, handed on to the form as a native range takes it in Chromium and WebKit: to
     * the form's default button, and never to a form with none, measured, where Firefox submits
     * nothing from a range at all. `src/submit.ts` carries the whole of it.
     */
    readonly #entered = (event: KeyboardEvent): void => {
        implicit(event, this, false);
    };

    /**
     * The ids describing the range, in the order a reader needs them: the error, the help, and the
     * sentence a tooltip hands over, which `src/description.ts` puts last.
     */
    #described(): string | typeof nothing {
        return this.#description.described(
            this.error === '' ? '' : 'error',
            this.help === '' ? '' : 'help',
        );
    }

    /**
     * The label and the reading over the range, and the help, the message and the handed sentence
     * under it. The bounds and the step come before the value, so the drawn range takes them first,
     * as the one that settled the value did.
     */
    override render(): TemplateResult {
        return html`
            <div class="stack" part="stack">
                <div class="head">
                    <label for="control" part="label">${this.label}</label>
                    <output for="control" part="reading" aria-hidden="true">${this.value}</output>
                </div>
                <input
                    id="control"
                    part="control"
                    type="range"
                    min=${attribute(this.min)}
                    max=${attribute(this.max)}
                    step=${attribute(this.step)}
                    .value=${this.value}
                    style=${styleMap({ '--ui-fx-share': String(this.#share) })}
                    ?disabled=${this.matches(':disabled')}
                    aria-invalid=${this.error === '' ? nothing : 'true'}
                    aria-describedby=${this.#described()}
                    @input=${this.#moved}
                    @change=${this.#changed}
                    @keypress=${this.#entered}
                />
                ${
                    this.help === ''
                        ? nothing
                        : html`<span class="help" id="help" part="help">${this.help}</span>`
                }
                ${
                    this.error === ''
                        ? nothing
                        : html`<span class="error" id="error" part="error">${this.error}</span>`
                }
                ${this.#description.carrier()}
            </div>
        `;
    }
}

// Stryker disable next-line StringLiteral: the registration runs once, at import, inside the warm
// process Stryker switches mutants in — so by the time a mutant on this line is active the element
// is already defined under the original name, and no test can observe the change. Outside the
// runner's reach, not an equivalent mutant.
customElements.define('ui-slider', UiSlider);

declare global {
    interface HTMLElementTagNameMap {
        'ui-slider': UiSlider;
    }
}
