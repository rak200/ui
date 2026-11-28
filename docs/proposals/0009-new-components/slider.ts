/**
 * Step 7's prototype: `<ui-slider>`, a seventh form control. An `<input type="range">` beside its
 * label in one root, joined to the form as every field is; its thumb drawn under both engine
 * families' pseudo-elements and floored at 24px; and the track filled up to the value — through
 * `::-moz-range-progress` in Firefox, and a value the component writes in the other two.
 */
import './frame.js';

import { LitElement, css, html, type TemplateResult } from 'lit';

import { reference } from '../../../src/reference.js';

export class UiSlider extends LitElement {
    static formAssociated = true;

    static override properties = {
        label: { type: String },
        name: { type: String, reflect: true },
        min: { type: Number },
        max: { type: Number },
        step: { type: Number },
        value: { type: Number },
    };

    static override styles = css`
        :host {
            display: grid;
            gap: calc(${reference('--ui-space')} / 2);
            color: ${reference('--ui-color-text')};
            font-family: ${reference('--ui-font')};
        }

        .row {
            display: flex;
            align-items: center;
            gap: ${reference('--ui-space')};
        }

        output {
            min-inline-size: 3ch;
            text-align: end;
            font-variant-numeric: tabular-nums;
        }

        input {
            --track: calc(${reference('--ui-space')} * 0.75);
            --thumb: 24px;

            appearance: none;
            flex: 1;
            block-size: var(--thumb);
            margin: 0;
            background: none;
            cursor: pointer;
        }

        /* Chromium and WebKit: the track carries the fill, up to where the component writes. */
        input::-webkit-slider-runnable-track {
            block-size: var(--track);
            border-radius: 999px;
            background: linear-gradient(
                to var(--toward),
                ${reference('--ui-color-accent')} var(--fill),
                ${reference('--ui-color-surface-muted')} var(--fill)
            );
        }

        input::-webkit-slider-thumb {
            appearance: none;
            inline-size: var(--thumb);
            block-size: var(--thumb);
            margin-block-start: calc((var(--track) - var(--thumb)) / 2);
            border: 2px solid ${reference('--ui-color-accent')};
            border-radius: 50%;
            background: ${reference('--ui-color-surface-raised')};
            box-sizing: border-box;
        }

        /* Firefox: the platform draws the fill itself. */
        input::-moz-range-track {
            block-size: var(--track);
            border-radius: 999px;
            background: ${reference('--ui-color-surface-muted')};
        }

        input::-moz-range-progress {
            block-size: var(--track);
            border-radius: 999px;
            background: ${reference('--ui-color-accent')};
        }

        input::-moz-range-thumb {
            inline-size: var(--thumb);
            block-size: var(--thumb);
            border: 2px solid ${reference('--ui-color-accent')};
            border-radius: 50%;
            background: ${reference('--ui-color-surface-raised')};
            box-sizing: border-box;
        }

        input:focus-visible::-webkit-slider-thumb {
            outline: 2px solid ${reference('--ui-color-focus')};
            outline-offset: 2px;
        }

        input:focus-visible::-moz-range-thumb {
            outline: 2px solid ${reference('--ui-color-focus')};
            outline-offset: 2px;
        }

        @media (forced-colors: active) {
            input::-webkit-slider-runnable-track {
                background: linear-gradient(
                    to var(--toward),
                    Highlight var(--fill),
                    CanvasText var(--fill)
                );
            }
        }
    `;

    /** What the slider sets, which names it. */
    label = '';

    /** The name its value is sent under. Reflected. */
    name = '';

    min = 0;

    max = 100;

    step = 1;

    /** The value it is set to, and sends. */
    value = 50;

    readonly #internals = this.attachInternals();

    override render(): TemplateResult {
        const fill = ((this.value - this.min) / (this.max - this.min || 1)) * 100;
        const toward = this.matches(':dir(rtl)') ? 'left' : 'right';

        return html`
            <label for="control">${this.label}</label>
            <div class="row">
                <input
                    id="control"
                    type="range"
                    min=${this.min}
                    max=${this.max}
                    step=${this.step}
                    .value=${String(this.value)}
                    style="--fill: ${fill}%; --toward: ${toward}"
                    @input=${this.#onInput}
                />
                <output for="control" aria-hidden="true">${this.value}</output>
            </div>
        `;
    }

    override updated(): void {
        this.#internals.setFormValue(String(this.value));
    }

    /** Puts the value back where the form found it. */
    formResetCallback(): void {
        this.value = Number(this.getAttribute('value') ?? 50);
    }

    readonly #onInput = (event: Event): void => {
        this.value = Number((event.target as HTMLInputElement).value);
    };
}

customElements.define('ui-slider', UiSlider);
