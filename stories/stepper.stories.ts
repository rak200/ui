/**
 * `<ui-stepper>`, one story per thing a reader would go looking for.
 *
 * What a reader hears of each step, and which words a page writes in its own language, is in
 * `docs/stepper.md`, which CI checks and a consumer opens first. This file shows the component; it
 * does not describe it.
 *
 * **The steps are the page's own elements**, each slotted into a list item of the component's.
 */

// Two lines for one module, and the split is forced: `verbatimModuleSyntax` erases a type-only
// import whole, so a lone `import type` would drop the side effect that registers the elements and
// the tags below would never upgrade.
import '@rak200/ui';
import { html, type TemplateResult } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

interface StepperArgs {
    current: number;
}

const meta: Meta<StepperArgs> = {
    title: 'Components/ui-stepper',

    // `argTypes` carry control affordance, not documentation: a name and a control type, so the
    // panel works and nothing more.
    argTypes: {
        current: { control: { type: 'number', min: 0, max: 5, step: 1 } },
    },

    args: {
        current: 3,
    },

    render: ({ current }): TemplateResult => html`
        <ui-stepper label="Checkout" .current=${current}>
            <span>Cart</span>
            <span>Address</span>
            <span>Payment</span>
            <span>Review</span>
        </ui-stepper>
    `,
};

export default meta;

/** The third of four steps: two done, the one the reader is on, and one to come. */
export const Stepper: StoryObj<StepperArgs> = {};

/** In the page's language, which writes the words a reader hears in its own. */
export const InThePagesLanguage: StoryObj<StepperArgs> = {
    render: (): TemplateResult => html`
        <div lang="pt-BR">
            <ui-stepper label="Cadastro" current="2" done-label="concluído" next-label="a seguir">
                <span>Conta</span>
                <span>Empresa</span>
                <span>Banco</span>
            </ui-stepper>
        </div>
    `,
};

/** Right to left: the steps and the lines between them run the other way. */
export const RightToLeft: StoryObj<StepperArgs> = {
    render: (): TemplateResult => html`
        <div dir="rtl" lang="ar">
            <ui-stepper label="الدفع" current="2" done-label="تم" next-label="قادم">
                <span>السلة</span>
                <span>العنوان</span>
                <span>الدفع</span>
            </ui-stepper>
        </div>
    `,
};
