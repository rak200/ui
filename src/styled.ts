/**
 * The inline styles a template writes, as the `style` property and never as the attribute.
 *
 * **A page's policy refuses the attribute and leaves the property alone.** Under a content security
 * policy whose `style-src` leaves out `'unsafe-inline'`, the browser ignores every `style`
 * attribute, one written by a script included, and what a script writes through the CSSOM stands.
 * Lit writes `style=${…}` as the attribute, and a `styleMap()` too as it is first drawn: on such a
 * page a progress was empty until its value changed, and a tip's sentence, kept out of sight by its
 * attribute alone, was on the page. #610
 *
 * **Each property is written on every render, by itself.** One there is nothing to say of is an
 * empty string, which takes it off, so nothing is kept from one render to the next. And what
 * anything else wrote on the element stays, as the pointer's lights do, which a whole attribute
 * would have written over.
 *
 * Internal — it is not re-exported from `src/index.ts`.
 */

import { noChange } from 'lit';
import { Directive, directive, type DirectiveResult, type ElementPart } from 'lit/directive.js';

/** The styles to write, by property, a custom one included; an empty string takes one off. */
type Styles = Readonly<Record<string, string>>;

/** Writes the styles it is handed on the element it is placed on. */
class Styled extends Directive {
    /** Nothing, which nothing reads. */
    override render(): void {
        // An element's directive is drawn by update(), which never asks this for anything.
    }

    /** Writes each of the styles, as the template is drawn. */
    override update(part: ElementPart, [styles]: [Styles]): typeof noChange {
        for (const [property, value] of Object.entries(styles)) {
            (part.element as HTMLElement).style.setProperty(property, value);
        }

        return noChange;
    }
}

/** The styles of the element it is written on: `<span ${styled({ 'inline-size': '40%' })}>`. */
export const styled: (styles: Styles) => DirectiveResult = directive(Styled);
