import {
    LitElement,
    css,
    html,
    nothing,
    svg,
    type CSSResult,
    type SVGTemplateResult,
    type TemplateResult,
} from 'lit';
import { fieldEffects } from './effects.js';
import { followed } from './pointer.js';
import { reference } from './reference.js';
import { arrive, watch } from './ring.js';
import { Description } from './description.js';
import { kept, restored } from './state.js';
import { implicit } from './submit.js';
import { announcement, UiOption } from './select.js';
import { styled } from './styled.js';

/**
 * What a styled native control looks like, which both elements share.
 *
 * One stylesheet naming both `input` and `textarea` rather than one per element: the two
 * differ in what they accept and in one rule about resizing, and duplicating the whole
 * box to express that would be two copies of a contract with nothing comparing them.
 *
 * **Every rule reaches a control this element renders**, which RFC 0005 decided. The
 * `::slotted()` these rules were written with was forced by the control having to sit in
 * the host's tree, where the label could reach it — and what a relationship actually needs
 * is for every end of it to share a tree scope, which a `<label for>` and its control in
 * one shadow root satisfy. So the label, the help and the error came inside with it.
 */
const field = css`
    :host {
        display: block;
        font-family: ${reference('--ui-font')};
    }

    /* The vertical rhythm between the label, the control and whatever is under it. */
    .stack {
        display: flex;
        flex-direction: column;
        gap: calc(${reference('--ui-space')} / 2);
    }

    label {
        color: ${reference('--ui-color-text')};
    }

    /* What a theme's glow is drawn on, around the control rather than on it: a theme writes
       the glow in currentColor, and the control's own colour is its text. This box is the
       control's size and corner, so the glow hugs the boundary, and its colour is the
       accent, or the danger on an invalid control. A control that cannot be used lights
       nothing. */
    .glow {
        display: grid;
        border-radius: ${reference('--ui-radius')};
        color: ${reference('--ui-color-accent')};
        box-shadow: ${reference('--ui-elevation-control')};
    }

    .glow:has(> [aria-invalid='true']) {
        color: ${reference('--ui-color-danger')};
    }

    .glow:has(> :disabled) {
        box-shadow: none;
    }

    input,
    textarea {
        box-sizing: border-box;
        inline-size: 100%;
        font: inherit;
        font-family: ${reference('--ui-font')};
        color: ${reference('--ui-color-text')};
        background: ${reference('--ui-color-surface-control')};
        border: 1px solid ${reference('--ui-color-border')};
        border-radius: ${reference('--ui-radius')};
        padding: ${reference('--ui-space')};
        /* Only the boundary moves. The focus ring is deliberately not in this list, for
           the reason src/button.ts gives beside its own: delaying the affordance that
           says *this is where you are* is the opposite of what it exists to do. */
        transition: border-color ${reference('--ui-duration-state')}
            ${reference('--ui-easing-state')};
    }

    input::placeholder,
    textarea::placeholder {
        color: ${reference('--ui-color-text-muted')};
        /* Firefox lowers a placeholder's opacity by default, which would take the colour
           below the 4.5:1 it was chosen to clear — a contrast floor undone by a rule
           nobody wrote. */
        opacity: 1;
    }

    /* The boundary completes the mix it already started: the resting border is the
       surface half way to the text, and hovering finishes the trip. A hover colour of its
       own would be a fourth name for a point on a line the token layer already draws.

       The guards are measured rather than assumed, the same way ui-button's are: a
       disabled control still matches :hover, and a readonly one accepts a pointer it will
       do nothing with. */
    input:hover:not(:disabled):not([readonly]),
    textarea:hover:not(:disabled):not([readonly]) {
        border-color: ${reference('--ui-color-text')};
    }

    /* A visible focus ring is not decoration: removing it is the single most common way a
       component stops being usable by keyboard. */
    input:focus-visible,
    textarea:focus-visible {
        outline: 2px solid ${reference('--ui-color-focus')};
        outline-offset: 2px;
    }

    input:disabled,
    textarea:disabled {
        cursor: not-allowed;
        opacity: 0.5;
    }

    /* :disabled rather than [disabled], which is the host's own attribute and not a fieldset's. */
    :host(:disabled) label {
        color: ${reference('--ui-color-text-muted')};
    }

    /* Read off the control's own aria-invalid rather than off a host attribute: it is the
       same source a screen reader uses. Not :host([error]) — a reflected string property
       whose default is empty puts an empty attribute on the host, and an
       attribute-presence selector matches every element. Measured on ui-checkbox.

       Named under the pointer too, where the darkening above outweighs the first two. */
    input[aria-invalid='true'],
    textarea[aria-invalid='true'],
    :is(input, textarea)[aria-invalid='true']:hover:not(:disabled):not([readonly]) {
        border-color: ${reference('--ui-color-danger')};
        color: ${reference('--ui-color-text-invalid')};
    }

    .help {
        color: ${reference('--ui-color-text')};
        font-size: ${reference('--ui-text-supporting')};
    }

    /* Colour is not the only cue — the message says what is wrong, and aria-invalid marks
       the control whatever the styling does. */
    .error {
        color: ${reference('--ui-color-danger')};
        font-size: ${reference('--ui-text-supporting')};
    }
`;

/**
 * What a text control is when the pointer can change it, besides under it: the two guards the
 * darkening above carries, for its reasons, which a field's effects carry too.
 */
const typed = ':not(:disabled):not([readonly])';

/**
 * Omitted rather than written blank, which is a rule and not a preference.
 *
 * An empty attribute is not a neutral one: `pattern=""` is the empty expression and
 * matches only the empty string, so a field carrying it is invalid for every value a
 * person can type. Measured, as a control that reported `patternMismatch` with no pattern
 * in sight. The same shape bit `<ui-checkbox>` from the other side, where `error=""`
 * matched an attribute-presence selector on every element.
 */
function attribute(value: string): string | typeof nothing {
    return value === '' ? nothing : value;
}

/**
 * A styled native form control, and the wiring that used to sit around it.
 *
 * **The control is this element's**, rendered into its shadow root together with its
 * label, its help text and its message, so every IDREF resolves in one tree scope. What a
 * host writes is the tag and its attributes.
 *
 * **The element is the form control**, through `ElementInternals`: an `<input>` in a
 * shadow root has no form owner, so the value reaches a submit because this element passes
 * it on. **Constraint validation is not reimplemented** — the inner control still computes
 * its own, `type="email"` and `min` and `pattern` included, and this element hands the
 * whole `ValidityState` over with the message the engine wrote. Measured: a bad address
 * reports `typeMismatch` with the browser's own wording.
 */
class UiTextField extends LitElement {
    static readonly formAssociated = true;

    /**
     * Focus is delegated, so `focus()` and `reportValidity()` reach the control.
     *
     * Neither is optional: the host is not a focusable element, and the second is what the
     * browser calls itself when a form with an invalid control is submitted. Measured, on
     * `<ui-checkbox>` first.
     */
    static override readonly shadowRootOptions = {
        ...LitElement.shadowRootOptions,
        delegatesFocus: true,
    };

    static override readonly properties = {
        label: { type: String, reflect: true },
        help: { type: String, reflect: true },
        error: { type: String, reflect: true },
        name: { type: String, reflect: true },
        // Stryker disable next-line ObjectLiteral: `{}` is what Lit's default converter
        // already does for a string — `type` only switches the converter for Boolean,
        // Number, Object and Array — and `reflect` defaults to false either way. The
        // declaration is written out to say which of the two `value` is, not to change it.
        value: { type: String },
        placeholder: { type: String, reflect: true },
        autocomplete: { type: String, reflect: true },
        minlength: { type: String, reflect: true },
        maxlength: { type: String, reflect: true },
        required: { type: Boolean, reflect: true },
        // Written onto the attribute by `willUpdate()` rather than reflected, which says why.
        disabled: { type: Boolean },
        readonly: { type: Boolean, reflect: true },
    };

    /**
     * The accessible name, and the text above the control.
     *
     * A plain field rather than the `accessor` keyword, for the reason `src/button.ts`
     * gives beside its own — and so for every property below.
     */
    label = '';

    /** Supporting text under the control, which survives an error rather than yielding. */
    help = '';

    /** The message, which paints the boundary and is announced with the control. */
    error = '';

    /**
     * The name the value is submitted under.
     *
     * **Reflected, and that is a requirement rather than a convenience.** A form names a
     * form-associated custom element's entry from the content attribute, so a host who set
     * only the property would submit nothing at all — silently.
     */
    name = '';

    /**
     * What the control holds.
     *
     * **Not reflected**, the way a native control's `value` IDL attribute is not: the
     * content attribute is the *default* a reset returns to, and one that followed every
     * keystroke would make the default whatever was last typed.
     */
    value = '';

    /** The hint inside an empty control, which is never a substitute for the label. */
    placeholder = '';

    /** What the browser may fill this with. Empty means the attribute is not written. */
    autocomplete = '';

    /** The shortest accepted value, as the attribute spells it. */
    minlength = '';

    /** The longest accepted value, likewise. */
    maxlength = '';

    /** Whether a form is invalid while the control is empty. */
    required = false;

    /** Whether the control refuses interaction, and submits nothing. */
    disabled = false;

    /** Whether the control shows a value it will not let you change. */
    readonly = false;

    readonly #internals = this.attachInternals();

    /**
     * The sentence a `<ui-tooltip>` hands over, which this element renders into its own
     * root — an IDREF written out there reaches nothing in here. `src/description.ts`
     * carries the whole of it, and the constructor is where it has to be built.
     */
    readonly #description = new Description(this);

    /**
     * Starts watching the page's focus as the first field connects, so the ring the reader saw
     * before the field's first focus is already recorded when the glide needs it.
     */
    override connectedCallback(): void {
        super.connectedCallback();
        // Stryker disable next-line CallExpression: watch() adds the page's two listeners, and in
        // the warm process Stryker switches mutants in, a run before has already added them, so the
        // call gone changes nothing a test can see. Outside the runner's reach, not an equivalent
        // mutant: on a page with fields and nothing else that watches, nothing would add them, and
        // the ring would never glide to a field.
        watch();
    }

    /** The validity, taken from the control that computed it. */
    #publish(control: HTMLInputElement | HTMLTextAreaElement): void {
        if (this.error !== '') {
            this.#internals.setValidity({ customError: true }, this.error, control);

            return;
        }

        // The whole ValidityState, handed over as the platform computed it — so `min`,
        // `pattern`, `type="email"` and whatever the platform adds next are validated by
        // the thing that already knows how, with the message it already wrote.
        this.#internals.setValidity(control.validity, control.validationMessage, control);
    }

    /**
     * The value and the validity, which move together here or disagree anywhere.
     *
     * **Iterated rather than asserted**, and there is exactly one control to iterate:
     * `render()` puts it there unconditionally. Written as a query and a null check, the
     * check would be a branch no test could reach — which is a coverage hole and an
     * immortal mutant at once, rather than safety. A loop over what was rendered is total.
     */
    override updated(): void {
        this.#internals.setFormValue(this.value, kept(this, this.value));

        for (const control of this.renderRoot.querySelectorAll<
            HTMLInputElement | HTMLTextAreaElement
        >('input, textarea')) {
            this.#publish(control);
        }
    }

    /**
     * Mirrors what the person typed back into the property it came from.
     *
     * `input` is composed and leaves the shadow root on its own, retargeted to this
     * element; `change` is not, so the one the control fires stops at the boundary and is
     * re-dispatched. Measured on `<ui-checkbox>`, and the same both times.
     */
    protected readonly typed = (event: Event): void => {
        this.value = (event.target as HTMLInputElement | HTMLTextAreaElement).value;
    };

    protected readonly changed = (): void => {
        this.dispatchEvent(new Event('change', { bubbles: true }));
    };

    /**
     * A form reset, which returns to the content attribute — `defaultValue` exactly, and
     * a usable default only because `value` is not reflected onto it.
     */
    formResetCallback(): void {
        this.value = this.getAttribute('value') ?? '';
    }

    /**
     * Writes `disabled` onto the attribute before the render, which gives the control
     * `:disabled`, for the reason `UiButton`'s `willUpdate()` gives: the attribute stays the
     * host's own, so a `<fieldset disabled>` reaches the control without outliving the fieldset.
     */
    override willUpdate(): void {
        this.toggleAttribute('disabled', this.disabled);
    }

    /**
     * A change to whether the platform holds the field disabled, which a `<fieldset disabled>`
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

    /** Whether the control currently satisfies its constraints. */
    get validity(): ValidityState {
        return this.#internals.validity;
    }

    /** The message a form would report for it, empty while the control is valid. */
    get validationMessage(): string {
        return this.#internals.validationMessage;
    }

    /**
     * The label, the help and the message, with the control between them.
     *
     * The control is passed in rather than produced by an overridable hook, for the reason
     * `src/checkbox.ts` gives at its own: a hook whose base implementation returns a
     * default cannot be told from one that returns nothing, and the mutation floor is what
     * reports the difference.
     *
     * **The error is described before the help**, and the help is not replaced by it: a
     * screen reader announces descriptions in order, and help text is usually the format
     * requirement — which is the very suggestion a reader needs in order to recover
     * (WCAG 3.3.3).
     *
     * `under` is what a control draws right under its box, before the help: a field's count.
     */
    protected frame(
        control: TemplateResult,
        under: TemplateResult | typeof nothing = nothing,
    ): TemplateResult {
        return html`
            <div class="stack" part="stack">
                <label for="control" part="label">${this.label}</label>
                <span class="glow" ${followed()}>${control}</span>
                ${under}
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

    /**
     * The ids describing the control, in the order a reader needs them.
     *
     * **A sentence handed over by a `<ui-tooltip>` follows both of them**, and where it
     * goes is `src/description.ts`'s to say rather than this file's — decided once for
     * every element that takes the handoff instead of restated in each. The composition
     * itself moved there with it, which is why this no longer joins a list by hand:
     * `<ui-checkbox>` needed the same one, and two answers to one problem is one too many.
     *
     * **What the control carries beside it comes between the error and the help**, the ids
     * `beside` names: a field's prefix and suffix, the unit the value is read in, nearer the
     * value than the instruction under it.
     */
    protected described(...beside: string[]): string | typeof nothing {
        return this.#description.described(
            this.error === '' ? '' : 'error',
            ...beside,
            this.help === '' ? '' : 'help',
        );
    }

    /** Whether the control announces itself as invalid, which the boundary reads. */
    protected invalid(): string | typeof nothing {
        return this.error === '' ? nothing : 'true';
    }
}

/**
 * The types whose `<input>` opens a picker on <kbd>Enter</kbd> rather than submitting its form,
 * measured on the platform's own in three engines.
 */
const pickers: ReadonlySet<string> = new Set(['color', 'file']);

/** The two sides a field's control carries something on, read in its own direction. */
type Side = 'prefix' | 'suffix';

/** The slots a text input fills: a glyph on either side, and a host's button at its end. */
type Slotted = Side | 'action';

/**
 * How long a field waits after the last key before it says its count: a reading of typing rather
 * than of motion, so no token. GOV.UK's own says its count within a second of the reader stopping.
 */
const pause = 1000;

/**
 * The marks a field's buttons are drawn with, the adopted set's geometry on its grid, drawn here
 * rather than imported, as the toast's dismiss cross is: a component may not ask a host to import
 * a glyph for its own control to have a mark.
 */
const cross = svg`<path d="M18 6 6 18" /><path d="m6 6 12 12" />`;

/** The eye, on a password's button while its text is hidden. */
const eye = svg`<path
        d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"
    /><circle cx="12" cy="12" r="3" />`;

/** The eye struck through, on a password's button while its text is shown. */
const struck = svg`<path
        d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"
    /><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" /><path
        d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"
    /><path d="m2 2 20 20" />`;

/** A mark on the set's grid, hidden from the tree: its button is named by its label. */
function glyph(drawing: SVGTemplateResult): TemplateResult {
    return html`<svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
    >
        ${drawing}
    </svg>`;
}

/**
 * What a text field draws in its box beside the control, its prefix and its suffix, with the
 * buttons it carries at its end, and the count it draws under the box.
 *
 * **Each side is laid over the control's padding, in the box's one cell**, which the control's
 * padding widens to hold: the element measures each side and hands its width over as
 * `--ui-fx-prefix` and `--ui-fx-suffix`, since no rule can read one element's width into
 * another's padding. So the box, its boundary and every effect drawn on it stay the control's
 * own, and the effects' sheet needs no second box to light. A click on what a side draws passes
 * through to the control, which a click anywhere on the box has always reached; the buttons take
 * their own.
 *
 * **A button is the toast's dismiss button**: no box of its own, the glyph in the muted text, a
 * hover and a ring, and the 24px WCAG 2.2's 2.5.8 asks of a target.
 */
const affixes = css`
    .glow > * {
        grid-area: 1 / 1;
    }

    .side {
        z-index: 1;
        display: inline-flex;
        align-items: center;
        gap: calc(${reference('--ui-space')} / 2);
        align-self: center;
        padding-inline: ${reference('--ui-space')};
        pointer-events: none;
    }

    [data-side='prefix'] {
        justify-self: start;
    }

    [data-side='suffix'] {
        justify-self: end;
    }

    .affix {
        display: inline-flex;
        align-items: center;
        gap: calc(${reference('--ui-space')} / 2);
        color: ${reference('--ui-color-text-muted')};
    }

    /* Restated, since the display above outweighs the user agent's for [hidden]. */
    .side[hidden],
    .affix[hidden] {
        display: none;
    }

    /* What the element draws dims with a control that cannot be used; a button the page slotted
       keeps the state the page gave it, which a dimmed button it could still press would belie. */
    .glow:has(> :disabled) :is(.affix, .tool) {
        opacity: 0.5;
    }

    /* What the page slots at the end takes the pointer, as the side's own buttons do, and the
       text's colour rather than the box's, which is the accent a theme's glow is drawn in and
       turns to the danger on an invalid control: both are inherited, so the slot hands them on. */
    slot[name='action'] {
        color: ${reference('--ui-color-text')};
        pointer-events: auto;
    }

    input {
        padding-inline-start: max(${reference('--ui-space')}, var(--ui-fx-prefix, 0px));
        padding-inline-end: max(${reference('--ui-space')}, var(--ui-fx-suffix, 0px));
    }

    .tool {
        display: grid;
        place-items: center;
        min-inline-size: 24px;
        min-block-size: 24px;
        margin: 0;
        padding: 0;
        border: none;
        border-radius: ${reference('--ui-radius')};
        background: none;
        font: inherit;
        color: ${reference('--ui-color-text-muted')};
        cursor: pointer;
        pointer-events: auto;
        transition: background-color ${reference('--ui-duration-state')}
            ${reference('--ui-easing-state')};
    }

    .tool:hover:not(:disabled) {
        background: ${reference('--ui-color-hover')};
    }

    .tool:focus-visible {
        outline: 2px solid ${reference('--ui-color-focus')};
        outline-offset: 2px;
    }

    /* One dimension, as the toast's cross takes: a viewBox gives the glyph its ratio. */
    .tool svg {
        inline-size: ${reference('--ui-icon-size')};
        stroke-width: ${reference('--ui-icon-stroke')};
    }

    /* Kept in its place while there is nothing to clear, so the value does not move as the first
       character arrives, and out of the tree and the tab order. */
    .tool.idle {
        visibility: hidden;
    }

    /* A search's own clear button, which Chromium and WebKit draw and Firefox does not, given way
       to the one a page asked for, which would otherwise be drawn beside it — captured in WebKit. */
    :host([clear-label]:not([clear-label=''])) input::-webkit-search-cancel-button {
        display: none;
    }

    .count {
        color: ${reference('--ui-color-text')};
        font-size: ${reference('--ui-text-supporting')};
    }

    /* Said and not seen: the count is drawn above, and this is its voice once typing stops. */
    .said {
        position: absolute;
        inline-size: 1px;
        block-size: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
    }
`;

/**
 * A text input, drawn from the token layer rather than replaced.
 *
 * **You write the tag, not a control.** RFC 0005 reversed the rule this element was built
 * on: the `<input>`, its `<label>`, its help text and its message are rendered together in
 * one shadow root, so every IDREF resolves and nothing is left to wire from outside. The
 * attributes below are the platform's own, and the ones it computes with —
 * `type`, `pattern`, `min`, `max`, `step` — are handed to a real `<input>` that validates
 * them itself.
 *
 * **A prefix and a suffix are drawn inside its box**: text as `prefix-text` and `suffix-text`,
 * rendered here and joined to the control's description, since a text slotted from the host's
 * tree is one the control could not be described by; and a glyph in the `prefix` or `suffix`
 * slot, hidden from the tree. {@link affixes} says how they are laid out.
 *
 * **A button of the host's goes in the `action` slot**, at the box's end, after the clear button
 * and the password's: it is the host's own element, named by itself and reached by Tab after the
 * control and them, and the element neither names it nor dims it with a disabled control, since
 * what it does and when it can be pressed are the page's.
 *
 * @example
 * ```html
 * <ui-input label="Amount" help="In BRL, two decimals." type="number" name="amount"></ui-input>
 * ```
 */
export class UiInput extends UiTextField {
    /** The styles its shadow root adopts. */
    static override readonly styles: CSSResult[] = [field, affixes, fieldEffects('input', typed)];

    /** The properties Lit observes on this element. */
    static override readonly properties = {
        ...UiTextField.properties,
        // Not `prefix`, the namespace prefix every element already has, read-only: a framework
        // that sets properties would write to it and fail. Named as Material Web names its own.
        prefixText: { type: String, attribute: 'prefix-text', reflect: true },
        suffixText: { type: String, attribute: 'suffix-text', reflect: true },
        clearLabel: { type: String, attribute: 'clear-label', reflect: true },
        revealLabel: { type: String, attribute: 'reveal-label', reflect: true },
        countText: { type: String, attribute: 'count-text', reflect: true },
        type: { type: String, reflect: true },
        inputmode: { type: String, reflect: true },
        pattern: { type: String, reflect: true },
        min: { type: String, reflect: true },
        max: { type: String, reflect: true },
        step: { type: String, reflect: true },
    };

    /** Which control the platform draws, and which constraints it then applies. */
    type = 'text';

    /** Which keyboard a touch device offers, where `type` is not the right lever. */
    inputmode = '';

    /** The expression the value must match. Empty means no attribute is written. */
    pattern = '';

    /** The lowest accepted value, likewise. */
    min = '';

    /** The highest accepted value, likewise. */
    max = '';

    /** The granularity the value must fall on, likewise. */
    step = '';

    /**
     * Text drawn before the control, inside its box, such as `R$` or `https://`, and heard with
     * it. A glyph goes in the `prefix` slot instead.
     */
    prefixText = '';

    /** Text drawn after the control, inside its box, and heard with it. A glyph goes in `suffix`. */
    suffixText = '';

    /**
     * The name of a button drawn at the control's end that empties it, there while the control
     * holds a value the reader can change. Empty draws none.
     */
    clearLabel = '';

    /**
     * The name of a pressed button drawn at the end of a password's control, which shows its text
     * while pressed. Empty draws none, and a control of another type has none.
     */
    revealLabel = '';

    /**
     * A sentence counting what the control holds, drawn under it and describing it: `{count}` is
     * where the number of its characters goes, and `{remaining}` where the number its `maxlength`
     * still allows. Said again once the reader stops typing. Empty draws none.
     */
    countText = '';

    /** Whether a password's text is shown, which its button turns. */
    #revealed = false;

    /** The count as it was last said, which the live region under the control carries. */
    #said = '';

    /** The wait after the last key, at whose end the count is said. */
    #waiting: ReturnType<typeof setTimeout> | undefined;

    /**
     * Hears a suggestion's property write, which bubbles here from the `<ui-option>` itself, as a
     * select hears its choices; `src/select.ts` says why nothing removes the listener.
     */
    override connectedCallback(): void {
        super.connectedCallback();
        this.addEventListener(announcement, this.#redraw);
    }

    /** Draws again for a suggestion written, changed or taken away. */
    readonly #redraw = (): void => {
        this.requestUpdate();
    };

    /** The suggestions the host wrote, as its own `<ui-option>` children, in their order. */
    #suggestions(): UiOption[] {
        return [...this.children].filter((child) => child instanceof UiOption);
    }

    /**
     * The suggestions, as the `<datalist>` the control names by its `list`: drawn in here, since an
     * input finds a datalist only in its own tree, measured in the three engines. Each choice's
     * `value` is what the control is filled with and its text is drawn beside it; a choice with no
     * value leaves the attribute out, so its text stands for it, as on the platform's `<option>`.
     */
    #list(suggestions: readonly UiOption[]): TemplateResult | typeof nothing {
        if (suggestions.length === 0) {
            return nothing;
        }

        return html`<datalist id="suggestions">
            ${suggestions.map(
                (choice) =>
                    html`<option value=${attribute(choice.value)} ?disabled=${choice.disabled}>
                        ${choice.textContent}
                    </option>`,
            )}
        </datalist>`;
    }

    /** The slots something was slotted in, which a slot's change reports. */
    readonly #slotted = new Set<Slotted>();

    /** Takes note of something slotted, a glyph or the host's button, or taken away. */
    readonly #assigned = (event: Event): void => {
        const slot = event.target as HTMLSlotElement;
        const name = slot.name as Slotted;

        if (slot.assignedNodes().length > 0) {
            this.#slotted.add(name);
        } else {
            this.#slotted.delete(name);
        }

        this.requestUpdate();
    };

    /**
     * Hands each side's width to the control's padding as what it draws, its buttons or the space
     * token change it, written on this element, as the toast writes its dwell on itself, and
     * inherited into the root. A side with nothing on it is not drawn, measures nothing and
     * writes nothing, so a field that carries nothing keeps its own style untouched.
     */
    readonly #measuring = new ResizeObserver((entries) => {
        for (const { target } of entries) {
            const side = target as HTMLElement;
            const width = side.offsetWidth;
            const name = `--ui-fx-${String(side.dataset['side'])}`;

            if (width === 0) {
                this.style.removeProperty(name);
            } else {
                this.style.setProperty(name, `${String(width)}px`);
            }
        }
    });

    /** Starts measuring both sides, which are drawn for as long as the element is. */
    override firstUpdated(): void {
        for (const side of this.renderRoot.querySelectorAll('.side')) {
            this.#measuring.observe(side);
        }
    }

    /** What the reader typed, taken as the field takes it, and the count's wait begun again. */
    readonly #typing = (event: Event): void => {
        this.typed(event);
        this.#wait();
    };

    /**
     * Empties the control, says so as the platform's own clear does, and hands the focus back to
     * the control, since the button goes from under it.
     */
    readonly #clear = (): void => {
        this.value = '';
        this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
        this.dispatchEvent(new Event('change', { bubbles: true }));
        this.#wait();

        for (const control of this.renderRoot.querySelectorAll('input')) {
            control.focus();
        }
    };

    /** Shows a password's text, or hides it again. */
    readonly #reveal = (): void => {
        this.#revealed = !this.#revealed;
        this.requestUpdate();
    };

    /**
     * Begins the wait after which the count is said, ending any wait before it, so the count is
     * said once the reader stops typing rather than at each key.
     */
    #wait(): void {
        clearTimeout(this.#waiting);
        this.#waiting = setTimeout(() => {
            this.#said = this.#counted();
            this.requestUpdate();
        }, pause);
    }

    /** The count's sentence, with its numbers written in. */
    #counted(): string {
        const count = this.value.length;
        const most = Number.parseInt(this.maxlength, 10);

        return this.countText
            .replaceAll('{count}', String(count))
            .replaceAll('{remaining}', Number.isNaN(most) ? '' : String(most - count));
    }

    /** Whether a password's button is drawn: the control is a password's, and the button named. */
    #revealing(): boolean {
        return this.type === 'password' && this.revealLabel !== '';
    }

    /**
     * The buttons drawn at the control's end, each only where its label names it. The clear one
     * keeps its place while there is nothing to clear, idle, so the value does not move as the
     * first character arrives.
     */
    #tools(): TemplateResult[] {
        const tools: TemplateResult[] = [];

        if (this.clearLabel !== '') {
            const idle = this.value === '' || this.readonly || this.matches(':disabled');

            tools.push(
                html`<button
                    type="button"
                    class=${idle ? 'tool idle' : 'tool'}
                    part="clear"
                    aria-label=${this.clearLabel}
                    @click=${this.#clear}
                >
                    ${glyph(cross)}
                </button>`,
            );
        }

        if (this.#revealing()) {
            tools.push(
                html`<button
                    type="button"
                    class="tool"
                    part="reveal"
                    aria-label=${this.revealLabel}
                    aria-pressed=${String(this.#revealed)}
                    ?disabled=${this.matches(':disabled')}
                    @click=${this.#reveal}
                >
                    ${glyph(this.#revealed ? struck : eye)}
                </button>`,
            );
        }

        return tools;
    }

    /**
     * One side of the box: the glyph slotted there and the text, which the control's description
     * names, an empty span where there is none, hidden from the tree, which hears the text through
     * the description; the buttons the side carries, which are not; and, on the side that `acts`,
     * the slot a button of the host's is written in, after them. Not drawn while it holds none of
     * them.
     */
    #side(side: Side, tools: readonly TemplateResult[], acts = false): TemplateResult {
        const text = this[`${side}Text` as const];
        const marked = text !== '' || this.#slotted.has(side);
        const acting = acts && this.#slotted.has('action');

        return html`<span
            class="side"
            data-side=${side}
            part=${side}
            ?hidden=${!marked && tools.length === 0 && !acting}
            ><span class="affix" aria-hidden="true" ?hidden=${!marked}
                ><slot name=${side} @slotchange=${this.#assigned}></slot
                ><span id=${side}>${text}</span></span
            >${tools}${
                acts ? html`<slot name="action" @slotchange=${this.#assigned}></slot>` : nothing
            }</span
        >`;
    }

    /** The count under the control, and the live region it is said in once typing stops. */
    #count(): TemplateResult | typeof nothing {
        return this.countText === ''
            ? nothing
            : html`<span class="count" id="count" part="count" aria-hidden="true"
                      >${this.#counted()}</span
                  ><span class="said" aria-live="polite">${this.#said}</span>`;
    }

    /**
     * <kbd>Enter</kbd>, handed on to the form as the platform's own `<input>` would take it:
     * `src/submit.ts` carries the whole of it. Not from a control that opens a picker on the key
     * instead, which submits nothing in any engine.
     */
    readonly #entered = (event: KeyboardEvent): void => {
        if (!pickers.has(this.type)) {
            implicit(event, this, true);
        }
    };

    /**
     * A native `<input>` between what it carries on each side, and its count under it, in the
     * frame every text control shares.
     */
    override render(): TemplateResult {
        const suggestions = this.#suggestions();

        return this.frame(
            html`
                ${this.#side('prefix', [])}
                <input
                    id="control"
                    part="control"
                    type=${this.#revealing() && this.#revealed ? 'text' : this.type}
                    .value=${this.value}
                    name=${attribute(this.name)}
                    placeholder=${attribute(this.placeholder)}
                    autocomplete=${attribute(this.autocomplete)}
                    inputmode=${attribute(this.inputmode)}
                    pattern=${attribute(this.pattern)}
                    minlength=${attribute(this.minlength)}
                    maxlength=${attribute(this.maxlength)}
                    min=${attribute(this.min)}
                    max=${attribute(this.max)}
                    step=${attribute(this.step)}
                    list=${attribute(suggestions.length === 0 ? '' : 'suggestions')}
                    ?required=${this.required}
                    ?disabled=${this.matches(':disabled')}
                    ?readonly=${this.readonly}
                    aria-invalid=${this.invalid()}
                    aria-describedby=${this.described(
                        this.prefixText === '' ? '' : 'prefix',
                        this.suffixText === '' ? '' : 'suffix',
                        this.countText === '' ? '' : 'count',
                    )}
                    @focus=${arrive}
                    @input=${this.#typing}
                    @change=${this.changed}
                    @keypress=${this.#entered}
                />
                ${this.#side('suffix', this.#tools(), true)} ${this.#list(suggestions)}
                <!-- A suggestion written or taken away, which a slot reports and no property write
                     does. Hidden, so nothing else a host leaves unslotted is drawn. -->
                <slot hidden @slotchange=${this.#redraw}></slot>
            `,
            this.#count(),
        );
    }
}

/** The least height a textarea is drawn at, whatever its rows and its text. */
const least = css`calc(${reference('--ui-space')} * 10)`;

/**
 * A multi-line text control, drawn from the token layer rather than replaced.
 *
 * Everything {@link UiInput} says applies. What differs is that it grows with its text, from
 * the least height its rows ask for to a greatest one the host sets on its control, past which it
 * scrolls; that resizing is left on the vertical axis, because a control that grows sideways
 * breaks the layout around it; and that a `<textarea>` has no `type` and no `pattern` to validate
 * against.
 *
 * **It grows by `field-sizing: content`**, which draws the box at its text's height and reads
 * `rows` for nothing, so the rows are written as its least height instead. An engine without it,
 * Firefox before 152, keeps the box at its rows and scrolls, as it always has.
 *
 * @example
 * ```html
 * <ui-textarea label="Notes" name="notes" rows="4"></ui-textarea>
 * ```
 */
export class UiTextarea extends UiTextField {
    /** The styles its shadow root adopts. */
    static override readonly styles: CSSResult[] = [
        field,
        css`
            textarea {
                min-block-size: ${least};
                resize: vertical;
                /* The box at its text's height, from its least height to a greatest one the host
                   sets on ::part(control), past which it scrolls. */
                field-sizing: content;
            }
        `,
        fieldEffects('textarea', typed),
    ];

    /** The properties Lit observes on this element. */
    static override readonly properties = {
        ...UiTextField.properties,
        rows: { type: String, reflect: true },
    };

    /**
     * How many lines the control starts at, which it grows past as its text does. Empty leaves
     * the platform's own default.
     */
    rows = '';

    /**
     * The least height the rows ask for, written on the control, or an empty string where there are
     * no rows to read.
     *
     * Under `field-sizing: content` the platform reads `rows` for nothing: measured in Chromium
     * 153, Firefox 155 and WebKit 26.5, an empty box of four rows was drawn one line tall. So the
     * rows are written as a least height, in lines of the control's own, `lh`, with its padding
     * and its border, never below the sheet's. An engine without `field-sizing` reads the
     * attribute as it always has, and draws the same height.
     */
    #least(): string {
        const rows = Number.parseInt(this.rows, 10);
        const space = String(reference('--ui-space'));

        // The border is the 1px each side the shared sheet draws.
        return Number.isNaN(rows)
            ? ''
            : `max(${String(least)}, calc(${String(rows)}lh + ${space} * 2 + 2px))`;
    }

    /** A native `<textarea>`, in the frame every text control shares. */
    override render(): TemplateResult {
        return this.frame(html`
            <textarea
                id="control"
                part="control"
                .value=${this.value}
                name=${attribute(this.name)}
                placeholder=${attribute(this.placeholder)}
                autocomplete=${attribute(this.autocomplete)}
                minlength=${attribute(this.minlength)}
                maxlength=${attribute(this.maxlength)}
                rows=${attribute(this.rows)}
                ${styled({ 'min-block-size': this.#least() })}
                ?required=${this.required}
                ?disabled=${this.matches(':disabled')}
                ?readonly=${this.readonly}
                aria-invalid=${this.invalid()}
                aria-describedby=${this.described()}
                @focus=${arrive}
                @input=${this.typed}
                @change=${this.changed}
            ></textarea>
        `);
    }
}

// Stryker disable next-line StringLiteral: the registration runs once, at import, inside
// the warm process Stryker switches mutants in — so by the time a mutant on this line is
// active the element is already defined under the original name, and no test can observe
// the change. Outside the runner's reach, not an equivalent mutant.
customElements.define('ui-input', UiInput);

// Stryker disable next-line StringLiteral: the same, for the same reason.
customElements.define('ui-textarea', UiTextarea);

declare global {
    interface HTMLElementTagNameMap {
        'ui-input': UiInput;
        'ui-textarea': UiTextarea;
    }
}
