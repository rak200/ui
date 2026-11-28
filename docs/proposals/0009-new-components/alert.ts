/**
 * Step 3's prototypes: `<ui-alert>`, the toast's variants in the page's flow — the edge, the icon
 * hidden from the tree, the message, room for a heading and for actions — which announces nothing;
 * and `<ui-badge>`, a word in an outcome colour, edged in it, on the surface. Neither claims a role,
 * as `<ui-card>` claims none.
 */
import './frame.js';

import { LitElement, css, html, svg, type SVGTemplateResult, type TemplateResult } from 'lit';

import { reference } from '../../../src/reference.js';

/** The outcomes both draw in, the toast's four. */
type Variant = 'info' | 'success' | 'warning' | 'danger';

/** The toast's glyphs, one for each variant, which tell them apart by shape as well as colour. */
const glyphs: Readonly<Record<Variant, SVGTemplateResult>> = {
    info: svg`<circle cx="12" cy="12" r="10" /> <path d="M12 16v-4" /> <path d="M12 8h.01" />`,
    success: svg`<circle cx="12" cy="12" r="10" /> <path d="m16 9-5.5 5.5L8 12" />`,
    warning: svg`<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" /> <path d="M12 9v4" /> <path d="M12 17h.01" />`,
    danger: svg`<circle cx="12" cy="12" r="10" /> <path d="m15 9-6 6" /> <path d="m9 9 6 6" />`,
};

/** The variants' colours, which the edge, the icon and the badge's word are drawn in. */
const variants = css`
    :host {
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

export class UiAlert extends LitElement {
    static override properties = {
        variant: { type: String, reflect: true },
    };

    static override styles = [
        variants,
        css`
            :host {
                display: flex;
                align-items: flex-start;
                gap: ${reference('--ui-space')};
                padding: ${reference('--ui-space')} calc(${reference('--ui-space')} * 1.5);
                border: 1px solid currentColor;
                border-inline-start-width: calc(${reference('--ui-space')} / 2);
                border-radius: ${reference('--ui-radius')};
                background: ${reference('--ui-color-surface-raised')};
                font-family: ${reference('--ui-font')};
            }

            svg {
                flex: none;
                inline-size: 1.25em;
                block-size: 1.25em;
                margin-block: calc((1lh - 1.25em) / 2);
                fill: none;
                stroke: currentColor;
                stroke-width: 2;
                stroke-linecap: round;
                stroke-linejoin: round;
            }

            /* The message writes the text's colour, the pair the surface was chosen against. */
            .message {
                display: grid;
                gap: calc(${reference('--ui-space')} / 2);
                flex: 1;
                color: ${reference('--ui-color-text')};
            }

            ::slotted([slot='heading']) {
                font-weight: 600;
            }

            .actions {
                display: flex;
                flex-wrap: wrap;
                gap: calc(${reference('--ui-space')} / 2);
            }

            @media (forced-colors: active) {
                :host {
                    border-color: CanvasText;
                }
            }
        `,
    ];

    /** The outcome it is drawn in. Reflected. */
    variant: Variant = 'info';

    override render(): TemplateResult {
        return html`
            <svg viewBox="0 0 24 24" aria-hidden="true">${glyphs[this.variant]}</svg>
            <div class="message">
                <slot name="heading"></slot>
                <slot></slot>
                <div class="actions"><slot name="actions"></slot></div>
            </div>
        `;
    }
}

export class UiBadge extends LitElement {
    static override properties = {
        variant: { type: String, reflect: true },
    };

    static override styles = [
        variants,
        css`
            :host {
                display: inline-flex;
                align-items: center;
                padding: 0 calc(${reference('--ui-space')} * 0.75);
                border: 1px solid currentColor;
                border-radius: 999px;
                background: ${reference('--ui-color-surface')};
                font-family: ${reference('--ui-font')};
                font-size: ${reference('--ui-text-supporting')};
                line-height: 1.6;
                white-space: nowrap;
            }

            :host(:not([variant])) {
                color: ${reference('--ui-color-text-muted')};
            }
        `,
    ];

    /** The outcome its word is drawn in; none draws it in the muted text. Reflected. */
    variant: Variant | undefined = undefined;

    override render(): TemplateResult {
        return html`<slot></slot>`;
    }
}

customElements.define('ui-alert', UiAlert);
customElements.define('ui-badge', UiBadge);
