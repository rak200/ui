import { LitElement, css, html, nothing, svg, type TemplateResult } from 'lit';
import { reference } from './reference.js';

/** Where a step stands against the one the reader is on. */
type StepState = 'done' | 'current' | 'next';

/**
 * The tick a done step's mark is drawn with, the adopted set's geometry, drawn here as the toast's
 * dismiss cross is: a component may not ask a host to import a glyph for its own mark.
 */
const tick = svg`<path d="M20 6 9 17l-5-5" />`;

/**
 * A stepper: the steps of a task the host writes, in their order, the one the reader is on marked,
 * and each step's state said in words as well as drawn.
 *
 * **The steps are the host's, and the list is the component's.** Each element the host writes is a
 * step, slotted by hand into a list item of the component's, in an `<ol>` named by `label`, as the
 * breadcrumb slots its links: a reader hears a list of so many items, and each step, while every step
 * stays the host's element. Slotting by hand means watching the host's children, so the steps draw
 * again as one is added or taken away.
 *
 * **The step the reader is on takes `aria-current="step"`**, written onto the host's element, as the
 * breadcrumb writes `aria-current="page"` onto its link, which a reader hears as the current step.
 * **Every other step says its state in words**, after its name, hidden from the eye, which sees it
 * drawn: `done-label` and `next-label`, `done` and `to come` unless a page writes others, as every
 * word a reader hears and the host did not write is an attribute with a default.
 *
 * **What is drawn is a mark for each step and a line between them**, both hidden from the tree: a
 * done step's mark the accent with a tick in its label, the current step's ringed in the accent round
 * its number in the text, and a step to come ringed in the boundary round its number in the muted
 * text; a line is the accent where it joins two steps done. Right to left, the steps and their lines
 * run the other way.
 *
 * It takes no effect of RFC 0004's catalogue: a step's check is RFC 0013's, in a pull request of its
 * own.
 *
 * @example
 * ```html
 * <ui-stepper label="Checkout" current="3">
 *   <span>Cart</span>
 *   <span>Address</span>
 *   <span>Payment</span>
 *   <span>Review</span>
 * </ui-stepper>
 * ```
 */
export class UiStepper extends LitElement {
    /** A root whose slots are assigned by hand, so each step can be given an item of its own. */
    static override readonly shadowRootOptions: ShadowRootInit = {
        ...LitElement.shadowRootOptions,
        slotAssignment: 'manual',
    };

    /** The styles its shadow root adopts. */
    static override readonly styles = css`
        :host {
            display: block;
            color: ${reference('--ui-color-text')};
            font-family: ${reference('--ui-font')};
        }

        ol {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: ${reference('--ui-space')};
            margin: 0;
            padding: 0;
            list-style: none;
        }

        /* A step lays its line, its mark and its name side by side, so the three never wrap apart. */
        li {
            display: flex;
            align-items: center;
            gap: calc(${reference('--ui-space')} / 2);
        }

        /* A step to come is named in the muted text, and the step the reader is on in a heavier one. */
        li[data-state='next'] {
            color: ${reference('--ui-color-text-muted')};
        }

        li[data-state='current'] {
            font-weight: 600;
        }

        /* The line joining a step to the one before it, empty content no reader hears. */
        li + li::before {
            content: '';
            inline-size: calc(${reference('--ui-space')} * 2);
            border-block-start: 2px solid ${reference('--ui-color-border')};
        }

        li[data-state='done'] + li::before {
            border-color: ${reference('--ui-color-accent')};
        }

        .mark {
            display: grid;
            place-items: center;
            flex: none;
            box-sizing: border-box;
            inline-size: calc(${reference('--ui-space')} * 3.5);
            aspect-ratio: 1;
            border: 2px solid ${reference('--ui-color-border')};
            border-radius: 50%;
            font-size: ${reference('--ui-text-supporting')};
            font-variant-numeric: tabular-nums;
        }

        li[data-state='done'] .mark {
            border-color: ${reference('--ui-color-accent')};
            background: ${reference('--ui-color-accent')};
            color: ${reference('--ui-color-accent-contrast')};
        }

        li[data-state='current'] .mark {
            border-color: ${reference('--ui-color-accent')};
        }

        /* One dimension, as the toast's cross takes: a viewBox gives the glyph its ratio. */
        .mark svg {
            inline-size: ${reference('--ui-icon-size')};
            stroke-width: ${reference('--ui-icon-stroke')};
        }

        /* Said and not seen: the state the mark draws. */
        .said {
            position: absolute;
            inline-size: 1px;
            block-size: 1px;
            overflow: hidden;
            clip-path: inset(50%);
            white-space: nowrap;
        }

        /* Forced colours take the accent away, which would draw a step done and the step the
           reader is on as a step to come, so both take the highlight, the colour the mode keeps for
           what is chosen, as a checked box does. */
        @media (forced-colors: active) {
            li[data-state='done'] .mark {
                border-color: Highlight;
                background: Highlight;
                color: HighlightText;
            }

            li[data-state='current'] .mark,
            li[data-state='done'] + li::before {
                border-color: Highlight;
            }
        }
    `;

    /** The properties Lit observes on this element. */
    static override readonly properties = {
        current: { type: Number, reflect: true },
        label: { type: String, reflect: true },
        doneLabel: { type: String, attribute: 'done-label', reflect: true },
        nextLabel: { type: String, attribute: 'next-label', reflect: true },
    };

    /** The step the reader is on, counted from one. Reflected. */
    current = 1;

    /** What the steps are of, which names the list: `Steps` unless a page writes another. */
    label = 'Steps';

    /** The word a step done is heard with, after its name: `done` unless a page writes another. */
    doneLabel = 'done';

    /** The word a step to come is heard with, after its name: `to come` unless a page writes another. */
    nextLabel = 'to come';

    /** Watches the host's children from the start, connected or not, so the slots keep up with them. */
    constructor() {
        super();
        new MutationObserver(() => {
            this.requestUpdate();
        }).observe(this, { childList: true });
    }

    /** Where the step counted `number` stands against the one the reader is on. */
    #state(number: number): StepState {
        if (number < this.current) {
            return 'done';
        }

        return number === this.current ? 'current' : 'next';
    }

    /** What a step's mark draws: the tick where it is done, its number otherwise. */
    #mark(state: StepState, number: number): TemplateResult | number {
        return state === 'done'
            ? html`<svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-linecap="round"
                  stroke-linejoin="round"
              >
                  ${tick}
              </svg>`
            : number;
    }

    /**
     * The words a step's state is heard in, after its name and hidden from the eye; none for the
     * current step, which `aria-current` says. One expression, so the comma and the word are one text.
     */
    #said(state: StepState): TemplateResult | typeof nothing {
        if (state === 'current') {
            return nothing;
        }

        return html`<span class="said"
            >${`, ${state === 'done' ? this.doneLabel : this.nextLabel}`}</span
        >`;
    }

    /** A named list, with an item for each step: its line, its mark, its name and its state's word. */
    override render(): TemplateResult {
        return html`
            <ol aria-label=${this.label} part="list">
                ${this.#steps().map((_, at) => {
                    const number = at + 1;
                    const state = this.#state(number);

                    return html`<li data-state=${state} part="step">
                        <span class="mark" part="mark" aria-hidden="true"
                            >${this.#mark(state, number)}</span
                        >
                        <span><slot></slot>${this.#said(state)}</span>
                    </li>`;
                })}
            </ol>
        `;
    }

    /** Hands each item its step, and marks the step the reader is on as the current one. */
    override updated(): void {
        const steps = this.#steps();

        for (const [at, slot] of [...this.renderRoot.querySelectorAll('slot')].entries()) {
            slot.assign(...steps.slice(at, at + 1));
        }

        for (const [at, step] of steps.entries()) {
            if (this.#state(at + 1) === 'current') {
                step.setAttribute('aria-current', 'step');
            } else {
                step.removeAttribute('aria-current');
            }
        }
    }

    /** The host's steps, its own children, in order. */
    #steps(): Element[] {
        return [...this.children];
    }
}

// Stryker disable next-line StringLiteral: the registration runs once, at import, inside the warm
// process Stryker switches mutants in — so by the time a mutant on this line is active the element
// is already defined under the original name, and no test can observe the change. Outside the
// runner's reach, not an equivalent mutant.
customElements.define('ui-stepper', UiStepper);

declare global {
    interface HTMLElementTagNameMap {
        'ui-stepper': UiStepper;
    }
}
