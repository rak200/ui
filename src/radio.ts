import { LitElement, css, html, nothing, type CSSResult, type TemplateResult } from 'lit';
import { checked } from './check.js';
import { controlEffects } from './effects.js';
import { followed } from './pointer.js';
import { arrive, watch } from './ring.js';
import { reference } from './reference.js';
import { Description } from './description.js';
import { kept, restored } from './state.js';
import { implicit } from './submit.js';

/** Which way a group lays its options out, and announces that it did. */
export type RadioOrientation = 'vertical' | 'horizontal';

/** What a group draws each choice as: a radio beside its text, or a card, joined to the next. */
export type RadioVariant = 'radios' | 'cards';

// Stryker disable next-line StringLiteral: both ends of this event read the constant — the
// declaration dispatches it and the group listens for it — so a different name, the empty
// string included, still meets itself. Nothing outside this module names it, which is what
// makes the mutant provably equivalent rather than merely uncaught.
const announcement = 'ui-radio-changed';

/**
 * The name the rendered controls share, which is what makes them one group.
 *
 * It never leaves this shadow root and never reaches a form: a radio group with no form
 * owner is scoped by its **tree**, so one literal is safe in every instance on a page —
 * two groups carrying it are two groups, measured. What a form submits is the host's own
 * `name`, through `ElementInternals`.
 */
const grouping = 'option';

/**
 * The size the control is drawn at, and a floor rather than a preference.
 *
 * The same measurement `src/checkbox.ts` carries, taken again on this element: a native
 * radio is 13x13 in this engine, which is under WCAG 2.2's **2.5.8 Target Size (Minimum)**
 * of 24x24 and escapes it only through that criterion's *user agent control* exception.
 * Drawing it ourselves gives the exception up, so the floor becomes ours to hold, and
 * `max()` is what holds it: a host who shrinks `--ui-space` cannot take this control below
 * the floor without saying so in their own CSS.
 *
 * Written out rather than imported from the checkbox, for the reason `src/select.ts` gives
 * about the box it shares with `src/input.ts` — and answered the same way, on the same
 * terms: `tests/radio.test.ts` mounts both controls and asserts they agree on the size,
 * the boundary, the fill and the focus ring, so something compares them and it fails when
 * they drift.
 */
const size = css`max(24px, calc(${reference('--ui-space')} * 3))`;

/**
 * The mark, as a mask rather than a picture — the same decision `src/checkbox.ts` explains
 * at length, reached here without a picture at all.
 *
 * A checkbox's tick needs a path and therefore a `data:` URI; a radio's mark is a circle,
 * which is a gradient with a size. What both share is that the shape carries no colour:
 * the dot is `--ui-color-accent-contrast`, painted on the control's `::before` and cut to
 * this circle, so no colour is frozen anywhere a host could not override it.
 */
const mark = css`radial-gradient(circle closest-side, #000 100%, transparent 100%)`;

/**
 * One choice in a {@link UiRadioGroup}: a value, and the text beside it.
 *
 * **It draws nothing.** The group renders the real `<input type="radio">` and the
 * `<label>` around it, because a `role="radiogroup"`, the name pointing at it and the
 * controls it contains have to share one tree scope — `ARCHITECTURE.md`, *A relationship
 * needs one tree scope*. So this element exists to be read rather than to be seen, the way
 * `<ui-option>` does for `<ui-select>`.
 *
 * @example
 * ```html
 * <ui-radio value="free">Free</ui-radio>
 * ```
 */
export class UiRadio extends LitElement {
    /** The styles its shadow root adopts. */
    static override readonly styles: CSSResult = css`
        :host {
            display: none;
        }
    `;

    /** The properties Lit observes on this element. */
    static override readonly properties = {
        value: { type: String, reflect: true },
        checked: { type: Boolean, reflect: true },
        disabled: { type: Boolean, reflect: true },
        description: { type: String, reflect: true },
    };

    /** What the group submits while this choice is the one in force. */
    value = '';

    /** Whether this is the choice a group with no `value` starts on, and resets to. */
    checked = false;

    /** Whether this one choice refuses interaction, the rest of the set staying live. */
    disabled = false;

    /**
     * What describes this choice, drawn under its text in the group's root and heard with it: the
     * group renders the control, so the text has to be there too, where a reference reaches it.
     */
    description = '';

    /**
     * Tells the group something changed, on every update and on every slot change.
     *
     * A property write is not something a `MutationObserver` reports, which is what makes a
     * declaration this package owns different from an element a host wrote: the property is
     * reactive here. It bubbles because the choices are the group's own light-DOM children,
     * and it is dispatched from `updated()` rather than from `disconnectedCallback`, which
     * has no path left to bubble along.
     */
    override updated(): void {
        this.#announce();
    }

    readonly #announce = (): void => {
        this.dispatchEvent(new Event(announcement, { bubbles: true }));
    };

    /** The slot its text arrives in, which tells the group when the text changes. */
    override render(): TemplateResult {
        return html`<slot @slotchange=${this.#announce}></slot>`;
    }
}

/**
 * A set of choices, laid out and named as one thing.
 *
 * **It hand-rolls no roving tabindex and it brings no state machine.** Native radios
 * sharing a `name` **are** the APG **Radio Group** pattern — one tab stop, arrow keys that
 * move *and* select, wrapping at the ends, and left/right swapped under `dir="rtl"` — and
 * that holds inside a shadow root, where the group is scoped by its tree because the
 * controls have no form owner. `tests/radio.test.ts` measures it rather than trusting it.
 * `ARCHITECTURE.md`, *Behaviour is delegated*, carries why no machine arrived.
 *
 * **What it owns is what the platform leaves out**: the drawing, the layout, the group's
 * own name, help and message, and form participation through `ElementInternals` — a
 * control in a shadow root has no form owner, so the element answers for the value, the
 * validity and the three form lifecycle callbacks.
 *
 * **It draws each choice as a radio beside its text, or, as `variant="cards"`, as a card**,
 * joined to the next as a group's buttons are, the one chosen in the selected names a select's
 * chosen option is drawn in: RFC 0010's. A choice's `description` is drawn in either, under its
 * text.
 *
 * @example
 * ```html
 * <ui-radio-group label="Plan" name="plan" help="Change it any time.">
 *   <ui-radio value="free">Free</ui-radio>
 *   <ui-radio value="pro" checked>Pro</ui-radio>
 * </ui-radio-group>
 * ```
 */
export class UiRadioGroup extends LitElement {
    /** The styles its shadow root adopts: its own, and a drawn control's effects under the radio's taste name, the controls it draws being radios. */
    static override readonly styles: CSSResult[] = [
        css`
            :host {
                display: block;
                font-family: ${reference('--ui-font')};
            }

            /* The vertical rhythm between the label, the set and whatever is under it. */
            .stack {
                display: flex;
                flex-direction: column;
                gap: calc(${reference('--ui-space')} / 2);
            }

            .label {
                color: ${reference('--ui-color-text')};
            }

            /* :disabled rather than [disabled], the host's own attribute and not a fieldset's. */
            :host(:disabled) .label {
                color: ${reference('--ui-color-text-muted')};
            }

            .options {
                display: flex;
                flex-direction: column;
                gap: calc(${reference('--ui-space')} / 2);
            }

            /* Laid out by the attribute rather than by the host's own CSS, so the drawing and
           the announcement cannot disagree: orientation sets both this rule and
           aria-orientation, and a host who reached for flex-direction instead would change
           one of the two. */
            :host([orientation='horizontal']) .options {
                flex-direction: row;
                flex-wrap: wrap;
                column-gap: calc(${reference('--ui-space')} * 2);
            }

            /* The label CONTAINS its control, so there is no IDREF to resolve and no id to
           generate — the same shape src/checkbox.ts takes, and the reason the click target
           covers the text for free. align-items rather than center: an option whose text
           wraps to two lines should keep its control on the first. */
            .option {
                display: flex;
                align-items: center;
                gap: calc(${reference('--ui-space')} / 2);
                color: ${reference('--ui-color-text')};
                cursor: pointer;
            }

            /* The frame round the control, which the pointer engine follows and a band of the
               edge is drawn on: the control's size, as a grid round it, and its round corners. */
            .frame {
                display: grid;
                flex: none;
                border-radius: 50%;
            }

            .option:has(input:disabled) {
                color: ${reference('--ui-color-text-muted')};
                cursor: not-allowed;
            }

            /* A choice that has a description lays the description under its text, from where the
               text starts, the control centred on the text's line as it is without one. */
            .option:has(.description) {
                display: grid;
                grid-template-columns: auto 1fr;
                row-gap: calc(${reference('--ui-space')} / 4);
            }

            .description {
                grid-column: 2;
                color: ${reference('--ui-color-text-muted')};
                font-size: ${reference('--ui-text-supporting')};
            }

            /* cards: each choice a card, larger than a radio and its text, joined to the next as a
               group's buttons are, each edge they share drawn once and the corners they share
               squared; a row of them is as wide as the set, each card as wide as the next. The
               card is the label, so a click anywhere on it chooses it, and the control stays in
               it, drawn as it is: the card is the choice's surface, and the control says it is
               the one made. */
            /* A stacking context of its own, so the card drawn over its neighbours is drawn over
               them alone, never over what follows the set. */
            :host([variant='cards']) .options {
                gap: 0;
                isolation: isolate;
            }

            :host([variant='cards'][orientation='horizontal']) .options {
                flex-wrap: nowrap;
            }

            /* Laid out as any choice is, its description under its text by the rule above. */
            :host([variant='cards']) .option {
                flex: 1 1 0;
                position: relative;
                padding: calc(${reference('--ui-space')} * 1.5);
                background-color: ${reference('--ui-color-surface-control')};
                border: 1px solid ${reference('--ui-color-border')};
                transition:
                    background-color ${reference('--ui-duration-state')}
                        ${reference('--ui-easing-state')},
                    border-color ${reference('--ui-duration-state')}
                        ${reference('--ui-easing-state')};
            }

            :host([variant='cards']:not([orientation='horizontal'])) .option + .option {
                margin-block-start: -1px;
            }

            :host([variant='cards'][orientation='horizontal']) .option + .option {
                margin-inline-start: -1px;
            }

            :host([variant='cards']:not([orientation='horizontal'])) .option:first-child {
                border-start-start-radius: ${reference('--ui-radius')};
                border-start-end-radius: ${reference('--ui-radius')};
            }

            :host([variant='cards']:not([orientation='horizontal'])) .option:last-child {
                border-end-start-radius: ${reference('--ui-radius')};
                border-end-end-radius: ${reference('--ui-radius')};
            }

            :host([variant='cards'][orientation='horizontal']) .option:first-child {
                border-start-start-radius: ${reference('--ui-radius')};
                border-end-start-radius: ${reference('--ui-radius')};
            }

            :host([variant='cards'][orientation='horizontal']) .option:last-child {
                border-start-end-radius: ${reference('--ui-radius')};
                border-end-end-radius: ${reference('--ui-radius')};
            }

            /* Under the pointer an unchosen card's edge goes to the text, as a control's does, and
               the card is drawn over its neighbours, so its whole edge shows. */
            :host([variant='cards']) .option:hover:has(input:not(:disabled)) {
                border-color: ${reference('--ui-color-text')};
                z-index: 1;
            }

            /* The card chosen is drawn in the selected names a select's chosen option is, laid over
               a card's own fill, and edged in the accent, over its neighbours. */
            :host([variant='cards']) .option:has(input:checked) {
                background-image: linear-gradient(
                    ${reference('--ui-color-selected')},
                    ${reference('--ui-color-selected')}
                );
                color: ${reference('--ui-color-selected-contrast')};
                border-color: ${reference('--ui-color-accent')};
                z-index: 1;
            }

            :host([variant='cards']) .option:has(input:checked) .description {
                color: inherit;
            }

            :host([variant='cards']) .option:hover:has(input:checked:not(:disabled)) {
                background-image: linear-gradient(
                    ${reference('--ui-color-selected-hover')},
                    ${reference('--ui-color-selected-hover')}
                );
                border-color: ${reference('--ui-color-accent')};
            }

            /* The set's error edges every card in the danger, as it edges every control, under the
               pointer and chosen alike. */
            :host([variant='cards']) .options[aria-invalid='true'] .option,
            :host([variant='cards'])
                .options[aria-invalid='true']
                .option:hover:has(input:not(:disabled)) {
                border-color: ${reference('--ui-color-danger')};
            }

            /* appearance: none is this component's whole cost, and it is taken for the reason
           ARCHITECTURE.md states as a debt rather than a free hand: it removes the
           platform's dot, its target size and its behaviour under forced colors in one
           declaration, and each of those is answered below. What it buys is a radio that
           belongs beside the checkbox this kit already draws — a native 13px radio next to
           a drawn 24px checkbox would argue cosmetically for a difference that is
           semantic. */
            input {
                appearance: none;
                box-sizing: border-box;
                flex: none;
                /* The user agent puts 3px around a radio. Left in, it would put the control
               off centre against the text beside it. */
                margin: 0;
                inline-size: ${size};
                block-size: ${size};
                /* A circle, and the one measurement here that is not a token: the shape is what
               tells a radio from a checkbox before either is read, so it cannot follow
               --ui-radius without a square radio becoming possible. */
                border-radius: 50%;
                background-color: ${reference('--ui-color-surface-control')};
                background-repeat: no-repeat;
                border: 1px solid ${reference('--ui-color-border')};
                cursor: inherit;
                /* The glow a theme lights a control with, as src/checkbox.ts draws it: lit in
               this colour, the accent, and the danger below on an invalid group. */
                color: ${reference('--ui-color-accent')};
                box-shadow: ${reference('--ui-elevation-control')};
                /* What the mark is laid out against. */
                position: relative;
                /* The focus ring is deliberately not in this list, for the reason
               src/button.ts gives beside its own: delaying the affordance that says *this
               is where you are* is the opposite of what it exists to do. */
                transition:
                    background-color ${reference('--ui-duration-state')}
                        ${reference('--ui-easing-state')},
                    border-color ${reference('--ui-duration-state')}
                        ${reference('--ui-easing-state')};
            }

            input:checked {
                background-color: ${reference('--ui-color-accent')};
                border-color: ${reference('--ui-color-accent')};
            }

            /* The mark is painted over the fill, in the accent's label, the way the checkbox's
           is and for its reason: a hole shows whatever the control sits on, which is the
           label only by coincidence. On the control's own ::before, with inset: -1px to
           reach back over the border, so the dot is centred on the whole control. */
            input:checked::before {
                content: '';
                position: absolute;
                inset: -1px;
                background-color: ${reference('--ui-color-accent-contrast')};
                mask-image: ${mark};
                mask-size: calc(${size} / 2);
                mask-position: center;
                mask-repeat: no-repeat;
            }

            /* Unselected, the boundary finishes the mix it already started — the same hover
           ui-input and ui-checkbox have, because it is the same boundary. Selected, the
           boundary is not what the eye is on, so the fill moves instead, the way
           ui-button's does.

           The disabled guard is measured rather than assumed: a disabled control still
           matches :hover. */
            input:hover:not(:disabled) {
                border-color: ${reference('--ui-color-text')};
            }

            input:checked:hover:not(:disabled) {
                background-color: ${reference('--ui-color-accent-hover')};
                border-color: ${reference('--ui-color-accent-hover')};
            }

            /* A visible focus ring is not decoration: removing it is the single most common way
           a component stops being usable by keyboard — and on a radio group it is the only
           thing that says which option an arrow key just moved to. */
            input:focus-visible {
                outline: 2px solid ${reference('--ui-color-focus')};
                outline-offset: 2px;
            }

            /* Nothing that cannot be used glows: a glow says a control is there to be reached. */
            input:disabled {
                cursor: not-allowed;
                opacity: 0.5;
                box-shadow: none;
            }

            /* The error is the SET's, not one option's: what a radio group gets wrong is the
           choice. Read off the rendered aria-invalid rather than a reflected attribute on
           the host, which is the trap ui-checkbox measured — Lit reflects an empty string
           default as an empty attribute, and an attribute-presence selector matches every
           element.

           This used to retarget --ui-color-border over the whole subtree, because no
           selector in this sheet could reach a control two elements down in the host's
           tree. The controls are in here now, so the rule names them, under the pointer too,
           where the answers above outweigh the first. */
            .options[aria-invalid='true'] input,
            .options[aria-invalid='true'] input:hover:not(:disabled) {
                border-color: ${reference('--ui-color-danger')};
                color: ${reference('--ui-color-danger')};
            }

            .help {
                color: ${reference('--ui-color-text')};
                font-size: ${reference('--ui-text-supporting')};
            }

            /* Colour is not the only cue — the message says what is wrong, and aria-invalid
           marks the group whatever the styling does. */
            .error {
                color: ${reference('--ui-color-danger')};
                font-size: ${reference('--ui-text-supporting')};
            }

            /* Forced colors replaces every author colour with one from the user's palette, so
           the accent that says *selected* becomes the same Canvas as the surface that says
           *not* — the state disappears, silently, for the people who turned the mode on to
           see states more clearly. System colours are the ones forced colors keeps, so the
           selected state names Highlight and the difference survives. The mark is an author
           colour too, so it names HighlightText, the colour the mode pairs with Highlight;
           its shape is a mask, which the mode leaves alone.

           Opacity is not a colour and is not forced, so the disabled control would still be
           half-transparent against a palette chosen for contrast. GrayText is what that
           mode has for *unavailable*, and it is a colour rather than a veil. */
            @media (forced-colors: active) {
                input:checked {
                    background-color: Highlight;
                    border-color: Highlight;
                }

                input:checked::before {
                    background-color: HighlightText;
                }

                input:disabled {
                    border-color: GrayText;
                    opacity: 1;
                }

                /* A chosen card's fill is forced back to a card's, so its edge says it is chosen. */
                :host([variant='cards']) .option:has(input:checked) {
                    border-color: Highlight;
                }
            }
        `,
        controlEffects('radio'),
    ];

    /** Takes part in the form it sits in. */
    static readonly formAssociated = true;

    /**
     * Focus is delegated, so `focus()` and `reportValidity()` reach a control — the host is
     * not a focusable element. Measured with the group: the delegation lands on the first
     * option rather than making all of them tab stops, because the roving one is still the
     * platform's.
     */
    static override readonly shadowRootOptions = {
        ...LitElement.shadowRootOptions,
        delegatesFocus: true,
    };

    /** The properties Lit observes on this element. */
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
        orientation: { type: String, reflect: true },
        variant: { type: String, reflect: true },
        required: { type: Boolean, reflect: true },
        // Written onto the attribute by `willUpdate()` rather than reflected, which says why.
        disabled: { type: Boolean },
    };

    /**
     * The accessible name, and the text above the set.
     *
     * A plain field rather than the `accessor` keyword, for the reason `src/button.ts`
     * gives beside its own — and so for every property below.
     */
    label = '';

    /** Supporting text under the set, which survives an error rather than yielding. */
    help = '';

    /** The message, which paints the boundaries and is announced with the group. */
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
     * The choice currently made.
     *
     * **Empty means _the declared default_ rather than _nothing_**, which is what lets a
     * `<ui-radio checked>` mean what `<input checked>` means and a reset return to it.
     * Not reflected, the way a native control's `checked` IDL attribute is not.
     */
    value = '';

    /** Which way the options are laid out, and what the group announces it did. */
    orientation: RadioOrientation = 'vertical';

    /** What each choice is drawn as: a radio beside its text, the default, or a card. */
    variant: RadioVariant = 'radios';

    /** Whether a form is invalid while no choice is made. */
    required = false;

    /** Whether the whole set refuses interaction, and submits nothing. */
    disabled = false;

    readonly #internals = this.attachInternals();

    /**
     * The sentence a `<ui-tooltip>` hands over, which this element renders into its own
     * root — an IDREF written out there reaches nothing in here. `src/description.ts`
     * carries the whole of it, and the constructor is where it has to be built.
     *
     * **The group is what it describes, not each radio.** The description is about the
     * question, and a reader arriving at the group hears it once rather than once per
     * choice — which is the same node `aria-labelledby` and `error` already point at.
     */
    readonly #description = new Description(this);

    readonly #redraw = (): void => {
        this.requestUpdate();
    };

    /**
     * Redraws when a choice's properties change, which a slot cannot report, and starts watching the
     * page's focus, so the ring the reader saw before a radio's first focus is already recorded
     * when the glide needs it.
     */
    override connectedCallback(): void {
        super.connectedCallback();
        // Stryker disable next-line CallExpression: watch() adds the page's two listeners, and in
        // the warm process Stryker switches mutants in, a run before has already added them, so the
        // call gone changes nothing a test can see. Outside the runner's reach, not an equivalent
        // mutant: on a page with radios and nothing else that watches, nothing would add them, and
        // the ring would never glide to one.
        watch();

        // The half a slot cannot report: a property write on a choice. It reaches here by
        // bubbling, because the choices are this element's own light-DOM children.
        //
        // There is deliberately no removal in `disconnectedCallback`. A listener an element
        // holds on *itself* cannot outlive it, and `#redraw` is one stable reference, so
        // re-adding it on a reconnect is discarded rather than doubled.
        this.addEventListener(announcement, this.#redraw);
    }

    /** Every choice a host declared, in the order they were written. */
    #choices(): UiRadio[] {
        return [...this.querySelectorAll('ui-radio')];
    }

    /**
     * The choice in force: the host's `value` where it names one, the declared default
     * otherwise.
     *
     * The fallback is the platform's own rule read off the declarations — the first choice
     * marked `checked`, and failing that nothing at all, which is what a native set with no
     * checked radio in it does. A radio group differs from a `<select>` exactly here: it
     * has an empty state and a drop-down does not.
     */
    #chosen(): string {
        const choices = this.#choices();

        if (choices.some((choice) => choice.value === this.value)) {
            return this.value;
        }

        return choices.find((choice) => choice.checked)?.value ?? '';
    }

    /** The validity, taken from a control that computed it. */
    #publish(control: HTMLInputElement): void {
        if (this.error !== '') {
            this.#internals.setValidity({ customError: true }, this.error, control);

            return;
        }

        this.#internals.setValidity(control.validity, control.validationMessage, control);
    }

    /**
     * The value and the validity, which move together here or disagree anywhere.
     *
     * The first control is the one asked, and it is the one the browser would focus when a
     * form reports an invalid group. Iterated rather than asserted, for the reason
     * `src/input.ts` gives beside the same shape: a null branch here is unreachable, which
     * is a coverage hole and an immortal mutant at once.
     */
    override updated(): void {
        this.#internals.setFormValue(this.#chosen(), kept(this, this.value));

        for (const control of this.renderRoot.querySelectorAll('input')) {
            this.#publish(control);

            return;
        }

        // A group with no choices declared has nothing to validate against and nothing to
        // submit, which is a state a host can reach by writing an empty element.
        this.#internals.setValidity({});
    }

    /** A choice made by hand, mirrored back and re-dispatched. */
    readonly #changed = (event: Event): void => {
        checked(event);
        this.value = (event.target as HTMLInputElement).value;
        this.dispatchEvent(new Event('change', { bubbles: true }));
    };

    /**
     * <kbd>Enter</kbd> on a choice, handed on to the form as the platform's own radio would take
     * it: to the form's default button, and never to a form with none. `src/submit.ts` carries
     * the whole of it.
     */
    readonly #entered = (event: KeyboardEvent): void => {
        implicit(event, this, false);
    };

    /** A form reset, which returns to the choice the declarations name. */
    formResetCallback(): void {
        this.value = '';
    }

    /**
     * Writes `disabled` onto the attribute before the render, which gives the controls
     * `:disabled`, for the reason `UiButton`'s `willUpdate()` gives: the attribute stays the
     * host's own, so a `<fieldset disabled>` reaches the set without outliving the fieldset.
     */
    override willUpdate(): void {
        this.toggleAttribute('disabled', this.disabled);
    }

    /**
     * A change to whether the platform holds the set disabled, which a `<fieldset disabled>`
     * above it makes as well as its own attribute. The render reads the new state.
     */
    formDisabledCallback(): void {
        this.requestUpdate();
    }

    /**
     * Restoring after a back-navigation, or a reload in Firefox, where the browser hands a state
     * back: taken only where this element saved it, for the reason `src/state.ts` gives. The state
     * is the choice made, empty where none was, so a choice nobody made stays unmade.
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

    /** Whether the group currently satisfies its constraints. */
    get validity(): ValidityState {
        return this.#internals.validity;
    }

    /** The message a form would report for it, empty while the group is valid. */
    get validationMessage(): string {
        return this.#internals.validationMessage;
    }

    /**
     * The ids describing the group, in the order a reader needs them.
     *
     * **A sentence handed over by a `<ui-tooltip>` follows both of them**, and where it
     * goes is `src/description.ts`'s to say rather than this file's. This was the last of
     * three copies of the same composition — `src/input.ts` and `src/select.ts` carried
     * the other two — and the handoff is what gave them a second thing to compose.
     */
    #described(): string | typeof nothing {
        return this.#description.described(
            this.error === '' ? '' : 'error',
            this.help === '' ? '' : 'help',
        );
    }

    /**
     * One declaration, as the label and control the platform needs.
     *
     * **`.checked` is a property binding and `?checked` would be wrong**, which is not a
     * style choice: on a radio the content attribute is `defaultChecked`, so once the
     * control has been interacted with — or once anything has set the property — the
     * attribute stops driving the live state. Measured, as a reset that redrew the
     * declared default and left the control on the choice the reader had made.
     *
     * **A choice's description is drawn in its label, hidden, and named by `aria-describedby`.**
     * In the label it is part of what a click chooses; hidden there it stays out of the name the
     * label gives the control, which is the choice's text alone; and `aria-describedby` reaches a
     * hidden node it names, so the control is described by it.
     */
    #draw(choice: UiRadio, chosen: string, at: number): TemplateResult {
        const described = choice.description === '' ? undefined : `description-${String(at)}`;

        return html`<label class="option" part="option">
            <span class="frame" ${followed()}
                ><input
                    type="radio"
                    part="control"
                    name=${grouping}
                    value=${choice.value}
                    .checked=${choice.value === chosen}
                    ?disabled=${this.matches(':disabled') || choice.disabled}
                    ?required=${this.required}
                    aria-describedby=${described ?? nothing}
                    @change=${this.#changed}
                    @focus=${arrive}
                    @keypress=${this.#entered}
            /></span>
            <span part="option-label">${choice.textContent}</span>
            ${
                described === undefined
                    ? nothing
                    : html`<span
                          class="description"
                          id=${described}
                          part="option-description"
                          aria-hidden="true"
                          >${choice.description}</span
                      >`
            }
        </label>`;
    }

    /**
     * The label, the choices as one radio group, and the help, the error and the description beside
     * them.
     */
    override render(): TemplateResult {
        const chosen = this.#chosen();

        return html`
            <div class="stack" part="stack">
                <span class="label" id="label" part="label">${this.label}</span>
                <div
                    class="options"
                    part="options"
                    role="radiogroup"
                    aria-labelledby="label"
                    aria-orientation=${this.orientation}
                    aria-invalid=${this.error === '' ? nothing : 'true'}
                    aria-describedby=${this.#described()}
                >
                    ${this.#choices().map((choice, at) => this.#draw(choice, chosen, at))}
                </div>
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
                <!-- The structural half, which slotchange reports and no observer has to.
                     What it holds draws nothing: a declaration is display: none. -->
                <slot @slotchange=${this.#redraw}></slot>
            </div>
        `;
    }
}

// Stryker disable next-line StringLiteral: the registration runs once, at import, inside
// the warm process Stryker switches mutants in — so by the time a mutant on this line is
// active the element is already defined under the original name, and no test can observe
// the change. Outside the runner's reach, not an equivalent mutant.
customElements.define('ui-radio', UiRadio);

// Stryker disable next-line StringLiteral: the same, for the same reason.
customElements.define('ui-radio-group', UiRadioGroup);

declare global {
    interface HTMLElementTagNameMap {
        'ui-radio': UiRadio;
        'ui-radio-group': UiRadioGroup;
    }
}
