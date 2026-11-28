/**
 * Step 8's prototype: `<ui-file>`, an eighth form control. An `<input type="file">` beside its
 * label, its button drawn through `::file-selector-button` as a secondary `<ui-button>` is drawn,
 * the chosen files listed by name, and a place to drop files for the pointer, the button staying
 * the way in for everyone else. Joined to the form as every field is, with each file it holds.
 */
import './frame.js';

import { LitElement, css, html, type TemplateResult } from 'lit';

import { reference } from '../../../src/reference.js';

export class UiFile extends LitElement {
    static formAssociated = true;

    static override properties = {
        label: { type: String },
        name: { type: String, reflect: true },
        accept: { type: String },
        multiple: { type: Boolean },
        help: { type: String },
        dropping: { state: true },
        chosen: { state: true },
    };

    static override styles = css`
        :host {
            display: grid;
            gap: calc(${reference('--ui-space')} / 2);
            color: ${reference('--ui-color-text')};
            font-family: ${reference('--ui-font')};
        }

        .drop {
            display: grid;
            gap: calc(${reference('--ui-space')} / 2);
            justify-items: start;
            padding: ${reference('--ui-space')};
            border: 1px dashed ${reference('--ui-color-border')};
            border-radius: ${reference('--ui-radius')};
            background: ${reference('--ui-color-surface-control')};
        }

        .drop.dropping {
            border-style: solid;
            border-color: ${reference('--ui-color-accent')};
            background: ${reference('--ui-color-hover')};
        }

        input {
            font: inherit;
            color: ${reference('--ui-color-text-muted')};
        }

        /* The button the platform draws, drawn as a secondary ui-button is. */
        input::file-selector-button {
            margin-inline-end: ${reference('--ui-space')};
            padding: calc(${reference('--ui-space')} / 2) ${reference('--ui-space')};
            border: 1px solid ${reference('--ui-color-border-button')};
            border-radius: ${reference('--ui-radius')};
            background: ${reference('--ui-color-surface-control')};
            color: ${reference('--ui-color-text')};
            font: inherit;
            cursor: pointer;
        }

        input::file-selector-button:hover {
            background: ${reference('--ui-color-hover')};
        }

        input:focus-visible {
            outline: 2px solid ${reference('--ui-color-focus')};
            outline-offset: 2px;
        }

        .help {
            color: ${reference('--ui-color-text-muted')};
            font-size: ${reference('--ui-text-supporting')};
        }

        ul {
            margin: 0;
            padding-inline-start: 1.25em;
            font-size: ${reference('--ui-text-supporting')};
        }
    `;

    /** What the field asks for, which names it. */
    label = '';

    /** The name its files are sent under. Reflected. */
    name = '';

    /** The kinds of file it takes, as the input's `accept` says them. */
    accept = '';

    /** Whether it takes more than one. */
    multiple = false;

    /** A line under it, for what it takes. */
    help = '';

    /** Whether files are being dragged over it. */
    dropping = false;

    /** The files chosen, by name. */
    chosen: readonly string[] = [];

    readonly #internals = this.attachInternals();

    override render(): TemplateResult {
        return html`
            <label for="control">${this.label}</label>
            <div
                class="drop ${this.dropping ? 'dropping' : ''}"
                @dragover=${this.#onDragOver}
                @dragleave=${() => {
                    this.dropping = false;
                }}
                @drop=${this.#onDrop}
            >
                <input
                    id="control"
                    type="file"
                    accept=${this.accept}
                    ?multiple=${this.multiple}
                    aria-describedby="help"
                    @change=${this.#onChange}
                />
                <span class="help" id="help">${this.help} Or drop the files here.</span>
            </div>
            ${
                this.chosen.length === 0
                    ? null
                    : html`<ul aria-label="Chosen">
                          ${this.chosen.map((name) => html`<li>${name}</li>`)}
                      </ul>`
            }
        `;
    }

    /** Empties the field as its form is reset. */
    formResetCallback(): void {
        const input = this.renderRoot.querySelector('input');

        if (input !== null) {
            input.value = '';
        }

        this.#take(null);
    }

    #take(files: FileList | null): void {
        const data = new FormData();

        for (const file of files ?? []) {
            data.append(this.name, file);
        }

        this.#internals.setFormValue(data);
        this.chosen = [...(files ?? [])].map((file) => file.name);
    }

    readonly #onChange = (event: Event): void => {
        this.#take((event.target as HTMLInputElement).files);
    };

    readonly #onDragOver = (event: DragEvent): void => {
        event.preventDefault();
        this.dropping = true;
    };

    readonly #onDrop = (event: DragEvent): void => {
        event.preventDefault();
        this.dropping = false;

        const input = this.renderRoot.querySelector('input');
        const files = event.dataTransfer?.files;

        if (input !== null && files !== undefined) {
            input.files = files;
            this.#take(files);
        }
    };
}

customElements.define('ui-file', UiFile);
