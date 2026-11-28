/**
 * Step 10's prototype: `<ui-avatar>`, the host's picture, rendered as an `<img>` with the
 * alternative text it is given, and the initials of a `name` where the picture fails or there is
 * none, on a colour every palette is measured for. The prototype takes the accent and its label,
 * the one pair the token layer already holds at 4.5:1 in every palette.
 */
import './frame.js';

import { LitElement, css, html, type TemplateResult } from 'lit';

import { reference } from '../../../src/reference.js';

export class UiAvatar extends LitElement {
    static override properties = {
        src: { type: String },
        alt: { type: String },
        name: { type: String },
        size: { type: String, reflect: true },
        failed: { state: true },
    };

    static override styles = css`
        :host {
            --size: 2.5rem;

            display: inline-block;
            inline-size: var(--size);
            block-size: var(--size);
            font-family: ${reference('--ui-font')};
            vertical-align: middle;
        }

        :host([size='small']) {
            --size: 1.75rem;
        }

        :host([size='large']) {
            --size: 4rem;
        }

        img,
        .initials {
            box-sizing: border-box;
            inline-size: 100%;
            block-size: 100%;
            border-radius: 50%;
        }

        img {
            display: block;
            object-fit: cover;
        }

        .initials {
            display: grid;
            place-items: center;
            background: ${reference('--ui-color-accent')};
            color: ${reference('--ui-color-accent-contrast')};
            font-size: calc(var(--size) * 0.4);
            font-weight: 600;
            line-height: 1;
            text-transform: uppercase;
        }

        @media (forced-colors: active) {
            .initials {
                border: 1px solid CanvasText;
            }
        }
    `;

    /** The picture. */
    src = '';

    /** The picture's alternative text, which names the initials too. */
    alt = '';

    /** The name the initials are read from. */
    name = '';

    /** `small`, the default size, or `large`. Reflected. */
    size: 'small' | 'medium' | 'large' = 'medium';

    /** Whether the picture failed to load. */
    failed = false;

    override willUpdate(changed: Map<PropertyKey, unknown>): void {
        if (changed.has('src')) {
            this.failed = false;
        }
    }

    override render(): TemplateResult {
        if (this.src !== '' && !this.failed) {
            return html`<img
                src=${this.src}
                alt=${this.alt}
                @error=${() => {
                    this.failed = true;
                }}
            />`;
        }

        const initials = this.name
            .split(/\s+/u)
            .filter((word) => word !== '')
            .map((word) => word[0] ?? '')
            .slice(0, 2)
            .join('');

        // An empty alternative text says the avatar stands beside its name, and so says nothing,
        // as an <img alt=""> does; with none written, the name names the initials.
        if (this.hasAttribute('alt') && this.alt === '') {
            return html`<span class="initials" aria-hidden="true">${initials}</span>`;
        }

        return html`<span class="initials" role="img" aria-label=${this.alt || this.name}
            >${initials}</span
        >`;
    }
}

customElements.define('ui-avatar', UiAvatar);
