/**
 * Step 8's prototype: `<ui-file>`, an eighth form control. An `<input type="file">` beside its
 * label, its button drawn through `::file-selector-button` as a secondary `<ui-button>` is drawn,
 * the chosen files listed by name, and a place to drop files for the pointer, the button staying
 * the way in for everyone else. Joined to the form as every field is, with each file it holds.
 *
 * **The field is a box, as every field is**: one edge, in the colour a field's box takes, round the
 * button, the line under it and the files chosen, so the area the component takes reads as one.
 * The first drawing's dashed edge, round the button and its line alone, was too faint to read as
 * the field's, and left the list outside it. Files dragged over the box light its edge in the
 * accent.
 *
 * **Each file chosen is taken out by a button of its own**, drawn as the toast's dismiss is and
 * named by `remove-label` and the file's name, an attribute with a default, as every word a reader
 * hears and the host did not write is. The input's files are written again without it — a
 * `FileList` is read-only, so a `DataTransfer` builds the new one — and the form's value with them,
 * and the focus goes to the next file's button, or the one before where it was the last, or the
 * input where none is left, so it is not lost with the button it was on.
 *
 * **Where the field takes several, files chosen or dropped again join the list** rather than take
 * its place, since a list a reader takes files out of has to be one they can add to, and a file
 * already in it is not added twice. Where it takes one, the last chosen or dropped is the one it
 * holds. The field announces `input` and `change` as a file is dropped or taken out, which the
 * input says nothing of, and `change` as files are chosen, where the input's own stopped at the
 * root.
 */
import './frame.js';

import { LitElement, css, html, nothing, type TemplateResult } from 'lit';

import { reference } from '../../../src/reference.js';

/** Whether two files are one file, chosen twice. */
function same(a: File, b: File): boolean {
    return a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;
}

export class UiFile extends LitElement {
    static formAssociated = true;

    static override properties = {
        label: { type: String },
        name: { type: String, reflect: true },
        accept: { type: String },
        multiple: { type: Boolean },
        help: { type: String },
        removeLabel: { type: String, attribute: 'remove-label' },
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

        /* The field's box, round all it holds but its label, edged as a field's box is. */
        .box {
            display: grid;
            gap: calc(${reference('--ui-space')} / 2);
            justify-items: start;
            padding: ${reference('--ui-space')};
            border: 1px solid ${reference('--ui-color-border')};
            border-radius: ${reference('--ui-radius')};
            background: ${reference('--ui-color-surface-control')};
        }

        .box.dropping {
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

        /* The files chosen, one to a line, each name at its start and its button at its end. */
        ul {
            display: grid;
            justify-self: stretch;
            margin: 0;
            padding: 0;
            list-style: none;
            font-size: ${reference('--ui-text-supporting')};
        }

        li {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: ${reference('--ui-space')};
        }

        li span {
            min-inline-size: 0;
            overflow-wrap: anywhere;
        }

        /* Drawn as the toast's dismiss is: the glyph alone, at the text's size, on a box that
           keeps the 24 by 24 WCAG 2.5.8 asks, with a hover and a focus ring. */
        li button {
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

        li button:hover {
            background: ${reference('--ui-color-hover')};
        }

        li button:focus-visible {
            outline: 2px solid ${reference('--ui-color-focus')};
            outline-offset: 2px;
        }

        svg {
            inline-size: ${reference('--ui-icon-size')};
            stroke-width: ${reference('--ui-icon-stroke')};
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

    /** What a file's button does, which names it before the file's name. */
    removeLabel = 'Remove';

    /** Whether files are being dragged over it. */
    dropping = false;

    /** The files it holds. */
    chosen: readonly File[] = [];

    readonly #internals = this.attachInternals();

    override render(): TemplateResult {
        return html`
            <label for="control">${this.label}</label>
            <div
                class="box ${this.dropping ? 'dropping' : ''}"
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
                ${
                    this.chosen.length === 0
                        ? nothing
                        : html`<ul aria-label="Chosen">
                              ${this.chosen.map(
                                  (file, at) =>
                                      html`<li>
                                          <span>${file.name}</span>
                                          <button
                                              type="button"
                                              aria-label="${this.removeLabel} ${file.name}"
                                              @click=${() => {
                                                  void this.#remove(at);
                                              }}
                                          >
                                              <svg
                                                  viewBox="0 0 24 24"
                                                  fill="none"
                                                  stroke="currentColor"
                                                  stroke-linecap="round"
                                                  aria-hidden="true"
                                              >
                                                  <path d="M18 6 6 18M6 6l12 12" />
                                              </svg>
                                          </button>
                                      </li>`,
                              )}
                          </ul>`
                }
            </div>
        `;
    }

    /** Empties the field as its form is reset. */
    formResetCallback(): void {
        this.#take([]);
    }

    /** Holds `files`: the input's own, written again, the form's value and the list. */
    #take(files: readonly File[]): void {
        const input = this.renderRoot.querySelector('input');
        const transfer = new DataTransfer();
        const data = new FormData();

        for (const file of files) {
            transfer.items.add(file);
            data.append(this.name, file);
        }

        if (input !== null) {
            input.files = transfer.files;
        }

        this.#internals.setFormValue(data);
        this.chosen = files;
    }

    /**
     * Takes files chosen or dropped: added to those it holds where it takes several, but for one
     * it holds already, and in their place where it takes one.
     */
    #add(files: readonly File[]): void {
        const held = this.multiple ? this.chosen : [];
        const added = this.multiple ? files : files.slice(-1);

        this.#take([...held, ...added.filter((file) => !held.some((kept) => same(kept, file)))]);
    }

    /** Takes one file out, and hands the focus on from its button. */
    async #remove(at: number): Promise<void> {
        this.#take(this.chosen.filter((_, index) => index !== at));
        this.#announce();
        await this.updateComplete;

        const buttons = this.renderRoot.querySelectorAll<HTMLButtonElement>('li button');

        (
            buttons[Math.min(at, buttons.length - 1)] ?? this.renderRoot.querySelector('input')
        )?.focus();
    }

    /** Says the files changed where the input said nothing: `input`, then `change`. */
    #announce(): void {
        this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
        this.dispatchEvent(new Event('change', { bubbles: true }));
    }

    /**
     * Files chosen with the button. The input's `input` leaves the root on its own; its `change`
     * stopped at the root in Chromium and left it in the Firefox Playwright drives, measured, so
     * the field says it again only where it stopped, and never twice.
     */
    readonly #onChange = (event: Event): void => {
        this.#add([...((event.target as HTMLInputElement).files ?? [])]);

        if (!event.composed) {
            this.dispatchEvent(new Event('change', { bubbles: true }));
        }
    };

    readonly #onDragOver = (event: DragEvent): void => {
        event.preventDefault();
        this.dropping = true;
    };

    readonly #onDrop = (event: DragEvent): void => {
        event.preventDefault();
        this.dropping = false;
        this.#add([...(event.dataTransfer?.files ?? [])]);
        this.#announce();
    };
}

customElements.define('ui-file', UiFile);
