/**
 * Step 2's prototype: `<ui-accordion>` in the APG's shape. Each item renders its header — a button
 * with `aria-expanded`, alone in a heading whose level the host sets — and its panel, both in its
 * own root, with the host's header text and content slotted. `exclusive` keeps one item open, which
 * the accordion writes itself, since no `name` groups panels in roots of their own. A closed panel
 * is hidden `until-found`, so the page's find opens it.
 *
 * **It is drawn as a menu is**: each header as the menu's item, the accordion bounded on every side
 * as the menu's panel, with no shadow, since it lies in the page rather than over it, and a menu's
 * separator between two items. An open item's header takes the accent and its label, so it stands
 * apart from what it opened.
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
        }

        [role='heading'] {
            margin: 0;
        }

        /* The header, as a menu's item: it fills the row, reads from its start, and is no shorter
           than the 24px WCAG 2.2's 2.5.8 asks of a target. */
        button {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: ${reference('--ui-space')};
            inline-size: 100%;
            min-block-size: 24px;
            box-sizing: border-box;
            padding: calc(${reference('--ui-space')} / 2) ${reference('--ui-space')};
            border: none;
            border-radius: ${reference('--ui-radius')};
            background: none;
            color: inherit;
            font: inherit;
            text-align: start;
            cursor: pointer;
            transition: background-color ${reference('--ui-duration-state')}
                ${reference('--ui-easing-state')};
        }

        /* Lit under the pointer, as an item is. */
        button:hover {
            background: ${reference('--ui-color-hover')};
        }

        /* Open, the header takes the accent and the accent's label, a pair every palette holds at
           4.5:1, so it stands apart from what it opened; under the pointer, the accent's own hover,
           which the palettes hold at 4.5:1 with the same label. */
        :host([open]) button {
            background: ${reference('--ui-color-accent')};
            color: ${reference('--ui-color-accent-contrast')};
        }

        :host([open]) button:hover {
            background: ${reference('--ui-color-accent-hover')};
        }

        button:focus-visible {
            outline: 2px solid ${reference('--ui-color-focus')};
            outline-offset: -2px;
        }

        /* On the accent the ring goes outside, as a primary button's does: the focus is drawn in
           the accent's colour, which a ring inside it would vanish into. */
        :host([open]) button:focus-visible {
            outline-offset: 2px;
        }

        @media (forced-colors: active) {
            :host([open]) button {
                forced-color-adjust: none;
                background: Highlight;
                color: HighlightText;
            }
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

        /* What the header opened, under it and from where its text starts. */
        [role='region'] {
            padding: calc(${reference('--ui-space')} / 2) ${reference('--ui-space')};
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
        /* Bounded on every side as a menu's panel is, with no shadow: it lies in the page. */
        :host {
            display: flex;
            flex-direction: column;
            padding: calc(${reference('--ui-space')} / 2);
            border: 1px solid ${reference('--ui-color-border')};
            border-radius: ${reference('--ui-radius')};
            background: ${reference('--ui-color-surface-raised')};
            color: ${reference('--ui-color-text')};
            font-family: ${reference('--ui-font')};
        }

        /* Between two items, a menu's separator. */
        ::slotted(ui-accordion-item:not(:first-child)) {
            margin-block-start: calc(${reference('--ui-space')} / 2);
            padding-block-start: calc(${reference('--ui-space')} / 2);
            border-block-start: 1px solid ${reference('--ui-color-border')};
        }

        @media (forced-colors: active) {
            :host {
                border-color: CanvasText;
            }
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
