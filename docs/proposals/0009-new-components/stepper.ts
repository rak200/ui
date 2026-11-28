/**
 * Step 11's prototype: `<ui-stepper>`, an `<ol>` of the steps the host writes, the current one
 * marked `aria-current="step"`, and each step's state — done, current, to come — written in words a
 * reader hears as well as drawn. The words are attributes, as every word a reader hears and the
 * host did not write is: a page in another language replaces them.
 *
 * Each step is assigned to a slot of its own by hand, as the breadcrumb's links are, so each sits
 * in a list item of the component's while it stays the host's element.
 */
import './frame.js';

import { LitElement, css, html, nothing, type TemplateResult } from 'lit';

import { reference } from '../../../src/reference.js';

export class UiStepper extends LitElement {
    static override shadowRootOptions: ShadowRootInit = {
        ...LitElement.shadowRootOptions,
        slotAssignment: 'manual',
    };

    static override properties = {
        current: { type: Number, reflect: true },
        label: { type: String },
        doneLabel: { type: String, attribute: 'done-label' },
        nextLabel: { type: String, attribute: 'next-label' },
    };

    static override styles = css`
        :host {
            display: block;
            color: ${reference('--ui-color-text')};
            font-family: ${reference('--ui-font')};
        }

        ol {
            display: flex;
            flex-wrap: wrap;
            gap: ${reference('--ui-space')};
            margin: 0;
            padding: 0;
            list-style: none;
        }

        li {
            display: flex;
            align-items: center;
            gap: calc(${reference('--ui-space')} / 2);
            color: ${reference('--ui-color-text-muted')};
        }

        /* The line that joins a step to the one before it. */
        li + li::before {
            content: '';
            inline-size: calc(${reference('--ui-space')} * 2);
            border-block-start: 2px solid ${reference('--ui-color-border')};
        }

        li.done + li::before,
        li.done + li.current::before {
            border-color: ${reference('--ui-color-accent')};
        }

        .mark {
            display: grid;
            place-items: center;
            box-sizing: border-box;
            inline-size: 1.75rem;
            block-size: 1.75rem;
            border: 2px solid ${reference('--ui-color-border')};
            border-radius: 50%;
            font-size: ${reference('--ui-text-supporting')};
            font-variant-numeric: tabular-nums;
        }

        li.done,
        li.current {
            color: ${reference('--ui-color-text')};
        }

        li.done .mark {
            border-color: ${reference('--ui-color-accent')};
            background: ${reference('--ui-color-accent')};
            color: ${reference('--ui-color-accent-contrast')};
        }

        li.current .mark {
            border-color: ${reference('--ui-color-accent')};
            color: ${reference('--ui-color-accent')};
        }

        li.current {
            font-weight: 600;
        }

        .hidden {
            position: absolute;
            inline-size: 1px;
            block-size: 1px;
            overflow: hidden;
            clip-path: inset(50%);
            white-space: nowrap;
        }
    `;

    /** The step the reader is on, counted from one. Reflected. */
    current = 1;

    /** What the steps are of, which names the list. */
    label = 'Steps';

    /** The word a done step is heard with. */
    doneLabel = 'done';

    /** The word a step to come is heard with. */
    nextLabel = 'to come';

    readonly #watching = new MutationObserver(() => {
        this.requestUpdate();
    });

    override connectedCallback(): void {
        super.connectedCallback();
        this.#watching.observe(this, { childList: true });
    }

    override disconnectedCallback(): void {
        super.disconnectedCallback();
        this.#watching.disconnect();
    }

    override render(): TemplateResult {
        return html`
            <ol aria-label=${this.label}>
                ${this.#steps().map((_, at) => {
                    const number = at + 1;
                    const state =
                        number < this.current
                            ? 'done'
                            : number === this.current
                              ? 'current'
                              : 'next';

                    return html`
                        <li class=${state}>
                            <span class="mark" aria-hidden="true"
                                >${state === 'done' ? '✓' : number}</span
                            >
                            <span>
                                <slot></slot>
                                ${
                                    state === 'current'
                                        ? nothing
                                        : html`<span class="hidden"
                                              >,
                                              ${state === 'done' ? this.doneLabel : this.nextLabel}</span
                                          >`
                                }
                            </span>
                        </li>
                    `;
                })}
            </ol>
        `;
    }

    override updated(): void {
        const steps = this.#steps();

        for (const [at, slot] of [...this.renderRoot.querySelectorAll('slot')].entries()) {
            const step = steps[at];

            if (step !== undefined) {
                slot.assign(step);
            }
        }

        for (const [at, step] of steps.entries()) {
            if (at + 1 === this.current) {
                step.setAttribute('aria-current', 'step');
            } else {
                step.removeAttribute('aria-current');
            }
        }
    }

    #steps(): HTMLElement[] {
        return [...this.children].filter((child) => child instanceof HTMLElement);
    }
}

customElements.define('ui-stepper', UiStepper);
