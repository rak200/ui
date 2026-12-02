/**
 * `<ui-avatar>`, one story per thing a reader would go looking for.
 *
 * What a reader hears of a picture and of the initials standing in for it is in `docs/avatar.md`,
 * which CI checks and a consumer opens first. This file shows the component; it does not describe it.
 *
 * **No story writes an element.** The component renders its own picture or initials into one shadow
 * root, so the markup is the tag and its attributes.
 */

// Two lines for one module, and the split is forced: `verbatimModuleSyntax` erases a type-only
// import whole, so a lone `import type` would drop the side effect that registers the elements and
// the tags below would never upgrade.
import '@rak200/ui';
import { html, type TemplateResult } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

/** A picture drawn in place of a photograph: a figure on a gradient, which loads anywhere. */
const picture = `data:image/svg+xml,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#93c5fd"/><stop offset="1" stop-color="#1d4ed8"/></linearGradient></defs><rect width="64" height="64" fill="url(#g)"/><circle cx="32" cy="25" r="11" fill="#eff6ff"/><path d="M12 60c2-12 10-18 20-18s18 6 20 18z" fill="#eff6ff"/></svg>',
)}`;

/** A picture that fails to load: bytes that are no picture. */
const broken = 'data:image/png;base64,bm90IGEgcGljdHVyZQ==';

interface AvatarArgs {
    name: string;
    size: 'small' | 'medium' | 'large';
}

const meta: Meta<AvatarArgs> = {
    title: 'Components/ui-avatar',

    // `argTypes` carry control affordance, not documentation: a name and a control type, so the
    // panel works and nothing more.
    argTypes: {
        name: { control: 'text' },
        size: { control: 'inline-radio', options: ['small', 'medium', 'large'] },
    },

    args: {
        name: 'Ana Souza',
        size: 'medium',
    },

    render: ({ name, size }): TemplateResult => html`
        <ui-avatar src=${picture} name=${name} size=${size}></ui-avatar>
    `,
};

export default meta;

/** The host's picture, named by the name it is given. */
export const Avatar: StoryObj<AvatarArgs> = {};

/** No picture: the initials of the name, on the accent, named by the name. */
export const Initials: StoryObj<AvatarArgs> = {
    render: ({ name, size }): TemplateResult => html`
        <ui-avatar name=${name} size=${size}></ui-avatar>
    `,
};

/** A picture that fails to load, which the initials stand in for. */
export const Failed: StoryObj<AvatarArgs> = {
    render: (): TemplateResult => html`<ui-avatar src=${broken} name="Carla Dias"></ui-avatar>`,
};

/** The three sizes, each a circle, as pictures and as initials. */
export const Sizes: StoryObj<AvatarArgs> = {
    render: (): TemplateResult => html`
        <div style="display: flex; gap: 1rem; align-items: center">
            <ui-avatar src=${picture} name="Ana Souza" size="small"></ui-avatar>
            <ui-avatar src=${picture} name="Ana Souza"></ui-avatar>
            <ui-avatar src=${picture} name="Ana Souza" size="large"></ui-avatar>
            <ui-avatar name="Bruno Lima" size="small"></ui-avatar>
            <ui-avatar name="Bruno Lima"></ui-avatar>
            <ui-avatar name="Bruno Lima" size="large"></ui-avatar>
        </div>
    `,
};

/** Beside its name, where an empty `alt` keeps a reader from hearing the name twice. */
export const BesideItsName: StoryObj<AvatarArgs> = {
    render: (): TemplateResult => html`
        <p style="display: flex; gap: 0.5rem; align-items: center; margin: 0">
            <ui-avatar name="Ana Souza" alt=""></ui-avatar>
            <span>Ana Souza replied to your invoice.</span>
        </p>
    `,
};
