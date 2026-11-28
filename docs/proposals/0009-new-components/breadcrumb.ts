/**
 * Step 5's prototype: `<ui-breadcrumb>`, a `<nav>` named by an attribute with a default, as
 * `dismiss-label` is a toast's, and a list item for each link the host writes. The last link takes
 * `aria-current="page"`, and the separators are drawn with an empty alternative text, so a reader
 * hears the links and not the slashes between them.
 *
 * Each link is assigned to a slot of its own by hand, so each sits in a list item of the
 * component's while it stays the host's element.
 */
import './frame.js';

import { LitElement, css, html, type TemplateResult } from 'lit';

import { reference } from '../../../src/reference.js';

export class UiBreadcrumb extends LitElement {
    static override shadowRootOptions: ShadowRootInit = {
        ...LitElement.shadowRootOptions,
        slotAssignment: 'manual',
    };

    static override properties = {
        label: { type: String },
    };

    static override styles = css`
        :host {
            display: block;
            color: ${reference('--ui-color-text')};
            font-family: ${reference('--ui-font')};
        }

        ol {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            margin: 0;
            padding: 0;
            list-style: none;
        }

        li + li::before {
            content: '/' / '';
            margin-inline: calc(${reference('--ui-space')} * 0.75);
            color: ${reference('--ui-color-text-muted')};
        }

        ::slotted(a) {
            color: inherit;
        }

        ::slotted(a[aria-current='page']) {
            color: ${reference('--ui-color-text-muted')};
            text-decoration: none;
        }

        ::slotted(a:focus-visible) {
            outline: 2px solid ${reference('--ui-color-focus')};
            outline-offset: 2px;
        }
    `;

    /** What the navigation is, which names it. */
    label = 'Breadcrumb';

    readonly #watching = new MutationObserver(() => {
        this.requestUpdate();
    });

    override connectedCallback(): void {
        super.connectedCallback();
        this.#watching.observe(this, { childList: true });
    }

    override disconnectedCallback(): void {
        super.disconnectedCallback();
        this.#watching.disconnect();
    }

    override render(): TemplateResult {
        return html`
            <nav aria-label=${this.label}>
                <ol>
                    ${this.#links().map(() => html`<li><slot></slot></li>`)}
                </ol>
            </nav>
        `;
    }

    override updated(): void {
        const links = this.#links();

        for (const [at, slot] of [...this.renderRoot.querySelectorAll('slot')].entries()) {
            const link = links[at];

            if (link !== undefined) {
                slot.assign(link);
            }
        }

        for (const [at, link] of links.entries()) {
            if (at === links.length - 1) {
                link.setAttribute('aria-current', 'page');
            } else {
                link.removeAttribute('aria-current');
            }
        }
    }

    #links(): HTMLAnchorElement[] {
        return [...this.children].filter((child) => child instanceof HTMLAnchorElement);
    }
}

customElements.define('ui-breadcrumb', UiBreadcrumb);
