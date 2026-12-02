import { LitElement, css, html, type TemplateResult } from 'lit';
import { reference } from './reference.js';

/** The shapes a skeleton can stand for. */
export type SkeletonShape = 'text' | 'block' | 'circle';

/**
 * The shapes, on the muted surface, each standing where what is loading will stand.
 *
 * **A line of text is a line of the text it stands for**: the bar is three quarters of the line's
 * height, in the middle of it, so a skeleton of three lines takes what three lines of the text will
 * take, and the content does not move as it arrives. `lh` is the element's own line, so a compact
 * region, whose text is smaller, draws smaller lines. The host is a grid, where the bars' margins do
 * not collapse into one another as they would in a block's flow.
 *
 * **A block and a circle are as big as the host makes the element**, as any box is, so a page sizes
 * one with its own `block-size` or `inline-size` on the tag; each has a size of its own from the
 * space until it does. No custom property carries the size, since a name of this package's is a token
 * or one of RFC 0004's three kinds, and a size a page gives one element is neither.
 */
const sheet = css`
    :host {
        display: grid;
    }

    .shape {
        block-size: 0.75lh;
        margin-block: 0.125lh;
        border-radius: ${reference('--ui-radius')};
        background: ${reference('--ui-color-surface-muted')};
    }

    /* The last line of a paragraph is the short one. */
    .shape:last-child:not(:only-child) {
        inline-size: 60%;
    }

    :host([shape='block']) {
        block-size: calc(${reference('--ui-space')} * 12);
    }

    /* A circle keeps its width in a row, where a flex item would shrink and stop being round. */
    :host([shape='circle']) {
        flex: none;
        inline-size: calc(${reference('--ui-space')} * 5);
        aspect-ratio: 1;
    }

    /* Each fills the host, which a grid stretches its one item to. */
    :host([shape='block']) .shape,
    :host([shape='circle']) .shape {
        block-size: auto;
        margin-block: 0;
    }

    :host([shape='circle']) .shape {
        border-radius: 50%;
    }

    /* Forced colours take the muted surface to the canvas, where a shape would vanish, so each is
       edged in the text, inside its box, so it holds the same place in either mode. */
    @media (forced-colors: active) {
        .shape {
            outline: 1px solid CanvasText;
            outline-offset: -1px;
        }
    }
`;

/**
 * A skeleton: the shape of what is loading — lines of text, a block, a circle — on the muted
 * surface, where the content will stand once it has loaded.
 *
 * **It is hidden from the tree, and announces nothing.** The shapes are no content, so the element
 * is hidden by its own `ElementInternals`, which leaves every attribute of the host the page's, and
 * Chromium's accessibility tree takes it out, measured. Saying that something is loading is the
 * region's the skeleton stands in: `aria-busy="true"` on it while the content loads, taken away once
 * the content has arrived, which is the host's to write, since only the host knows when that is.
 *
 * It takes no effect of RFC 0004's catalogue: a shimmer is an effect, RFC 0013's, in a pull request
 * of its own.
 *
 * @example
 * ```html
 * <section aria-busy="true" aria-label="Client">
 *   <ui-skeleton shape="circle"></ui-skeleton>
 *   <ui-skeleton lines="3"></ui-skeleton>
 * </section>
 * ```
 */
export class UiSkeleton extends LitElement {
    /** The styles its shadow root adopts. */
    static override readonly styles = sheet;

    /** The properties Lit observes on this element. */
    static override readonly properties = {
        shape: { type: String, reflect: true },
        lines: { type: Number },
    };

    /**
     * What it stands for: `text`, the default, lines of it; a `block`; or a `circle`. Reflected, which
     * the sheet draws each by. Any other value stands for text.
     */
    shape: SkeletonShape = 'text';

    /** How many lines of text it stands for, a whole number; one where it is less or no number. */
    lines = 1;

    /** Hides the element from the tree, by its internals, as it is made. */
    constructor() {
        super();
        this.attachInternals().ariaHidden = 'true';
    }

    /** How many shapes it draws: a line for each line of text it stands for, or the one shape. */
    #count(): number {
        if (this.shape === 'block' || this.shape === 'circle' || !Number.isFinite(this.lines)) {
            return 1;
        }

        return Math.max(1, Math.floor(this.lines));
    }

    /** The shapes, which the sheet draws. */
    override render(): TemplateResult {
        return html`${Array.from({ length: this.#count() }, () => html`<span class="shape" part="shape"></span>`)}`;
    }
}

// Stryker disable next-line StringLiteral: the registration runs once, at import, inside the warm
// process Stryker switches mutants in — so by the time a mutant on this line is active the element
// is already defined under the original name, and no test can observe the change. Outside the
// runner's reach, not an equivalent mutant.
customElements.define('ui-skeleton', UiSkeleton);

declare global {
    interface HTMLElementTagNameMap {
        'ui-skeleton': UiSkeleton;
    }
}
