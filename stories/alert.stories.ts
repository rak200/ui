/**
 * `<ui-alert>` and `<ui-badge>`, one story per thing a reader would go looking for.
 *
 * When to reach for an alert rather than a toast, and why neither announces itself, is in
 * `docs/alert.md`, which CI checks and a consumer opens first. This file shows the components; it
 * does not describe them.
 */

// Two lines for one module, and the split is forced: `verbatimModuleSyntax` erases a type-only
// import whole, so a lone `import type` would drop the side effect that registers the elements and
// the tags below would never upgrade.
import '@rak200/ui';
import { html, type TemplateResult } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import type { ToastVariant } from '@rak200/ui';

interface AlertArgs {
    variant: ToastVariant;
    message: string;
}

const meta: Meta<AlertArgs> = {
    title: 'Components/ui-alert',

    // `argTypes` carry control affordance, not documentation: a name and a control type, so the
    // panel works and nothing more.
    argTypes: {
        variant: { control: 'select', options: ['info', 'success', 'warning', 'danger'] },
        message: { control: 'text' },
    },

    args: {
        variant: 'info',
        message: 'Invoices you send after the first of March carry the new rate.',
    },

    render: ({ variant, message }): TemplateResult => html`
        <ui-alert variant=${variant}>${message}</ui-alert>
    `,
};

export default meta;

/** The ordinary case: a message that stays where it is put, in the page's flow. */
export const Alert: StoryObj<AlertArgs> = {};

/** Each variant, with a heading, and one with actions after its message. */
export const Variants: StoryObj<AlertArgs> = {
    render: (): TemplateResult => html`
        <div style="display: grid; gap: 1rem; max-inline-size: 40rem">
            <ui-alert>
                <strong slot="heading">The new tax rules start in March</strong>
                Invoices you send after the first carry the new rate.
            </ui-alert>
            <ui-alert variant="success">The bank account is connected.</ui-alert>
            <ui-alert variant="warning">
                <strong slot="heading">Two invoices are due this week</strong>
                Acme and Globex have not paid yet.
                <ui-button slot="actions" variant="secondary">Remind them</ui-button>
            </ui-alert>
            <ui-alert variant="danger">The last import failed, and nothing was saved.</ui-alert>
        </div>
    `,
};

/**
 * Badges beside what they describe: the word carries the meaning and the colour repeats it, and one
 * with no variant is drawn in the muted text.
 */
export const Badges: StoryObj<AlertArgs> = {
    render: (): TemplateResult => html`
        <div style="display: grid; gap: 0.75rem">
            <div style="display: flex; gap: 0.5rem; align-items: center">
                <ui-badge variant="success">Paid</ui-badge>
                <ui-badge variant="warning">Due</ui-badge>
                <ui-badge variant="danger">Overdue</ui-badge>
                <ui-badge variant="info">New</ui-badge>
                <ui-badge>Draft</ui-badge>
            </div>
            <p style="margin: 0">Invoice 4207 <ui-badge variant="danger">Overdue</ui-badge></p>
        </div>
    `,
};
