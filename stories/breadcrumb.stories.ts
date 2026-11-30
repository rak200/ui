/**
 * `<ui-breadcrumb>`, one story per thing a reader would go looking for.
 *
 * What the component writes onto the host's links, and why the separators are never heard, is in
 * `docs/breadcrumb.md`, which CI checks and a consumer opens first. This file shows the component;
 * it does not describe it.
 *
 * **The links are the host's**: plain `<a>` elements, in order, the last one the page the reader is
 * on.
 */

// Two lines for one module, and the split is forced: `verbatimModuleSyntax` erases a type-only
// import whole, so a lone `import type` would drop the side effect that registers the elements and
// the tags below would never upgrade.
import '@rak200/ui';
import { html, type TemplateResult } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

interface BreadcrumbArgs {
    label: string;
}

const meta: Meta<BreadcrumbArgs> = {
    title: 'Components/ui-breadcrumb',

    // `argTypes` carry control affordance, not documentation: a name and a control type, so the
    // panel works and nothing more.
    argTypes: {
        label: { control: 'text' },
    },

    args: {
        label: 'Breadcrumb',
    },

    render: ({ label }): TemplateResult => html`
        <ui-breadcrumb label=${label}>
            <a href="#home">Home</a>
            <a href="#clients">Clients</a>
            <a href="#acme">Acme</a>
            <a href="#invoice-4207">Invoice 4207</a>
        </ui-breadcrumb>
    `,
};

export default meta;

/** The ordinary case: four levels, the last the page the reader is on. */
export const Breadcrumb: StoryObj<BreadcrumbArgs> = {};

/** A long trail, named in the page's language, wrapping between its links in a narrow box. */
export const Wrapped: StoryObj<BreadcrumbArgs> = {
    render: (): TemplateResult => html`
        <div lang="pt-BR" style="max-inline-size: 18rem">
            <ui-breadcrumb label="Caminho">
                <a href="#inicio">Início</a>
                <a href="#configuracoes">Configurações</a>
                <a href="#espaco">Espaço de trabalho</a>
                <a href="#integracoes">Integrações com outros sistemas</a>
                <a href="#banco">Banco do Brasil</a>
            </ui-breadcrumb>
        </div>
    `,
};

/** Right to left: the links and their separators run the other way. */
export const RightToLeft: StoryObj<BreadcrumbArgs> = {
    render: (): TemplateResult => html`
        <div dir="rtl" lang="ar">
            <ui-breadcrumb label="مسار التنقل">
                <a href="#home">الرئيسية</a>
                <a href="#clients">العملاء</a>
                <a href="#acme">أكمي</a>
            </ui-breadcrumb>
        </div>
    `,
};
