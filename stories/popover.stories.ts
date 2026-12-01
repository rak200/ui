/**
 * `<ui-popover>`, one story per thing a reader would go looking for.
 *
 * What each `kind` is to a reader, and where the focus goes as the panel opens and closes, is in
 * `docs/popover.md`, which CI checks and a consumer opens first. This file shows the component; it
 * does not describe it.
 *
 * **The trigger's label and the panel's content are the host's**, slotted; the trigger and the
 * panel are the component's.
 */

// Two lines for one module, and the split is forced: `verbatimModuleSyntax` erases a type-only
// import whole, so a lone `import type` would drop the side effect that registers the elements and
// the tags below would never upgrade.
import '@rak200/ui';
import { html, type TemplateResult } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

interface PopoverArgs {
    open: boolean;
}

const meta: Meta<PopoverArgs> = {
    title: 'Components/ui-popover',

    // `argTypes` carry control affordance, not documentation: a name and a control type, so the
    // panel works and nothing more.
    argTypes: {
        open: { control: 'boolean' },
    },

    args: {
        open: false,
    },

    render: ({ open }): TemplateResult => html`
        <ui-popover ?open=${open}>
            <span slot="trigger">What is a credit note?</span>
            <p style="margin: 0">
                An invoice that cancels another, in part or in whole. It is sent the way an invoice
                is, and the law keeps it as long.
            </p>
        </ui-popover>
    `,
};

export default meta;

/** The ordinary case: a disclosure, which leaves the focus on its trigger. */
export const Disclosure: StoryObj<PopoverArgs> = {};

/** A dialog that is not modal, named by its trigger, which takes the focus to its first control. */
export const Dialog: StoryObj<PopoverArgs> = {
    render: ({ open }): TemplateResult => html`
        <ui-popover kind="dialog" ?open=${open}>
            <span slot="trigger">Share</span>
            <ui-input label="Email" name="email" type="email"></ui-input>
            <div style="margin-block-start: 0.5rem">
                <ui-button data-ui-density="compact">Send</ui-button>
            </div>
        </ui-popover>
    `,
};

/** Right to left: the panel hangs from the trigger's right edge. */
export const RightToLeft: StoryObj<PopoverArgs> = {
    render: ({ open }): TemplateResult => html`
        <div dir="rtl" lang="ar">
            <ui-popover ?open=${open}>
                <span slot="trigger">ما هو إشعار الدائن؟</span>
                <p style="margin: 0">فاتورة تلغي أخرى، كليًا أو جزئيًا.</p>
            </ui-popover>
        </div>
    `,
};
