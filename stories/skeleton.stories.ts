/**
 * `<ui-skeleton>`, one story per thing a reader would go looking for.
 *
 * Which region says it is busy, and how a shape is sized, is in `docs/skeleton.md`, which CI checks
 * and a consumer opens first. This file shows the component; it does not describe it.
 *
 * **No story writes an element.** The component draws its own shapes into its shadow root, so the
 * markup is the tag and its attributes.
 */

// Two lines for one module, and the split is forced: `verbatimModuleSyntax` erases a type-only
// import whole, so a lone `import type` would drop the side effect that registers the elements and
// the tags below would never upgrade.
import '@rak200/ui';
import { html, type TemplateResult } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

interface SkeletonArgs {
    shape: 'text' | 'block' | 'circle';
    lines: number;
}

const meta: Meta<SkeletonArgs> = {
    title: 'Components/ui-skeleton',

    // `argTypes` carry control affordance, not documentation: a name and a control type, so the
    // panel works and nothing more.
    argTypes: {
        shape: { control: 'inline-radio', options: ['text', 'block', 'circle'] },
        lines: { control: { type: 'number', min: 1, max: 8, step: 1 } },
    },

    args: {
        shape: 'text',
        lines: 3,
    },

    render: ({ shape, lines }): TemplateResult => html`
        <div
            aria-busy="true"
            aria-label="A paragraph, loading"
            role="group"
            style="max-inline-size: 28rem"
        >
            <ui-skeleton shape=${shape} .lines=${lines}></ui-skeleton>
        </div>
    `,
};

export default meta;

/** The ordinary case: lines of text, in a region that says it is busy. */
export const Skeleton: StoryObj<SkeletonArgs> = {};

/** A card while its content loads: a picture's circle, its lines, and a block for its body. */
export const Card: StoryObj<SkeletonArgs> = {
    render: (): TemplateResult => html`
        <section
            aria-busy="true"
            aria-label="A client, loading"
            style="display: grid; gap: 1rem; max-inline-size: 28rem"
        >
            <div style="display: flex; gap: 1rem; align-items: start">
                <ui-skeleton shape="circle"></ui-skeleton>
                <ui-skeleton lines="3" style="flex: 1"></ui-skeleton>
            </div>
            <ui-skeleton shape="block" style="block-size: 6rem"></ui-skeleton>
        </section>
    `,
};

/** The rows of a list, a line each. */
export const List: StoryObj<SkeletonArgs> = {
    render: (): TemplateResult => html`
        <section
            aria-busy="true"
            aria-label="Invoices, loading"
            style="display: grid; gap: 0.5rem; max-inline-size: 28rem"
        >
            <ui-skeleton></ui-skeleton>
            <ui-skeleton></ui-skeleton>
            <ui-skeleton></ui-skeleton>
        </section>
    `,
};

/** Right to left: the short last line stands at the right, where the text starts. */
export const RightToLeft: StoryObj<SkeletonArgs> = {
    render: (): TemplateResult => html`
        <section
            dir="rtl"
            lang="ar"
            aria-busy="true"
            aria-label="فقرة قيد التحميل"
            style="max-inline-size: 28rem"
        >
            <ui-skeleton lines="3"></ui-skeleton>
        </section>
    `,
};
