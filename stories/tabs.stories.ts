/**
 * `<ui-tabs>`, one story per thing a reader would go looking for.
 *
 * How the host's tabs and panels pair up, and what the component writes onto them, is in
 * `docs/tabs.md`, which CI checks and a consumer opens first. This file shows the component; it does
 * not describe it.
 *
 * **The tabs and the panels are the host's**: buttons written `slot="tab"` and elements written
 * `slot="panel"`, matched in order. The roles and the references are the component's to write.
 */

// Two lines for one module, and the split is forced: `verbatimModuleSyntax` erases a type-only
// import whole, so a lone `import type` would drop the side effect that registers the elements and
// the tags below would never upgrade.
import '@rak200/ui';
import { html, type TemplateResult } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

interface TabsArgs {
    selected: number;
}

const meta: Meta<TabsArgs> = {
    title: 'Components/ui-tabs',

    // `argTypes` carry control affordance, not documentation: a name and a control type, so the
    // panel works and nothing more.
    argTypes: {
        selected: { control: { type: 'number', min: 0, max: 2, step: 1 } },
    },

    args: {
        selected: 0,
    },

    render: ({ selected }): TemplateResult => html`
        <ui-tabs label="Account" selected=${selected}>
            <button type="button" slot="tab">Profile</button>
            <button type="button" slot="tab">Billing</button>
            <button type="button" slot="tab">Team</button>
            <div slot="panel"><p>Your name, your photo and the language the app speaks.</p></div>
            <div slot="panel">
                <p>The card you pay with, and every invoice the app has sent you.</p>
            </div>
            <div slot="panel">
                <p>Who works in the workspace, and the seats left on your plan.</p>
            </div>
        </ui-tabs>
    `,
};

export default meta;

/** The ordinary case: three tabs over three panels, the first selected. */
export const Tabs: StoryObj<TabsArgs> = {};

/** Another tab selected by the page, which says nothing as it does. */
export const Selected: StoryObj<TabsArgs> = {
    args: { selected: 1 },
};

/** Right to left: the arrows turn with the text, and the mark runs into the frame as it did. */
export const RightToLeft: StoryObj<TabsArgs> = {
    render: (): TemplateResult => html`
        <div dir="rtl" lang="ar">
            <ui-tabs label="الحساب">
                <button type="button" slot="tab">الملف</button>
                <button type="button" slot="tab">الفواتير</button>
                <div slot="panel"><p>اسمك وصورتك.</p></div>
                <div slot="panel"><p>البطاقة التي تدفع بها.</p></div>
            </ui-tabs>
        </div>
    `,
};
