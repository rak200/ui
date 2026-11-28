/**
 * Step 1's prototypes: `<ui-progress>` and `<ui-meter>`, each the platform's element beside its
 * label in one root, drawn from the tokens. A progress with no `value` is indeterminate, and drawn
 * round where the host asks for a spinner with `shape="round"` — the ring RFC 0010's busy button
 * waits on.
 */
import './frame.js';

import { LitElement, css, html, type TemplateResult } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';

import { reference } from '../../../src/reference.js';

/** The label above the element, as a field's is. */
const label = css`
    :host {
        display: grid;
        gap: calc(${reference('--ui-space')} / 2);
        color: ${reference('--ui-color-text')};
        font-family: ${reference('--ui-font')};
    }

    label {
        font-size: ${reference('--ui-text-supporting')};
    }
`;

/** The track both elements are drawn on. */
const track = css`
    progress,
    meter {
        appearance: none;
        display: block;
        inline-size: 100%;
        block-size: calc(${reference('--ui-space')} * 0.75);
        border: 0;
        border-radius: 999px;
        background: ${reference('--ui-color-surface-muted')};
        overflow: hidden;
    }
`;

export class UiProgress extends LitElement {
    static override properties = {
        value: { type: Number },
        max: { type: Number },
        label: { type: String },
        shape: { type: String, reflect: true },
    };

    static override styles = [
        label,
        track,
        css`
            progress::-webkit-progress-bar {
                background: transparent;
            }

            progress::-webkit-progress-value {
                border-radius: 999px;
                background: ${reference('--ui-color-accent')};
            }

            progress::-moz-progress-bar {
                border-radius: 999px;
                background: ${reference('--ui-color-accent')};
            }

            /* No value: a stretch of the accent crossing the track, which says work goes on
               without saying how much is left. */
            progress:indeterminate {
                background:
                    linear-gradient(
                            to right,
                            transparent 30%,
                            ${reference('--ui-color-accent')} 30% 60%,
                            transparent 60%
                        )
                        0 0 / 250% 100%,
                    ${reference('--ui-color-surface-muted')};
                animation: crossing 1.4s linear infinite;
            }

            progress:indeterminate::-moz-progress-bar {
                background: transparent;
            }

            :host(:dir(rtl)) progress:indeterminate {
                animation-direction: reverse;
            }

            @keyframes crossing {
                from {
                    background-position: 100% 0;
                }

                to {
                    background-position: 0 0;
                }
            }

            /* Round, where the host asks for a spinner: the same element, drawn as a ring beside
               its label rather than under it. */
            :host([shape='round']) {
                grid-template-columns: auto 1fr;
                align-items: center;
                gap: ${reference('--ui-space')};
            }

            :host([shape='round']) progress {
                inline-size: 1.25em;
                block-size: 1.25em;
                border: 0.2em solid ${reference('--ui-color-surface-muted')};
                border-block-start-color: ${reference('--ui-color-accent')};
                border-radius: 50%;
                background: none;
                animation: turning 0.9s linear infinite;
            }

            :host([shape='round']) label {
                font-size: inherit;
            }

            @keyframes turning {
                to {
                    rotate: 1turn;
                }
            }

            @media (prefers-reduced-motion: reduce) {
                progress:indeterminate,
                :host([shape='round']) progress {
                    animation-duration: 4s;
                }
            }

            @media (forced-colors: active) {
                progress::-webkit-progress-value,
                progress::-moz-progress-bar {
                    background: Highlight;
                }

                :host([shape='round']) progress {
                    border-block-start-color: Highlight;
                }
            }
        `,
    ];

    /** How much is done, against {@link max}; none makes the progress indeterminate. */
    value: number | undefined = undefined;

    /** What a full progress reaches. */
    max = 1;

    /** What the progress is of, which names it. */
    label = '';

    /** `bar`, the default, or `round` for a spinner. */
    shape: 'bar' | 'round' = 'bar';

    override render(): TemplateResult {
        return html`
            <label for="element">${this.label}</label>
            <progress id="element" max=${this.max} value=${ifDefined(this.value)}></progress>
        `;
    }
}

export class UiMeter extends LitElement {
    static override properties = {
        value: { type: Number },
        min: { type: Number },
        max: { type: Number },
        low: { type: Number },
        high: { type: Number },
        optimum: { type: Number },
        label: { type: String },
    };

    static override styles = [
        label,
        track,
        css`
            /* Chromium draws the bar inside an element of its own, which keeps a height of its
               own unless it is told the track's. */
            meter::-webkit-meter-inner-element {
                display: block;
                block-size: 100%;
            }

            meter::-webkit-meter-bar {
                block-size: 100%;
                border: 0;
                border-radius: 999px;
                background: ${reference('--ui-color-surface-muted')};
            }

            /* The range the value falls in draws it: the outcome colours, which say good, worse
               and worst as the toasts do. */
            meter::-webkit-meter-optimum-value {
                border-radius: 999px;
                background: ${reference('--ui-color-success')};
            }

            meter::-webkit-meter-suboptimum-value {
                border-radius: 999px;
                background: ${reference('--ui-color-warning')};
            }

            meter::-webkit-meter-even-less-good-value {
                border-radius: 999px;
                background: ${reference('--ui-color-danger')};
            }

            meter:-moz-meter-optimum::-moz-meter-bar {
                border-radius: 999px;
                background: ${reference('--ui-color-success')};
            }

            meter:-moz-meter-sub-optimum::-moz-meter-bar {
                border-radius: 999px;
                background: ${reference('--ui-color-warning')};
            }

            meter:-moz-meter-sub-sub-optimum::-moz-meter-bar {
                border-radius: 999px;
                background: ${reference('--ui-color-danger')};
            }
        `,
    ];

    /** The measurement. */
    value = 0;

    /** The range's ends. */
    min = 0;

    max = 1;

    /** Where the range turns, and the end of it that is good; none leaves the platform's. */
    low: number | undefined = undefined;

    high: number | undefined = undefined;

    optimum: number | undefined = undefined;

    /** What is measured, which names it. */
    label = '';

    override render(): TemplateResult {
        return html`
            <label for="element">${this.label}</label>
            <meter
                id="element"
                value=${this.value}
                min=${this.min}
                max=${this.max}
                low=${ifDefined(this.low)}
                high=${ifDefined(this.high)}
                optimum=${ifDefined(this.optimum)}
            ></meter>
        `;
    }
}

customElements.define('ui-progress', UiProgress);
customElements.define('ui-meter', UiMeter);
