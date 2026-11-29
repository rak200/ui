/**
 * Step 4's prototype: `<ui-tabs>`, over the tabs and panels the host gives it. The roles, the ids
 * and the roving tabindex are written onto them, as the menu writes onto its items, so both ends of
 * every reference are in the host's tree; the arrows and their mirror right to left, Home and End
 * move along the tabs and select as they go; every panel but the selected one is hidden
 * `until-found`, so the page's find selects the tab whose panel holds what it found.
 *
 * **The selected tab takes the accent, and runs into the panel's edge**, as a browser's selected tab
 * runs into its page. The accent is a mark of the component's own, under the selected tab and
 * anchored to it by a `::slotted()` rule, so the host's tab is left as the host wrote it but for its
 * colour; its foot flares into the frame round the panels, whose edge is the accent too. So the mark
 * is the one RFC 0013's `select` moment moves.
 */
import './frame.js';

import { LitElement, css, html, type TemplateResult } from 'lit';

import { reference } from '../../../src/reference.js';

/** Keeps every id the tabs write apart from another set's on the page. */
let sequence = 0;

export class UiTabs extends LitElement {
    static override properties = {
        label: { type: String },
        selected: { type: Number, reflect: true },
    };

    static override styles = css`
        :host {
            display: grid;
            color: ${reference('--ui-color-text')};
            font-family: ${reference('--ui-font')};
        }

        /* The strip the tabs stand on: a stacking context, so the mark lies under their text. */
        .strip {
            position: relative;
            isolation: isolate;
        }

        /* Room at each end for the mark's flare, clear of the frame's round corners. */
        [role='tablist'] {
            display: flex;
            flex-wrap: wrap;
            padding-inline: calc(${reference('--ui-radius')} * 2);
        }

        ::slotted([slot='tab']) {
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

        /* The selected tab stands on the mark, in the accent's label, a pair every palette holds at
           4.5:1, and takes no fill of its own under the pointer, which would cover the mark. */
        ::slotted([slot='tab'][aria-selected='true']),
        ::slotted([slot='tab'][aria-selected='true']:hover) {
            anchor-name: --ui-tabs-selected;
            background: none;
            color: ${reference('--ui-color-accent-contrast')};
        }

        /* The mark: the accent under the selected tab, its top corners round, and its foot flaring
           into the frame's edge at each side, a quarter circle cut from a square of the accent. */
        .mark {
            position: absolute;
            z-index: -1;
            position-anchor: --ui-tabs-selected;
            inset-block: anchor(top) anchor(bottom);
            left: anchor(left);
            right: anchor(right);
            border-radius: ${reference('--ui-radius')} ${reference('--ui-radius')} 0 0;
            background: ${reference('--ui-color-accent')};
        }

        .mark::before,
        .mark::after {
            content: '';
            position: absolute;
            bottom: 0;
            inline-size: ${reference('--ui-radius')};
            block-size: ${reference('--ui-radius')};
        }

        .mark::before {
            right: 100%;
            background: radial-gradient(
                circle at 0 0,
                transparent calc(${reference('--ui-radius')} - 0.5px),
                ${reference('--ui-color-accent')} ${reference('--ui-radius')}
            );
        }

        .mark::after {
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
           edge the tab runs into. The label holds 4.5:1 against the accent in every palette. */
        ::slotted([slot='tab'][aria-selected='true']:focus-visible) {
            outline-color: ${reference('--ui-color-accent-contrast')};
            outline-offset: -4px;
        }

        @media (forced-colors: active) {
            ::slotted([slot='tab'][aria-selected='true']) {
                forced-color-adjust: none;
                color: HighlightText;
            }

            .mark,
            .mark::before,
            .mark::after {
                forced-color-adjust: none;
            }

            .mark {
                background: Highlight;
            }

            .mark::before {
                background: radial-gradient(
                    circle at 0 0,
                    transparent calc(${reference('--ui-radius')} - 0.5px),
                    Highlight ${reference('--ui-radius')}
                );
            }

            .mark::after {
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

    /** What the set of tabs is, which names the tab list. */
    label = '';

    /** The index of the selected tab. Reflected. */
    selected = 0;

    readonly #id = `ui-tabs-${String((sequence += 1))}`;

    override render(): TemplateResult {
        return html`
            <div class="strip">
                <div
                    role="tablist"
                    aria-label=${this.label}
                    @click=${this.#onClick}
                    @keydown=${this.#onKey}
                >
                    <slot name="tab" @slotchange=${this.#wire}></slot>
                </div>
                <span class="mark" aria-hidden="true"></span>
            </div>
            <div class="frame">
                <slot name="panel" @slotchange=${this.#wire}></slot>
            </div>
        `;
    }

    override updated(): void {
        this.#wire();
    }

    #tabs(): HTMLElement[] {
        return [...this.querySelectorAll<HTMLElement>(':scope > [slot="tab"]')];
    }

    #panels(): HTMLElement[] {
        return [...this.querySelectorAll<HTMLElement>(':scope > [slot="panel"]')];
    }

    /** Writes the roles, the ids, the references and the one tab stop onto the host's elements. */
    readonly #wire = (): void => {
        const panels = this.#panels();

        for (const [at, tab] of this.#tabs().entries()) {
            const panel = panels[at];
            const chosen = at === this.selected;

            tab.id ||= `${this.#id}-tab-${String(at)}`;
            tab.setAttribute('role', 'tab');
            tab.setAttribute('aria-selected', String(chosen));
            tab.tabIndex = chosen ? 0 : -1;

            if (panel === undefined) {
                continue;
            }

            panel.id ||= `${this.#id}-panel-${String(at)}`;
            panel.setAttribute('role', 'tabpanel');
            panel.setAttribute('aria-labelledby', tab.id);
            panel.tabIndex = 0;
            tab.setAttribute('aria-controls', panel.id);

            if (chosen) {
                panel.removeAttribute('hidden');
            } else {
                panel.setAttribute('hidden', 'until-found');
                panel.onbeforematch = () => {
                    this.selected = at;
                };
            }
        }
    };

    readonly #onClick = (event: MouseEvent): void => {
        const at = this.#tabs().findIndex((tab) => event.composedPath().includes(tab));

        if (at !== -1) {
            this.selected = at;
        }
    };

    readonly #onKey = (event: KeyboardEvent): void => {
        const tabs = this.#tabs();
        const rtl = this.matches(':dir(rtl)');
        const to = {
            ArrowRight: this.selected + (rtl ? -1 : 1),
            ArrowLeft: this.selected + (rtl ? 1 : -1),
            Home: 0,
            End: tabs.length - 1,
        }[event.key];

        if (to === undefined) {
            return;
        }

        event.preventDefault();
        this.selected = (to + tabs.length) % tabs.length;
        tabs[this.selected]?.focus();
    };
}

customElements.define('ui-tabs', UiTabs);
