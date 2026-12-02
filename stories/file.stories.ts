/**
 * `<ui-file>`, one story per thing a reader would go looking for.
 *
 * What it sends, keeps and refuses is in `docs/file.md`, which CI checks and a consumer opens
 * first. This file shows the component; it does not describe it.
 *
 * **No story writes an element.** The component renders its own input, its label, the line about
 * dropping and the files it holds into one shadow root, so the markup is the tag and its attributes.
 */

// Two lines for one module, and the split is forced: `verbatimModuleSyntax` erases a type-only
// import whole, so a lone `import type` would drop the side effect that registers the elements and
// the tags below would never upgrade.
import '@rak200/ui';
import { html, type TemplateResult } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

interface FileArgs {
    label: string;
    accept: string;
    multiple: boolean;
}

const meta: Meta<FileArgs> = {
    title: 'Components/ui-file',

    // `argTypes` carry control affordance, not documentation: a name and a control type, so the
    // panel works and nothing more.
    argTypes: {
        label: { control: 'text' },
        accept: { control: 'text' },
        multiple: { control: 'boolean' },
    },

    args: {
        label: 'Receipts',
        accept: 'image/*,.pdf',
        multiple: true,
    },

    render: ({ label, accept, multiple }): TemplateResult => html`
        <div style="max-inline-size: 28rem">
            <ui-file
                label=${label}
                name="receipts"
                accept=${accept}
                ?multiple=${multiple}
            ></ui-file>
        </div>
    `,
};

export default meta;

/** The ordinary case: files chosen or dropped, which is one tag and its attributes. */
export const File: StoryObj<FileArgs> = {};

/** In a form that sends each file under the field's name, and a reset that empties it. */
export const InAForm: StoryObj<FileArgs> = {
    render: (): TemplateResult => html`
        <form style="display: grid; gap: 1rem; max-inline-size: 28rem">
            <ui-file
                label="Receipts"
                name="receipts"
                accept="image/*,.pdf"
                help="Pictures or PDFs, up to 10 MB each."
                multiple
            ></ui-file>
            <div style="display: flex; gap: 0.5rem">
                <ui-button type="submit">Send</ui-button>
                <ui-button type="reset" variant="secondary">Reset</ui-button>
            </div>
        </form>
    `,
};

/** One that takes a single file, one that cannot be used, and one in error. */
export const States: StoryObj<FileArgs> = {
    render: (): TemplateResult => html`
        <div style="display: grid; gap: 1rem; max-inline-size: 28rem">
            <ui-file label="Signed contract" name="contract" accept=".pdf"></ui-file>
            <ui-file label="Statement" name="statement" disabled></ui-file>
            <ui-file
                label="Proof of address"
                name="proof"
                required
                error="A proof of address dated in the last three months is needed."
            ></ui-file>
        </div>
    `,
};

/** Right to left, with the words a reader hears written in the page's language. */
export const RightToLeft: StoryObj<FileArgs> = {
    render: (): TemplateResult => html`
        <div dir="rtl" lang="ar" style="max-inline-size: 28rem">
            <ui-file
                label="المرفقات"
                name="attachments"
                multiple
                remove-label="إزالة"
                drop-text="أو أفلت الملفات هنا."
            ></ui-file>
        </div>
    `,
};
