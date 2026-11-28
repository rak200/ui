/**
 * Step 9's prototype: `<ui-skeleton>`, the shape of what is loading — lines of text, a block, a
 * circle — drawn on the muted surface and hidden from the tree. It announces nothing: `aria-busy`
 * is the host's region's. A shimmer is an effect, which reaches it in a pull request of its own,
 * so nothing here moves.
 */
import './frame.js';

import { LitElement, css, html, type TemplateResult } from 'lit';

import { reference } from '../../../src/reference.js';

export class UiSkeleton extends LitElement {
    static override properties = {
        shape: { type: String, reflect: true },
        lines: { type: Number },
    };

    static override styles = css`
        :host {
            display: grid;
            gap: calc(${reference('--ui-space')} * 0.75);
        }

        span {
            display: block;
            border-radius: ${reference('--ui-radius')};
            background: ${reference('--ui-color-surface-muted')};
        }

        :host([shape='text']) span,
        :host(:not([shape])) span {
            block-size: 0.75lh;
        }

        /* The last line of a paragraph is the short one. */
        :host([shape='text']) span:last-child:not(:only-child),
        :host(:not([shape])) span:last-child:not(:only-child) {
            inline-size: 60%;
        }

        :host([shape='block']) span {
            block-size: var(--ui-skeleton-height, 8rem);
        }

        :host([shape='circle']) {
            inline-size: var(--ui-skeleton-size, 2.5rem);
        }

        :host([shape='circle']) span {
            aspect-ratio: 1;
            border-radius: 50%;
        }

        @media (forced-colors: active) {
            span {
                border: 1px solid CanvasText;
            }
        }
    `;

    /** `text`, the default, `block` or `circle`. Reflected. */
    shape: 'text' | 'block' | 'circle' = 'text';

    /** How many lines of text it stands for. */
    lines = 1;

    readonly #internals = this.attachInternals();

    constructor() {
        super();
        // A shape is no content: hidden from the tree by default, with nothing on the host's
        // own attributes for a host to find.
        this.#internals.ariaHidden = 'true';
    }

    override render(): TemplateResult {
        const count = this.shape === 'text' ? Math.max(1, this.lines) : 1;

        return html`${Array.from({ length: count }, () => html`<span></span>`)}`;
    }
}

customElements.define('ui-skeleton', UiSkeleton);
