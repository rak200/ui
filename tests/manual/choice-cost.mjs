/**
 * What a catalogue of effects costs a page to style, and what reading each choice once takes off
 * it, as the components do — RFC 0004's _What a catalogue costs the page_, run.
 *
 * **A step, not a test**, for the reasons `interaction-states.mjs` gives beside it.
 *
 * ## Running it
 *
 * ```sh
 * node tests/manual/choice-cost.mjs chromium firefox
 * ```
 *
 * WebKit runs in the image `motion-selection.mjs` names, the same way.
 *
 * ## Reading it
 *
 * One component for each kind of sheet, a hundred of it laid out hidden and then shown at once,
 * under five sheets in turn: none, the effects it ships, and the whole catalogue its prototype
 * draws, each of the last two both ways of asking. **Read once** is as `choices()` writes it and as
 * the effects ship: the host takes each moment's choice as one property, through the fallback of
 * `var()`, and each effect asks for that name alone. **Asked** is the condition as `query()` writes
 * it, which names a choice or a taste seven times for each effect; a block with a rule on the host
 * itself is asked in both, since a query asks an element's ancestors — S8. Each number is the time
 * to style and lay out the hundred, in milliseconds, the median of five rounds run in turn, every
 * other one backwards.
 *
 * The lines above them say how many conditions each sheet holds; what the sheet of its effects
 * comes to compressed, each choice read once and its comments out; and whether both ways agree:
 * every effect the component ships, chosen on the page, on a region and on the component, for it
 * alone and for every component, as a choice and as a taste, with that effect's name, `none`, a
 * name nobody draws, `initial` and an empty value.
 *
 * ## What it cannot tell you
 *
 * What a page of its own pays, which holds more than one component a hundred times over. The
 * numbers are this machine's; what carries over is how far apart they stand. A card's hold its
 * entrance too, which starts as the hundred are shown.
 */

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { chromium, firefox, webkit } from 'playwright';
import { createServer } from 'vite';

const ENGINES = { chromium, firefox, webkit };

/** One component for each kind of sheet, as a page writes it. */
const COMPONENTS = {
    button: '<ui-button>Save</ui-button>',
    input: '<ui-input label="Name"></ui-input>',
    checkbox: '<ui-checkbox>Remember me</ui-checkbox>',
    card: '<ui-card><h3 slot="header">Title</h3><p>What it holds.</p></ui-card>',
};

/** What a sheet comes to compressed, without its comments and its spare white space. */
const compressed = (text) =>
    gzipSync(text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' '), { level: 9 }).length;

/** Runs in the page: the readings of one component, whose whole catalogue is `drawn`. */
async function read({ name, markup, drawn, count, rounds }) {
    const [{ tokenStyleSheet }, { choices, query }] = await Promise.all([
        import('/src/index.ts'),
        import('/src/motion.ts'),
    ]);
    const tokens = document.createElement('style');
    tokens.textContent = tokenStyleSheet();
    document.head.append(tokens);

    const element = customElements.get(`ui-${name}`);
    const styles = element.elementStyles;
    const effects = styles.filter((style) => style.cssText.includes('--ui-motion-'));
    const inFull = query(name);
    const plain = styles.filter((style) => !effects.includes(style));

    /** `text` with each condition on a choice written again, from its moment and its effect. */
    const rewritten = (text, write) => {
        const opening = /\(style\(--ui-motion-([a-z-]+): *([a-z-]+)\) or /g;
        let out = '';
        let at = 0;

        for (let found = opening.exec(text); found !== null; found = opening.exec(text)) {
            let depth = 0;
            let end = found.index;

            do {
                depth += { '(': 1, ')': -1 }[text[end]] ?? 0;
                end += 1;
            } while (depth > 0);

            out += text.slice(at, found.index) + write(found[1].replace(`${name}-`, ''), found[2]);
            at = opening.lastIndex = end;
        }

        return out + text.slice(at);
    };

    /** The sheet a component ships with each choice asked in full, and none read on the host. */
    const asked = (text) =>
        text
            .replace(/--ui-fx-choice-[a-z-]+: var\([^;]*;/g, '')
            .replace(/style\(--ui-fx-choice-([a-z-]+): ([a-z-]+)\)/g, (condition, own, effect) =>
                inFull(own.replace(`${name}-`, ''), effect),
            );

    /** Whether a selector in the list has the host itself for its subject. */
    const onHost = (selectors) => {
        let bare = selectors;

        // Everything in parentheses, innermost first, so what is left is the selectors' own shape.
        for (let last = ''; last !== bare;) {
            last = bare;
            bare = bare.replace(/\([^()]*\)/g, '');
        }

        return bare.split(',').some((one) => /^\s*:host(:[a-z-]+)*\s*$/.test(one));
    };

    /** The same sheet with each choice read once, but for the rules on the host itself. */
    const once = (text) => {
        const moments = new Set();
        const short = (part) =>
            rewritten(part, (moment, effect) => {
                moments.add(moment);

                return choices(name, [moment]).drawn(moment, effect);
            });
        const hosted = (rule) =>
            rule.selectorText === undefined
                ? [...(rule.cssRules ?? [])].some(hosted)
                : onHost(rule.selectorText);
        const written = (rule) => {
            if (rule instanceof CSSStyleRule || rule.cssRules === undefined || hosted(rule)) {
                return hosted(rule) ? rule.cssText : short(rule.cssText);
            }

            const opens = rule.cssText.indexOf('{');

            return `${short(rule.cssText.slice(0, opens))}{ ${[...rule.cssRules].map(written).join('\n')} }`;
        };
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(text);
        const rules = [...sheet.cssRules].map(written);

        return `:host { ${choices(name, [...moments]).reads} }\n${rules.join('\n')}`;
    };

    const sheet = (text) => {
        const made = new CSSStyleSheet();
        made.replaceSync(text);

        return made;
    };
    const shipped = effects.map((style) => style.cssText).join('\n');
    const whole = rewritten(drawn, inFull);
    const variants = {
        none: plain,
        'shipped, asked': [...plain, sheet(asked(shipped))],
        'shipped, read once': [...plain, sheet(shipped)],
        'catalogue, asked': [...plain, sheet(whole)],
        'catalogue, read once': [...plain, sheet(once(whole))],
    };

    /** The time a number of the component takes to style and lay out, shown at once. */
    const laid = async (adopted) => {
        element.elementStyles = adopted;
        const box = document.createElement('div');
        box.style.display = 'none';
        box.innerHTML = markup.repeat(count);
        document.body.append(box);
        await Promise.all([...box.children].map((one) => one.updateComplete));

        const start = performance.now();
        box.style.display = '';
        box.getBoundingClientRect();
        const time = performance.now() - start;
        box.remove();

        return time;
    };
    const names = Object.keys(variants);
    const times = Object.fromEntries(names.map((variant) => [variant, []]));
    await laid(variants.none);

    for (let round = 0; round < rounds; round += 1) {
        for (const variant of round % 2 === 0 ? names : names.toReversed()) {
            times[variant].push(await laid(variants[variant]));
        }
    }

    element.elementStyles = styles;

    // Both ways of asking, on an element in one instance's shadow root, for every choice.
    const pairs = new Map();
    const counted = { shipped: 0, catalogue: 0 };
    rewritten(asked(shipped), (moment, effect) => {
        counted.shipped += 1;
        pairs.set(`${moment}: ${effect}`, [moment, effect]);

        return '';
    });
    rewritten(whole, () => {
        counted.catalogue += 1;

        return '';
    });
    const region = document.createElement('div');
    region.innerHTML = markup;
    document.body.append(region);
    const host = region.firstElementChild;
    await host.updateComplete;
    const probe = document.createElement('i');
    host.shadowRoot.append(probe);
    host.shadowRoot.adoptedStyleSheets.push(
        sheet(
            [...pairs.values()]
                .map(([moment, effect], index) => {
                    const { drawn: condition, reads } = choices(name, [moment]);

                    return `
:host { ${reads} }
@container ${inFull(moment, effect)} { i { --asked-${index}: yes; } }
@container ${condition(moment, effect)} { i { --once-${index}: yes; } }`;
                })
                .join('\n'),
        ),
    );
    const agreed = { choices: 0, drawn: 0, apart: [] };

    [...pairs.values()].forEach(([moment, effect], index) => {
        for (const target of [document.documentElement, region, host]) {
            for (const property of [
                `--ui-motion-${name}-${moment}`,
                `--ui-motion-${moment}`,
                `--ui-taste-${name}-${moment}`,
                `--ui-taste-${moment}`,
            ]) {
                for (const value of [effect, 'none', 'nobodys', 'initial', ' ']) {
                    target.style.setProperty(property, value);
                    const [asked, once] = ['asked', 'once'].map((way) =>
                        getComputedStyle(probe).getPropertyValue(`--${way}-${index}`),
                    );
                    agreed.choices += 1;
                    agreed.drawn += asked === '' ? 0 : 1;

                    if (asked !== once) {
                        agreed.apart.push(`${target.localName} { ${property}: ${value} }`);
                    }

                    target.style.removeProperty(property);
                }
            }
        }
    });
    region.remove();

    return { counted, agreed, times, sheets: { shipped, catalogue: once(whole) } };
}

const cache = mkdtempSync(join(tmpdir(), 'choice-cost-'));
const server = await createServer({
    root: join(dirname(fileURLToPath(import.meta.url)), '../..'),
    configFile: false,
    logLevel: 'silent',
    cacheDir: cache,
    server: { port: 5180, hmr: false },
});
await server.listen();
const base = server.resolvedUrls.local[0];

try {
    for (const engine of process.argv.slice(2)) {
        const browser = await ENGINES[engine].launch();
        const context = await browser.newContext();
        // The prototype's page adopts its catalogue as it loads, so its sheet is read as it does.
        await context.addInitScript(() => {
            const { replaceSync } = CSSStyleSheet.prototype;
            globalThis.adopted = [];
            CSSStyleSheet.prototype.replaceSync = function (text) {
                globalThis.adopted.push(text);

                return replaceSync.call(this, text);
            };
        });
        await context.route(`${base}blank`, (route) =>
            route.fulfill({
                contentType: 'text/html',
                body: '<!doctype html><title>Blank</title>',
            }),
        );
        console.log(`${engine} ${browser.version()}`);

        for (const [name, markup] of Object.entries(COMPONENTS)) {
            const page = await context.newPage();
            await page.goto(`${base}docs/proposals/0004-motion/${name}/index.html`);
            await page.waitForSelector('[data-choices] label.effect');
            const drawn = await page.evaluate(() => {
                const asks = (text) => text.split('@container').length;

                return globalThis.adopted
                    .filter((text) => !/--ui-motion-[a-z]+-(hover|focus)-/.test(text))
                    .toSorted((one, other) => asks(other) - asks(one))[0];
            });

            await page.goto(`${base}blank`);
            const { counted, agreed, times, sheets } = await page.evaluate(read, {
                name,
                markup,
                drawn,
                count: 100,
                rounds: 5,
            });
            const apart =
                agreed.apart.length === 0 ? 'agree' : `part at ${agreed.apart.join(', ')}`;
            const kilobytes = (sheet) => `${(compressed(sheet) / 1000).toFixed(1)} kB`;
            console.log(
                [
                    `\n  ui-${name}: ${counted.shipped} conditions shipped, ${counted.catalogue} in the catalogue`,
                    `    ${kilobytes(sheets.shipped)} of effects shipped, ${kilobytes(sheets.catalogue)} in the catalogue`,
                    `    both ways ${apart} on ${agreed.choices} choices, ${agreed.drawn} of them drawing the effect`,
                ].join('\n'),
            );

            for (const [variant, all] of Object.entries(times)) {
                const median = all.toSorted((one, other) => one - other)[
                    Math.floor(all.length / 2)
                ];
                console.log(`    ${variant.padEnd(22)}${median.toFixed(1).padStart(6)}`);
            }

            await page.close();
        }

        await browser.close();
        console.log('');
    }
} finally {
    await server.close();
    rmSync(cache, { recursive: true, force: true });
}
