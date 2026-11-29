/**
 * `<ui-progress>` and `<ui-meter>`, one story per thing a reader would go looking for.
 *
 * When to reach for which is in `docs/progress.md`, which CI checks and a consumer opens first.
 * This file shows the components; it does not describe them.
 *
 * **No story writes an element.** Each component renders its own `<progress>` or `<meter>` and its
 * own `<label>` into one shadow root, so the markup is the tag and its attributes.
 */

// Two lines for one module, and the split is forced: `verbatimModuleSyntax` erases a type-only
// import whole, so a lone `import type` would drop the side effect that registers the elements and
// the tags below would never upgrade.
import '@rak200/ui';
import { html, type TemplateResult } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

interface ProgressArgs {
    label: string;
    value: number;
    indeterminate: boolean;
}

const meta: Meta<ProgressArgs> = {
    title: 'Components/ui-progress',

    // `argTypes` carry control affordance, not documentation: a name and a control type, so the
    // panel works and nothing more.
    argTypes: {
        label: { control: 'text' },
        value: { control: { type: 'range', min: 0, max: 1, step: 0.05 } },
        indeterminate: { control: 'boolean' },
    },

    args: {
        label: 'Uploading the statements',
        value: 0.4,
        indeterminate: false,
    },

    render: ({ label, value, indeterminate }): TemplateResult => html`
        <ui-progress label=${label} .value=${indeterminate ? null : value}></ui-progress>
    `,
};

export default meta;

/** The ordinary case: how far a task has got, which is one tag and its attributes. */
export const Progress: StoryObj<ProgressArgs> = {};

/**
 * No value, so no telling how much is left: a band crosses the track, and keeps crossing, three
 * times slower, for a reader who asked for less motion.
 */
export const Indeterminate: StoryObj<ProgressArgs> = {
    args: { label: 'Checking the archive', indeterminate: true },
};

/**
 * A spinner: the same element with no value, drawn as a ring beside its label, its stroke an
 * icon's.
 */
export const Spinner: StoryObj<ProgressArgs> = {
    render: (): TemplateResult => html`
        <ui-progress label="Syncing your files" shape="round"></ui-progress>
    `,
};

/**
 * A meter in each region the HTML standard reads off `low`, `high` and `optimum`: the success where
 * the value is best, the warning a region away, the danger at the far end. Each label says what the
 * value means in words, since the colour alone is not enough.
 */
export const Meter: StoryObj<ProgressArgs> = {
    render: (): TemplateResult => html`
        <div style="display: grid; gap: 1rem; max-inline-size: 24rem">
            <ui-meter
                label="Storage, 30% used"
                value="0.3"
                low="0.6"
                high="0.85"
                optimum="0"
            ></ui-meter>
            <ui-meter
                label="Storage, 75% used — filling up"
                value="0.75"
                low="0.6"
                high="0.85"
                optimum="0"
            ></ui-meter>
            <ui-meter
                label="Storage, 95% used — nearly full"
                value="0.95"
                low="0.6"
                high="0.85"
                optimum="0"
            ></ui-meter>
        </div>
    `,
};
