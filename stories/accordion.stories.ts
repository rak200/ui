/**
 * `<ui-accordion>` and `<ui-accordion-item>`, one story per thing a reader would go looking for.
 *
 * When to reach for one, and how its headings are levelled, is in `docs/accordion.md`, which CI
 * checks and a consumer opens first. This file shows the component; it does not describe it.
 *
 * **No story writes a header or a panel.** Each item renders its own heading, button and region
 * into one shadow root, so the markup is the heading's text and the content, slotted.
 */

// Two lines for one module, and the split is forced: `verbatimModuleSyntax` erases a type-only
// import whole, so a lone `import type` would drop the side effect that registers the elements and
// the tags below would never upgrade.
import '@rak200/ui';
import { html, type TemplateResult } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

interface AccordionArgs {
    exclusive: boolean;
}

const meta: Meta<AccordionArgs> = {
    title: 'Components/ui-accordion',

    // `argTypes` carry control affordance, not documentation: a name and a control type, so the
    // panel works and nothing more.
    argTypes: {
        exclusive: { control: 'boolean' },
    },

    args: {
        exclusive: false,
    },

    render: ({ exclusive }): TemplateResult => html`
        <ui-accordion ?exclusive=${exclusive}>
            <ui-accordion-item open>
                <span slot="heading">How do I send an invoice?</span>
                <p>Open it, check the client's address, and press Send.</p>
            </ui-accordion-item>
            <ui-accordion-item>
                <span slot="heading">Can I change one once it is sent?</span>
                <p>No: send a credit note, and then a new invoice.</p>
            </ui-accordion-item>
            <ui-accordion-item>
                <span slot="heading">Where are the old ones kept?</span>
                <p>In the archive, for ten years, as the law asks.</p>
            </ui-accordion-item>
        </ui-accordion>
    `,
};

export default meta;

/** The ordinary case: several items, any number of them open at once. */
export const Accordion: StoryObj<AccordionArgs> = {};

/** One open at most: as an item opens, the accordion closes the one that was. */
export const Exclusive: StoryObj<AccordionArgs> = {
    args: { exclusive: true },
};

/**
 * Headings at the level the page needs: these are a settings page's sections, under its title, so
 * their headings are the second level.
 */
export const Levelled: StoryObj<AccordionArgs> = {
    render: (): TemplateResult => html`
        <ui-accordion exclusive>
            <ui-accordion-item level="2" open>
                <span slot="heading">Personal</span>
                <p>Your name, your address and the language the app speaks.</p>
            </ui-accordion-item>
            <ui-accordion-item level="2">
                <span slot="heading">Business</span>
                <p>The company's name, its tax number and its bank.</p>
            </ui-accordion-item>
            <ui-accordion-item level="2">
                <span slot="heading">Notifications</span>
                <p>What the app tells you by email, and how often.</p>
            </ui-accordion-item>
        </ui-accordion>
    `,
};
