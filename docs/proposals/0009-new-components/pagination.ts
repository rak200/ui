/**
 * Step 12's prototype: `<ui-pagination>`, a `<nav>` named by an attribute with a default, as the
 * breadcrumb's is, and the pages with their gaps, the current one marked `aria-current="page"`.
 *
 * **Whether a page is a link the host builds or a button that announces the page asked for is the
 * API its pull request decides**, so the prototype draws both: given an `href` with `{page}` in it,
 * each page is a link to that address; given none, each is a button that announces `ui-page` with
 * the page asked for, and moves to it.
 */
import './frame.js';

import { LitElement, css, html, type TemplateResult } from 'lit';

import { reference } from '../../../src/reference.js';

/** The pages shown: the first and the last, the current one and its two neighbours, gaps between. */
export function shown(pages: number, current: number): (number | 'gap')[] {
    const kept = [...new Set([1, current - 1, current, current + 1, pages])]
        .filter((page) => page >= 1 && page <= pages)
        .sort((a, b) => a - b);
    const out: (number | 'gap')[] = [];

    for (const page of kept) {
        const last = out.at(-1);

        if (typeof last === 'number' && page - last === 2) {
            out.push(last + 1);
        } else if (typeof last === 'number' && page - last > 2) {
            out.push('gap');
        }

        out.push(page);
    }

    return out;
}

export class UiPagination extends LitElement {
    static override properties = {
        pages: { type: Number },
        current: { type: Number, reflect: true },
        href: { type: String },
        label: { type: String },
        previousLabel: { type: String, attribute: 'previous-label' },
        nextLabel: { type: String, attribute: 'next-label' },
    };

    static override styles = css`
        :host {
            display: block;
            color: ${reference('--ui-color-text')};
            font-family: ${reference('--ui-font')};
        }

        ul {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: calc(${reference('--ui-space')} / 4);
            margin: 0;
            padding: 0;
            list-style: none;
        }

        a,
        button {
            display: inline-grid;
            place-items: center;
            box-sizing: border-box;
            min-inline-size: 2.25rem;
            min-block-size: 2.25rem;
            padding: 0 calc(${reference('--ui-space')} * 0.75);
            border: 1px solid transparent;
            border-radius: ${reference('--ui-radius')};
            background: none;
            color: inherit;
            font: inherit;
            font-variant-numeric: tabular-nums;
            text-decoration: none;
            cursor: pointer;
        }

        a:hover,
        button:hover:not(:disabled) {
            background: ${reference('--ui-color-hover')};
        }

        [aria-current='page'] {
            border-color: ${reference('--ui-color-accent')};
            background: ${reference('--ui-color-accent')};
            color: ${reference('--ui-color-accent-contrast')};
        }

        a:hover[aria-current='page'],
        button:hover[aria-current='page'] {
            background: ${reference('--ui-color-accent-hover')};
        }

        a:focus-visible,
        button:focus-visible {
            outline: 2px solid ${reference('--ui-color-focus')};
            outline-offset: 2px;
        }

        button:disabled,
        a[aria-disabled='true'] {
            color: ${reference('--ui-color-text-muted')};
            cursor: default;
        }

        .gap {
            padding-inline: calc(${reference('--ui-space')} / 2);
            color: ${reference('--ui-color-text-muted')};
        }

        @media (forced-colors: active) {
            [aria-current='page'] {
                border-color: Highlight;
            }
        }
    `;

    /** How many pages there are. */
    pages = 1;

    /** The page the reader is on, counted from one. Reflected. */
    current = 1;

    /** An address with `{page}` in it, which makes every page a link; none makes each a button. */
    href = '';

    /** What the navigation is, which names it. */
    label = 'Pagination';

    previousLabel = 'Previous';

    nextLabel = 'Next';

    override render(): TemplateResult {
        return html`
            <nav aria-label=${this.label}>
                <ul>
                    <li>${this.#page(this.current - 1, this.previousLabel)}</li>
                    ${shown(this.pages, this.current).map((page) =>
                        page === 'gap'
                            ? html`<li class="gap" aria-hidden="true">…</li>`
                            : html`<li>${this.#page(page, String(page))}</li>`,
                    )}
                    <li>${this.#page(this.current + 1, this.nextLabel)}</li>
                </ul>
            </nav>
        `;
    }

    /** One page's link or button, which is out of reach where the page is out of range. */
    #page(page: number, text: string): TemplateResult {
        const reachable = page >= 1 && page <= this.pages;
        const current = text === String(this.current) ? 'page' : 'false';

        if (this.href !== '') {
            return reachable
                ? html`<a href=${this.href.replace('{page}', String(page))} aria-current=${current}
                      >${text}</a
                  >`
                : html`<a aria-disabled="true">${text}</a>`;
        }

        return html`<button
            type="button"
            aria-current=${current}
            ?disabled=${!reachable}
            @click=${() => {
                this.current = page;
                this.dispatchEvent(
                    new CustomEvent('ui-page', { detail: { page }, bubbles: true, composed: true }),
                );
            }}
        >
            ${text}
        </button>`;
    }
}

customElements.define('ui-pagination', UiPagination);
