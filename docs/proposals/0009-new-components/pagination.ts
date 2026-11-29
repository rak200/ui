/**
 * Step 12's prototype: `<ui-pagination>`, a `<nav>` named by an attribute with a default, as the
 * breadcrumb's is, and the pages with their gaps, the current one marked `aria-current="page"`.
 *
 * **A page is a link where the host gives an address, and a button where it gives none**: given an
 * `href` with `{page}` in it, each page is a link to that address, for a page served by it; given
 * none, each is a button that announces `ui-page` with the page asked for, and moves to it, for a
 * list a script fills. How the address is written and what the event carries are the API its pull
 * request decides.
 *
 * **Every page is the library's `<ui-button>`**: the current one a primary and every other a
 * secondary, as the previous and the next are, so a page takes the button's look, its effects and
 * every theme's taste. For the links, `<ui-button>` takes an `href`, and for the current page a
 * `current`, which it writes on the link or the button it renders as `aria-current`, as it writes
 * `pressed` as `aria-pressed`: the change step 12 asks of it, which `button.ts` stands in for until
 * the library has it. A page out of reach is a disabled button, since a link has no state for it.
 */
import './frame.js';
import './button.js';

import { LitElement, css, html, nothing, type TemplateResult } from 'lit';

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
            gap: calc(${reference('--ui-space')} / 2);
            margin: 0;
            padding: 0;
            list-style: none;
        }

        /* A page's number keeps its width as it changes. */
        proposed-button {
            font-variant-numeric: tabular-nums;
        }

        .gap {
            padding-inline: calc(${reference('--ui-space')} / 2);
            color: ${reference('--ui-color-text-muted')};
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

    /** The previous page's label. */
    previousLabel = 'Previous';

    /** The next page's label. */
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

    /**
     * One page, a `<ui-button>`: a link to its address where the host gave one, a button that moves
     * to it where the host gave none, and a disabled button where it is out of range; a primary for
     * the current page, marked as the current one.
     */
    #page(page: number, text: string): TemplateResult {
        const reachable = page >= 1 && page <= this.pages;
        const current = text === String(this.current);
        const linked = reachable && this.href !== '';

        return html`<proposed-button
            variant=${current ? 'primary' : 'secondary'}
            href=${linked ? this.href.replace('{page}', String(page)) : nothing}
            current=${current ? 'page' : nothing}
            ?disabled=${!reachable}
            @click=${
                linked
                    ? nothing
                    : () => {
                          this.current = page;
                          this.dispatchEvent(
                              new CustomEvent('ui-page', {
                                  detail: { page },
                                  bubbles: true,
                                  composed: true,
                              }),
                          );
                      }
            }
            >${text}</proposed-button
        >`;
    }
}

customElements.define('ui-pagination', UiPagination);
