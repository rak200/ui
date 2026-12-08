/**
 * `<ui-button>`, one story per thing a reader would go looking for.
 *
 * What a variant means and when to reach for it is in `docs/button.md`, which CI checks
 * and a consumer opens first. This file shows the component; it does not describe it.
 */

// Two lines for one module, and the split is forced: `verbatimModuleSyntax` erases a
// type-only import whole, so a lone `import type` would drop the side effect that
// registers the element and the tag below would never upgrade.
import '@rak200/ui';
import type { ButtonVariant } from '@rak200/ui';
import { html, type TemplateResult } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

interface ButtonArgs {
    variant: ButtonVariant;
    disabled: boolean;
    label: string;
}

const meta: Meta<ButtonArgs> = {
    title: 'Components/ui-button',

    // `argTypes` carry control affordance, not documentation: a name and a control type,
    // so the panel works and nothing more. A `description` here would start the second API
    // surface this playground exists without.
    argTypes: {
        variant: { control: 'inline-radio', options: ['primary', 'secondary', 'danger'] },
        disabled: { control: 'boolean' },
        label: { control: 'text' },
    },

    args: { variant: 'primary', disabled: false, label: 'Save' },

    render: ({ variant, disabled, label }): TemplateResult =>
        html`<ui-button variant=${variant} ?disabled=${disabled}>${label}</ui-button>`,
};

export default meta;

/** Full visual weight, for the one action a screen is about. */
export const Primary: StoryObj<ButtonArgs> = {};

/** The weight beside it, for everything that is not that action. */
export const Secondary: StoryObj<ButtonArgs> = {
    args: { variant: 'secondary', label: 'Cancel' },
};

/**
 * A primary's weight in the danger, for an action that cannot be taken back: its own four names,
 * computed from the danger as the primary's are from the accent, and its effects lit in the danger.
 */
export const Danger: StoryObj<ButtonArgs> = {
    args: { variant: 'danger', label: 'Delete' },
};

/**
 * Two toggles, one pressed: a secondary's weight until a click turns one, the selected names while
 * it is, and `aria-pressed` on its own button saying which.
 */
export const Toggle: StoryObj<ButtonArgs> = {
    render: (): TemplateResult => html`
        <div style="display: flex; gap: 0.5rem; align-items: center">
            <ui-button toggle type="button">Bold</ui-button>
            <ui-button toggle pressed type="button">Italic</ui-button>
        </div>
    `,
};

/**
 * Marked `aria-disabled` by the page: drawn and refused as a disabled button is, and still reached
 * by Tab, so the keys show what a tooltip on it says.
 */
export const AriaDisabled: StoryObj<ButtonArgs> = {
    render: (): TemplateResult => html`
        <ui-tooltip>
            <ui-button aria-disabled="true">Save</ui-button>
            <span slot="tip">Saving needs a name first.</span>
        </ui-tooltip>
    `,
};

/**
 * Busy while its task runs: a press is refused and the tab stop kept, as an `aria-disabled`
 * button's is, and after a second the ring of an indeterminate progress takes the label's place,
 * the button keeping its width.
 */
export const Busy: StoryObj<ButtonArgs> = {
    render: (): TemplateResult => html`
        <div style="display: flex; gap: 0.5rem; align-items: center">
            <ui-button busy>Save the report</ui-button>
            <ui-button busy variant="secondary">Export</ui-button>
        </div>
    `,
};

/**
 * Given an address, a link drawn as the button: a primary and a secondary one, and the pages of a
 * pagination, the current one marked as the current page and the one out of reach a disabled
 * button, since a link has no state for it.
 */
export const Link: StoryObj<ButtonArgs> = {
    render: (): TemplateResult => html`
        <div style="display: grid; gap: 1rem; justify-items: start">
            <div style="display: flex; gap: 0.5rem; align-items: center">
                <ui-button href="#report">Open the report</ui-button>
                <ui-button variant="secondary" href="#invoices">All invoices</ui-button>
            </div>
            <nav aria-label="Pages" style="display: flex; gap: 0.5rem; align-items: center">
                <ui-button variant="secondary" disabled>Previous</ui-button>
                <ui-button href="#page-1" current="page">1</ui-button>
                <ui-button variant="secondary" href="#page-2">2</ui-button>
                <ui-button variant="secondary" href="#page-3">3</ui-button>
                <ui-button variant="secondary" href="#page-2">Next</ui-button>
            </nav>
        </div>
    `,
};

/**
 * Refusing interaction, which is a different rendering rather than the same one greyed:
 * the cursor changes with the opacity, and the real `<button>` underneath carries the
 * semantics the platform gives it.
 */
export const Disabled: StoryObj<ButtonArgs> = {
    args: { disabled: true },
};

/**
 * Every weight side by side, for the states a screenshot cannot show.
 *
 * Hover one and press it: the background moves toward the text over
 * `--ui-duration-state`, and the pressed colour lands with no transition at all, because a
 * click is over in about 100ms and an entering transition of 150ms would finish after the
 * finger has left. A reader judging whether the motion is right has to see it run, and
 * that is what this story is for — the other three show a resting button.
 *
 * The disabled story is the control: it takes a pointer and does nothing, which is the
 * `:not(:disabled)` guard rather than an accident of the colours.
 */
export const States: StoryObj<ButtonArgs> = {
    render: (): TemplateResult => html`
        <div style="display: flex; gap: 0.5rem; align-items: center">
            <ui-button>Save</ui-button>
            <ui-button variant="secondary">Cancel</ui-button>
            <ui-button variant="danger">Delete</ui-button>
            <ui-button disabled>Unavailable</ui-button>
        </div>
    `,
};
