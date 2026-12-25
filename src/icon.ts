import { LitElement, css, html, unsafeCSS, type SVGTemplateResult, type TemplateResult } from 'lit';
import { warn } from './console.js';
import * as lines from './lines.js';
import { choices, query } from './motion.js';
import { reference } from './reference.js';

/** The query each of the icon's effects is drawn under, and what its host reads the choices in. */
const { drawn, reads } = choices('icon', ['enter', 'hover']);

/** Where an effect is chosen that the svg eases: its scale, its opacity or its blur. */
const eased = [drawn('enter', 'pop'), drawn('enter', 'refocus'), drawn('hover', 'pop')].join(
    ' or ',
);

/**
 * The glyphs a page has imported, by the name they were registered under.
 *
 * Module-level and shared by every instance, which is what makes `name` an attribute a
 * plain page can write: a glyph module is imported for its side effect and the markup
 * below it starts working. The alternative was making the glyph a value the host has to
 * pass, which needs a build step and rules out the page that only emits tags.
 */
const glyphs = new Map<string, SVGTemplateResult>();

/**
 * The elements waiting for a name that is not registered yet.
 *
 * **This exists because of a measured failure, not a suspected one.** The first spike drew
 * nothing at all: importing this module defines `<ui-icon>`, which upgrades every instance
 * already in the document *before* any glyph module below it has run. Without this set the
 * fix looks like reordering two imports, and the symptom is a blank page element with
 * nothing in the console.
 */
const pending = new Set<UiIcon>();

/**
 * How long an icon waits, past the later of the page's load and its own first update, before it
 * says a name drew nothing. RFC 0011, #424
 *
 * **A glyph a page imports as it renders the icon arrives within it.** Measured, an `import()`
 * started as an icon was written in, after the page had loaded, drew 6 to 53ms later in Chromium
 * and Firefox, and the icon had said the name drew nothing first: the one false positive RFC 0011
 * measured of this warning. A network slower than the wait still meets one, and the console
 * manager keeps that to a line for the name.
 *
 * **Not a token**, for the reason the toast's dwell gives: `tokenStyleSheet()` collapses every
 * `--ui-duration-*` under reduced motion, and a glyph's module does not arrive sooner for a reader
 * who asked for less movement. It is a reading of the network rather than of motion.
 */
const grace = 2000;

/**
 * Adds a glyph to the registry, which is what a glyph module does when it is imported.
 *
 * Called by the vendored modules under `src/icons/`; a host calls it directly only to add
 * a mark the adopted set does not have — and slotting the `<svg>` is the lighter way to do
 * that for a one-off. See `docs/icon.md`.
 *
 * @param name - The value `<ui-icon name>` selects this glyph by. Registering a name twice
 * replaces it, so a host can override a vendored glyph with their own drawing.
 * @param glyph - The geometry alone — paths, circles, lines — with no `<svg>` around it.
 * The wrapper belongs to the element, which is what keeps the grid, the stroke and the
 * colour one decision rather than two thousand.
 */
export function register(name: string, glyph: SVGTemplateResult): void {
    glyphs.set(name, glyph);

    for (const icon of pending) {
        icon.requestUpdate();
    }
}

/** Whether a glyph is registered under `name`, which is what `diagnose()` asks of an icon. #426 */
export function registered(name: string): boolean {
    return glyphs.has(name);
}

/**
 * An icon, drawn from an adopted set or from a mark you slot in yourself.
 *
 * ```html
 * <script type="module">
 *   import '@rak200/ui';
 *   import '@rak200/ui/icons/x.js';
 * </script>
 *
 * <ui-button><ui-icon name="x" label="Close"></ui-icon></ui-button>
 * ```
 *
 * **The glyphs are adopted and the delivery is owned**, which is the house rule pointed at
 * the axis that carries the cost here. There is no APG pattern for drawing a padlock; what
 * a set costs is volume and optical consistency, so [Lucide](https://lucide.dev) is
 * vendored under its ISC licence and is ours to edit, with no upstream to fight.
 *
 * **Import one glyph or all of them.** A glyph module carries the geometry alone — 182
 * bytes of it on average, against a 482-byte source file, measured across the whole set —
 * because the `<svg>` around it belongs to this element. So `icons/x.js` costs a rounding
 * error, and `icons/all.js` costs about 96 KiB gzipped and buys a `name` that can be
 * anything at runtime.
 *
 * **The accessible name is the one part with a wrong answer.** An icon beside a word is
 * decoration and must not be announced twice; an icon that *is* the control has nowhere
 * else to get its name from. So this element is `aria-hidden` unless it is given a
 * `label`, and never both.
 *
 * @example A mark the adopted set does not have, slotted rather than registered.
 * ```html
 * <ui-icon label="Our logo">
 *   <svg viewBox="0 0 24 24"><path d="M12 2 2 22h20Z" /></svg>
 * </ui-icon>
 * ```
 */
export class UiIcon extends LitElement {
    /** The styles its shadow root adopts. */
    static override readonly styles = css`
        :host {
            display: inline-flex;
            /* Centred on a line of the text it sits in, drawn before the glyph with nothing on
               it, so the icon's baseline is that line's: it stands where the text beside it
               stands and its middle is the middle of that text's line — in running text, a
               heading, a row a host lines up by baselines, and a line something taller than the
               text has opened. Stood on the glyph's foot, as a picture stands, it sat 3.5 to 5px
               above the text's middle and kept room under it for a descender, measured in the
               three engines, #395. */
            align-items: center;
            inline-size: ${reference('--ui-icon-size')};
            block-size: ${reference('--ui-icon-size')};
            /* An icon is a picture, not text: it never wants to be the thing that stretches
               a flex row or shrinks under one. */
            flex: none;
            /* Fitted to its line where a control hands it --ui-fx-line at 1, as src/button.ts and
               src/menu.ts do: half of what the line has to spare over the glyph goes above it and
               half below, which is less than nothing where the glyph is the taller, so the icon
               makes the control's line no taller. Elsewhere none of it, so an icon larger than its
               text opens its line, half above and half below, and draws over no line beside it,
               where a margin written for every icon took one of 48px 10.5 to 13.5px over the
               lines above and below it. */
            margin-block: calc((1lh - ${reference('--ui-icon-size')}) / 2 * var(--ui-fx-line, 0));
        }

        /* A glyph marked as pointing one way, an arrow onward, turns where the text runs right to
           left, read off the element's own direction: :dir() reaches into a root, measured in the
           three engines for RFC 0010. On the element rather than the glyph, whose scale the effects
           ease, and by scale alone, which moves nothing round it. */
        :host([directional]:dir(rtl)) {
            scale: -1 1;
        }

        /* That line: one character with no width, in the text's own face and leading, so no
           spacing the text carries takes any of the glyph's room. */
        :host::before {
            content: '\\200b';
            inline-size: 0;
        }

        /* The icon takes the colour of whatever it sits in — colour inherits on its own,
           so there is nothing to declare for it, and the stroke below is what reads it.
           That is what lets one registration serve a primary button, a danger message and
           body text without three of anything. */
        svg,
        ::slotted(svg) {
            inline-size: 100%;
            block-size: 100%;
        }

        /* The slotted path gets the same treatment the drawn one is born with, so a
           bespoke mark on the adopted grid is indistinguishable from a vendored one —
           which is the whole condition under which drawing your own is in scope. */
        ::slotted(svg) {
            fill: none;
            stroke: currentColor;
            stroke-width: ${reference('--ui-icon-stroke')};
            stroke-linecap: round;
            stroke-linejoin: round;
        }

        /* RFC 0004's: how an icon comes onto the page and answers the pointer. An icon has no
           moment of its own past those two — the button round it is what is pressed. A mark you
           slot takes each as a whole, and is not drawn stroke by stroke: ::slotted() reaches the
           svg and nothing inside it. */

        /* What the svg eases, the entrances' and the pointer's alike: its scale on the emphasis,
           which carries it past and back, over an effect's step, and its opacity and its blur on
           the way in, over an entrance's — only where something is chosen that moves them, so an
           icon nobody chose for is as it was. */
        :host {
            ${unsafeCSS(reads)}
        }

        @container ${unsafeCSS(eased)} {
            svg,
            ::slotted(svg) {
                transition-property: scale, opacity, filter;
                transition-duration:
                    ${reference('--ui-duration-effect')}, ${reference('--ui-duration-enter')},
                    ${reference('--ui-duration-enter')};
                transition-timing-function:
                    ${reference('--ui-easing-emphasis')}, ${reference('--ui-easing-enter')},
                    ${reference('--ui-easing-enter')};
            }
        }

        /* draw: each stroke drawn from its start, over an entrance and a half. The dash is longer
           than any stroke of a 24-unit glyph, so a whole stroke is one dash, hidden by the offset
           and then shown — and only while it is drawn, so no stroke is cut by the gap after it. */
        @container ${unsafeCSS(drawn('enter', 'draw'))} {
            svg > * {
                animation: ui-icon-draw calc(${reference('--ui-duration-enter')} * 1.5)
                    ${reference('--ui-easing-enter')};
            }
        }

        @keyframes ui-icon-draw {
            from {
                stroke-dasharray: 120;
                stroke-dashoffset: 120;
            }

            to {
                stroke-dasharray: 120;
                stroke-dashoffset: 0;
            }
        }

        /* pop: from a third of its size and nothing, carried past it and back. */
        @container ${unsafeCSS(drawn('enter', 'pop'))} {
            @starting-style {
                svg,
                ::slotted(svg) {
                    scale: 0.3;
                    opacity: 0;
                }
            }
        }

        /* refocus: out of focus by an eighth of its size, as the card is by half a rem. */
        @container ${unsafeCSS(drawn('enter', 'refocus'))} {
            @starting-style {
                svg,
                ::slotted(svg) {
                    filter: blur(calc(${reference('--ui-icon-size')} / 8));
                    opacity: 0;
                }
            }
        }

        /* glow, under the pointer: a drop shadow, which follows the strokes where a box shadow
           would light the square round them, in the accent the controls' glow is drawn in — in
           the icon's own colour it was a grey smudge round a dark icon in the light scheme. Held
           round the host unlit, so the pointer brings up its colour alone: grown from none, its
           reach came up with its colour, and 72ms in it had lit under a third of its light, where
           held it had lit 44% — measured for RFC 0004. On the host, which leaves the svg's filter
           to the entrance, and so out of reach of a choice written on the icon alone, RFC 0004's
           S8. */
        @container ${unsafeCSS(query('icon')('hover', 'glow'))} {
            :host {
                filter: drop-shadow(
                    0 0 calc(${reference('--ui-icon-size')} / 8)
                        rgb(from ${reference('--ui-color-accent')} r g b / 0)
                );
                transition: filter ${reference('--ui-duration-effect')}
                    ${reference('--ui-easing-enter')};
            }

            :host(:hover) {
                filter: drop-shadow(
                    0 0 calc(${reference('--ui-icon-size')} / 8)
                        rgb(from ${reference('--ui-color-accent')} r g b / 0.8)
                );
            }
        }

        /* pop, under the pointer: a little larger, past it and back. */
        @container ${unsafeCSS(drawn('hover', 'pop'))} {
            :host(:hover) svg,
            :host(:hover) ::slotted(svg) {
                scale: 1.15;
            }
        }

        /* glitch, under the pointer: the glyph jumps and splits into the danger and the info
           once, as a button's label does — in drop shadows, since a stroke has no text shadow. */
        @container ${unsafeCSS(drawn('hover', 'glitch'))} {
            :host(:hover) svg,
            :host(:hover) ::slotted(svg) {
                animation: ui-icon-glitch ${reference('--ui-duration-effect')} linear;
            }
        }

        @keyframes ui-icon-glitch {
            0%,
            100% {
                transform: none;
            }

            20% {
                transform: translate(-4px, 2px) skewX(-5deg);
                filter: drop-shadow(2px -2px ${reference('--ui-color-danger')});
            }

            40% {
                transform: translate(4px, -2px) skewX(5deg);
                filter: drop-shadow(-2px 2px ${reference('--ui-color-info')});
            }

            60% {
                transform: translate(-2px, -2px) skewX(0deg);
            }

            80% {
                transform: translate(2px, 2px) skewX(3deg);
            }
        }
    `;

    /** The properties Lit observes on this element. */
    static override readonly properties = {
        name: { type: String, reflect: true },
        label: { type: String, reflect: true },
        directional: { type: Boolean, reflect: true },
    };

    /**
     * Which glyph to draw, as registered by importing its module.
     *
     * A plain field rather than the `accessor` keyword, for the reason `src/button.ts`
     * gives beside its own.
     */
    name = '';

    /**
     * What a screen reader should call this icon, when the icon is the content.
     *
     * Left unset the element is `aria-hidden`, which is right for an icon beside a word it
     * would otherwise announce twice. Set, the element becomes an image with a name, which
     * is the only thing an icon-only button has to go on.
     */
    label = '';

    /**
     * Whether the glyph points one way, an arrow onward say, and so turns where the text runs right
     * to left. A glyph cannot say which way it points, so the page marks the ones that turn.
     * Reflected, which is what the turn is drawn from.
     */
    directional = false;

    /** Joins the icons that are redrawn when a glyph is registered. */
    override connectedCallback(): void {
        super.connectedCallback();
        pending.add(this);
    }

    /** Leaves the icons that are redrawn when a glyph is registered. */
    override disconnectedCallback(): void {
        pending.delete(this);

        // Stryker disable next-line CallExpression: the reading `src/toast.ts` carries at
        // its own, verified again here rather than inherited. In Lit this reaches exactly
        // two things — `__controllers`, and `__childPart.setConnected(false)`, which speaks
        // only to async directives — and this element has neither: nothing registers a
        // reactive controller and the template uses no async directive. So no input
        // distinguishes the call from its absence. It stays because Lit documents the super
        // call as the extension point it reserves for later additions: the day this element
        // grows a controller or an async directive the mutant stops being equivalent, and
        // nothing else would say so.
        super.disconnectedCallback();
    }

    /**
     * Names the element, or hides it, on the host rather than on what it drew.
     *
     * **Measured**: putting `role` and `aria-label` on the inner `<svg>` names a drawn
     * glyph and silently fails to name a slotted one, because the host's own mark is not
     * in this shadow root. The spike that preceded this element reproduced exactly that —
     * a slotted icon with neither `aria-hidden` nor a name, which is the one state an icon
     * must never be in.
     *
     * Attributes rather than `ElementInternals`, which would express the same thing more
     * politely: ARIA on internals is one more feature this suite can only verify in one
     * engine, and being wrong there is invisible to everybody who can see.
     */
    override willUpdate(): void {
        if (this.label === '') {
            this.removeAttribute('role');
            this.removeAttribute('aria-label');
            this.setAttribute('aria-hidden', 'true');

            return;
        }

        this.removeAttribute('aria-hidden');
        this.setAttribute('role', 'img');
        this.setAttribute('aria-label', this.label);
    }

    /** The registered glyph `name` resolves to, or the mark slotted in its place. */
    override render(): TemplateResult {
        const glyph = glyphs.get(this.name);

        // One or the other, never both. Rendering the wrapper beside the slot puts two
        // flex items in a box sized for one, and a slotted mark comes out at half width —
        // measured, as a bespoke icon that drew at 20px inside a 40px element.
        return glyph === undefined
            ? // The slot is what the registry could not supply: a mark the set does not
              // have, or a name whose module was never imported. The second one warns.
              html`<slot @slotchange=${this.#complain}></slot>`
            : html`
                  <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width=${reference('--ui-icon-stroke')}
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      part="svg"
                  >
                      ${glyph}
                  </svg>
              `;
    }

    /** Warns when `name` resolves to nothing and nothing was slotted in its place. */
    override updated(): void {
        this.#complain();
    }

    /**
     * Says out loud that a name resolved to nothing, which is the failure this design is
     * most likely to produce.
     *
     * Measured on the spike: a name with no module imported renders an empty box, with no
     * error anywhere — so a typo in `name` and a missing import look exactly like a glyph
     * that draws nothing. A page that slots its own mark is doing that deliberately and is
     * not warned, and nor is an icon no longer in the page.
     *
     * **Not before the page has loaded.** Whichever script imports the package first defines
     * the element and upgrades every icon already in the page, so a glyph module a later script
     * imports, or an `import()` the page started, registers after the icon's first update: each
     * warned and then drew, measured in the three engines, and on the workbench every icon did,
     * its shell being the page's first script (#399). Every static script has run by
     * DOMContentLoaded, where an `import()` had not; by load it had, on a page an image held
     * back. And load can be read off `readyState`, which says interactive while the page's
     * module scripts run as after DOMContentLoaded. An arrow, so the listener is the same one
     * however many times the icon updates before then, which the page adds once.
     *
     * **Nor for two seconds after that**, which is `grace`, and the reason is beside it: a glyph a
     * page imports as it renders the icon arrived a moment late, and was taken for a missing one.
     *
     * **Once a name, through the console manager**, as `ui-icon:unregistered`: thirty icons under
     * one typo said it thirty times when each icon said it for itself, and the manager is what
     * remembers the name, for the page, wherever its repeat falls. RFC 0011, #423
     */
    readonly #complain = (): void => {
        // Asked of every icon, drawn or not: whether it still draws nothing is read once the wait is
        // over, by `#speak`, since a glyph can arrive and a mark be slotted in the meantime.
        if (document.readyState !== 'complete') {
            window.addEventListener('load', this.#complain, { once: true });

            return;
        }

        window.setTimeout(this.#speak, grace);
    };

    /**
     * Whether the icon draws nothing it was asked to: a name with no glyph registered, and no
     * mark slotted in its place, in the page.
     */
    #blank(): boolean {
        return (
            this.name !== '' &&
            !registered(this.name) &&
            this.children.length === 0 &&
            this.isConnected
        );
    }

    /**
     * Says it, once the wait is over and only for an icon that still draws nothing then: a glyph
     * that registered, a mark slotted, a name taken away and an icon that left the page in the
     * meantime each say nothing. Every update the icon has after the page has loaded asks for one,
     * and the console manager keeps them all to a line for the name.
     */
    readonly #speak = (): void => {
        if (!this.#blank()) {
            return;
        }

        warn('ui-icon:unregistered', this.name, lines.unregistered(this.name), this);
    };
}

// Stryker disable next-line StringLiteral: the registration runs once, at import, inside
// the warm process Stryker switches mutants in — so by the time a mutant on this line is
// active the element is already defined under the original name, and no test can observe
// the change. Outside the runner's reach, not an equivalent mutant.
customElements.define('ui-icon', UiIcon);

declare global {
    interface HTMLElementTagNameMap {
        'ui-icon': UiIcon;
    }
}
