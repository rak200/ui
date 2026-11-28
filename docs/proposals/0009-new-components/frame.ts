/**
 * The half every RFC 0009 prototype shares: the token sheet and the shipped themes' sheets, the
 * package's own components, and the frame's controls — the scheme, the theme, the density and the
 * direction a host can choose, each written where a host writes it, on the root element.
 *
 * **And the motion RFC 0013 studies**: the collapse, written out by a control of its own as the
 * playground's is, since a page cannot set the media feature; the tastes RFC 0013's table proposes
 * for the new components' moments, in a block for each theme, as a shipped theme writes its own;
 * and a choice for each moment a page offers, written on the root as a consumer writes one, so a
 * component's effects are drawn under the query a shipped component's are.
 *
 * Proposal material rather than a consumer demo, so it reaches under the barrel. The choices are
 * kept in the browser, so they follow the reader from page to page; where storage is refused, a
 * page starts at the defaults.
 */
import '../../../src/index.js';

import { html, nothing, render, type TemplateResult } from 'lit';

import { kinds, tasteBlock, type Taste } from '../../../src/motion.js';
import { glass, matrix, themeStyleSheet } from '../../../src/theme.js';
import { tokenStyleSheet } from '../../../src/tokens.js';

/** The pages, in the proposal's order, and the step each shows. */
export const pages = [
    ['progress.html', '1', 'ui-progress and ui-meter'],
    ['accordion.html', '2', 'ui-accordion'],
    ['alert.html', '3', 'ui-alert and ui-badge'],
    ['tabs.html', '4', 'ui-tabs'],
    ['breadcrumb.html', '5', 'ui-breadcrumb'],
    ['popover.html', '6', 'ui-popover'],
    ['slider.html', '7', 'ui-slider'],
    ['file.html', '8', 'ui-file'],
    ['skeleton.html', '9', 'ui-skeleton'],
    ['avatar.html', '10', 'ui-avatar'],
    ['stepper.html', '11', 'ui-stepper'],
    ['pagination.html', '12', 'ui-pagination'],
] as const;

/** One moment a page's components answer, and the effects RFC 0013 offers for it. */
export interface Moment {
    /** The component's tag less `ui-`, which names its choice and its taste. */
    readonly component: string;
    /** The moment, as RFC 0013's table names it. */
    readonly moment: string;
    /** The effects offered, each by the name a consumer writes. */
    readonly effects: readonly string[];
}

/**
 * RFC 0013's table, for the moments the pages draw so far: each theme's taste, by component. The
 * default theme's stands under the other two, as its tokens do.
 */
const tastes: Readonly<Record<'default' | 'glass' | 'matrix', Taste>> = {
    default: { components: { progress: { value: 'glide' }, meter: { value: 'glide' } } },
    glass: { components: { progress: { value: 'glide' }, meter: { value: 'glide' } } },
    matrix: { components: { progress: { value: 'glide' }, meter: { value: 'glide' } } },
};

/** One of the frame's controls: what it sets, its choices, and how a choice is written. */
interface Control {
    readonly name: string;
    /** What the control is called on the page, where its name is not. */
    readonly legend?: string;
    readonly choices: readonly string[];
    readonly write: (choice: string) => void;
}

const root = document.documentElement;

/** Where the collapse is written while the frame asks for less motion. */
const collapsed = document.createElement('style');

/**
 * The token sheet's collapse: the rules it keeps for a reader who asked for less motion, read out of
 * the sheet rather than restated, as the playground's control reads them.
 */
function collapse(): string {
    const parsed = new CSSStyleSheet();
    parsed.replaceSync(tokenStyleSheet());

    const rule = [...parsed.cssRules].find(
        (candidate): candidate is CSSMediaRule =>
            candidate instanceof CSSMediaRule &&
            candidate.conditionText === '(prefers-reduced-motion: reduce)',
    );

    return rule === undefined ? '' : [...rule.cssRules].map((inner) => inner.cssText).join('\n');
}

const controls: readonly Control[] = [
    {
        name: 'Scheme',
        choices: ['system', 'light', 'dark'],
        write: (choice) => {
            if (choice === 'system') {
                root.style.removeProperty('color-scheme');
            } else {
                root.style.setProperty('color-scheme', choice);
            }
        },
    },
    {
        name: 'Theme',
        choices: ['default', 'glass', 'matrix'],
        write: (choice) => {
            if (choice === 'default') {
                delete root.dataset['uiTheme'];
            } else {
                root.dataset['uiTheme'] = choice;
            }
        },
    },
    {
        name: 'Density',
        choices: ['comfortable', 'compact'],
        write: (choice) => {
            if (choice === 'compact') {
                root.dataset['uiDensity'] = 'compact';
            } else {
                delete root.dataset['uiDensity'];
            }
        },
    },
    {
        name: 'Direction',
        choices: ['ltr', 'rtl'],
        write: (choice) => {
            root.dir = choice;
        },
    },
    {
        name: 'Motion',
        choices: ['full', 'less'],
        write: (choice) => {
            collapsed.textContent = choice === 'less' ? collapse() : '';
        },
    },
];

/** The moments the page offers, each a control of its own once the page hands it over. */
const moments: Control[] = [];

/** Where a choice is kept between pages. */
function key(control: Control): string {
    return `rfc-0009-prototypes-${control.name.toLowerCase()}`;
}

/** The choice kept for `control`, or its first where none is. */
function saved(control: Control): string {
    try {
        const value = localStorage.getItem(key(control));

        return value !== null && control.choices.includes(value)
            ? value
            : (control.choices[0] ?? '');
    } catch {
        return control.choices[0] ?? '';
    }
}

/** Writes a choice and keeps it. */
function choose(control: Control, choice: string): void {
    control.write(choice);

    try {
        localStorage.setItem(key(control), choice);
    } catch {
        // Storage refused: the choice lasts as long as the page, which is all it needs.
    }
}

/** One control's choices, as radios under its legend. */
function drawn(control: Control): TemplateResult {
    return html`
        <fieldset>
            <legend>${control.legend ?? control.name}</legend>
            ${control.choices.map(
                (choice) => html`
                    <label>
                        <input
                            type="radio"
                            name=${control.name}
                            .checked=${saved(control) === choice}
                            @change=${() => {
                                choose(control, choice);
                            }}
                        />
                        ${choice}
                    </label>
                `,
            )}
        </fieldset>
    `;
}

const here = location.pathname.split('/').pop() ?? '';

/** The frame, into every place a page keeps for it. */
function draw(): void {
    for (const slot of document.querySelectorAll('[data-frame]')) {
        render(
            html`
                <nav aria-label="Prototypes">
                    <a
                        href="index.html"
                        aria-current=${here === 'index.html' || here === '' ? 'page' : 'false'}
                        >All twelve</a
                    >
                    ${pages.map(
                        ([page, step]) => html`
                            <a href=${page} aria-current=${here === page ? 'page' : 'false'}
                                >${step}</a
                            >
                        `,
                    )}
                </nav>
                <div class="controls">${controls.map(drawn)}</div>
                ${
                    moments.length === 0
                        ? nothing
                        : html`<div class="controls" aria-label="Moments" role="group">
                              ${moments.map(drawn)}
                          </div>`
                }
            `,
            slot as HTMLElement,
        );
    }
}

/**
 * Hands the frame the moments a page's components answer. Each is drawn as a control whose first
 * choice, `taste`, writes nothing, so the theme's taste runs, and whose others write the effect on
 * the root, where a consumer choosing for the whole page writes it.
 */
export function offer(offered: readonly Moment[]): void {
    for (const { component, moment, effects } of offered) {
        const property = `${kinds.choice}${component}-${moment}`;
        const control: Control = {
            name: `motion-${component}-${moment}`,
            legend: `${component} · ${moment}`,
            choices: ['taste', ...effects],
            write: (choice) => {
                if (choice === 'taste') {
                    root.style.removeProperty(property);
                } else {
                    root.style.setProperty(property, choice);
                }
            },
        };

        moments.push(control);
        choose(control, saved(control));
    }

    draw();
}

const sheet = document.createElement('style');

sheet.textContent = [
    tokenStyleSheet(),
    themeStyleSheet(glass),
    themeStyleSheet(matrix),
    tasteBlock(':root', tastes.default),
    tasteBlock(`[data-ui-theme='${glass.name}']`, tastes.glass),
    tasteBlock(`[data-ui-theme='${matrix.name}']`, tastes.matrix),
].join('\n');
document.head.prepend(sheet);
sheet.after(collapsed);

for (const control of controls) {
    choose(control, saved(control));
}

draw();
