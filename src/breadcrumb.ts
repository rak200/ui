import { LitElement, css, html, type TemplateResult } from 'lit';
import { reference } from './reference.js';

/**
 * A breadcrumb: the trail of pages to the one the reader is on, as links the host writes.
 *
 * **The links are the host's, and the list is the component's.** Each link the host writes is
 * slotted by hand into a list item of the component's, in a `<nav>` named by `label`, so a reader
 * hears a navigation, a list of so many items, and each link, while every link stays the host's
 * element, its address and its text the host's. Slotting by hand means watching the host's
 * children: the trail draws again as a link is added or taken away. A child that is not a link is
 * not drawn.
 *
 * **The last link is the page the reader is on**, and takes `aria-current="page"`, written onto the
 * host's element as the menu writes onto its items. It is drawn in the muted text without its
 * underline, while every link before it keeps the text's colour and its underline.
 *
 * **The separators are drawn, and never heard**: each is the `::before` of an item after the first,
 * a slash with an empty alternative text, so a reader hears the links and not what lies between
 * them. An item lays its separator and its link side by side, so a trail longer than its line wraps
 * between items, and never between a separator and its link. Right to left, the items and their
 * separators run the other way, and the slash is drawn as it is, being none of the characters
 * Unicode mirrors. **A link is a target no shorter than 24px**, its text centred in it, as a menu's
 * item is: a trail that wraps lays its lines one against the next, where WCAG 2.2's 2.5.8 saves no
 * target by its spacing, and axe failed the links of a wrapped trail without it.
 *
 * `label` names the navigation, `Breadcrumb` unless a page writes another, as a toast's
 * `dismiss-label` names its button: a user-facing string, and so an attribute.
 *
 * @example
 * ```html
 * <ui-breadcrumb>
 *   <a href="/">Home</a>
 *   <a href="/clients">Clients</a>
 *   <a href="/clients/acme">Acme</a>
 * </ui-breadcrumb>
 * ```
 */
export class UiBreadcrumb extends LitElement {
    /** A root whose slots are assigned by hand, so each link can be given an item of its own. */
    static override readonly shadowRootOptions: ShadowRootInit = {
        ...LitElement.shadowRootOptions,
        slotAssignment: 'manual',
    };

    /** The styles its shadow root adopts. */
    static override readonly styles = css`
        :host {
            display: block;
            color: ${reference('--ui-color-text')};
            font-family: ${reference('--ui-font')};
        }

        ol {
            display: flex;
            flex-wrap: wrap;
            align-items: baseline;
            margin: 0;
            padding: 0;
            list-style: none;
        }

        /* An item lays its separator and its link side by side, so the two never wrap apart. */
        li {
            display: flex;
            align-items: baseline;
        }

        /* The separator: a slash no reader hears, its alternative text empty. */
        li + li::before {
            content: '/' / '';
            margin-inline: calc(${reference('--ui-space')} * 0.75);
            color: ${reference('--ui-color-text-muted')};
        }

        /* A link no shorter than the 24px WCAG 2.2's 2.5.8 asks of a target, its text centred. */
        ::slotted(a) {
            display: flex;
            align-items: center;
            min-block-size: 24px;
            color: inherit;
        }

        /* The page the reader is on: the muted text, and no underline to say it leads elsewhere. */
        ::slotted(a[aria-current='page']) {
            color: ${reference('--ui-color-text-muted')};
            text-decoration: none;
        }

        ::slotted(a:focus-visible) {
            outline: 2px solid ${reference('--ui-color-focus')};
            outline-offset: 2px;
        }
    `;

    /** The properties Lit observes on this element. */
    static override readonly properties = {
        label: { type: String, reflect: true },
    };

    /**
     * What the navigation is, which names it: `Breadcrumb` unless a page writes another, so a page
     * that is not in English replaces it rather than forking the component. Reflected.
     */
    label = 'Breadcrumb';

    /** Watches the host's children from the start, connected or not, so the slots keep up with them. */
    constructor() {
        super();
        new MutationObserver(() => {
            this.requestUpdate();
        }).observe(this, { childList: true });
    }

    /** A named navigation round a list, with an item for each link. */
    override render(): TemplateResult {
        return html`
            <nav aria-label=${this.label}>
                <ol>
                    ${this.#links().map(() => html`<li><slot></slot></li>`)}
                </ol>
            </nav>
        `;
    }

    /** Hands each item its link, and marks the last as the page the reader is on. */
    override updated(): void {
        const links = this.#links();

        for (const [at, slot] of [...this.renderRoot.querySelectorAll('slot')].entries()) {
            slot.assign(...links.slice(at, at + 1));
        }

        for (const [at, link] of links.entries()) {
            if (at === links.length - 1) {
                link.setAttribute('aria-current', 'page');
            } else {
                link.removeAttribute('aria-current');
            }
        }
    }

    /** The host's links, its own children, in order. */
    #links(): HTMLAnchorElement[] {
        return [...this.children].filter((child) => child instanceof HTMLAnchorElement);
    }
}

// Stryker disable next-line StringLiteral: the registration runs once, at import, inside the warm
// process Stryker switches mutants in — so by the time a mutant on this line is active the element
// is already defined under the original name, and no test can observe the change. Outside the
// runner's reach, not an equivalent mutant.
customElements.define('ui-breadcrumb', UiBreadcrumb);

declare global {
    interface HTMLElementTagNameMap {
        'ui-breadcrumb': UiBreadcrumb;
    }
}
