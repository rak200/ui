/// <reference types="vite/client" />

/**
 * Every example in `docs/`, for the checks that mount them all: read from the pages themselves, every
 * `html` block in each, so a new one is held to each check the day it is written.
 */

/** Every page in `docs/`, as its text. */
const pages = import.meta.glob<string>('../docs/*.md', {
    query: '?raw',
    import: 'default',
    eager: true,
});

/** One `html` block, where it is, and the glyphs it names. */
export interface Example {
    readonly where: string;
    readonly markup: string;
    readonly names: readonly string[];
}

/** Every `html` block in every page, in the order the pages and their blocks come. */
export function examples(): Example[] {
    const found: Example[] = [];

    for (const [path, text] of Object.entries(pages)) {
        let index = 0;

        for (const block of text.matchAll(/```html\n([\s\S]*?)```/g)) {
            index += 1;

            const markup = block[1] ?? '';
            const names = [...markup.matchAll(/<ui-icon\b[^>]*\bname="([^"]+)"/g)].map(
                (name) => name[1] ?? '',
            );

            found.push({
                where: `${path.replace('../docs/', '')}, example ${String(index)}`,
                markup,
                names: [...new Set(names)],
            });
        }
    }

    return found;
}
