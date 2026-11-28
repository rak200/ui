/**
 * The half every RFC 0009 prototype shares: the token sheet and the shipped themes' sheets, the
 * package's own components, and the frame's controls — the scheme, the theme, the density and the
 * direction a host can choose, each written where a host writes it, on the root element.
 *
 * Proposal material rather than a consumer demo, so it reaches under the barrel. The choices are
 * kept in the browser, so they follow the reader from page to page; where storage is refused, a
 * page starts at the defaults.
 */
import '../../../src/index.js';

import { html, render } from 'lit';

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

/** One of the frame's controls: what it sets, its choices, and how a choice is written. */
interface Control {
    readonly name: string;
    readonly choices: readonly string[];
    readonly write: (choice: string) => void;
}

const root = document.documentElement;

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
];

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

const sheet = document.createElement('style');

sheet.textContent = [tokenStyleSheet(), themeStyleSheet(glass), themeStyleSheet(matrix)].join('\n');
document.head.prepend(sheet);

for (const control of controls) {
    choose(control, saved(control));
}

const here = location.pathname.split('/').pop() ?? '';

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
                        <a href=${page} aria-current=${here === page ? 'page' : 'false'}>${step}</a>
                    `,
                )}
            </nav>
            <div class="controls">
                ${controls.map(
                    (control) => html`
                        <fieldset>
                            <legend>${control.name}</legend>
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
                    `,
                )}
            </div>
        `,
        slot as HTMLElement,
    );
}
