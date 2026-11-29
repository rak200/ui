/**
 * Step 6's prototype: `<ui-popover>`, the menu's arrangement round any content. It renders its
 * trigger and its panel in one root, so `aria-expanded` and `aria-controls` resolve, and slots the
 * host's content into the panel, which `popover="auto"` lifts, dismisses on a click outside and
 * closes on Escape, hung from its trigger by anchor positioning as the menu's is.
 *
 * **What it is to a reader is the step's own pull request's to decide**, so the prototype draws
 * both: `kind="disclosure"`, the default, leaves the focus on the trigger as it opens; and
 * `kind="dialog"` is a dialog that is not modal, named by its `label`, which takes the focus to its
 * first control as it opens and gives it back to the trigger as it closes — the return trip the
 * platform does not make across a root, which the menu writes too.
 */
import './frame.js';

import { LitElement, css, html, nothing, type TemplateResult } from 'lit';

import { reference } from '../../../src/reference.js';

export class UiPopover extends LitElement {
    static override properties = {
        kind: { type: String, reflect: true },
        label: { type: String },
    };

    static override styles = css`
        :host {
            display: inline-block;
            font-family: ${reference('--ui-font')};
        }

        button {
            anchor-name: --trigger;
            display: inline-flex;
            align-items: center;
            gap: calc(${reference('--ui-space')} / 2);
            padding: calc(${reference('--ui-space')} / 2) ${reference('--ui-space')};
            border: 1px solid ${reference('--ui-color-border-button')};
            border-radius: ${reference('--ui-radius')};
            background: ${reference('--ui-color-surface-control')};
            color: ${reference('--ui-color-text')};
            font: inherit;
            cursor: pointer;
        }

        button:hover {
            background: ${reference('--ui-color-hover')};
        }

        button:focus-visible {
            outline: 2px solid ${reference('--ui-color-focus')};
            outline-offset: 2px;
        }

        [popover] {
            position-anchor: --trigger;
            inset: auto;
            top: anchor(bottom);
            left: anchor(left);
            margin: 0;
            margin-block-start: calc(${reference('--ui-space')} / 2);
            position-try-fallbacks:
                flip-block,
                flip-inline,
                flip-block flip-inline;
            box-sizing: border-box;
            max-inline-size: min(22rem, calc(100vw - 2rem));
            padding: ${reference('--ui-space')};
            border: 1px solid ${reference('--ui-color-border-overlay')};
            border-radius: ${reference('--ui-radius')};
            /* A raised surface, as the menu's panel is: where a theme raises its surfaces as glass,
               the fill lets the page through and the backdrop blurs it, so what the panel holds
               is not read over the page's own text. */
            background: ${reference('--ui-color-surface-raised')};
            backdrop-filter: ${reference('--ui-backdrop-raised')};
            box-shadow: ${reference('--ui-elevation-raised')};
            color: ${reference('--ui-color-text')};
        }

        :host(:dir(rtl)) [popover] {
            left: auto;
            right: anchor(right);
        }
    `;

    /** `disclosure`, the default, or `dialog`, a dialog that is not modal. Reflected. */
    kind: 'disclosure' | 'dialog' = 'disclosure';

    /** What a dialog is, which names it. */
    label = '';

    override render(): TemplateResult {
        return html`
            <button
                type="button"
                part="trigger"
                popovertarget="panel"
                aria-controls="panel"
                aria-expanded="false"
            >
                <slot name="trigger"></slot>
            </button>
            <div
                id="panel"
                part="panel"
                popover="auto"
                role=${this.kind === 'dialog' ? 'dialog' : nothing}
                aria-label=${this.kind === 'dialog' ? this.label : nothing}
                @toggle=${this.#onToggle}
            >
                <slot></slot>
            </div>
        `;
    }

    readonly #onToggle = (event: ToggleEvent): void => {
        const open = event.newState === 'open';
        const trigger = this.renderRoot.querySelector('button');

        trigger?.setAttribute('aria-expanded', String(open));

        if (this.kind !== 'dialog') {
            return;
        }

        if (open) {
            this.querySelector<HTMLElement>(
                'button, a[href], input, select, textarea, [tabindex], ui-button, ui-input',
            )?.focus();
        } else if (this.contains(document.activeElement) || document.activeElement === this) {
            trigger?.focus();
        }
    };
}

customElements.define('ui-popover', UiPopover);
