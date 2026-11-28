/**
 * Step 2's prototype: `<ui-accordion>` in the APG's shape. Each item renders its header — a button
 * with `aria-expanded`, alone in a heading whose level the host sets — and its panel, both in its
 * own root, with the host's header text and content slotted. `exclusive` keeps one item open, which
 * the accordion writes itself, since no `name` groups panels in roots of their own. A closed panel
 * is hidden `until-found`, so the page's find opens it.
 */
import './frame.js';

import { LitElement, css, html, type PropertyValues, type TemplateResult } from 'lit';

import { reference } from '../../../src/reference.js';

/** Announced by an item whenever it opens or closes, for the accordion round it. */
const toggled = 'ui-accordion-toggle';

export class UiAccordionItem extends LitElement {
    static override properties = {
        open: { type: Boolean, reflect: true },
        level: { type: Number },
    };

    static override styles = css`
        :host {
            display: block;
            border-block-end: 1px solid ${reference('--ui-color-border')};
        }

        [role='heading'] {
            margin: 0;
        }

        button {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: ${reference('--ui-space')};
            inline-size: 100%;
            padding: ${reference('--ui-space')};
            border: 0;
            background: none;
            color: inherit;
            font: inherit;
            font-weight: 600;
            text-align: start;
            cursor: pointer;
        }

        button:hover {
            background: ${reference('--ui-color-hover')};
        }

        button:focus-visible {
            outline: 2px solid ${reference('--ui-color-focus')};
            outline-offset: -2px;
        }

        svg {
            flex: none;
            inline-size: 1em;
            block-size: 1em;
            transition: rotate ${reference('--ui-duration-state')} ${reference('--ui-easing-state')};
        }

        :host([open]) svg {
            rotate: 180deg;
        }

        [role='region'] {
            padding: 0 ${reference('--ui-space')} ${reference('--ui-space')};
        }
    `;

    /** Whether the panel is open. Reflected. */
    open = false;

    /** The level of the heading the header sits in, which the host sets for where it is. */
    level = 3;

    override render(): TemplateResult {
        return html`
            <div role="heading" aria-level=${this.level}>
                <button
                    id="header"
                    type="button"
                    aria-expanded=${String(this.open)}
                    aria-controls="panel"
                    @click=${() => {
                        this.open = !this.open;
                    }}
                >
                    <slot name="heading"></slot>
                    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor">
                        <path d="m6 9 6 6 6-6" stroke-width="2" stroke-linecap="round" />
                    </svg>
                </button>
            </div>
            <div
                id="panel"
                role="region"
                aria-labelledby="header"
                @beforematch=${() => {
                    this.open = true;
                }}
            >
                <slot></slot>
            </div>
        `;
    }

    override updated(changed: PropertyValues<this>): void {
        // Lit writes `hidden` as an attribute's presence: until-found is a value it has to have.
        const panel = this.renderRoot.querySelector('#panel');

        if (this.open) {
            panel?.removeAttribute('hidden');
        } else {
            panel?.setAttribute('hidden', 'until-found');
        }

        if (changed.has('open') && changed.get('open') !== undefined) {
            this.dispatchEvent(new Event(toggled, { bubbles: true }));
        }
    }

    /** The item's header, which the accordion's keys move between. */
    get header(): HTMLButtonElement | null {
        return this.renderRoot.querySelector('button');
    }
}

export class UiAccordion extends LitElement {
    static override properties = {
        exclusive: { type: Boolean, reflect: true },
    };

    static override styles = css`
        :host {
            display: block;
            border-block-start: 1px solid ${reference('--ui-color-border')};
            color: ${reference('--ui-color-text')};
            font-family: ${reference('--ui-font')};
        }
    `;

    /** Whether one item at most is open. Reflected. */
    exclusive = false;

    constructor() {
        super();

        // An item opened closes the others where one at most is open: the few lines a native
        // `name` would have saved, which no panel in a root of its own takes.
        this.addEventListener(toggled, (event) => {
            const opened = event.target;

            if (!this.exclusive || !(opened instanceof UiAccordionItem) || !opened.open) {
                return;
            }

            for (const item of this.#items()) {
                if (item !== opened) {
                    item.open = false;
                }
            }
        });

        // The APG's optional keys: the arrows, Home and End move between the headers.
        this.addEventListener('keydown', (event) => {
            const items = this.#items();
            const at = items.findIndex((item) => event.composedPath().includes(item));
            const to = {
                ArrowDown: at + 1,
                ArrowUp: at - 1,
                Home: 0,
                End: items.length - 1,
            }[event.key];

            if (at === -1 || to === undefined) {
                return;
            }

            event.preventDefault();
            items.at(to % items.length)?.header?.focus();
        });
    }

    override render(): TemplateResult {
        return html`<slot></slot>`;
    }

    #items(): UiAccordionItem[] {
        return [...this.children].filter((child) => child instanceof UiAccordionItem);
    }
}

customElements.define('ui-accordion-item', UiAccordionItem);
customElements.define('ui-accordion', UiAccordion);
