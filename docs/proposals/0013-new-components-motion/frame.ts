/**
 * The half every RFC 0013 prototype shares: the token sheet and the shipped themes' sheets, the
 * package's own components, and the frame's controls — the scheme, the theme, the density, the
 * direction and the motion a host can choose, each written where a host writes it, on the root.
 *
 * **The components are the package's, shipped**, and a page draws its proposal on them: the sheet
 * RFC 0013 would have a component carry is adopted into every instance's shadow root, after the
 * component's own sheets, as a shipped component adopts its effects — a stand-in for the component
 * shipping it there, as RFC 0004's prototypes stood in. Each effect is written under the query a
 * shipped component draws under, `query()`, so a choice and a taste reach it as they reach one.
 *
 * **The tastes are RFC 0013's table**, in a block for each theme, as a shipped theme writes its
 * own: the default theme's stands under the other two, as its tokens do. The collapse is written
 * out by a control of its own, as the playground's is, since a page cannot set the media feature;
 * and a choice for each moment a page offers is written on the root, as a consumer choosing for the
 * whole page writes it.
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

/** The pages, in RFC 0009's order, and the components each draws. */
export const pages = [
    ['progress.html', 'ui-progress and ui-meter'],
    ['accordion.html', 'ui-accordion'],
    ['alert.html', 'ui-alert'],
    ['tabs.html', 'ui-tabs'],
    ['breadcrumb.html', 'ui-breadcrumb'],
    ['popover.html', 'ui-popover'],
    ['slider.html', 'ui-slider'],
    ['file.html', 'ui-file'],
    ['skeleton.html', 'ui-skeleton'],
    ['avatar.html', 'ui-avatar'],
    ['stepper.html', 'ui-stepper'],
] as const;

/** One moment a page's components answer, and the effects RFC 0013 offers for it. */
export interface Moment {
    /** The component's tag less `ui-`, which names its choice and its taste. */
    readonly component: string;
    /** The moment, as RFC 0013's table names it. */
    readonly moment: string;
    /** The effects offered, each by the name a consumer writes; `none` is nothing. */
    readonly effects: readonly string[];
}

/**
 * RFC 0013's table: each theme's taste for the new components' moments, by component. A moment a
 * theme leaves out is the default theme's there, and one the table leaves blank is named by none,
 * so the component does what it does today.
 */
const tastes: Readonly<Record<'default' | 'glass' | 'matrix', Taste>> = {
    default: {
        components: {
            popover: { exit: 'fold' },
            alert: { enter: 'fade', exit: 'fade' },
            accordion: { caret: 'flip' },
            tabs: { select: 'glide' },
            progress: { value: 'glide' },
            meter: { value: 'glide' },
            skeleton: { busy: 'shimmer' },
            avatar: { enter: 'fade' },
            stepper: { check: 'draw' },
            file: { enter: 'glow' },
        },
    },
    glass: {
        components: {
            popover: { enter: 'refocus', exit: 'defocus' },
            alert: { enter: 'dissolve', exit: 'dissolve' },
            avatar: { enter: 'refocus' },
        },
    },
    matrix: {
        components: {
            popover: { enter: 'glitch', exit: 'glitch' },
            alert: { enter: 'materialize', exit: 'erode' },
            skeleton: { busy: 'scan' },
            avatar: { enter: 'pop' },
        },
    },
};

/**
 * The tokens RFC 0013's effects read and the token layer has not got, each at the value it would
 * enter at and collapsed as the token sheet collapses its own, by the reader's setting and by the
 * frame's control: a loop that waits, the skeleton's, plays for as long as the wait lasts, and one
 * round under less motion — RFC 0004's rule that a loop's count collapses with its period.
 */
const standIns = {
    rest: ':root { --ui-iteration-wait: infinite; }',
    collapsed: ':root { --ui-iteration-wait: 1; }',
};

/** One of the frame's controls: what it sets, its choices, and how a choice is written. */
interface Control {
    readonly name: string;
    /** What the control is called on the page, where its name is not. */
    readonly label?: string;
    /**
     * The row a moment's control is drawn in: its component, for a moment of the component's own,
     * or the moment of the page it is a part of.
     */
    readonly row?: string;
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

    const rules = rule === undefined ? [] : [...rule.cssRules].map((inner) => inner.cssText);

    return [...rules, standIns.collapsed].join('\n');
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

/** The moments of the page, which a moment's name starts with where it is one of their parts. */
const ofThePage = ['hover', 'focus', 'press'];

/** The moments' controls by the row each is drawn in, the rows in the order the page offered them. */
function rows(): Map<string, Control[]> {
    const grouped = new Map<string, Control[]>();

    for (const control of moments) {
        const row = control.row ?? '';

        grouped.set(row, [...(grouped.get(row) ?? []), control]);
    }

    return grouped;
}

/** Where a choice is kept between pages. */
function key(control: Control): string {
    return `rfc-0013-prototypes-${control.name.toLowerCase()}`;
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

/**
 * One control's choices, as radios in a box of their own, after its name. A group named by a span
 * rather than a fieldset by its legend: WebKit lays a legend out in the box's border, floated or
 * not, where the other two lay it out beside the choices.
 */
function drawn(control: Control): TemplateResult {
    const id = `control-${control.name}`;

    return html`
        <div class="control" role="radiogroup" aria-labelledby=${id}>
            <span class="name" id=${id}>${control.label ?? control.name}</span>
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
        </div>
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
                        >Every page</a
                    >
                    ${pages.map(
                        ([page, components]) => html`
                            <a href=${page} aria-current=${here === page ? 'page' : 'false'}
                                >${components}</a
                            >
                        `,
                    )}
                </nav>
                <div class="controls">${controls.map(drawn)}</div>
                ${
                    moments.length === 0
                        ? nothing
                        : html`<div class="moments" aria-label="Moments" role="group">
                              ${[...rows()].map(
                                  ([row, controls]) => html`
                                      <div role="group" aria-labelledby=${`moments-${row}`}>
                                          <span class="heading" id=${`moments-${row}`}>${row}</span>
                                          <div class="choices">${controls.map(drawn)}</div>
                                      </div>
                                  `,
                              )}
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
 * the root, where a consumer choosing for the whole page writes it, under the property a
 * component's own query reads first.
 *
 * A control is drawn in a row with the others of its kind, each row named once: a component's own
 * moments in the component's row, and a part of a moment of the page — `hover-fill` — in that
 * moment's row, by the part's name.
 */
export function offer(offered: readonly Moment[]): void {
    for (const { component, moment, effects } of offered) {
        const property = `${kinds.choice}${component}-${moment}`;
        const [kind = '', ...part] = moment.split('-');
        const ofPage = ofThePage.includes(kind);
        const control: Control = {
            name: `motion-${component}-${moment}`,
            label: ofPage ? part.join('-') : moment,
            row: ofPage ? kind : component,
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

/**
 * Adopts `css` into the shadow root of every element `tags` names, now and as the page adds more,
 * after the component's own sheets: the sheet RFC 0013 would have the component carry, standing in
 * for the component shipping it there. A component the page adds is styled before its first frame,
 * since a mutation is heard before the page draws again.
 */
export function propose(tags: readonly string[], css: string): void {
    const sheet = new CSSStyleSheet();

    sheet.replaceSync(css);

    const adopt = (): void => {
        for (const element of document.querySelectorAll(tags.join(', '))) {
            const shadow = element.shadowRoot;

            if (shadow !== null && !shadow.adoptedStyleSheets.includes(sheet)) {
                shadow.adoptedStyleSheets = [...shadow.adoptedStyleSheets, sheet];
            }
        }
    };

    void Promise.all(tags.map((tag) => customElements.whenDefined(tag))).then(adopt);
    new MutationObserver(adopt).observe(document.body, { childList: true, subtree: true });
}

/**
 * Adopts `css` into the page itself, after every sheet already there: the rules RFC 0013 would have
 * a component adopt into the tree its host's elements are in, as the table and the card adopt
 * theirs, for an item that is the host's own element — a tab, a breadcrumb's link.
 */
export function proposeOnPage(css: string): void {
    const sheet = new CSSStyleSheet();

    sheet.replaceSync(css);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
}

const sheet = document.createElement('style');

sheet.textContent = [
    tokenStyleSheet(),
    themeStyleSheet(glass),
    themeStyleSheet(matrix),
    standIns.rest,
    `@media (prefers-reduced-motion: reduce) { ${standIns.collapsed} }`,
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
