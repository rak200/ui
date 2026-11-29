/**
 * What step 12 asks of `<ui-button>`, drawn by a stand-in until the library has it: **an `href`**,
 * for which the button renders a link, an `<a>`, where it renders its `<button>`, and **a
 * `current`**, written on whichever of the two it renders as `aria-current`, as `pressed` is written
 * as `aria-pressed`, so the pagination's current page says it is the current one as a link and as a
 * button. RFC 0010's catalogue priced the `href` and left it out; the pagination's links are what
 * ask for it.
 *
 * **`current` is the element's own, as `pressed` is**: `aria-current` written on the element would
 * stay on it as well, a generic round the link in the tree — Chromium keeps the element there, as
 * it keeps a `<span>`, measured — so a reader could hear twice that the page is the current one.
 *
 * **The stand-in is the library's button, subclassed under a name of its own**, since a tag is
 * defined once a page: it keeps the button's focus, its ring, its pointer engine and its press, and
 * its sheets are the button's, every rule that names the `<button>` naming the link beside it, in
 * an `:is()` that weighs what the type did, so no rule's place in the cascade moves. A link takes
 * three declarations a `<button>` has from the browser, and a current page is drawn in the system's
 * highlight under forced colours, as a pressed toggle is, since the mode draws every button alike.
 *
 * **What it leaves to the step's pull request**: what a link does in a form, and with `disabled`,
 * which an `<a>` has no state for — the pagination's pages are in its root, where no form reaches
 * them, and a page out of reach is a disabled button there; a press by Space, which plays the
 * button's effects on a link that Space does not follow; and the sentence a tooltip hands over,
 * which the library's button keeps private and no page here takes.
 */
import {
    css,
    html,
    nothing,
    unsafeCSS,
    type CSSResult,
    type PropertyValues,
    type TemplateResult,
} from 'lit';

import { UiButton } from '../../../src/button.js';
import { pressed } from '../../../src/effects.js';
import { followed } from '../../../src/pointer.js';
import { arrive } from '../../../src/ring.js';

/**
 * One of the button's sheets, every rule that names the `<button>` naming the link too. The
 * comments go first, so no word of theirs is taken for a name.
 */
function linked(sheet: CSSResult): CSSResult {
    return unsafeCSS(
        sheet.cssText
            .replaceAll(/\/\*[\s\S]*?\*\//g, '')
            .replaceAll(/(?<![\w-])button(?![\w-])/g, ':is(button, a)'),
    );
}

export class ProposedButton extends UiButton {
    static override readonly properties = {
        ...UiButton.properties,
        href: { type: String },
        current: { type: String, reflect: true },
    };

    static override readonly styles = [
        ...UiButton.styles.map(linked),
        css`
            /* What a <button> has from the browser, and a link does not. */
            a {
                display: inline-block;
                text-align: center;
                text-decoration: none;
            }

            /* Forced colours draw every button alike, which would take the current page away with
               its fill, so a current one names the highlight, as a pressed toggle does, and for its
               reason: a fill the effects draw in a moment outweighs this sheet. */
            @media (forced-colors: active) {
                :is(button, a)[aria-current]:not([aria-current='false']) {
                    background: Highlight !important;
                    color: HighlightText !important;
                }
            }
        `,
    ];

    /** The address the button is a link to. None, or an empty one, leaves it a button. */
    href: string | null = null;

    /**
     * What the button is the current one of, in `aria-current`'s words — `page` in a pagination.
     * None, or an empty one, says nothing. Reflected, so CSS can select on it.
     */
    current: string | null = null;

    /** A link where the button has an address, drawn as the button is, and the button where not. */
    override render(): TemplateResult {
        if (this.href === null || this.href === '') {
            return super.render();
        }

        return html`
            <a
                class=${this.variant === 'danger' ? 'primary danger' : this.variant}
                href=${this.href}
                aria-current=${this.#current() ?? nothing}
                part="button"
                @focus=${arrive}
                ${followed()}
                @pointerdown=${pressed}
                @keydown=${pressed}
            >
                <slot></slot>
                <span class="edge" aria-hidden="true"></span>
            </a>
        `;
    }

    /**
     * Writes `current` on the library's button, whose render takes no binding from here; the link
     * above binds it, as the library would bind it on both.
     */
    override updated(changed: PropertyValues): void {
        super.updated(changed);

        const button = this.renderRoot.querySelector('button');
        const current = this.#current();

        if (button === null) {
            return;
        }

        if (current === undefined) {
            button.removeAttribute('aria-current');
        } else {
            button.setAttribute('aria-current', current);
        }
    }

    /** What `aria-current` says, or nothing where `current` is none or empty. */
    #current(): string | undefined {
        return this.current === null || this.current === '' ? undefined : this.current;
    }
}

customElements.define('proposed-button', ProposedButton);
