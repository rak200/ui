import { LitElement, css, html, nothing, type TemplateResult } from 'lit';
import { reference } from './reference.js';

/** Keeps every id the tabs write apart from another set's on the page. */
let sequence = 0;

/**
 * Tabs over panels, in the APG's shape, over the tabs and panels the host writes.
 *
 * **The tabs and the panels are the host's**: buttons written `slot="tab"` and elements written
 * `slot="panel"`, matched in order. The tab list is the component's, a role drawn round the tabs and
 * named by `label`, a copied string, since containment crosses a root where a reference does not.
 * **The roles, the ids and the one tab stop are written onto the host's elements**, as the menu
 * writes onto its items: each tab is a `tab`, selected or not, pointing at its panel by
 * `aria-controls`, and each panel a `tabpanel` named back by its tab, so both ends of every reference
 * are in the host's tree. An id the host gave is kept.
 *
 * **Each tab has a room in the frame, and its panel is slotted into it by hand.** Every room but the
 * selected tab's is hidden `until-found`, so the page's find selects the tab whose panel holds what
 * it found, from `beforematch`. The room is hidden rather than the panel because `until-found` hides
 * only what an element holds: a panel hidden itself kept its padding, its border and its place in the
 * tab order, and a host's `[hidden]` reset would reach it and take it from the find. A panel with no
 * tab has no room, and is not drawn. Slotting by hand means watching the host's children: the tabs
 * draw again as one is added, removed or moved to another slot.
 *
 * **The keys are the APG's, with automatic activation**: Tab reaches the selected tab and then its
 * panel; the arrows move along the tabs and select as they go, round at either end and turned where
 * the text runs right to left; Home and End go to the first and the last. A selection the reader
 * makes announces `change`; one the page writes says nothing, as a toggle button's does.
 *
 * **The selected tab takes the accent, and runs into the panel's edge**, RFC 0009's: a mark of the
 * component's own lies under it in the accent, anchored to it by a `::slotted()` rule, which reaches
 * the host's tab in the three engines, and its foot flares into a frame round the panels whose edge
 * is the accent too. The foot is an element of its own, over the tabs where the mark is under them,
 * so the fill of the tab beside it under the pointer leaves it whole. The tab's label is the
 * accent's, a pair every palette holds at 4.5:1, and its focus ring is drawn inside it in that
 * label, where the focus's own colour would vanish into the mark and a ring outside would cross the
 * frame's edge.
 *
 * @example
 * ```html
 * <ui-tabs label="Account">
 *   <button type="button" slot="tab">Profile</button>
 *   <button type="button" slot="tab">Billing</button>
 *   <div slot="panel"><p>Your name and your photo.</p></div>
 *   <div slot="panel"><p>The card you pay with.</p></div>
 * </ui-tabs>
 * ```
 */
export class UiTabs extends LitElement {
    /** A root whose slots are assigned by hand, so each panel can be given a room of its own. */
    static override readonly shadowRootOptions: ShadowRootInit = {
        ...LitElement.shadowRootOptions,
        slotAssignment: 'manual',
    };

    /** The styles its shadow root adopts. */
    static override readonly styles = css`
        :host {
            display: grid;
            color: ${reference('--ui-color-text')};
            font-family: ${reference('--ui-font')};
        }

        /* The strip the tabs stand on: a stacking context, so the mark lies under their text and
           its foot over them. */
        .strip {
            position: relative;
            isolation: isolate;
        }

        /* Room at each end for the foot's flare, clear of the frame's round corners. */
        [role='tablist'] {
            display: flex;
            flex-wrap: wrap;
            padding-inline: calc(${reference('--ui-radius')} * 2);
        }

        ::slotted([slot='tab']) {
            margin: 0;
            padding: calc(${reference('--ui-space')} * 0.75) ${reference('--ui-space')};
            border: 0;
            border-radius: ${reference('--ui-radius')} ${reference('--ui-radius')} 0 0;
            background: none;
            color: ${reference('--ui-color-text-muted')};
            font: inherit;
            cursor: pointer;
            transition: background-color ${reference('--ui-duration-state')}
                ${reference('--ui-easing-state')};
        }

        ::slotted([slot='tab']:hover) {
            background: ${reference('--ui-color-hover')};
            color: ${reference('--ui-color-text')};
        }

        /* The selected tab stands on the mark, in the accent's label, and takes no fill of its own
           under the pointer, which would cover the mark. */
        ::slotted([slot='tab'][aria-selected='true']),
        ::slotted([slot='tab'][aria-selected='true']:hover) {
            anchor-name: --tabs-selected;
            background: none;
            color: ${reference('--ui-color-accent-contrast')};
        }

        /* The mark: the accent under the selected tab, its top corners round. */
        .mark {
            position: absolute;
            z-index: -1;
            position-anchor: --tabs-selected;
            inset-block: anchor(top) anchor(bottom);
            left: anchor(left);
            right: anchor(right);
            border-radius: ${reference('--ui-radius')} ${reference('--ui-radius')} 0 0;
            background: ${reference('--ui-color-accent')};
        }

        /* The mark's foot, flaring into the frame's edge at each side: a quarter circle cut from a
           square of the accent, in the corner of the tab beside the selected one. It hangs from a
           box of its own laid where the mark is, over the tabs where the mark is under them, since
           the fill of the tab beside it under the pointer covered it there; the corner is in that
           tab's padding, clear of its label, and the pointer passes through it to the tab. */
        .foot {
            position: absolute;
            z-index: 1;
            position-anchor: --tabs-selected;
            inset-block: anchor(top) anchor(bottom);
            left: anchor(left);
            right: anchor(right);
            pointer-events: none;
        }

        .foot::before,
        .foot::after {
            content: '';
            position: absolute;
            bottom: 0;
            inline-size: ${reference('--ui-radius')};
            block-size: ${reference('--ui-radius')};
        }

        .foot::before {
            right: 100%;
            background: radial-gradient(
                circle at 0 0,
                transparent calc(${reference('--ui-radius')} - 0.5px),
                ${reference('--ui-color-accent')} ${reference('--ui-radius')}
            );
        }

        .foot::after {
            left: 100%;
            background: radial-gradient(
                circle at 100% 0,
                transparent calc(${reference('--ui-radius')} - 0.5px),
                ${reference('--ui-color-accent')} ${reference('--ui-radius')}
            );
        }

        /* The frame the panels are drawn in, its edge the accent the selected tab runs into. */
        .frame {
            padding: ${reference('--ui-space')};
            border: 1px solid ${reference('--ui-color-accent')};
            border-radius: ${reference('--ui-radius')};
        }

        ::slotted([slot='tab']:focus-visible),
        ::slotted([slot='panel']:focus-visible) {
            outline: 2px solid ${reference('--ui-color-focus')};
            outline-offset: -2px;
        }

        /* On the mark the ring is drawn in the accent's label, inside the tab: the focus colour is
           the accent's, which the mark would swallow, and a ring outside would cross the frame's
           edge the tab runs into. */
        ::slotted([slot='tab'][aria-selected='true']:focus-visible) {
            outline-color: ${reference('--ui-color-accent-contrast')};
            outline-offset: -4px;
        }

        /* Forced colours draw the mark, its foot and the frame in the highlight, and the selected
           tab's label and ring in the highlight's own text: the tab keeps the colours it is given
           so that its label stays on the mark, and the accent's label would be no pair for it. */
        @media (forced-colors: active) {
            ::slotted([slot='tab'][aria-selected='true']) {
                forced-color-adjust: none;
                color: HighlightText;
            }

            ::slotted([slot='tab'][aria-selected='true']:focus-visible) {
                outline-color: HighlightText;
            }

            .mark,
            .foot::before,
            .foot::after {
                forced-color-adjust: none;
            }

            .mark {
                background: Highlight;
            }

            .foot::before {
                background: radial-gradient(
                    circle at 0 0,
                    transparent calc(${reference('--ui-radius')} - 0.5px),
                    Highlight ${reference('--ui-radius')}
                );
            }

            .foot::after {
                background: radial-gradient(
                    circle at 100% 0,
                    transparent calc(${reference('--ui-radius')} - 0.5px),
                    Highlight ${reference('--ui-radius')}
                );
            }

            .frame {
                border-color: Highlight;
            }
        }
    `;

    /** The properties Lit observes on this element. */
    static override readonly properties = {
        label: { type: String, reflect: true },
        selected: { type: Number, reflect: true },
    };

    /** What the set of tabs is, which names the tab list. Reflected. */
    label = '';

    /**
     * The place of the selected tab, counted from nothing. One out of range selects the nearest
     * tab, so the tab list always keeps a stop. Reflected.
     */
    selected = 0;

    // Stryker disable next-line UpdateOperator: two sets of tabs on one page must get different
    // ids, and a decrementing counter delivers that as well as an incrementing one. No input
    // distinguishes them — an equivalent mutant.
    readonly #id = `ui-tabs-${String(++sequence)}`;

    /** Draws the tabs again, for the children the host has now. */
    readonly #redraw = (): void => {
        this.requestUpdate();
    };

    /** Watches the host's children from the start, connected or not, so the slots keep up with them. */
    constructor() {
        super();
        // Two observers, since one takes one set of options a node: the children added or removed,
        // and a slot written on one of them, which only a subtree reaches.
        new MutationObserver(this.#redraw).observe(this, { childList: true });
        new MutationObserver(this.#redraw).observe(this, {
            subtree: true,
            attributeFilter: ['slot'],
        });
    }

    /** The tab list round the tabs, the mark under the selected one, and a room for each panel. */
    override render(): TemplateResult {
        const tabs = this.#tabs();
        const current = this.#current(tabs.length);

        return html`
            <div class="strip">
                <div
                    role="tablist"
                    aria-label=${this.label === '' ? nothing : this.label}
                    @click=${this.#onClick}
                    @keydown=${this.#onKey}
                >
                    <slot></slot>
                </div>
                <span class="mark" aria-hidden="true"></span>
                <span class="foot" aria-hidden="true"></span>
            </div>
            <div class="frame" @beforematch=${this.#onFind}>
                ${tabs.map(
                    (_, at) =>
                        html`<div class="room" hidden=${at === current ? nothing : 'until-found'}>
                            <slot></slot>
                        </div>`,
                )}
            </div>
        `;
    }

    /**
     * Hands each slot what it holds, the tabs to the list and each panel to its room, and writes the
     * roles, the references and the stop again for the selection it was drawn with.
     */
    override updated(): void {
        const tabs = this.#tabs();
        const panels = this.#panels();

        // Iterated rather than asserted: there is exactly one list, and a guard for none would be a
        // coverage hole and an immortal mutant at once, as `src/input.ts` says of its control.
        for (const list of this.renderRoot.querySelectorAll<HTMLSlotElement>(
            '[role="tablist"] > slot',
        )) {
            list.assign(...tabs);
        }

        for (const [at, room] of [
            ...this.renderRoot.querySelectorAll<HTMLSlotElement>('.room > slot'),
        ].entries()) {
            room.assign(...panels.slice(at, at + 1));
        }

        this.#wire(tabs, panels);
    }

    /** The host's tabs, its own children, in order. */
    #tabs(): HTMLElement[] {
        return [...this.querySelectorAll<HTMLElement>(':scope > [slot="tab"]')];
    }

    /** The host's panels, its own children, in order. */
    #panels(): HTMLElement[] {
        return [...this.querySelectorAll<HTMLElement>(':scope > [slot="panel"]')];
    }

    /** The selected tab's place, held within the `count` tabs there are, a whole number. */
    #current(count: number): number {
        return Math.min(Math.max(Math.trunc(this.selected) || 0, 0), count - 1);
    }

    /** Writes the roles, the ids, the references and the one tab stop onto the host's elements. */
    #wire(tabs: readonly HTMLElement[], panels: readonly HTMLElement[]): void {
        const current = this.#current(tabs.length);

        for (const [at, tab] of tabs.entries()) {
            const panel = panels[at];
            const chosen = at === current;

            tab.id ||= `${this.#id}-tab-${String(at)}`;
            tab.setAttribute('role', 'tab');
            tab.setAttribute('aria-selected', String(chosen));
            tab.tabIndex = chosen ? 0 : -1;

            // A tab with no panel of its own points at none.
            if (panel === undefined) {
                tab.removeAttribute('aria-controls');
                continue;
            }

            panel.id ||= `${this.#id}-panel-${String(at)}`;
            panel.setAttribute('role', 'tabpanel');
            panel.setAttribute('aria-labelledby', tab.id);
            panel.tabIndex = 0;
            tab.setAttribute('aria-controls', panel.id);
        }
    }

    /** Selects the tab at `at` for the reader, and says so where it changed. */
    #choose(at: number): void {
        if (at === this.#current(this.#tabs().length)) {
            return;
        }

        this.selected = at;
        this.dispatchEvent(new Event('change', { bubbles: true }));
    }

    /** A press on a tab selects it; a press on the list between them selects nothing. */
    readonly #onClick = (event: MouseEvent): void => {
        const at = this.#tabs().findIndex((tab) => event.composedPath().includes(tab));

        if (at !== -1) {
            this.#choose(at);
        }
    };

    /** The APG's keys, from a tab: the arrows, turned right to left and round, Home and End. */
    readonly #onKey = (event: KeyboardEvent): void => {
        const tabs = this.#tabs();
        const at = tabs.findIndex((tab) => tab === event.target);
        const turned = this.matches(':dir(rtl)');
        const offsets: Readonly<Record<string, number>> = {
            ArrowRight: turned ? -1 : 1,
            ArrowLeft: turned ? 1 : -1,
        };
        const offset = offsets[event.key];
        let next: HTMLElement | undefined;

        if (offset !== undefined) {
            // A key from no tab finds no place, and a list with no tab no modulo either.
            next = tabs[(at + offset + tabs.length) % tabs.length];
        } else if (event.key === 'Home') {
            next = tabs[0];
        } else if (event.key === 'End') {
            next = tabs[tabs.length - 1];
        }

        if (next === undefined || at === -1) {
            return;
        }

        event.preventDefault();
        this.#choose(tabs.indexOf(next));
        next.focus();
    };

    /** The page's find, landing in a room hidden until found, selects that room's tab. */
    readonly #onFind = (event: Event): void => {
        const at = [...this.renderRoot.querySelectorAll('.room')].findIndex(
            (room) => room === event.target,
        );

        if (at !== -1) {
            this.#choose(at);
        }
    };
}

// Stryker disable next-line StringLiteral: the registration runs once, at import, inside the warm
// process Stryker switches mutants in — so by the time a mutant on this line is active the element
// is already defined under the original name, and no test can observe the change. Outside the
// runner's reach, not an equivalent mutant.
customElements.define('ui-tabs', UiTabs);

declare global {
    interface HTMLElementTagNameMap {
        'ui-tabs': UiTabs;
    }
}
