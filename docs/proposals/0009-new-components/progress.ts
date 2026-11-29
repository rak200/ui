/**
 * Step 1's prototypes: `<ui-progress>` and `<ui-meter>`, each the platform's element beside its
 * label in one root, drawn from the tokens. A progress with no `value` is indeterminate, and drawn
 * round where the host asks for a spinner with `shape="round"` — the ring RFC 0010's busy button
 * waits on.
 *
 * **Each draws its fill on an element of its own, from the share it writes**, RFC 0013's third
 * point, which its Decision settled. Painted through each engine's pseudo-element, a fill moved over
 * a transition in Chromium and WebKit and jumped in Firefox, where the bar is laid out rather than
 * styled; so the engine's bar is drawn in nothing, and the fill is a box over the track, hidden from
 * the tree, as wide as the share done. Its moment is `value`: `glide` moves it from where it stood,
 * and `none` puts it there at once.
 *
 * **The indeterminate loop is the component's drawing, not an effect**, RFC 0013's fourth point. Its
 * period is no token, so the collapse does not take it to nothing; where the collapse is written,
 * the band crosses three times slower and the spinner turns three times slower, the reading RFC
 * 0013's Decision chose. It finds the collapse in the count the collapse takes to one, as the
 * toast's ring does, and in the reader's setting as well, which is how an engine with no container
 * style query reaches it — Firefox before 151.
 *
 * **The review compared five readings of less motion**, which the page still draws side by side:
 * `rest` names the one a progress takes, and `resting` draws it whatever the motion, so all five
 * can be judged at once. Both are the review's, not the proposal's.
 */
import { offer } from './frame.js';

import { LitElement, css, html, unsafeCSS, type CSSResult, type TemplateResult } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';

import { query } from '../../../src/motion.js';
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

/** The track both elements are drawn on, and the fill each draws over it. */
const track = css`
    .track {
        position: relative;
        border-radius: 999px;
        overflow: hidden;
    }

    progress,
    meter {
        appearance: none;
        display: block;
        inline-size: 100%;
        block-size: calc(${reference('--ui-space')} * 0.75);
        border: 0;
        border-radius: 999px;
        background: ${reference('--ui-color-surface-muted')};
    }

    /* The fill: as wide as the share the component writes, from the inline start. */
    .fill {
        position: absolute;
        inset-block: 0;
        inset-inline-start: 0;
        inline-size: var(--ui-fx-fill, 0%);
        border-radius: 999px;
        pointer-events: none;
    }

    @media (forced-colors: active) {
        .track {
            outline: 1px solid CanvasText;
            outline-offset: -1px;
        }

        .fill {
            forced-color-adjust: none;
            background: Highlight;
        }
    }
`;

/** The share of a range `value` stands at, from 0 to 1. */
function share(value: number, min: number, max: number): number {
    return max > min ? Math.min(1, Math.max(0, (value - min) / (max - min))) : 0;
}

/**
 * The readings of less motion the review compared, each under the host's `rest`, and each for the
 * bar and the spinner: `slow`, the one chosen and the default, keeps them moving three times slower;
 * `fade` rests the band in the middle and the arc at the top and fades them; `pulse` fades the whole
 * track and the whole ring; `steps` moves them between places without sliding; `still` stops them.
 * `on` narrows each rule to the hosts that take it: every host, under the collapse and the reader's
 * setting, and a host marked `resting` whatever the motion, which the page's comparison is.
 */
function readings(on: string): CSSResult {
    return unsafeCSS(`
        :host(${on}:not([rest])) progress:indeterminate + .fill,
        :host(${on}[rest='slow']) progress:indeterminate + .fill {
            animation-duration: 4.2s;
        }

        :host(${on}[shape='round']:not([rest])) progress,
        :host(${on}[shape='round'][rest='slow']) progress {
            animation-duration: 2.7s;
        }

        :host(${on}[rest='fade']) progress:indeterminate + .fill {
            inset-inline-start: 35%;
            animation: ui-progress-wait 2s ease-in-out infinite alternate;
        }

        :host(${on}[shape='round'][rest='fade']) progress {
            animation: ui-progress-rest 2s ease-in-out infinite alternate;
        }

        :host(${on}[rest='pulse']) progress:indeterminate + .fill {
            inset-inline-start: 0;
            inline-size: 100%;
            animation: ui-progress-pulse 2s ease-in-out infinite alternate;
        }

        :host(${on}[shape='round'][rest='pulse']) progress {
            animation: ui-progress-ring 2s ease-in-out infinite alternate;
        }

        :host(${on}[rest='steps']) progress:indeterminate + .fill {
            animation: ui-progress-steps 2.4s step-end infinite;
        }

        :host(${on}[shape='round'][rest='steps']) progress {
            animation: ui-progress-turn 2.4s steps(4, end) infinite;
        }

        :host(${on}[rest='still']) progress:indeterminate + .fill {
            inset-inline-start: 35%;
            animation: none;
        }

        :host(${on}[shape='round'][rest='still']) progress {
            animation: none;
        }
    `);
}

/** The condition each effect of the progress is drawn under, by moment and effect. */
const progressIs = query('progress');

export class UiProgress extends LitElement {
    static override properties = {
        value: { type: Number },
        max: { type: Number },
        label: { type: String },
        shape: { type: String, reflect: true },
        rest: { type: String, reflect: true },
        resting: { type: Boolean, reflect: true },
    };

    static override styles = [
        label,
        track,
        css`
            /* The engines' own bars, drawn in nothing: the fill is the component's. Each engine's
               rule stands alone, since a selector list with a pseudo-element an engine does not
               know is dropped whole. */
            progress::-webkit-progress-bar {
                background: transparent;
            }

            progress::-webkit-progress-value {
                background: transparent;
            }

            progress::-moz-progress-bar {
                background: transparent;
            }

            .fill {
                background: ${reference('--ui-color-accent')};
            }

            @container ${unsafeCSS(progressIs('value', 'glide'))} {
                .fill {
                    transition: inline-size ${reference('--ui-duration-travel')}
                        ${reference('--ui-easing-move')};
                }
            }

            /* No value: a stretch of the accent crossing the track toward the inline end, which
               says work goes on without saying how much is left. */
            progress:indeterminate + .fill {
                inline-size: 30%;
                animation: ui-progress-cross 1.4s linear infinite;
            }

            :host(:dir(rtl)) progress:indeterminate + .fill {
                animation-name: ui-progress-cross-rtl;
            }

            @keyframes ui-progress-cross {
                from {
                    translate: -100% 0;
                }

                to {
                    translate: calc(100% / 0.3) 0;
                }
            }

            @keyframes ui-progress-cross-rtl {
                from {
                    translate: 100% 0;
                }

                to {
                    translate: calc(-100% / 0.3) 0;
                }
            }

            /* Round, where the host asks for a spinner: the same element, drawn as a ring beside
               its label rather than under it. */
            :host([shape='round']) {
                grid-template-columns: auto 1fr;
                align-items: center;
                gap: ${reference('--ui-space')};
            }

            :host([shape='round']) .track {
                justify-self: start;
                border-radius: 50%;
            }

            :host([shape='round']) .fill {
                display: none;
            }

            :host([shape='round']) progress {
                inline-size: 1.25em;
                block-size: 1.25em;
                border: 0.2em solid ${reference('--ui-color-surface-muted')};
                border-block-start-color: ${reference('--ui-color-accent')};
                border-radius: 50%;
                background: none;
                animation: ui-progress-turn 0.9s linear infinite;
            }

            :host([shape='round']) label {
                font-size: inherit;
            }

            @keyframes ui-progress-turn {
                to {
                    rotate: 1turn;
                }
            }

            /* Less motion, written by the collapse or asked for by the reader. */
            @container style(--ui-iteration-settle: 1) {
                ${readings('')}
            }

            @media (prefers-reduced-motion: reduce) {
                ${readings('')}
            }

            ${readings('[resting]')}

            @keyframes ui-progress-wait {
                to {
                    opacity: 0.4;
                }
            }

            @keyframes ui-progress-pulse {
                from {
                    opacity: 0.15;
                }

                to {
                    opacity: 0.6;
                }
            }

            @keyframes ui-progress-steps {
                0% {
                    inset-inline-start: 0%;
                }

                33.333% {
                    inset-inline-start: 35%;
                }

                66.667%,
                100% {
                    inset-inline-start: 70%;
                }
            }

            @keyframes ui-progress-ring {
                from {
                    border-color: ${reference('--ui-color-surface-muted')};
                }

                to {
                    border-color: color-mix(
                        in srgb,
                        ${reference('--ui-color-accent')} 60%,
                        ${reference('--ui-color-surface-muted')}
                    );
                }
            }

            @keyframes ui-progress-rest {
                to {
                    border-block-start-color: color-mix(
                        in srgb,
                        ${reference('--ui-color-accent')} 40%,
                        ${reference('--ui-color-surface-muted')}
                    );
                }
            }

            @media (forced-colors: active) {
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

    /**
     * The review's, and no part of the proposal: which reading of less motion the progress takes —
     * `slow`, the one chosen, which none written means, `fade`, `pulse`, `steps` or `still`.
     */
    rest: 'fade' | 'slow' | 'pulse' | 'steps' | 'still' | undefined = undefined;

    /** The review's too: draws the progress in its reading of less motion, whatever the motion. */
    resting = false;

    override render(): TemplateResult {
        const fill =
            this.value === undefined
                ? ''
                : `--ui-fx-fill: ${String(share(this.value, 0, this.max) * 100)}%`;

        return html`
            <label for="element">${this.label}</label>
            <div class="track">
                <progress id="element" max=${this.max} value=${ifDefined(this.value)}></progress>
                <span class="fill" aria-hidden="true" style=${fill}></span>
            </div>
        `;
    }
}

/** The three regions a meter's value can fall in, as the HTML standard reads them. */
type Region = 'optimum' | 'suboptimum' | 'worst';

/**
 * Which region `value` is in, by the HTML standard's reading of `low`, `high` and `optimum`: where
 * the optimum lies below `low`, the low end is good and the high end worst; above `high`, the other
 * way; between them, the middle is good and either end only worse.
 */
function region(meter: UiMeter): Region {
    const { min, max } = meter;
    const clamp = (value: number, from: number, to: number): number =>
        Math.min(to, Math.max(from, value));
    const low = clamp(meter.low ?? min, min, max);
    const high = clamp(meter.high ?? max, low, max);
    const optimum = clamp(meter.optimum ?? (min + max) / 2, min, max);
    const value = clamp(meter.value, min, max);

    if (optimum < low) {
        return value <= low ? 'optimum' : value <= high ? 'suboptimum' : 'worst';
    }

    if (optimum > high) {
        return value >= high ? 'optimum' : value >= low ? 'suboptimum' : 'worst';
    }

    return value >= low && value <= high ? 'optimum' : 'suboptimum';
}

/** The condition each effect of the meter is drawn under, by moment and effect. */
const meterIs = query('meter');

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

            /* The engines' own bars, drawn in nothing, each rule alone, as the progress's are. */
            meter::-webkit-meter-bar {
                block-size: 100%;
                border: 0;
                background: transparent;
            }

            meter::-webkit-meter-optimum-value {
                background: transparent;
            }

            meter::-webkit-meter-suboptimum-value {
                background: transparent;
            }

            meter::-webkit-meter-even-less-good-value {
                background: transparent;
            }

            meter::-moz-meter-bar {
                background: transparent;
            }

            /* The region the value falls in draws the fill: the outcome colours, which say good,
               worse and worst as the toasts do. */
            .fill {
                background: ${reference('--ui-color-success')};
            }

            .fill.suboptimum {
                background: ${reference('--ui-color-warning')};
            }

            .fill.worst {
                background: ${reference('--ui-color-danger')};
            }

            @container ${unsafeCSS(meterIs('value', 'glide'))} {
                .fill {
                    transition:
                        inline-size ${reference('--ui-duration-travel')}
                            ${reference('--ui-easing-move')},
                        background-color ${reference('--ui-duration-travel')}
                            ${reference('--ui-easing-move')};
                }
            }
        `,
    ];

    /** The measurement. */
    value = 0;

    /** The range's ends. */
    min = 0;

    max = 1;

    /** Where the range turns, and the end of it that is good; none leaves the standard's. */
    low: number | undefined = undefined;

    high: number | undefined = undefined;

    optimum: number | undefined = undefined;

    /** What is measured, which names it. */
    label = '';

    override render(): TemplateResult {
        const fill = `--ui-fx-fill: ${String(share(this.value, this.min, this.max) * 100)}%`;

        return html`
            <label for="element">${this.label}</label>
            <div class="track">
                <meter
                    id="element"
                    value=${this.value}
                    min=${this.min}
                    max=${this.max}
                    low=${ifDefined(this.low)}
                    high=${ifDefined(this.high)}
                    optimum=${ifDefined(this.optimum)}
                ></meter>
                <span class="fill ${region(this)}" aria-hidden="true" style=${fill}></span>
            </div>
        `;
    }
}

customElements.define('ui-progress', UiProgress);
customElements.define('ui-meter', UiMeter);

offer([
    { component: 'progress', moment: 'value', effects: ['glide', 'none'] },
    { component: 'meter', moment: 'value', effects: ['glide', 'none'] },
]);

// The page's own buttons, which move a value so its moment can be seen: an upload by a fifth at a
// time, a check that learns how far it has got and forgets it again, and the storage a meter shows.
const uploads = [0.15, 0.35, 0.55, 0.75, 1];
const upload = document.querySelector<UiProgress>('#upload');

document.querySelector('#advance')?.addEventListener('click', () => {
    if (upload !== null) {
        const at = uploads.indexOf(upload.value ?? 0);
        upload.value = uploads[(at + 1) % uploads.length];
    }
});

const check = document.querySelector<UiProgress>('#check');

document.querySelector('#learn')?.addEventListener('click', () => {
    if (check !== null) {
        check.value = check.value === undefined ? 0.6 : undefined;
        check.label =
            check.value === undefined ? 'Checking the archive' : 'Checked 60% of the archive';
    }
});

const storage = document.querySelector<UiMeter>('#storage');
const used = [0.3, 0.75, 0.95];

document.querySelector('#use')?.addEventListener('click', () => {
    if (storage !== null) {
        const value = used[(used.indexOf(storage.value) + 1) % used.length] ?? 0.3;
        storage.value = value;
        storage.label = `Storage, ${String(Math.round(value * 100))}% used`;
    }
});
