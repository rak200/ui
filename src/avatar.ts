import { LitElement, css, html, type PropertyValues, type TemplateResult } from 'lit';
import { reference } from './reference.js';

/** The sizes an avatar is drawn at. */
export type AvatarSize = 'small' | 'medium' | 'large';

/**
 * A circle, as wide as its size is and as high, which a picture fills or the initials stand in.
 *
 * **Each size is a number of spaces**, so an avatar follows the density a region chooses, as the
 * skeleton's circle does, whose five spaces are the medium one; and a page that wants another size
 * writes `inline-size` on the tag, as it sizes any box. **The initials are two fifths of the circle**
 * whatever it is, read off the circle itself as a container, so no custom property carries the size
 * to them.
 */
const sheet = css`
    :host {
        display: inline-block;
        box-sizing: border-box;
        inline-size: calc(${reference('--ui-space')} * 5);
        aspect-ratio: 1;
        vertical-align: middle;
        container-type: inline-size;
        font-family: ${reference('--ui-font')};
    }

    :host([size='small']) {
        inline-size: calc(${reference('--ui-space')} * 3.5);
    }

    :host([size='large']) {
        inline-size: calc(${reference('--ui-space')} * 8);
    }

    img,
    .initials {
        display: block;
        box-sizing: border-box;
        inline-size: 100%;
        block-size: 100%;
        border-radius: 50%;
    }

    /* The circle on the muted surface while the picture loads, so it holds its place, and the
       picture cut to it whatever its own proportions. */
    img {
        object-fit: cover;
        background: ${reference('--ui-color-surface-muted')};
    }

    /* The accent and its label, the pair every palette holds at 4.5:1 for a checked control's mark,
       which tests/tokens.test.ts floors. Upper case by the page's own language, as text-transform
       reads it. */
    .initials {
        display: grid;
        place-items: center;
        background: ${reference('--ui-color-accent')};
        color: ${reference('--ui-color-accent-contrast')};
        font-size: 40cqi;
        font-weight: 600;
        line-height: 1;
        text-transform: uppercase;
    }

    /* Forced colours take the accent to the canvas, where the circle would vanish round its
       letters, so it is edged in the text, inside its box. */
    @media (forced-colors: active) {
        .initials {
            outline: 1px solid CanvasText;
            outline-offset: -1px;
        }
    }
`;

/**
 * The first character a reader sees in `word`, whole: a letter and its accent, or an emoji. A
 * segmenter's own granularity is the grapheme, the character as a reader sees it.
 */
function first(word: string): string {
    // One grapheme at most, so `join()` has nothing to put between.
    return Array.from(new Intl.Segmenter().segment(word), ({ segment }) => segment)
        .slice(0, 1)
        .join();
}

/**
 * The initials of a name: the first character of its first word and of its last, or of its only
 * word, as a name is commonly cut to two.
 */
function initials(name: string): string {
    const words = name.split(' ').filter((word) => word !== '');

    return words
        .filter((_, at) => at === 0 || at === words.length - 1)
        .map(first)
        .join('');
}

/**
 * An avatar: the host's picture, in a circle, and the initials of a name where there is no picture
 * or it fails.
 *
 * **The picture is an `<img>`**, rendered into this element's shadow root with the alternative text
 * it is given, so what a reader hears of it is the platform's. Where it fails to load, or there is
 * none, the initials of `name` stand in, drawn in the accent's label on the accent, and named as the
 * picture was: **the name is what a reader hears in both**, or the `alt` a page wrote instead, and an
 * `alt` written empty says the avatar stands beside its name, so neither says anything, as an
 * `<img alt="">` does. A picture written again is tried again.
 *
 * It takes no effect of RFC 0004's catalogue: its entrance is RFC 0013's, in a pull request of its
 * own.
 *
 * @example
 * ```html
 * <ui-avatar src="/people/ana.jpg" name="Ana Souza"></ui-avatar>
 * <ui-avatar name="Bruno Lima" size="large"></ui-avatar>
 * ```
 */
export class UiAvatar extends LitElement {
    /** The styles its shadow root adopts. */
    static override readonly styles = sheet;

    /** The properties Lit observes on this element. */
    static override readonly properties = {
        src: { type: String, reflect: true },
        alt: { type: String, reflect: true },
        name: { type: String, reflect: true },
        size: { type: String, reflect: true },
    };

    /** The picture's address. Empty draws the initials. Reflected. */
    src = '';

    /**
     * What a reader hears of the avatar, in place of `name`; empty where it stands beside the name
     * already, so it says nothing. `null`, where no page wrote it, has the name heard. Reflected.
     */
    alt: string | null = null;

    /** The name the initials are drawn from, and what a reader hears where no `alt` is written. */
    name = '';

    /** `small`, `medium`, the default, or `large`. Reflected, which the sheet draws each by. */
    size: AvatarSize = 'medium';

    /** Whether the picture written failed to load, which a picture written again forgets. */
    #failed = false;

    /** Forgets a failed picture once another is written, before the render tries it. */
    override willUpdate(changed: PropertyValues<this>): void {
        if (changed.has('src')) {
            this.#failed = false;
        }
    }

    /** The picture failed to load: the initials stand in. */
    readonly #fail = (): void => {
        this.#failed = true;
        this.requestUpdate();
    };

    /** The picture, or the initials standing in for it, named alike. */
    override render(): TemplateResult {
        const heard = this.alt ?? this.name;

        if (this.src !== '' && !this.#failed) {
            return html`<img part="picture" src=${this.src} alt=${heard} @error=${this.#fail} />`;
        }

        return heard === ''
            ? html`<span class="initials" part="initials" aria-hidden="true"
                  >${initials(this.name)}</span
              >`
            : html`<span class="initials" part="initials" role="img" aria-label=${heard}
                  >${initials(this.name)}</span
              >`;
    }
}

// Stryker disable next-line StringLiteral: the registration runs once, at import, inside the warm
// process Stryker switches mutants in — so by the time a mutant on this line is active the element
// is already defined under the original name, and no test can observe the change. Outside the
// runner's reach, not an equivalent mutant.
customElements.define('ui-avatar', UiAvatar);

declare global {
    interface HTMLElementTagNameMap {
        'ui-avatar': UiAvatar;
    }
}
