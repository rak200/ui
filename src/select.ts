import { LitElement, css, html, nothing, type CSSResult, type TemplateResult } from 'lit';
import { fieldEffects, panelEffects, type Panel } from './effects.js';
import { cover, followed } from './pointer.js';
import { reference } from './reference.js';
import { arrive, watch } from './ring.js';
import { Description } from './description.js';
import { kept, restored } from './state.js';

// Stryker disable all: read once, at import, into the styles the class is defined with — so in the
// warm process Stryker switches mutants in, the original selectors stand before any mutant is
// active. panelEffects() itself is graded where tests/effects.test.ts builds it at test time.
/**
 * Where the drawn list's parts are, for its effects: the base appearance's picker, the choices and
 * the groups the component draws into the control, and the caret in the control's icon. The
 * platform places the list, below the control unless there is no room, and writes nowhere which
 * side it took, so no rule can read it, and the list comes from above: the side it hangs above on
 * is a selector that matches nothing. Where the list is the system's, none of this is drawn.
 */
const parts: Panel = {
    panel: 'select:not([multiple])::picker(select)',
    open: 'select:not([multiple]):open::picker(select)',
    closed: 'select:not([multiple]):not(:open)::picker(select)',
    above: 'select:not(*)::picker(select)',
    items: 'select:not([multiple]):open > :is(option, optgroup)',
    item: (place) => `select:not([multiple]):open > :nth-child(${String(place)})`,
    rest: 'select:not([multiple]):open > :nth-child(n + 7)',
    caret: 'select:not([multiple])::picker-icon',
    turned: 'select:not([multiple]):open::picker-icon',
};
// Stryker restore all

/**
 * One arm of the caret, and the gap it keeps from the edge.
 *
 * A fraction of the space token rather than a literal, so the mark scales with everything
 * else a host retunes — and small enough that the two arms plus their gap fit inside the
 * padding reserved for them below.
 */
const arm = css`calc(${reference('--ui-space')} * 0.75)`;

/**
 * The room the caret needs, which the text must not run into.
 *
 * The caret ends one space from the edge and is two arms wide, so this is that plus one
 * more space of air. Written as the sum rather than as a number, because a number would be
 * right at the default space token and wrong at every other.
 */
const clearance = css`calc(${reference('--ui-space')} * 2 + ${arm} * 2)`;

/**
 * The event a declaration fires when anything about it changes.
 *
 * **Private to the package**, and a mechanism rather than an API: `<ui-select>` and `<ui-input>`,
 * which takes `<ui-option>`s as its suggestions, listen for it, and a host listens to them, never to
 * this.
 */
// Stryker disable next-line StringLiteral: every end of this event reads the constant — the
// declaration dispatches it, and the select and the input listen for it — so a different name,
// the empty string included, still meets itself. Nothing names it but through the constant,
// which is what makes the mutant provably equivalent rather than merely uncaught.
export const announcement = 'ui-option-changed';

/**
 * What {@link UiOption} and {@link UiOptgroup} have in common, which is that they draw
 * nothing.
 *
 * **A declaration rather than a control**, and the first of its kind here: every other
 * element in this package renders something a person can see. These two exist so that the
 * choices a host writes stay markup, while the thing the platform actually needs — real
 * `<option>` elements inside a real `<select>` — is built from them.
 *
 * They announce themselves on every update, and that is the half a `MutationObserver`
 * cannot do: `option.selected = true` is a property write, and no observer reports one.
 * Measured on the shape this replaced, where the control simply never moved. Because these
 * are this package's own elements the property is reactive, so the announcement is the
 * platform's own change detection rather than a watcher over somebody else's element.
 *
 * **Arriving and leaving are announced from the slot rather than from a callback**, and
 * that is measured rather than chosen: an event dispatched from `disconnectedCallback` has
 * no path left to bubble along — the option is already out of the tree, and the removal
 * never reached the select. A slot reports both directions, which is the thing it exists
 * to tell you.
 *
 * **Each declaration carries its own slot, and that is why**: a slot reports only the
 * nodes assigned to *it*, so `<ui-select>`'s own slot sees a choice added or removed at the
 * top level and sees nothing at all when one moves inside an `<ui-optgroup>`. Measured, as
 * a removal from inside a group that left the control showing a choice that was gone.
 */
class UiDeclaration extends LitElement {
    static override readonly styles: CSSResult = css`
        :host {
            display: none;
        }
    `;

    override updated(): void {
        this.#announce();
    }

    readonly #announce = (): void => {
        this.dispatchEvent(new Event(announcement, { bubbles: true }));
    };

    override render(): TemplateResult {
        return html`<slot @slotchange=${this.#announce}></slot>`;
    }
}

/**
 * One choice in a {@link UiSelect}, or one suggestion a `<ui-input>` offers.
 *
 * The text is what the reader sees; `value` is what a form submits. `selected` is the
 * **default** — the choice the control starts on and returns to on reset — which is what
 * `selected` means on a native `<option>`.
 *
 * @example
 * ```html
 * <ui-option value="brl">Real</ui-option>
 * ```
 */
export class UiOption extends UiDeclaration {
    /** The properties Lit observes on this element. */
    static override readonly properties = {
        value: { type: String, reflect: true },
        selected: { type: Boolean, reflect: true },
        disabled: { type: Boolean, reflect: true },
    };

    /**
     * What a form submits when this is the choice made.
     *
     * A plain field rather than the `accessor` keyword, for the reason `src/button.ts`
     * gives beside its own.
     */
    value = '';

    /** Whether this is the choice the control starts on. */
    selected = false;

    /** Whether this choice can be made at all. */
    disabled = false;
}

/**
 * A named set of choices, which the platform draws as a heading inside the list.
 *
 * @example
 * ```html
 * <ui-optgroup label="Americas">
 *   <ui-option value="brl">Real</ui-option>
 * </ui-optgroup>
 * ```
 */
export class UiOptgroup extends UiDeclaration {
    /** The properties Lit observes on this element. */
    static override readonly properties = {
        label: { type: String, reflect: true },
        disabled: { type: Boolean, reflect: true },
    };

    /** The heading the platform draws above the set. */
    label = '';

    /** Whether every choice in the set is unavailable. */
    disabled = false;
}

/**
 * A native `<select>`, styled by the token layer rather than replaced.
 *
 * **The `<select>` is this element's**, rendered into its shadow root with its label, its
 * help and its message, so the IDREFs resolve in one tree scope. What a host writes is the
 * tag, its attributes, and the choices — as {@link UiOption} and {@link UiOptgroup}.
 *
 * **The choices could not stay as `<option>`s**, and that is measured rather than
 * preferred: a `<slot>` inside a `<select>` assigns the nodes and the select sees none of
 * them. `HTMLSelectElement.options` is built from its own children, not from the flattened
 * tree — `options.length` was `0`, `value` empty and `selectedIndex` `-1`, with two options
 * assigned. So the choices are declarations this package owns, and the `<option>` elements
 * the platform needs are built from them.
 *
 * The element joins the form itself, through `ElementInternals`: a control in a shadow root
 * has no form owner.
 *
 * **The native element is the decision, not a shortcut.** A custom listbox is an
 * accessibility project of its own, and it would have to reimplement the platform picker
 * a phone already opens — which is the part a consumer notices most and a library gets
 * wrong most. RFC 0016 defers that listbox, and this element is not a step toward it.
 *
 * **The list is drawn here where the engine hands it to the page**, under the base
 * appearance and a pointer that hovers and is fine, and it is the system's everywhere else:
 * in Firefox, which keeps the base appearance behind a preference, and on a phone. Where it
 * is the system's, no rule here reaches inside it but the colour each choice paints, which
 * `docs/select.md` says in as many words, and `ARCHITECTURE.md` says why the kit draws it in
 * two engines of three.
 *
 * ## Why the box is written out rather than shared
 *
 * `src/input.ts` carries the same box and says that duplicating it would be *two copies of
 * a contract with nothing comparing them*. That objection is answered on its own terms
 * rather than dodged: `tests/select.test.ts` mounts both and asserts they agree on the
 * boundary, the radius, the padding, the font and the focus ring. Something compares them,
 * and it fails when they drift.
 *
 * Sharing was the alternative and it costs the thing this file exists for — a consumer
 * looking for `<ui-select>` finds `select.ts`, `select.stories.ts`, `select.test.ts` and
 * `select.md`, rather than a select folded into the input's page under the input's name.
 *
 * @example
 * ```html
 * <ui-select label="Currency" name="currency">
 *   <ui-option value="brl">Real</ui-option>
 *   <ui-option value="usd">Dollar</ui-option>
 * </ui-select>
 * ```
 */
export class UiSelect extends LitElement {
    /** The styles its shadow root adopts. */
    static override readonly styles: CSSResult[] = [
        css`
            :host {
                display: block;
            }

            /* What a theme's glow is drawn on, around the box for the reason src/input.ts gives
           beside its own, which tests/select.test.ts compares as it compares the box. */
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

            /* The box, which src/input.ts also draws and tests/select.test.ts compares. */
            select {
                box-sizing: border-box;
                inline-size: 100%;
                font: inherit;
                font-family: ${reference('--ui-font')};
                color: ${reference('--ui-color-text')};
                background-color: ${reference('--ui-color-surface-control')};
                border: 1px solid ${reference('--ui-color-border')};
                border-radius: ${reference('--ui-radius')};
                padding: ${reference('--ui-space')};
                /* A select opens something when clicked, so it is a pointer rather than a
               caret — the one place this box disagrees with the input's on purpose. */
                cursor: pointer;
                /* Only the boundary moves. The focus ring is deliberately not in this list,
               for the reason src/button.ts gives beside its own. */
                transition: border-color ${reference('--ui-duration-state')}
                    ${reference('--ui-easing-state')};
            }

            /* Taking the platform's own drawing off is what makes the box possible at all: a
           select left at appearance: auto keeps the operating system's chevron and, off
           this engine, ignores much of what is set above — so the control beside a text
           field would stop matching it exactly where a kit is supposed to. What that
           costs is the chevron, which is drawn below.

           It does NOT cost the picker. appearance: none changes how the closed control
           is painted and nothing about what opens, so a phone still opens its own wheel. */
            select {
                appearance: none;
                padding-inline-end: ${clearance};
                background-repeat: no-repeat;
            }

            /* The caret is two triangles rather than a picture, and that is what keeps its
           colour a token: gradients take var(), and an SVG in a data: URI would
           freeze whatever colour was drawn into it. src/checkbox.ts needs a path for its
           tick, so it keeps the path as a mask and paints the colour under it; a caret is
           two triangles, and needs neither.

           A multiple select is a list rather than a drop-down, and a caret on a list
           points at nothing, so it is guarded rather than drawn everywhere. */
            select:not([multiple]) {
                /* Handed over as what the box paints behind, so an effect that sweeps a light
                   across the box — the shimmer — draws it in front of the caret rather than in
                   its place: src/effects.ts reads the three. */
                --ui-fx-behind:
                    linear-gradient(
                        45deg,
                        transparent 50%,
                        ${reference('--ui-color-text-muted')} 50%
                    ),
                    linear-gradient(
                        135deg,
                        ${reference('--ui-color-text-muted')} 50%,
                        transparent 50%
                    );
                --ui-fx-behind-size: ${arm} ${arm}, ${arm} ${arm};
                --ui-fx-behind-position:
                    right calc(${reference('--ui-space')} + ${arm}) center,
                    right ${reference('--ui-space')} center;
                background-image: var(--ui-fx-behind);
                background-size: var(--ui-fx-behind-size);
                background-position: var(--ui-fx-behind-position);
            }

            /* Direction is the control's own, not the page's, and background-position has no
           logical form — so the one physical thing in this sheet is mirrored explicitly.
           The padding needs no rule: padding-inline-end already follows. Measured, both
           halves. */
            select:not([multiple]):dir(rtl) {
                --ui-fx-behind-position:
                    left ${reference('--ui-space')} center,
                    left calc(${reference('--ui-space')} + ${arm}) center;
            }

            /* The boundary completes the mix it already started, the same way ui-input's does
           and against the same token.

           There is no [readonly] guard here and its absence is measured rather than
           forgotten: readOnly is not a property of a select at all, so the input's
           second guard would be a rule about an attribute the platform never sets. */
            select:hover:not(:disabled) {
                border-color: ${reference('--ui-color-text')};
            }

            /* A visible focus ring is not decoration: removing it is the single most common
           way a component stops being usable by keyboard. */
            select:focus-visible {
                outline: 2px solid ${reference('--ui-color-focus')};
                outline-offset: 2px;
            }

            select:disabled {
                cursor: not-allowed;
                opacity: 0.5;
            }

            /* The choices paint the surface themselves. The picker takes its colours from the
           select unless an option brings its own, so a select whose fill a host made
           translucent opens a list nobody can read — RFC 0003 measured it in the dark
           scheme. In every opaque palette this renders exactly as before. The text needs
           no rule: an option inherits the select's, which is already the text.

           The drop-down only. A multiple select draws its options in the box, where the
           platform marks a chosen one by painting its background, and an author colour on
           every option would paint that mark out. Where the page draws the list, the block
           at the end of this sheet takes the choices back off the surface; where the system
           draws it, the highlight on the option under the pointer stays the system's, and
           docs/select.md says so. */
            select:not([multiple]) :is(option, optgroup) {
                background-color: ${reference('--ui-color-surface')};
            }

            /* Read off the control's own aria-invalid, which this element now writes: it is
           the same source a screen reader uses. Not :host([error]) — a reflected string
           property whose default is empty puts an empty attribute on the host, and an
           attribute-presence selector matches every element. Measured on ui-checkbox. Named
           under the pointer too, where the darkening above outweighs the first. */
            select[aria-invalid='true'],
            select[aria-invalid='true']:hover:not(:disabled) {
                border-color: ${reference('--ui-color-danger')};
                color: ${reference('--ui-color-text-invalid')};
            }

            /* The list, drawn here where the engine hands it to the page — the base appearance,
           which Chromium and WebKit have and Firefox keeps behind a preference that is off —
           and only under a pointer that hovers and is fine. A phone keeps the picker it opens,
           which is the promise ARCHITECTURE.md makes, and what a phone opens under the base
           appearance was not measured. Without either, everything above stands: the system's
           list, the caret in the background, each choice painting the surface. A select of
           several choices draws them in the box and opens nothing, so it is left out. */
            @supports (appearance: base-select) {
                @media (hover: hover) and (pointer: fine) {
                    select:not([multiple]),
                    select:not([multiple])::picker(select) {
                        appearance: base-select;
                    }

                    /* The box stays the one above. Its caret moves from the background into the
                   icon the base appearance gives the control, the same two triangles in the
                   same place, so it can turn over while the list is open, as the menu's caret
                   does. */
                    select:not([multiple]) {
                        position: relative;
                        --ui-fx-behind: none;
                    }

                    select:not([multiple])::picker-icon {
                        content: '';
                        position: absolute;
                        inset-inline-end: ${reference('--ui-space')};
                        inset-block: 0;
                        margin: auto 0;
                        padding: 0;
                        inline-size: calc(${arm} * 2);
                        block-size: ${arm};
                        background-image:
                            linear-gradient(
                                45deg,
                                transparent 50%,
                                ${reference('--ui-color-text-muted')} 50%
                            ),
                            linear-gradient(
                                135deg,
                                ${reference('--ui-color-text-muted')} 50%,
                                transparent 50%
                            );
                        background-size: ${arm} ${arm};
                        background-position:
                            left center,
                            right center;
                        background-repeat: no-repeat;
                        transition: rotate ${reference('--ui-duration-state')}
                            ${reference('--ui-easing-state')};
                    }

                    select:not([multiple]):open::picker-icon {
                        rotate: 180deg;
                    }

                    /* A raised surface, as the menu's panel is: its glass, its edge, its corner and
                   its shadow, lit in the accent as the panel's is, so the choices take the text
                   back. Half a space clear of the control, on whichever side the platform
                   hangs it. */
                    select:not([multiple])::picker(select) {
                        box-sizing: border-box;
                        margin: calc(${reference('--ui-space')} / 2) 0;
                        padding: calc(${reference('--ui-space')} / 2);
                        border: 1px solid ${reference('--ui-color-border-overlay')};
                        border-radius: ${reference('--ui-radius')};
                        background-color: ${reference('--ui-color-surface-raised')};
                        backdrop-filter: ${reference('--ui-backdrop-raised')};
                        color: ${reference('--ui-color-accent')};
                        box-shadow: ${reference('--ui-elevation-raised')};
                    }

                    /* Each choice on the list's surface rather than its own, which the rule above
                   paints for the system's list. */
                    select:not([multiple]) :is(option, optgroup) {
                        background-color: transparent;
                        color: ${reference('--ui-color-text')};
                    }

                    /* A choice is a menu's item: its padding, its corner, the hover colour under the
                   pointer and the ring inside it at the focus. */
                    select:not([multiple]) option {
                        gap: calc(${reference('--ui-space')} / 2);
                        padding: calc(${reference('--ui-space')} / 2) ${reference('--ui-space')};
                        border-radius: ${reference('--ui-radius')};
                        cursor: pointer;
                        transition: background-color ${reference('--ui-duration-state')}
                            ${reference('--ui-easing-state')};
                    }

                    select:not([multiple]) option:not(:disabled):hover {
                        background-color: ${reference('--ui-color-hover')};
                    }

                    select:not([multiple]) option:focus-visible {
                        outline: 2px solid ${reference('--ui-color-focus')};
                        outline-offset: -2px;
                    }

                    select:not([multiple]) option:disabled {
                        color: ${reference('--ui-color-text-muted')};
                        cursor: not-allowed;
                    }

                    /* The choice already made, filled, its check and its text in the fill's own
                   label. Read off :checked, which is the selection rather than the focus: the
                   arrows move the focus through the list and leave the fill where it is. */
                    select:not([multiple]) option:checked {
                        background-color: ${reference('--ui-color-selected')};
                        color: ${reference('--ui-color-selected-contrast')};
                    }

                    select:not([multiple]) option:checked:not(:disabled):hover {
                        background-color: ${reference('--ui-color-selected-hover')};
                    }

                    /* Its ring goes round the fill rather than inside it, where it would be drawn in
                   the fill's own colour in every theme that draws the focus in the accent. */
                    select:not([multiple]) option:checked:focus-visible {
                        outline-offset: 1px;
                    }

                    /* A group after the first is set off by a line, as the menu's separator does,
                   which WebKit's own sheet draws fainter and Chromium's not at all. */
                    select:not([multiple]) optgroup {
                        border: none;
                    }

                    select:not([multiple]) optgroup:not(:first-child) {
                        border-block-start: 1px solid ${reference('--ui-color-border')};
                        margin-block-start: calc(${reference('--ui-space')} / 2);
                        padding-block-start: calc(${reference('--ui-space')} / 2);
                    }

                    /* Forced colors puts every author colour into the reader's palette, and the fill
                   that marks the choice already made would become the Canvas around it. System
                   colours are the ones the mode keeps, so the choice names Highlight, as a
                   checked box does, its text and its check HighlightText, under the pointer
                   too; and a disabled choice GrayText, the mode's colour for unavailable, which
                   the muted text above is forced out of. */
                    @media (forced-colors: active) {
                        select:not([multiple]) option:checked,
                        select:not([multiple]) option:checked:not(:disabled):hover {
                            background-color: Highlight;
                            color: HighlightText;
                        }

                        select:not([multiple]) option:disabled {
                            color: GrayText;
                        }
                    }
                }
            }

            /* The vertical rhythm, written out here rather than shared with src/input.ts for
           the reason the docblock above gives about the box — and compared by
           tests/select.test.ts on the same terms. */
            .stack {
                display: flex;
                flex-direction: column;
                gap: calc(${reference('--ui-space')} / 2);
            }

            label {
                color: ${reference('--ui-color-text')};
            }

            /* :disabled rather than [disabled], the host's own attribute and not a fieldset's. */
            :host(:disabled) label {
                color: ${reference('--ui-color-text-muted')};
            }

            .help {
                color: ${reference('--ui-color-text')};
                font-size: ${reference('--ui-text-supporting')};
            }

            /* Colour is not the only cue — the message says what is wrong, and aria-invalid
           marks the control whatever the styling does. */
            .error {
                color: ${reference('--ui-color-danger')};
                font-size: ${reference('--ui-text-supporting')};
            }
        `,
        fieldEffects('select', ':not(:disabled)'),
        // How the drawn list opens and closes and the caret turns, as the menu's panel does: one
        // sheet for every panel hung from a trigger.
        panelEffects('select', parts),
    ];

    /** Takes part in the form it sits in. */
    static readonly formAssociated = true;

    /**
     * Focus is delegated, so `focus()` and `reportValidity()` reach the control — the host
     * is not a focusable element, and the second is what the browser calls itself when a
     * form with an invalid control is submitted.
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
        placeholder: { type: String, reflect: true },
        name: { type: String, reflect: true },
        // Stryker disable next-line ObjectLiteral: `{}` is what Lit's default converter
        // already does for a string — `type` only switches the converter for Boolean,
        // Number, Object and Array — and `reflect` defaults to false either way. The
        // declaration is written out to say which of the two `value` is, not to change it.
        value: { type: String },
        required: { type: Boolean, reflect: true },
        // Written onto the attribute by `willUpdate()` rather than reflected, which says why.
        disabled: { type: Boolean },
        multiple: { type: Boolean, reflect: true },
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
     * The words shown while no choice is made, as the platform's own placeholder: a first choice
     * with no value, which a required select refuses. Disabled, so it is the state before a
     * choice and never one the reader makes; a choice declared `selected` wins over it. Empty
     * draws none, and a list draws none, having nothing to show before a choice.
     */
    placeholder = '';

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
     * **Empty means _the declared default_ rather than _nothing_**, which is what lets an
     * `<ui-option selected>` mean what `<option selected>` means and a reset return to it.
     * Not reflected, the way a native control's `value` IDL attribute is not.
     */
    value = '';

    /** Whether a form is invalid while no choice is made. */
    required = false;

    /** Whether the control refuses interaction, and submits nothing. */
    disabled = false;

    /** Whether the control is a list rather than a drop-down. */
    multiple = false;

    readonly #internals = this.attachInternals();

    /**
     * The sentence a `<ui-tooltip>` hands over, which this element renders into its own
     * root — an IDREF written out there reaches nothing in here. `src/description.ts`
     * carries the whole of it, and the constructor is where it has to be built.
     *
     * **The box is what it describes, not the choices.** A reader lands on the `<select>`,
     * and a description on an `<option>` is announced only while that option is the one
     * under the cursor — which is the wrong moment for an instruction about the field.
     */
    readonly #description = new Description(this);

    readonly #redraw = (): void => {
        this.requestUpdate();
    };

    /**
     * Redraws when a choice's properties change, which a slot cannot report; and starts watching
     * the page's focus as the first select connects, so the ring the reader saw before its first
     * focus is already recorded when the glide needs it.
     */
    override connectedCallback(): void {
        super.connectedCallback();
        // Stryker disable next-line CallExpression: watch() adds the page's two listeners, and in
        // the warm process Stryker switches mutants in, a run before has already added them, so the
        // call gone changes nothing a test can see. Outside the runner's reach, not an equivalent
        // mutant: on a page with selects and nothing else that watches, nothing would add them, and
        // the ring would never glide to a select.
        watch();

        // The half a slot cannot report: a property write on a choice. It reaches here by
        // bubbling, because the choices are this element's own light-DOM children.
        //
        // There is deliberately no removal in `disconnectedCallback`. A listener an
        // element holds on *itself* cannot outlive it, so there is nothing to leak — and
        // `#redraw` is one stable reference, so re-adding it on a reconnect is discarded
        // by `addEventListener` rather than doubled. The override that removed it was
        // three statements no test could tell apart from their absence.
        this.addEventListener(announcement, this.#redraw);
    }

    /** Every choice a host declared, groups included, in the order they were written. */
    #options(): UiOption[] {
        return [...this.querySelectorAll('ui-option')];
    }

    /**
     * The choice in force: the host's `value` where it names one, the declared default
     * otherwise.
     *
     * The fallback is the platform's own rule, read off the declarations — the first
     * choice marked `selected`, and failing that the first choice at all, which is what a
     * native `<select>` does with no `selected` option in it. With a placeholder, the
     * placeholder is that first choice.
     */
    #chosen(): string {
        const options = this.#options();

        if (options.some((option) => option.value === this.value)) {
            return this.value;
        }

        return (
            (
                options.find((option) => option.selected) ??
                (this.#placeholding() ? undefined : options[0])
            )?.value ?? ''
        );
    }

    /** Whether a placeholder is drawn: one was written, and the control is a drop-down. */
    #placeholding(): boolean {
        return this.placeholder !== '' && !this.multiple;
    }

    /**
     * The placeholder, as the first choice, with no value.
     *
     * **Selected by name where it is the choice in force**, since it is disabled and the
     * platform, with nothing selected, selects the first choice that is not: a placeholder left
     * to it would give way to the first real choice.
     */
    #placeholder(chosen: string): TemplateResult | typeof nothing {
        return this.#placeholding()
            ? html`<option value="" disabled ?selected=${chosen === ''}>
                  ${this.placeholder}
              </option>`
            : nothing;
    }

    /** The validity, taken from the control that computed it. */
    #publish(control: HTMLSelectElement): void {
        if (this.error !== '') {
            this.#internals.setValidity({ customError: true }, this.error, control);

            return;
        }

        this.#internals.setValidity(control.validity, control.validationMessage, control);
    }

    /**
     * The value and the validity, which move together here or disagree anywhere.
     *
     * **Iterated rather than asserted**, and there is exactly one control to iterate —
     * `render()` puts it there unconditionally. A query and a null check would put a branch
     * here that no test could reach, which is a coverage hole and an immortal mutant at
     * once rather than safety. `src/input.ts` carries the same shape for the same reason.
     */
    override updated(): void {
        this.#internals.setFormValue(this.#chosen(), kept(this, this.value));

        for (const control of this.renderRoot.querySelectorAll('select')) {
            this.#publish(control);

            // What the list lies over takes no light that follows the pointer.
            cover(control);
        }
    }

    /**
     * `change` is re-dispatched because it is non-composed and stops at the shadow
     * boundary; `input` is composed and leaves on its own, retargeted. Measured on
     * `<ui-checkbox>`, and the same here.
     */
    readonly #changed = (event: Event): void => {
        this.value = (event.target as HTMLSelectElement).value;
        this.dispatchEvent(new Event('change', { bubbles: true }));
    };

    /** A form reset, which returns to the choice the declarations name. */
    formResetCallback(): void {
        this.value = '';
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
     * A change to whether the platform holds the control disabled, which a `<fieldset disabled>`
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

    /** Whether the control currently satisfies its constraints. */
    get validity(): ValidityState {
        return this.#internals.validity;
    }

    /** The message a form would report for it, empty while the control is valid. */
    get validationMessage(): string {
        return this.#internals.validationMessage;
    }

    /**
     * The ids describing the control, in the order a reader needs them.
     *
     * **A sentence handed over by a `<ui-tooltip>` follows both of them**, and where it
     * goes is `src/description.ts`'s to say rather than this file's. The composition moved
     * there with it, which is why this no longer joins a list by hand — `src/input.ts` and
     * `src/radio.ts` each carried the same one, and three answers to one problem is two
     * too many.
     */
    #described(): string | typeof nothing {
        return this.#description.described(
            this.error === '' ? '' : 'error',
            this.help === '' ? '' : 'help',
        );
    }

    /**
     * One declaration, as the element the platform needs: a choice `refused` where the group
     * round it is.
     *
     * **A disabled group's choices carry the refusal themselves**, as well as the group: iOS takes
     * `disabled` on an `<optgroup>` and ignores it, so their choices stayed choosable in the picker
     * it opens, where it honours the attribute on an `<option>` — by BCD, #324. Elsewhere the two
     * say one thing, since HTML calls an option in a disabled group disabled.
     */
    #draw(node: Element, chosen: string, refused = false): TemplateResult {
        if (node instanceof UiOptgroup) {
            return html`<optgroup label=${node.label} ?disabled=${node.disabled}>
                ${[...node.children].map((child) => this.#draw(child, chosen, node.disabled))}
            </optgroup>`;
        }

        if (node instanceof UiOption) {
            return html`<option
                value=${node.value}
                ?selected=${node.value === chosen}
                ?disabled=${refused || node.disabled}
            >
                ${node.textContent}
            </option>`;
        }

        return html``;
    }

    /**
     * The label, a native `<select>` built from the choices, and the help, the error and the
     * description beside it.
     */
    override render(): TemplateResult {
        const chosen = this.#chosen();

        return html`
            <div class="stack" part="stack">
                <label for="control" part="label">${this.label}</label>
                <span class="glow" ${followed()}
                    ><select
                        id="control"
                        part="control"
                        name=${this.name === '' ? nothing : this.name}
                        ?required=${this.required}
                        ?disabled=${this.matches(':disabled')}
                        ?multiple=${this.multiple}
                        aria-invalid=${this.error === '' ? nothing : 'true'}
                        aria-describedby=${this.#described()}
                        @focus=${arrive}
                        @change=${this.#changed}
                    >
                        ${this.#placeholder(chosen)}
                        ${[...this.children].map((node) => this.#draw(node, chosen))}
                    </select></span
                >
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
customElements.define('ui-select', UiSelect);

// Stryker disable next-line StringLiteral: the same, for the same reason.
customElements.define('ui-option', UiOption);

// Stryker disable next-line StringLiteral: the same, for the same reason.
customElements.define('ui-optgroup', UiOptgroup);

declare global {
    interface HTMLElementTagNameMap {
        'ui-select': UiSelect;
        'ui-option': UiOption;
        'ui-optgroup': UiOptgroup;
    }
}
