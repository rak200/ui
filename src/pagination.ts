import { LitElement, css, html, nothing, type TemplateResult } from 'lit';
import './button.js';
import type { UiButton } from './button.js';
import { reference } from './reference.js';

/** A page a pagination shows, or the gap where it leaves pages out. */
type Shown = number | 'gap';

/**
 * The pages shown out of `pages` round `current`: every page, up to six; and from seven, the first
 * and the last, the current one and its two neighbours, and a gap where pages are left out, seven
 * in all. Near either end the neighbours stop three from it, so the list keeps its length as the
 * current page moves, and a gap always leaves out two pages or more, since one left out would take
 * as much room as the page itself.
 */
function shown(pages: number, current: number): Shown[] {
    if (pages <= 6) {
        return Array.from({ length: pages }, (_, at) => at + 1);
    }

    const start = Math.min(Math.max(current - 1, 3), pages - 4);
    const end = start + 2;

    return [
        1,
        start > 3 ? 'gap' : 2,
        start,
        start + 1,
        end,
        end < pages - 2 ? 'gap' : pages - 1,
        pages,
    ];
}

/** A count of pages read whole and at least one: what is no number, an attribute taken away, is one. */
function whole(count: number): number {
    return Number.isFinite(count) ? Math.max(1, Math.floor(count)) : 1;
}

/**
 * A pagination: a `<nav>` named by `label`, as the breadcrumb's is, round a list of the pages with
 * their gaps between a page back and a page on, the current page marked `aria-current="page"`.
 *
 * **Every page is the library's `<ui-button>`**, rendered with the list into this element's shadow
 * root, which holds the whole of it: the name, the list and the current page share one tree scope,
 * and nothing is slotted. The current page is a primary and every other a secondary, the page back
 * and the page on among them, so a page takes the button's look, its effects and every theme's
 * taste. **A page is a link where the host gives an address**, `href` with `{page}` where the
 * number goes, for a page served by it, and a button where it gives none, for a list a script
 * fills. A page out of reach is a disabled button, since a link has no state for it.
 *
 * **Asking for a page announces `ui-page`**, with the page in its `detail`, the current one too:
 * unless a listener cancels it, a link is followed and the pagination moves there; cancelled, it
 * stays, and a link is not followed, for a page that moves by script. A click that opens a link in
 * a new tab or a window asks this page for nothing. **It moves a task after the click**, as the
 * button acts on its form: by then the platform has followed the link the page was drawn on, where
 * a move made in the click drew the next page's address on that link before the platform read it,
 * measured, and a listener that cancelled the click, wherever it sits, has cancelled the move.
 *
 * **The list keeps its length and its width**: seven pages once there are more than six, and every
 * number and every gap as wide as the widest, laid unseen in each, a gap with the button's room round
 * it, so the page back and the page on stay under the pointer as the current page moves, where a gap
 * narrower than a page moved them as a second gap came, measured. The figures are of one width too,
 * where a font has them; `ch` measured a figure as no such font draws it, and left two widths. **The
 * focus stays where the reader is**: on the page back or on, which a move leaves in place, and on the
 * current page where the number pressed shows another once the list has moved, or the page back or on
 * was the last.
 *
 * **A reader hears each page by `page-label`**, `Page {page}` unless the host writes its own, and
 * its number is drawn and hidden from the tree, so the word stands where the page's language puts
 * it and the number drawn is in the name.
 *
 * @example
 * ```html
 * <ui-pagination pages="20" current="7" href="/invoices?page={page}"></ui-pagination>
 * ```
 */
export class UiPagination extends LitElement {
    /** The styles its shadow root adopts. */
    static override readonly styles = css`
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

        ul {
            /* Figures of one width, which each button's own font takes from its host. */
            font-variant-numeric: tabular-nums;
        }

        /* Every number and every gap's mark as wide as the widest, laid in the same cell, unseen. */
        .digits {
            display: inline-grid;
            justify-items: center;
        }

        .digits > span {
            grid-area: 1 / 1;
        }

        .widest {
            visibility: hidden;
        }

        /* Said and not seen: the name a reader hears for the number drawn. */
        .said {
            position: absolute;
            inline-size: 1px;
            block-size: 1px;
            overflow: hidden;
            clip-path: inset(50%);
            white-space: nowrap;
        }

        /* A gap as wide as a page: its cell, and the button's room and border either side of it. */
        .gap {
            padding-inline: calc(${reference('--ui-space')} * 2);
            border-inline: 1px solid transparent;
            color: ${reference('--ui-color-text-muted')};
        }
    `;

    /** The properties Lit observes on this element. */
    static override readonly properties = {
        pages: { type: Number, reflect: true },
        current: { type: Number, reflect: true },
        href: { type: String, reflect: true },
        label: { type: String, reflect: true },
        pageLabel: { type: String, attribute: 'page-label', reflect: true },
        previousLabel: { type: String, attribute: 'previous-label', reflect: true },
        nextLabel: { type: String, attribute: 'next-label', reflect: true },
    };

    /** How many pages there are, whole and at least one. Reflected. */
    pages = 1;

    /**
     * The page the reader is on, counted from one, and drawn within the pages there are. A move the
     * reader asks for writes it. Reflected.
     */
    current = 1;

    /**
     * The address of a page, with `{page}` where its number goes, which makes every page within
     * reach a link to it. None, or an empty one, makes each a button. Reflected.
     */
    href: string | null = null;

    /** What the pages are of, which names the navigation. Reflected. */
    label = 'Pagination';

    /** What a reader hears for a page, with `{page}` where its number goes. Reflected. */
    pageLabel = 'Page {page}';

    /** The page back's label. Reflected. */
    previousLabel = 'Previous';

    /** The page on's label. Reflected. */
    nextLabel = 'Next';

    /**
     * The navigation, and in it the list: the page back, the pages shown with their gaps, and the
     * page on.
     */
    override render(): TemplateResult {
        const pages = whole(this.pages);
        const current = Math.min(whole(this.current), pages);

        return html`
            <nav aria-label=${this.label}>
                <ul>
                    <li>${this.#page(current - 1, pages, false, true, this.previousLabel)}</li>
                    ${shown(pages, current).map((page) =>
                        page === 'gap'
                            ? html`<li class="gap" aria-hidden="true">
                                  ${this.#cell('…', pages)}
                              </li>`
                            : html`<li>
                                  ${this.#page(
                                      page,
                                      pages,
                                      page === current,
                                      false,
                                      html`${this.#cell(page, pages)}<span class="said"
                                              >${this.pageLabel.replaceAll('{page}', String(page))}</span
                                          >`,
                                  )}
                              </li>`,
                    )}
                    <li>${this.#page(current + 1, pages, false, true, this.nextLabel)}</li>
                </ul>
            </nav>
        `;
    }

    /**
     * What a number or a gap draws, `drawn`, in a cell as wide as the widest of the list's: the last
     * page's number and a gap's mark are laid unseen in it, so every number and every gap take one
     * room. Hidden from the tree, where a page is heard by its word.
     */
    #cell(drawn: number | string, pages: number): TemplateResult {
        return html`<span class="digits" aria-hidden="true"
            ><span class="number">${drawn}</span><span class="widest">${pages}</span
            ><span class="widest">…</span></span
        >`;
    }

    /**
     * One page, a `<ui-button>` showing `content`: a link to its address where the host gave one,
     * a button where not, and a disabled button out of reach; a primary marked as the current page
     * where it is `here`. `kept` says whether it keeps its place as the pages move, as the page back
     * and the page on do.
     */
    #page(
        page: number,
        pages: number,
        here: boolean,
        kept: boolean,
        content: string | TemplateResult,
    ): TemplateResult {
        const reachable = page >= 1 && page <= pages;
        const address = this.href ?? '';

        return html`<ui-button
            type="button"
            variant=${here ? 'primary' : 'secondary'}
            href=${reachable && address !== '' ? address.replaceAll('{page}', String(page)) : nothing}
            current=${here ? 'page' : nothing}
            ?disabled=${!reachable}
            @click=${(event: MouseEvent) => {
                this.#ask(event, page, kept);
            }}
            >${content}</ui-button
        >`;
    }

    /**
     * The reader asking for `page`, by a click on the page or <kbd>Enter</kbd> on it: announced, and
     * moved to a task later unless a listener cancels it, the focus kept where the reader is.
     */
    #ask(event: MouseEvent, page: number, kept: boolean): void {
        const pressed = event.currentTarget as UiButton;

        // A link opened in a new tab or a window leaves this page where it is.
        if (
            pressed.href !== null &&
            (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
        ) {
            return;
        }

        const asked = new CustomEvent('ui-page', {
            detail: { page },
            bubbles: true,
            composed: true,
            cancelable: true,
        });

        if (!this.dispatchEvent(asked)) {
            // A link the page moves by script itself is not followed.
            event.preventDefault();

            return;
        }

        // A shadow host matches :focus while the focus is in its root, so this is the page's own.
        const focused = pressed.matches(':focus');

        // A task later, once the click has reached every listener and a link has been followed.
        setTimeout(() => {
            if (event.defaultPrevented) {
                return;
            }

            this.current = page;
            void this.updateComplete.then(() => {
                // A number shows another once the list moves, and a page back or on that was the
                // last is disabled; the page back or on that is still there keeps the focus it has.
                if (focused && (!kept || pressed.matches(':disabled'))) {
                    for (const here of this.renderRoot.querySelectorAll<UiButton>(
                        'ui-button[current]',
                    )) {
                        here.focus();
                    }
                }
            });
        });
    }
}

// Stryker disable next-line StringLiteral: the registration runs once, at import, inside the warm
// process Stryker switches mutants in — so by the time a mutant on this line is active the element
// is already defined under the original name, and no test can observe the change. Outside the
// runner's reach, not an equivalent mutant.
customElements.define('ui-pagination', UiPagination);

declare global {
    interface HTMLElementTagNameMap {
        'ui-pagination': UiPagination;
    }
}
