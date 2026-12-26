import { LitElement, html, type TemplateResult } from 'lit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { styled } from '../src/styled.js';

/** An element that draws a span with the styles it is given. */
class Drawn extends LitElement {
    static override readonly properties = { styles: { attribute: false } };

    styles: Readonly<Record<string, string>> = {};

    override render(): TemplateResult {
        return html`<span ${styled(this.styles)}></span>`;
    }
}

customElements.define('test-drawn', Drawn);

/** One of them on the page, drawn with `styles`, and its span. */
async function mount(styles: Readonly<Record<string, string>>): Promise<[Drawn, HTMLSpanElement]> {
    const element = document.createElement('test-drawn') as Drawn;

    element.styles = styles;
    document.body.append(element);
    await element.updateComplete;

    const span = element.renderRoot.querySelector('span');

    if (span === null) {
        throw new Error('no span in the fixture');
    }

    return [element, span];
}

afterEach(() => {
    vi.restoreAllMocks();
    document.body.replaceChildren();
});

describe('styled()', () => {
    it('writes every style it is handed, a custom property among them', async () => {
        const [, { style }] = await mount({ 'inline-size': '40px', '--ui-fx-part': '0.4' });

        expect(style.inlineSize).toBe('40px');
        expect(style.getPropertyValue('--ui-fx-part')).toBe('0.4');
    });

    it('writes no attribute, which a page can refuse, as it is first drawn or after', async () => {
        const writes = vi.spyOn(Element.prototype, 'setAttribute');
        const [element] = await mount({ 'inline-size': '40px' });

        element.styles = { 'inline-size': '60px' };
        await element.updateComplete;

        expect(writes.mock.calls.filter(([name]) => name === 'style')).toEqual([]);
    });

    it('writes each again as the template is drawn again, and takes off an empty one', async () => {
        const [element, { style }] = await mount({ 'inline-size': '40px', 'block-size': '9px' });

        element.styles = { 'inline-size': '60px', 'block-size': '' };
        await element.updateComplete;

        expect([style.inlineSize, style.blockSize]).toEqual(['60px', '']);
    });

    it('leaves what anything else wrote on the element', async () => {
        const [element, { style }] = await mount({ 'inline-size': '40px' });

        style.setProperty('--ui-fx-pointer-x', '12px');
        element.styles = { 'inline-size': '60px' };
        await element.updateComplete;

        expect(style.getPropertyValue('--ui-fx-pointer-x')).toBe('12px');
    });
});
