import { LitElement, css, html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { reference } from './reference.js';

/** What an item announces as it opens or closes, as `<details>` announces `toggle`. */
const toggled = 'ui-toggle';

/** The level a heading takes where the host wrote none, or one ARIA would not take. */
const defaultLevel = 3;

/** The header an item draws, which the accordion's keys move between. */
function header(item: UiAccordionItem): HTMLButtonElement | null {
    return item.renderRoot.querySelector('button');
}

/**
 * One item of an accordion: a header that opens and closes a panel, in the APG's shape.
 *
 * It renders its header — a `button` with `aria-expanded`, alone in a heading whose level the host
 * sets — and its panel, both in its own shadow root, so `aria-controls` and the panel's
 * `aria-labelledby` resolve in one tree; the host's heading text is slotted into the button and its
 * content into the panel. **The accordion is not the host's `<details>`**, which RFC 0009 measured
 * out: a `<summary>` is the platform's disclosure, which ARIA in HTML allows no role and readers hear
 * as a disclosure triangle, a button or a summary depending on the pairing, where the APG's header is
 * a button in a heading a reader moves between by heading.
 *
 * **A closed panel is hidden `until-found`**, so the page's find reaches what it holds, and the item
 * opens as the find lands there, from `beforematch`: scrolled to the match in Chromium and Firefox,
 * and in Safari opened without being scrolled to it, as RFC 0009 read it off the compat data.
 *
 * **It is drawn as a menu's item is**, RFC 0009's: the row filled, read from its start, lit under
 * the pointer, the caret the menu's turned over as it opens. An open item's header takes the accent
 * and the accent's label, a pair every palette holds at 4.5:1, at rest and under the pointer, so it
 * stands apart from what it opened, and its focus ring goes outside, as a primary button's does.
 *
 * @example
 * ```html
 * <ui-accordion-item open>
 *   <span slot="heading">How do I send an invoice?</span>
 *   <p>Open it, check the client's address, and press Send.</p>
 * </ui-accordion-item>
 * ```
 */
export class UiAccordionItem extends LitElement {
    /** The styles its shadow root adopts. */
    static override readonly styles = css`
        :host {
            display: block;
        }

        /* The header, as a menu's item: it fills the row, reads from its start, carries the caret
           at its end, and is no shorter than the 24px WCAG 2.2's 2.5.8 asks of a target. */
        button {
            --ui-fx-line: 1;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: ${reference('--ui-space')};
            inline-size: 100%;
            min-block-size: 24px;
            box-sizing: border-box;
            margin: 0;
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

        /* Open, the header takes the accent and the accent's label, so it stands apart from what
           it opened, and under the pointer the accent's own hover, with the same label. */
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

        /* The menu's caret: an icon's size and stroke, no taller than the label's line, and turned
           over as the panel opens, the turn a colour's time. */
        svg {
            flex: none;
            margin-block: calc((1lh - ${reference('--ui-icon-size')}) / 2);
            inline-size: ${reference('--ui-icon-size')};
            stroke-width: ${reference('--ui-icon-stroke')};
            transition: rotate ${reference('--ui-duration-state')} ${reference('--ui-easing-state')};
        }

        :host([open]) svg {
            rotate: 180deg;
        }

        /* What the header opened, under it and from where its text starts. */
        [role='region'] {
            padding: calc(${reference('--ui-space')} / 2) ${reference('--ui-space')};
        }

        /* Forced colours draw every button alike, which would take the open state away with its
           fill, so an open header names the highlight, as a pressed toggle does. */
        @media (forced-colors: active) {
            :host([open]) button {
                forced-color-adjust: none;
                background: Highlight;
                color: HighlightText;
            }
        }
    `;

    /** The properties Lit observes on this element. */
    static override readonly properties = {
        open: { type: Boolean, reflect: true },
        level: { type: Number },
    };

    /** Whether the panel is open. Reflected. */
    open = false;

    /**
     * The level of the heading the header sits in, which the host sets for where the accordion
     * stands in its page — three where it is none, or no whole number from one up.
     */
    level = defaultLevel;

    /** The heading and its header, and the panel the header opens. */
    override render(): TemplateResult {
        const level = Number.isInteger(this.level) && this.level >= 1 ? this.level : defaultLevel;

        return html`
            <div role="heading" aria-level=${level}>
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
                    <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        aria-hidden="true"
                    >
                        <path d="m6 9 6 6 6-6" />
                    </svg>
                </button>
            </div>
            <div
                id="panel"
                role="region"
                aria-labelledby="header"
                hidden=${this.open ? nothing : 'until-found'}
                @beforematch=${() => {
                    this.open = true;
                }}
            >
                <slot></slot>
            </div>
        `;
    }

    /** Announces `ui-toggle` as the item opens or closes, once it has first been drawn. */
    override updated(changed: PropertyValues<this>): void {
        if (changed.has('open') && changed.get('open') !== undefined) {
            this.dispatchEvent(new Event(toggled, { bubbles: true }));
        }
    }
}

/**
 * An accordion: items that each open a panel under their header, bounded as one, in the APG's shape.
 *
 * It holds the `<ui-accordion-item>`s the host writes and draws them as a menu's panel is drawn,
 * bounded on every side, with a menu's separator between two items and no shadow, since it lies in
 * the page rather than over it. **`exclusive` keeps one item open at most**: as one opens, the
 * accordion closes the rest. A `name` would have done it for `<details>`, but a group is the tree's,
 * measured for RFC 0009 — panels each in a root of their own are no group — so the accordion writes
 * it, a few lines. **The arrows move between the headers**, the APG's optional keys: down and up,
 * round from the last to the first, and Home and End, only where the focus is on a header, so a
 * field in a panel keeps its own.
 *
 * @example
 * ```html
 * <ui-accordion exclusive>
 *   <ui-accordion-item level="2" open>
 *     <span slot="heading">Personal</span>
 *     <p>Your name, your address and the language the app speaks.</p>
 *   </ui-accordion-item>
 *   <ui-accordion-item level="2">
 *     <span slot="heading">Business</span>
 *     <p>The company's name, its tax number and its bank.</p>
 *   </ui-accordion-item>
 * </ui-accordion>
 * ```
 */
export class UiAccordion extends LitElement {
    /** The styles its shadow root adopts. */
    static override readonly styles = css`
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

    /** The properties Lit observes on this element. */
    static override readonly properties = {
        exclusive: { type: Boolean, reflect: true },
    };

    /** Whether one item at most is open, the rest closing as one opens. Reflected. */
    exclusive = false;

    /** Hears every item open and close, and every key pressed on a header. */
    constructor() {
        super();
        this.addEventListener(toggled, this.#onToggle);
        this.addEventListener('keydown', this.#onKey);
    }

    /** The items, slotted. */
    override render(): TemplateResult {
        return html`<slot></slot>`;
    }

    /** The accordion's own items: its children, and none further down. */
    #items(): UiAccordionItem[] {
        return [...this.children].filter((child) => child instanceof UiAccordionItem);
    }

    /**
     * Where one item at most is open, an item of its own that opened closes the others. An item of
     * an accordion inside one of its panels announces itself through this one too, and is left to
     * its own.
     */
    readonly #onToggle = (event: Event): void => {
        const items = this.#items();
        const opened = items.find((item) => item === event.target);

        if (!this.exclusive || opened?.open !== true) {
            return;
        }

        for (const item of items) {
            if (item !== opened) {
                item.open = false;
            }
        }
    };

    /** The APG's optional keys, from a header: the arrows, round at either end, Home and End. */
    readonly #onKey = (event: KeyboardEvent): void => {
        const items = this.#items();
        const path = event.composedPath();
        const at = items.findIndex((item) => path.some((target) => target === header(item)));
        const offsets: Readonly<Record<string, number>> = { ArrowDown: 1, ArrowUp: -1 };
        const offset = offsets[event.key];
        let next: UiAccordionItem | undefined;

        if (offset !== undefined) {
            // A key from no header finds no place, and an accordion with no item no modulo either.
            next = items[(at + offset + items.length) % items.length];
        } else if (event.key === 'Home') {
            next = items[0];
        } else if (event.key === 'End') {
            next = items[items.length - 1];
        }

        if (next === undefined || at === -1) {
            return;
        }

        event.preventDefault();
        // An item not drawn yet has no header to take the focus, and is passed by.
        header(next)?.focus();
    };
}

// Stryker disable next-line StringLiteral: the registration runs once, at import, inside the warm
// process Stryker switches mutants in — so by the time a mutant on this line is active the element
// is already defined under the original name, and no test can observe the change. Outside the
// runner's reach, not an equivalent mutant.
customElements.define('ui-accordion-item', UiAccordionItem);
// Stryker disable next-line StringLiteral: the same, for the same reason.
customElements.define('ui-accordion', UiAccordion);

declare global {
    interface HTMLElementTagNameMap {
        'ui-accordion-item': UiAccordionItem;
        'ui-accordion': UiAccordion;
    }
}
