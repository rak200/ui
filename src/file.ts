import { LitElement, css, html, nothing, svg, type TemplateResult } from 'lit';
import { Description } from './description.js';
import { reference } from './reference.js';
import { keptFiles, restoredFiles } from './state.js';

/**
 * The label, and the field's box under it: the platform's file input, a line saying files can be
 * dropped, and the files chosen, each with a button that takes it out.
 *
 * **The box is a field's**, edged in a field's boundary colour round everything the field holds but
 * its label, so the area the component takes reads as one, and where the pointer drops files. It
 * takes the glow a theme lights a field with, as a field's box does, since the button the platform
 * draws takes no layer of its own to draw one on: `::file-selector-button` is a pseudo-element, and a
 * rule writing `::before` on it was dropped in the three engines, which RFC 0013 measured.
 *
 * **The button is a secondary `<ui-button>`'s box**, written onto the platform's own, and measured
 * against one in `tests/file.test.ts`: its padding, its corner, its fill, its text, the edge a
 * secondary button draws on a layer, here its own border, and the lift. The ring the keys see is
 * drawn round it, which is what Enter and the space bar press.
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

    label {
        color: ${reference('--ui-color-text')};
    }

    /* :disabled rather than [disabled], which is the host's own attribute and not a fieldset's. */
    :host(:disabled) label {
        color: ${reference('--ui-color-text-muted')};
    }

    .box {
        display: grid;
        gap: calc(${reference('--ui-space')} / 2);
        justify-items: start;
        padding: ${reference('--ui-space')};
        border: 1px solid ${reference('--ui-color-border')};
        border-radius: ${reference('--ui-radius')};
        background: ${reference('--ui-color-surface-control')};
        /* The glow a theme lights a field with, written in currentColor: the accent, and the danger
           on a field in error. What the box holds writes its own colour. */
        color: ${reference('--ui-color-accent')};
        box-shadow: ${reference('--ui-elevation-control')};
        transition:
            border-color ${reference('--ui-duration-state')} ${reference('--ui-easing-state')},
            background-color ${reference('--ui-duration-state')} ${reference('--ui-easing-state')};
    }

    /* Read off the control's own aria-invalid, the source a screen reader uses, as every field's
       boundary is. */
    .box:has(> [aria-invalid='true']) {
        border-color: ${reference('--ui-color-danger')};
        color: ${reference('--ui-color-danger')};
    }

    /* Files dragged over the field: its edge in the accent, its fill the pointer's. */
    .box[data-dropping] {
        border-color: ${reference('--ui-color-accent')};
        background: ${reference('--ui-color-hover')};
    }

    /* The muted text fell to 3.28:1 on the pointer's fill, which tests/tokens.test.ts measured on a
       menu's item, so what the box says in it takes the text while files are over it, as an item's
       description does under the pointer. */
    .box[data-dropping] :is(input, .drop) {
        color: ${reference('--ui-color-text')};
    }

    /* A field that cannot be used is faded by half, as a field's box is, but by its colours rather
       than its opacity, which would fade the names it lists under the floor their text keeps: the
       reason a button marked aria-disabled gives in src/button.ts. The input fades itself, being a
       control that cannot be used, and the box lights nothing: a glow says a control is there to be
       reached. */
    .box:has(> input:disabled) {
        border-color: color-mix(in srgb, ${reference('--ui-color-border')} 50%, transparent);
        background: color-mix(in srgb, ${reference('--ui-color-surface-control')} 50%, transparent);
        box-shadow: none;
    }

    :host(:disabled) ul {
        color: ${reference('--ui-color-text-muted')};
    }

    /* The platform's own line beside its button, which says how many files it holds. */
    input {
        max-inline-size: 100%;
        /* Room for the ring round the button, which the input's own box would otherwise clip. */
        padding: 4px;
        margin: -4px;
        font: inherit;
        color: ${reference('--ui-color-text-muted')};
    }

    input:disabled {
        cursor: not-allowed;
        opacity: 0.5;
    }

    input:focus-visible {
        outline: none;
    }

    input::file-selector-button {
        margin-inline-end: ${reference('--ui-space')};
        padding: ${reference('--ui-space')} calc(${reference('--ui-space')} * 2);
        border: 1px solid ${reference('--ui-color-border-button')};
        border-radius: ${reference('--ui-radius')};
        background: ${reference('--ui-color-surface-control')};
        color: ${reference('--ui-color-text')};
        /* The field's own face, which the host's font token sets, inherited through the input. */
        font: inherit;
        box-shadow: ${reference('--ui-elevation-button')};
        cursor: pointer;
        transition:
            background-color ${reference('--ui-duration-state')} ${reference('--ui-easing-state')},
            border-color ${reference('--ui-duration-state')} ${reference('--ui-easing-state')};
    }

    /* Read off the input rather than its button: a press on the platform's line beside the button
       opens the picker as one on the button does, in the three engines, measured, so the button
       answers wherever the pointer is on the input. The guard is measured rather than assumed, as
       the button's is: a disabled control still matches :hover and :active. */
    input:not(:disabled):hover::file-selector-button {
        border-color: ${reference('--ui-color-border-button-hover')};
        background: ${reference('--ui-color-hover')};
    }

    /* Zero rather than a token, for the reason src/button.ts gives beside its own press. */
    input:not(:disabled):active::file-selector-button {
        background: ${reference('--ui-color-pressed')};
        transition-duration: 0s;
    }

    input:focus-visible::file-selector-button {
        outline: 2px solid ${reference('--ui-color-focus')};
        outline-offset: 2px;
    }

    .drop {
        color: ${reference('--ui-color-text-muted')};
        font-size: ${reference('--ui-text-supporting')};
    }

    /* The files chosen, one to a line, each name at its start and its button at its end. */
    ul {
        display: grid;
        justify-self: stretch;
        margin: 0;
        padding: 0;
        list-style: none;
        color: ${reference('--ui-color-text')};
        font-size: ${reference('--ui-text-supporting')};
    }

    li {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: ${reference('--ui-space')};
    }

    li > span {
        min-inline-size: 0;
        overflow-wrap: anywhere;
    }

    /* A file's button is the toast's dismiss button: no box of its own, the glyph in the muted
       text, a hover and a ring, and the 24px WCAG 2.2's 2.5.8 asks of a target, which a list of
       them stacks one against the next. */
    .remove {
        flex: none;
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
        transition: background-color ${reference('--ui-duration-state')}
            ${reference('--ui-easing-state')};
    }

    .remove:hover:not(:disabled) {
        background: ${reference('--ui-color-hover')};
    }

    .remove:disabled {
        cursor: not-allowed;
    }

    .remove:focus-visible {
        outline: 2px solid ${reference('--ui-color-focus')};
        outline-offset: 2px;
    }

    /* One dimension, as the toast's cross takes: a viewBox gives the glyph its ratio. */
    .remove svg {
        inline-size: ${reference('--ui-icon-size')};
        stroke-width: ${reference('--ui-icon-stroke')};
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
 * Forced colours take the accent away, which would leave files dragged over the field drawn as at
 * rest, so the edge takes the highlight, the colour the mode keeps for what is chosen; and a field
 * that cannot be used is edged in the mode's colour for that, where its faded edge would be forced
 * back to the one at rest. Adopted after the sheet, so it outweighs each state there.
 */
const forced = css`
    @media (forced-colors: active) {
        .box[data-dropping] {
            border-color: Highlight;
        }

        .box:has(> input:disabled) {
            border-color: GrayText;
        }
    }
`;

/**
 * The cross a file's button is drawn with, the adopted set's geometry, drawn here as the toast's
 * dismiss cross is: a component may not ask a host to import a glyph for its own control to have a
 * mark. Hidden from the tree, since the button is named by its label.
 */
const cross = html`<svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
>
    ${svg`<path d="M18 6 6 18" /><path d="m6 6 12 12" />`}
</svg>`;

/**
 * Omitted rather than written blank, for the rule `src/input.ts` gives beside its own: an empty
 * attribute is not a neutral one on every control, so none is written on any.
 */
function attribute(value: string): string | typeof nothing {
    return value === '' ? nothing : value;
}

/** Whether two files are one file, chosen or dropped twice. */
function same(one: File, other: File): boolean {
    return (
        one.name === other.name &&
        one.size === other.size &&
        one.lastModified === other.lastModified
    );
}

/**
 * What a field holding no file sends under its name, as the platform's own file input does in the
 * three engines, measured: a file with no name, no body and the type of unknown bytes.
 */
function nothingChosen(): File {
    return new File([], '', { type: 'application/octet-stream' });
}

/**
 * A file field: files chosen with the platform's own file input, or dropped on its box, beside its
 * label, and listed by name, each with a button that takes it out.
 *
 * **The input, its label, the list and its buttons are rendered in this element's shadow root**, as
 * every field here renders its control, so the `<label for>` names the input and the list is named
 * by the label, by an id, in one tree scope. The button the platform draws is the way in for the keys
 * and for a screen reader, and the box takes files dropped by a pointer besides.
 *
 * **The element is the form control**, through `ElementInternals`, as every field is: the files it
 * holds are sent under its name, an empty file where it holds none, as the platform's own input
 * sends one. Its validity is the input's own, `required` included, since the element writes the
 * files it holds back onto the input, so the platform judges it and writes the message.
 *
 * **Where the field takes several, files chosen or dropped again join the list** rather than take
 * its place, since a list a reader takes files out of has to be one they can add to; a file already
 * in it is not added twice, and where it takes one, the last chosen or dropped is the one it holds.
 * `accept` is the picker's: a file dropped is taken whatever its kind, as Chromium's own input takes
 * one, measured.
 *
 * **A file taken out leaves the input and the form**, and the focus goes on to the next file's
 * button, or the one before where it was the last, or the input where none is left, so it is not
 * lost with the button it was on.
 *
 * It takes no effect of RFC 0004's catalogue: its motion is RFC 0013's, in a pull request of its
 * own.
 *
 * @example
 * ```html
 * <ui-file label="Receipts" name="receipts" accept="image/*,.pdf" multiple></ui-file>
 * ```
 */
export class UiFile extends LitElement {
    /** Makes the element a form control, which its `ElementInternals` speaks for. */
    static readonly formAssociated = true;

    /**
     * Focus is delegated, so `focus()` and `reportValidity()` reach the input, for the reason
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
        accept: { type: String, reflect: true },
        multiple: { type: Boolean, reflect: true },
        required: { type: Boolean, reflect: true },
        // Written onto the attribute by `willUpdate()` rather than reflected, as a field's is.
        disabled: { type: Boolean },
        removeLabel: { type: String, attribute: 'remove-label', reflect: true },
        dropText: { type: String, attribute: 'drop-text', reflect: true },
    };

    /** What the field asks for, which names it and is drawn above it. Reflected, as a field's is. */
    label = '';

    /** An instruction under the box, announced with the input after an error, as a field's help is. */
    help = '';

    /** The error message, which paints the box's edge and is announced with the input. */
    error = '';

    /**
     * The name the files are submitted under. Reflected, which a form needs, for the reason
     * `src/input.ts` gives.
     */
    name = '';

    /** The kinds of file the picker offers, as the input's `accept` spells them. Empty offers all. */
    accept = '';

    /** Whether the field holds more than one file, which files chosen or dropped then join. */
    multiple = false;

    /** Whether a form is invalid while the field holds no file. */
    required = false;

    /** Whether the field refuses interaction, files dropped included, and submits nothing. */
    disabled = false;

    /** What a file's button does, which names it before the file's name. */
    removeLabel = 'Remove';

    /**
     * The line under the button that says files can be dropped on the box. Empty draws none, and a
     * field that cannot be used, which takes no drop, draws none either.
     */
    dropText = 'Or drop the files here.';

    readonly #internals = this.attachInternals();

    /**
     * The sentence a `<ui-tooltip>` hands over, rendered into this element's root, where the input
     * can be described by it. `src/description.ts` carries the whole of it, and the constructor is
     * where it has to be built.
     */
    readonly #description = new Description(this);

    /** The files the field holds, in the order they came. */
    #list: FileList = new DataTransfer().files;

    /**
     * How many of the elements the box holds a drag of files is over: a drag entering an element
     * inside the box enters it before it leaves the one it came from, so the box is under the drag
     * while the count is above nothing, in every engine.
     */
    #over = 0;

    /** The files the field holds, as the input's own `files` lists them. */
    get files(): FileList {
        return this.#list;
    }

    /** The form this element participates in, for a host that needs it. */
    get form(): HTMLFormElement | null {
        return this.#internals.form;
    }

    /** Whether the field currently satisfies its constraints. */
    get validity(): ValidityState {
        return this.#internals.validity;
    }

    /** The message a form would report for it, empty while the field is valid. */
    get validationMessage(): string {
        return this.#internals.validationMessage;
    }

    /**
     * Writes `disabled` onto the attribute before the render, which gives the input `:disabled`,
     * for the reason `UiButton`'s `willUpdate()` gives.
     */
    override willUpdate(): void {
        this.toggleAttribute('disabled', this.disabled);
    }

    /**
     * Writes the files it holds back onto the input, then hands the form the files and the input's
     * own validity, which move together here or disagree anywhere. Iterated rather than asserted,
     * for the reason `src/input.ts` gives: there is exactly one input.
     */
    override updated(): void {
        for (const control of this.renderRoot.querySelectorAll('input')) {
            control.files = this.#list;
            this.#publish(control);
        }
    }

    /** The files under the field's name, and the state it restores them from. */
    #publish(control: HTMLInputElement): void {
        const data = new FormData();

        for (const file of this.#list.length === 0 ? [nothingChosen()] : this.#list) {
            data.append(this.name, file);
        }

        // A field with no name sends nothing, as an input with none does: an entry of no name would
        // still be one.
        this.#internals.setFormValue(
            this.name === '' ? null : data,
            keptFiles(this, [...this.#list]),
        );

        if (this.error === '') {
            this.#internals.setValidity(control.validity, control.validationMessage, control);
        } else {
            this.#internals.setValidity({ customError: true }, this.error, control);
        }
    }

    /** Empties the field, as a form's reset empties the platform's own file input. */
    formResetCallback(): void {
        this.#take([]);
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
     * back: taken only where this element saved it, for the reason `src/state.ts` gives, which also
     * says which engines hand a field's files back at all.
     */
    formStateRestoreCallback(state: unknown): void {
        const held = restoredFiles(this, state);

        if (held !== undefined) {
            this.#take(held);
        }
    }

    /** Holds `files`, in their order, which the next render writes onto the input and the form. */
    #take(files: readonly File[]): void {
        const transfer = new DataTransfer();

        for (const file of files) {
            transfer.items.add(file);
        }

        this.#list = transfer.files;
        this.requestUpdate();
    }

    /**
     * Takes files chosen or dropped: after those it holds where it takes several, but for one it
     * holds already, and in their place where it takes one.
     */
    #add(files: readonly File[]): void {
        const held = this.multiple ? [...this.#list] : [];
        const added = this.multiple ? files : files.slice(-1);

        this.#take([...held, ...added.filter((file) => !held.some((kept) => same(kept, file)))]);
    }

    /** Says the files changed where the input said nothing of it: `input`, then `change`. */
    #announce(): void {
        this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
        this.dispatchEvent(new Event('change', { bubbles: true }));
    }

    /** Takes one file out, and hands the focus on from its button. */
    async #remove(at: number): Promise<void> {
        this.#take([...this.#list].filter((_, index) => index !== at));
        this.#announce();
        await this.updateComplete;

        const buttons = [...this.renderRoot.querySelectorAll<HTMLButtonElement>('.remove')];

        // The button now where the file was, which is the next file's; past the end, the last,
        // which is the one before; and the input where no file is left.
        for (const next of [
            ...buttons.slice(at),
            ...buttons.slice(-1),
            ...this.renderRoot.querySelectorAll('input'),
        ].slice(0, 1)) {
            next.focus();
        }
    }

    /**
     * Files chosen with the button, which the input announces itself: its `input` leaves the root,
     * being composed, and reaches the host's listeners after this one, so they read the files.
     */
    readonly #chosen = (event: Event): void => {
        // Stryker disable next-line ArrayDeclaration: a file input's files are never null, which
        // only the type allows, so the list in their place is never read.
        this.#add(Array.from((event.target as HTMLInputElement).files ?? []));
    };

    /**
     * The input's `change`, handed on only where it stopped at the root: Chromium and WebKit fire it
     * not composed, as HTML has it, and Firefox composed, measured, where handing it on would say it
     * twice.
     */
    readonly #changed = (event: Event): void => {
        if (!event.composed) {
            this.dispatchEvent(new Event('change', { bubbles: true }));
        }
    };

    /** The files a drag carries, where the field can take them; none where it cannot be used. */
    #carried(event: DragEvent): DataTransfer | undefined {
        const transfer = event.dataTransfer;

        return transfer?.types.includes('Files') === true && !this.matches(':disabled')
            ? transfer
            : undefined;
    }

    /** A drag of files coming over the box, or over an element inside it. */
    readonly #onDragEnter = (event: DragEvent): void => {
        if (this.#carried(event) !== undefined) {
            event.preventDefault();
            this.#over += 1;
            this.requestUpdate();
        }
    };

    /**
     * A drag of files over the box: cancelled, so it can drop. The platform has already made it a
     * copy, which is what a drag of files from the desktop is.
     */
    readonly #onDragOver = (event: DragEvent): void => {
        if (this.#carried(event) !== undefined) {
            event.preventDefault();
        }
    };

    /**
     * A drag leaving the box, or an element inside it for another: counted down whatever it carries
     * and never below nothing, so a field disabled under a drag of files is not left drawn as one
     * files are over, which a drag that entered with files and left once refused would leave it.
     */
    readonly #onDragLeave = (): void => {
        this.#over = Math.max(0, this.#over - 1);
        this.requestUpdate();
    };

    /** Files dropped on the box, taken as files chosen are, and announced, which nothing else does. */
    readonly #onDrop = (event: DragEvent): void => {
        const transfer = this.#carried(event);

        if (transfer !== undefined) {
            event.preventDefault();
            this.#over = 0;
            this.#add([...transfer.files]);
            this.#announce();
        }
    };

    /**
     * The ids describing the input, in the order a reader needs them: the error, the help, and the
     * sentence a tooltip hands over, which `src/description.ts` puts last.
     */
    #described(): string | typeof nothing {
        return this.#description.described(
            this.error === '' ? '' : 'error',
            this.help === '' ? '' : 'help',
        );
    }

    /** The label over the box, the box with the input, the line and the files, and what is under. */
    override render(): TemplateResult {
        const files = [...this.#list];
        const disabled = this.matches(':disabled');

        return html`
            <div class="stack" part="stack">
                <label id="label" for="control" part="label">${this.label}</label>
                <div
                    class="box"
                    part="box"
                    ?data-dropping=${this.#over > 0}
                    @dragenter=${this.#onDragEnter}
                    @dragover=${this.#onDragOver}
                    @dragleave=${this.#onDragLeave}
                    @drop=${this.#onDrop}
                >
                    <input
                        id="control"
                        part="control"
                        type="file"
                        accept=${attribute(this.accept)}
                        ?multiple=${this.multiple}
                        ?required=${this.required}
                        ?disabled=${disabled}
                        aria-invalid=${this.error === '' ? nothing : 'true'}
                        aria-describedby=${this.#described()}
                        @input=${this.#chosen}
                        @change=${this.#changed}
                    />
                    ${
                        this.dropText === '' || disabled
                            ? nothing
                            : html`<span class="drop" part="drop">${this.dropText}</span>`
                    }
                    ${
                        files.length === 0
                            ? nothing
                            : html`<ul part="files" aria-labelledby="label">
                                  ${files.map(
                                      (file, at) =>
                                          html`<li part="file">
                                              <span>${file.name}</span>
                                              <button
                                                  type="button"
                                                  class="remove"
                                                  part="remove"
                                                  aria-label=${`${this.removeLabel} ${file.name}`}
                                                  ?disabled=${disabled}
                                                  @click=${() => {
                                                      void this.#remove(at);
                                                  }}
                                              >
                                                  ${cross}
                                              </button>
                                          </li>`,
                                  )}
                              </ul>`
                    }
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
            </div>
        `;
    }
}

// Stryker disable next-line StringLiteral: the registration runs once, at import, inside the warm
// process Stryker switches mutants in — so by the time a mutant on this line is active the element
// is already defined under the original name, and no test can observe the change. Outside the
// runner's reach, not an equivalent mutant.
customElements.define('ui-file', UiFile);

declare global {
    interface HTMLElementTagNameMap {
        'ui-file': UiFile;
    }
}
