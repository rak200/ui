/**
 * `<ui-slider>`, one story per thing a reader would go looking for.
 *
 * What it settles and what the form gets is in `docs/slider.md`, which CI checks and a consumer
 * opens first. This file shows the component; it does not describe it.
 *
 * **No story writes an element.** The component renders its own range, its label and its reading
 * into one shadow root, so the markup is the tag and its attributes.
 */

// Two lines for one module, and the split is forced: `verbatimModuleSyntax` erases a type-only
// import whole, so a lone `import type` would drop the side effect that registers the elements and
// the tags below would never upgrade.
import '@rak200/ui';
import { html, type TemplateResult } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

interface SliderArgs {
    label: string;
    value: string;
    min: string;
    max: string;
    step: string;
}

const meta: Meta<SliderArgs> = {
    title: 'Components/ui-slider',

    // `argTypes` carry control affordance, not documentation: a name and a control type, so the
    // panel works and nothing more.
    argTypes: {
        label: { control: 'text' },
        value: { control: 'text' },
        min: { control: 'text' },
        max: { control: 'text' },
        step: { control: 'text' },
    },

    args: {
        label: 'Volume',
        value: '40',
        min: '',
        max: '',
        step: '',
    },

    render: ({ label, value, min, max, step }): TemplateResult => html`
        <div style="max-inline-size: 24rem">
            <ui-slider label=${label} value=${value} min=${min} max=${max} step=${step}></ui-slider>
        </div>
    `,
};

export default meta;

/** The ordinary case: a number along a range, which is one tag and its attributes. */
export const Slider: StoryObj<SliderArgs> = {};

/**
 * Two sliders in a form, one in steps of its own, sent under their names and put back by a reset
 * where the page wrote them.
 */
export const InAForm: StoryObj<SliderArgs> = {
    render: (): TemplateResult => html`
        <form style="display: grid; gap: 1rem; max-inline-size: 24rem">
            <ui-slider label="Brightness" name="brightness" value="40"></ui-slider>
            <ui-slider
                label="Monthly budget, in steps of R$ 50"
                name="budget"
                min="0"
                max="2000"
                step="50"
                value="750"
            ></ui-slider>
            <div style="display: flex; gap: 0.5rem">
                <ui-button type="submit">Save</ui-button>
                <ui-button type="reset" variant="secondary">Reset</ui-button>
            </div>
        </form>
    `,
};

/** With an instruction under it, one that cannot be used, and one in error. */
export const States: StoryObj<SliderArgs> = {
    render: (): TemplateResult => html`
        <div style="display: grid; gap: 1rem; max-inline-size: 24rem">
            <ui-slider
                label="Treble"
                value="30"
                help="Above 80 distorts on small speakers."
            ></ui-slider>
            <ui-slider label="Bass" value="60" disabled></ui-slider>
            <ui-slider
                label="Balance"
                value="90"
                error="Balance this far to one side mutes the other speaker."
            ></ui-slider>
        </div>
    `,
};

/** Right to left: the run up to the value fills from the right, and the reading is at the left. */
export const RightToLeft: StoryObj<SliderArgs> = {
    render: (): TemplateResult => html`
        <div dir="rtl" lang="ar" style="max-inline-size: 24rem">
            <ui-slider label="مستوى الصوت" value="25"></ui-slider>
        </div>
    `,
};
