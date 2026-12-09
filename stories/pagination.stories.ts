/**
 * `<ui-pagination>`, one story per thing a reader would go looking for.
 *
 * How a page's address is written, what `ui-page` carries and which words a page writes in its own
 * language are in `docs/pagination.md`, which CI checks and a consumer opens first. This file shows
 * the component; it does not describe it.
 *
 * **Every page is a `<ui-button>`**, a link where the story gives an address and a button where it
 * gives none.
 */

// Two lines for one module, and the split is forced: `verbatimModuleSyntax` erases a type-only
// import whole, so a lone `import type` would drop the side effect that registers the elements and
// the tags below would never upgrade.
import '@rak200/ui';
import { html, type TemplateResult } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

interface PaginationArgs {
    pages: number;
    current: number;
}

const meta: Meta<PaginationArgs> = {
    title: 'Components/ui-pagination',

    // `argTypes` carry control affordance, not documentation: a name and a control type, so the
    // panel works and nothing more.
    argTypes: {
        pages: { control: { type: 'number', min: 1, max: 50, step: 1 } },
        current: { control: { type: 'number', min: 1, max: 50, step: 1 } },
    },

    args: {
        pages: 20,
        current: 7,
    },

    render: ({ pages, current }): TemplateResult => html`
        <ui-pagination
            label="Invoices"
            .pages=${pages}
            .current=${current}
            href="#page-{page}"
        ></ui-pagination>
    `,
};

export default meta;

/** Links the host's address builds: twenty pages, the seventh the current one, and the gaps. */
export const Links: StoryObj<PaginationArgs> = {};

/** No address: buttons that announce the page asked for and move to it, for a list a script fills. */
export const Buttons: StoryObj<PaginationArgs> = {
    args: { pages: 12, current: 1 },
    render: ({ pages, current }): TemplateResult => html`
        <ui-pagination label="Results" .pages=${pages} .current=${current}></ui-pagination>
    `,
};

/** Few enough pages that every one is shown, and no gap. */
export const FewPages: StoryObj<PaginationArgs> = {
    args: { pages: 5, current: 3 },
};

/** In the page's language, which writes the words a reader hears in its own. */
export const InThePagesLanguage: StoryObj<PaginationArgs> = {
    render: (): TemplateResult => html`
        <div lang="pt-BR">
            <ui-pagination
                label="Faturas"
                pages="20"
                current="7"
                href="#pagina-{page}"
                page-label="Página {page}"
                previous-label="Anterior"
                next-label="Próxima"
            ></ui-pagination>
        </div>
    `,
};

/** Right to left: the page back on the right, and the list running the other way. */
export const RightToLeft: StoryObj<PaginationArgs> = {
    render: (): TemplateResult => html`
        <div dir="rtl" lang="ar">
            <ui-pagination
                label="الفواتير"
                pages="20"
                current="7"
                href="#page-{page}"
                page-label="صفحة {page}"
                previous-label="السابق"
                next-label="التالي"
            ></ui-pagination>
        </div>
    `,
};
