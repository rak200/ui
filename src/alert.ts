import { LitElement, css, html, type TemplateResult } from 'lit';
import { reference } from './reference.js';
import { glyphs, type ToastVariant } from './toast.js';

/**
 * An alert: a message that stays in the page's flow, drawn in the toast's variants — the edge, the
 * icon, the message, room for a heading and for actions.
 *
 * **It announces nothing, and claims no role**, as `<ui-card>` claims none. The APG notes that an
 * alert present as the page loads is not announced, that one added later is by most readers, and
 * that interruptions hinder readers with visual and cognitive disabilities; the messages that must be
 * heard as they arrive already have a place here, the toaster's two regions, which were built to be
 * the only one. An alert is read where it stands, as the page's text is. What it says, it says in
 * words, as a toast's message does: the colour and the icon repeat it.
 *
 * **Its edge is the toast's**: one colour all the way round, the stripe at the start wider, in
 * `--ui-color-toast-edge`, which is the variant's until something sets it — more contrast edges it
 * in the text, and Glass softens it. The icon takes the edge's colour opaque, since it is the one
 * thing that tells a variant by more than its colour, and sits centred on the message's first line.
 * It lies in the page rather than over it, so it is lifted by no shadow, where a toast is.
 *
 * @example
 * ```html
 * <ui-alert variant="warning">
 *   <strong slot="heading">Two invoices are due this week</strong>
 *   Acme and Globex have not paid yet.
 *   <ui-button slot="actions" variant="secondary">Remind them</ui-button>
 * </ui-alert>
 * ```
 */
export class UiAlert extends LitElement {
    /** The styles its shadow root adopts. */
    static override readonly styles = css`
        :host {
            display: flex;
            align-items: flex-start;
            gap: ${reference('--ui-space')};
            box-sizing: border-box;
            padding: ${reference('--ui-space')} calc(${reference('--ui-space')} * 1.5);
            border: 1px solid ${reference('--ui-color-toast-edge')};
            border-inline-start-width: calc(${reference('--ui-space')} / 2);
            border-radius: ${reference('--ui-radius')};
            background: ${reference('--ui-color-surface-raised')};
            /* The variant's colour, which the edge and the icon are drawn in. The message writes
               the text's, the pair the surface was chosen against. */
            color: ${reference('--ui-color-info')};
            font-family: ${reference('--ui-font')};
        }

        :host([variant='success']) {
            color: ${reference('--ui-color-success')};
        }

        :host([variant='warning']) {
            color: ${reference('--ui-color-warning')};
        }

        :host([variant='danger']) {
            color: ${reference('--ui-color-danger')};
        }

        /* The icon, an icon's size and stroke, centred on the message's first line, in the edge's
           colour made opaque, as the toast's is. */
        .icon {
            flex: none;
            margin-block: calc((1lh - ${reference('--ui-icon-size')}) / 2);
            inline-size: ${reference('--ui-icon-size')};
            stroke-width: ${reference('--ui-icon-stroke')};
            color: rgb(from ${reference('--ui-color-toast-edge')} r g b / 1);
        }

        [part='message'] {
            flex: 1;
            min-inline-size: 0;
            color: ${reference('--ui-color-text')};
        }

        /* The heading, above the message on a line of its own, its weight its element's, as a
           toast's is, and a heading's own margin reset, where a host's own rule still wins. */
        slot[name='heading']::slotted(*) {
            display: block;
            margin: 0;
        }

        /* The actions, the host's own buttons, after the message at their own width, where the
           message gives way and wraps, as a toast's action is. With none, the slot draws nothing. */
        slot[name='actions']::slotted(*) {
            flex: none;
        }
    `;

    /** The properties Lit observes on this element. */
    static override readonly properties = {
        variant: { type: String, reflect: true },
    };

    /** The outcome it is drawn in — the toast's four, `info` by default. Reflected. */
    variant: ToastVariant = 'info';

    /** The variant's icon, hidden from the tree, the message under its heading, and the actions. */
    override render(): TemplateResult {
        return html`
            <svg
                class="icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
            >
                ${glyphs[this.variant]}
            </svg>
            <div part="message"><slot name="heading"></slot><slot></slot></div>
            <slot name="actions"></slot>
        `;
    }
}

/**
 * A badge: a word in an outcome colour, edged in it, on the surface — a status beside what it
 * describes, such as an invoice's _Paid_ or _Overdue_.
 *
 * **The word carries the meaning; the colour repeats it.** It is drawn in the outcome colour on the
 * surface, a pair every palette holds at 4.5:1 as text, and edged in the same colour; with no
 * variant, in the muted text, which holds its floor too. **It is not filled**: a filled badge would
 * need a label on each outcome's fill, which no palette has, for a fill the word in its colour
 * already gives. It claims no role, and is read where it stands, with the text round it.
 *
 * @example
 * ```html
 * <p>Invoice 4207 <ui-badge variant="danger">Overdue</ui-badge></p>
 * ```
 */
export class UiBadge extends LitElement {
    /** The styles its shadow root adopts. */
    static override readonly styles = css`
        :host {
            display: inline-block;
            padding: 0 calc(${reference('--ui-space')} * 0.75);
            border: 1px solid currentColor;
            border-radius: ${reference('--ui-radius')};
            background: ${reference('--ui-color-surface')};
            color: ${reference('--ui-color-text-muted')};
            font-family: ${reference('--ui-font')};
            font-size: ${reference('--ui-text-supporting')};
            white-space: nowrap;
        }

        :host([variant='info']) {
            color: ${reference('--ui-color-info')};
        }

        :host([variant='success']) {
            color: ${reference('--ui-color-success')};
        }

        :host([variant='warning']) {
            color: ${reference('--ui-color-warning')};
        }

        :host([variant='danger']) {
            color: ${reference('--ui-color-danger')};
        }
    `;

    /** The properties Lit observes on this element. */
    static override readonly properties = {
        variant: { type: String, reflect: true },
    };

    /** The outcome its word is drawn in — the toast's four — or none, for the muted text. Reflected. */
    variant: ToastVariant | null = null;

    /** The word, slotted. */
    override render(): TemplateResult {
        return html`<slot></slot>`;
    }
}

// Stryker disable next-line StringLiteral: the registration runs once, at import, inside the warm
// process Stryker switches mutants in — so by the time a mutant on this line is active the element
// is already defined under the original name, and no test can observe the change. Outside the
// runner's reach, not an equivalent mutant.
customElements.define('ui-alert', UiAlert);
// Stryker disable next-line StringLiteral: the same, for the same reason.
customElements.define('ui-badge', UiBadge);

declare global {
    interface HTMLElementTagNameMap {
        'ui-alert': UiAlert;
        'ui-badge': UiBadge;
    }
}
