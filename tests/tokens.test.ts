import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { cdp, userEvent } from 'vitest/browser';
// The playwright provider is what puts `send` on `CDPSession`, and the compiler sees that
// augmentation only if this module is in the program. `vitest.config.js` imports the
// provider, but a JS config file is not — so without this line `cdp().send` is a type
// error and the emulation below cannot be written at all.
import type {} from '@vitest/browser-playwright';
import { LitElement } from 'lit';
import { expectAccessible } from './a11y.js';
import { contrastRatio } from './contrast.js';
import { mountStory } from './stories.js';
import meta, { DarkScheme, Defaults, Derived, YourOwnTheme } from '../stories/tokens.stories.js';
import buttonMeta, { Primary } from '../stories/button.stories.js';
import {
    darkScheme,
    defaults,
    derivedTokens,
    formulas,
    lightOn,
    moreContrast,
    taste,
    tokens,
    tokenStyleSheet,
    type DerivedToken,
    type Token,
} from '../src/tokens.js';
import { reference } from '../src/reference.js';
import { kinds, type Taste } from '../src/motion.js';
import { glass, matrix, themeStyleSheet } from '../src/theme.js';
import { UiAccordion, UiAccordionItem } from '../src/accordion.js';
import { UiAlert, UiBadge } from '../src/alert.js';
import { UiAvatar } from '../src/avatar.js';
import { UiBreadcrumb } from '../src/breadcrumb.js';
import { UiButton } from '../src/button.js';
import { UiCard, rules as cardRules } from '../src/card.js';
import { UiButtonGroup, rules as groupRules } from '../src/group.js';
import { UiCheckbox, UiSwitch } from '../src/checkbox.js';
import { UiDialog } from '../src/dialog.js';
import { UiFile } from '../src/file.js';
import { UiIcon } from '../src/icon.js';
import { UiInput, UiTextarea } from '../src/input.js';
import { UiMenu, rules as menuRules } from '../src/menu.js';
import { UiPagination } from '../src/pagination.js';
import { UiPopover } from '../src/popover.js';
import { UiMeter, UiProgress } from '../src/progress.js';
import { UiRadio, UiRadioGroup } from '../src/radio.js';
import { UiSelect } from '../src/select.js';
import { UiSkeleton } from '../src/skeleton.js';
import { UiSlider } from '../src/slider.js';
import { UiStepper } from '../src/stepper.js';
import { rules as tableRules, UiTable, veils } from '../src/table.js';
import { UiTabs } from '../src/tabs.js';
import { UiToast, UiToaster } from '../src/toast.js';
import { UiTooltip } from '../src/tooltip.js';

afterEach(() => {
    document.body.replaceChildren();
    // The density a test or the playground's control wrote on the root, which would make every
    // test after it compact.
    delete document.documentElement.dataset['uiDensity'];
});

/** The axis `color-scheme` selects. A theme is the other one, and they are independent. */
type Scheme = 'light' | 'dark';

/** Every name this package declares, from either half. */
const declared: readonly string[] = [...tokens, ...derivedTokens];

/** The `var()` names one CSS value refers to — how a formula names its grounds. */
function referenced(value: string): string[] {
    return [...value.matchAll(/var\((--[a-z0-9-]+)/g)].map((match) => match[1] ?? '');
}

/** `tokenStyleSheet()` as the browser parses it, which is the only reader that matters. */
function parsed(): CSSStyleSheet {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(tokenStyleSheet());

    return sheet;
}

function styleRule(rule: CSSRule | undefined): CSSStyleRule {
    if (!(rule instanceof CSSStyleRule)) {
        throw new Error(`expected a style rule, found ${rule?.constructor.name ?? 'nothing'}`);
    }

    return rule;
}

/** What a rule declares, in the order it declares it — names and values, browser-parsed. */
function declarations(rule: CSSStyleRule): Map<string, string> {
    const declarations = new Map<string, string>();

    for (let index = 0; index < rule.style.length; index += 1) {
        const name = rule.style.item(index);

        declarations.set(name, rule.style.getPropertyValue(name).trim());
    }

    return declarations;
}

/** The `:root` block, which is the half a formula must never reach. */
function root(): Map<string, string> {
    return declarations(styleRule(parsed().cssRules[0]));
}

/** The reduced-motion rule beside it. */
function reducedMotion(): CSSMediaRule {
    const rule = parsed().cssRules[1];

    if (!(rule instanceof CSSMediaRule)) {
        throw new Error('the sheet emits no reduced-motion rule');
    }

    return rule;
}

/** The answer to more contrast, after it. */
function moreContrastRule(): CSSMediaRule {
    const rule = parsed().cssRules[2];

    if (!(rule instanceof CSSMediaRule)) {
        throw new Error('the sheet emits no rule for more contrast');
    }

    return rule;
}

/** Tells the browser the reader has asked for more contrast, or that they have not. */
async function askForMoreContrast(more: boolean): Promise<void> {
    await cdp().send('Emulation.setEmulatedMedia', {
        features: more ? [{ name: 'prefers-contrast', value: 'more' }] : [],
    });
}

/**
 * A palette the floors run over: what puts it in force, and what selects it.
 *
 * The default palette is the token sheet alone. A shipped theme adds its own block and the
 * value of `data-ui-theme` that selects it, and every floor runs again under it.
 */
interface Palette {
    readonly name: string;
    /** The stylesheet text that declares it, inserted after the token sheet. */
    readonly sheet: string;
    /** The value of `data-ui-theme` that selects it, if anything has to. */
    readonly theme?: string;
    /** Whether a shadow or a glow lies outside its controls, which the floors read through. */
    readonly glows: boolean;
    /**
     * The page it documents holding over, light and dark, where its raised surfaces let the
     * page through. A palette that lets nothing through leaves it out, and its page is the
     * surface a host paints by default.
     */
    readonly page?: readonly [light: string, dark: string];
}

/** The token sheet alone, which is what a page that selects no theme renders. */
const byDefault: Palette = { name: 'the default palette', sheet: '', glows: false };

/** Every palette this package ships, which is every palette the floors are owed by. */
const palettes: readonly Palette[] = [
    byDefault,
    { name: 'Matrix', sheet: themeStyleSheet(matrix), theme: matrix.name, glows: false },
    // The darkest page Glass holds over in the light scheme and the lightest in the dark,
    // which `docs/theme.md` states as the condition on a host's page — RFC 0003.
    {
        name: 'Glass',
        sheet: themeStyleSheet(glass),
        theme: glass.name,
        glows: false,
        page: ['#cecece', '#363636'],
    },
];

/**
 * What the browser computes for one declaration, with this package's own sheet in force,
 * `scheme` selected and `palette` in force over it.
 *
 * A derived role has no value to read anywhere — only a formula — so resolving one is the
 * only way to check it at all, and the browser is the only thing that can.
 */
function computed(
    property: string,
    value: string,
    scheme: Scheme,
    palette: Palette = byDefault,
): string {
    const style = document.createElement('style');
    style.textContent = tokenStyleSheet() + palette.sheet;

    const host = document.createElement('div');
    host.style.colorScheme = scheme;

    if (palette.theme !== undefined) {
        host.dataset['uiTheme'] = palette.theme;
    }

    const probe = document.createElement('div');
    probe.style.setProperty(property, value);
    host.append(probe);
    document.body.append(style, host);

    try {
        return getComputedStyle(probe).getPropertyValue(property);
    } finally {
        style.remove();
        host.remove();
    }
}

/**
 * A colour the browser has resolved, as six-digit sRGB hex — and as eight, with its opacity,
 * where it lets something through, which no ratio reads: a translucent colour has no
 * contrast until it is laid over something, so a floor that forgot to lay it fails loudly.
 *
 * `color-mix()` computes in oklab and serialises as `oklab(…)`, which is neither something
 * `contrastRatio` can read nor something a hand-written parser should be trusted with. A
 * one-pixel canvas is the browser's own conversion, and the same instrument the proposal
 * measured the derivation with.
 */
function sRGB(colour: string): string {
    const context = document.createElement('canvas').getContext('2d');

    if (context === null) {
        throw new Error('no 2d context, so no colour can be resolved');
    }

    context.fillStyle = colour;
    context.fillRect(0, 0, 1, 1);

    const pixel = context.getImageData(0, 0, 1, 1).data;
    const opacity = pixel[3] ?? 0;
    const channels = [0, 1, 2].map((offset) => (pixel[offset] ?? 0).toString(16).padStart(2, '0'));

    return `#${channels.join('')}${opacity === 255 ? '' : opacity.toString(16).padStart(2, '0')}`;
}

/** A token as a component writes it, resolved in `scheme` under `palette`. */
function painted(token: Token | DerivedToken, scheme: Scheme, palette?: Palette): string {
    return sRGB(computed('background-color', String(reference(token)), scheme, palette));
}

/**
 * `token` as it shows over the opaque `backdrop`: source-over, in sRGB. Its channels are read
 * from the colour made opaque and its opacity apart, because a faint pixel keeps too little of
 * its colour to be un-premultiplied — RFC 0003's instrument for the glass.
 */
function laid(
    token: Token | DerivedToken,
    backdrop: string,
    scheme: Scheme,
    palette: Palette,
): string {
    return layered(String(reference(token)), backdrop, scheme, palette);
}

/** A colour as CSS writes it, `value`, as it shows over the opaque `backdrop` — `laid`'s way. */
function layered(value: string, backdrop: string, scheme: Scheme, palette: Palette): string {
    const colour = sRGB(
        computed('background-color', `rgb(from ${value} r g b / 1)`, scheme, palette),
    );
    const opacity = Number.parseInt(
        sRGB(computed('background-color', value, scheme, palette)).slice(7) || 'ff',
        16,
    );

    return atop(colour, opacity, backdrop);
}

/** An opaque `colour`, drawn at `opacity` out of 255, as it shows over the opaque `backdrop`. */
function atop(colour: string, opacity: number, backdrop: string): string {
    const channel = (offset: number, of: string): number =>
        Number.parseInt(of.slice(offset, offset + 2), 16);
    const channels = [1, 3, 5].map((offset) =>
        Math.round(
            (opacity * channel(offset, colour) + (255 - opacity) * channel(offset, backdrop)) / 255,
        )
            .toString(16)
            .padStart(2, '0'),
    );

    return `#${channels.join('')}`;
}

/**
 * The tint a secondary button takes under the pointer where it is chosen, resolved in `scheme`
 * under `palette`. RFC 0004's tint is an effect, which a choice picks rather than a host retunes,
 * so it is no token: it is read off a button that draws it.
 */
async function tint(scheme: Scheme, palette: Palette): Promise<string> {
    const style = document.createElement('style');
    style.textContent = tokenStyleSheet() + palette.sheet;

    const host = document.createElement('div');
    host.style.colorScheme = scheme;

    if (palette.theme !== undefined) {
        host.dataset['uiTheme'] = palette.theme;
    }

    host.innerHTML = `<ui-button variant="secondary" style="${kinds.choice}hover-fill: tint; --ui-duration-state: 0s">Cancel</ui-button>`;
    document.body.append(style, host);

    try {
        const button = host.querySelector('ui-button');
        await button?.updateComplete;

        const control = button?.shadowRoot?.querySelector('button');

        if (control === null || control === undefined) {
            throw new Error('the button rendered no control');
        }

        await userEvent.hover(control);

        return getComputedStyle(control).backgroundColor;
    } finally {
        style.remove();
        host.remove();
    }
}

/**
 * The sheen a shimmer sweeps across a `variant` button, with any `attributes` besides, resolved in
 * `scheme` under `palette` as the button hands it to the layer that draws it — an effect's, so read
 * off a button rather than a token, as the tint is.
 */
async function sheen(
    scheme: Scheme,
    palette: Palette,
    variant: string,
    attributes = '',
): Promise<string> {
    const style = document.createElement('style');
    style.textContent = tokenStyleSheet() + palette.sheet;

    const host = document.createElement('div');
    host.style.colorScheme = scheme;

    if (palette.theme !== undefined) {
        host.dataset['uiTheme'] = palette.theme;
    }

    host.innerHTML = `<ui-button variant="${variant}" ${attributes} style="${kinds.choice}focus-fill: shimmer">Save</ui-button>`;
    document.body.append(style, host);

    try {
        const button = host.querySelector('ui-button');
        await button?.updateComplete;

        const control = button?.shadowRoot?.querySelector('button');

        if (control === null || control === undefined) {
            throw new Error('the button rendered no control');
        }

        return getComputedStyle(control).getPropertyValue(`${kinds.animated}sheen`);
    } finally {
        style.remove();
        host.remove();
    }
}

/**
 * What `effect` lays under a button's label where the two meet, resolved in `scheme` under `palette`:
 * the scan's band where it is lit, the ripple's circle as it starts and the spotlight where the
 * pointer rests, over the fill, or the bloom's disc as it starts, under it. Read off the effect as a
 * press plays it, which the pointer's arrival plays as it is, on a `variant` button with any
 * `attributes` besides.
 */
async function thrown(
    scheme: Scheme,
    palette: Palette,
    effect: 'scan' | 'ripple' | 'spotlight' | 'bloom',
    variant: string,
    attributes = '',
): Promise<string> {
    const moment = (
        {
            scan: 'press-fill',
            ripple: 'press-fill',
            spotlight: 'hover-fill',
            bloom: 'press-border',
        } as const
    )[effect];
    const near = effect === 'spotlight' ? `${kinds.animated}pointer-near: 1` : '';

    return under(
        scheme,
        palette,
        `<ui-button variant="${variant}" ${attributes} style="${kinds.choice}${moment}: ${effect}; ${near}">Save</ui-button>`,
        (button) => {
            const root = button.shadowRoot;
            const control = root?.querySelector('button');

            control?.dispatchEvent(
                new PointerEvent('pointerdown', { bubbles: true, composed: true, button: 0 }),
            );

            const lit = effect === 'bloom' ? root?.querySelector('.wave') : control;
            const [playing] = lit?.getAnimations({ subtree: true }) ?? [];

            if (lit === null || lit === undefined) {
                throw new Error(`no ${effect} is drawn`);
            }

            // The spotlight is no animation: it is as strong as the pointer is near.
            if (effect !== 'spotlight') {
                if (playing === undefined) {
                    throw new Error(`no ${effect} is playing`);
                }

                playing.pause();
                playing.currentTime = 0;
            }

            const { boxShadow, opacity } = getComputedStyle(lit);
            const { backgroundImage } = getComputedStyle(lit, '::after');
            const [, light] =
                (effect === 'bloom'
                    ? /^([a-z]+\([^)]*\))/.exec(boxShadow)
                    : /^(?:linear-gradient\(rgba\(0, 0, 0, 0\)|radial-gradient\((?:circle|64px) at [^,]+), (.+?\))(?: 0%)?, rgba/.exec(
                          backgroundImage,
                      )) ?? [];

            if (light === undefined) {
                throw new Error(`the ${effect} is drawn another way: ${backgroundImage}`);
            }

            return Promise.resolve(
                effect === 'bloom' ? `rgb(from ${light} r g b / ${opacity})` : light,
            );
        },
    );
}

/**
 * What a line on the edge of a `variant` button is drawn in, with any `attributes` besides, resolved
 * in `scheme` under `palette`: read off the line under it, whose colour every other one takes. With
 * it, the ring the palette lights round that button, where it lights one.
 */
async function lined(
    scheme: Scheme,
    palette: Palette,
    variant: string,
    attributes: string,
): Promise<{ line: string; ring: string | undefined }> {
    return under(
        scheme,
        palette,
        `<ui-button variant="${variant}" ${attributes} style="${kinds.choice}hover-border: underline">Save</ui-button>`,
        (button) => {
            const edge = button.shadowRoot?.querySelector('.edge') ?? null;

            if (edge === null) {
                throw new Error('the button rendered no layer for its edge');
            }

            const { backgroundImage } = getComputedStyle(edge, '::before');
            const [, line] = /^linear-gradient\((.+?\)) 0px, /.exec(backgroundImage) ?? [];

            if (line === undefined) {
                throw new Error(`the line is drawn another way: ${backgroundImage}`);
            }

            const control = button.shadowRoot?.querySelector('button') ?? null;

            if (control === null) {
                throw new Error('the button rendered no control');
            }

            const glow = getComputedStyle(control, '::before').boxShadow;
            const [, ring] = /^([a-z]+\([^)]*\)) 0px 0px 0px 1px/.exec(glow) ?? [];

            if (ring === undefined && glow !== 'none') {
                throw new Error(`the ring is drawn another way: ${glow}`);
            }

            return Promise.resolve({ line, ring });
        },
    );
}

/**
 * What the pointer floods a `variant` button with, with any `attributes` besides, resolved in `scheme`
 * under `palette`: read off the layer the circle is drawn on, since over a fill that lets the page
 * through it is not the hover colour as it is.
 */
async function flooding(
    scheme: Scheme,
    palette: Palette,
    variant: string,
    attributes: string,
): Promise<string> {
    return under(
        scheme,
        palette,
        `<ui-button variant="${variant}" ${attributes} style="${kinds.choice}hover-fill: flood">Save</ui-button>`,
        (button) => {
            const edge = button.shadowRoot?.querySelector('.edge') ?? null;

            if (edge === null) {
                throw new Error('the button rendered no layer for its edge');
            }

            return Promise.resolve(
                getComputedStyle(edge, '::after').getPropertyValue(`${kinds.animated}ink`),
            );
        },
    );
}

/**
 * The colours that go round the edge of a `variant` button, with any `attributes` besides, resolved
 * in `scheme` under `palette`: read off the light the comet runs, which goes through every one.
 */
async function hues(
    scheme: Scheme,
    palette: Palette,
    variant: string,
    attributes: string,
): Promise<readonly string[]> {
    return under(
        scheme,
        palette,
        `<ui-button variant="${variant}" ${attributes} style="${kinds.choice}hover-border: comet">Save</ui-button>`,
        (button) => {
            const edge = button.shadowRoot?.querySelector('.edge') ?? null;

            if (edge === null) {
                throw new Error('the button rendered no layer for its edge');
            }

            const { backgroundImage } = getComputedStyle(edge, '::before');
            const found = backgroundImage.match(/oklch\([^)]*\)/g) ?? [];

            if (found.length < 2) {
                throw new Error(`the light is drawn another way: ${backgroundImage}`);
            }

            return Promise.resolve(found.map((hue) => sRGB(hue.replace(/ \/ [^)]*/, ''))));
        },
    );
}

/**
 * The colours a button's focus ring goes through as it turns round the hue wheel, resolved in
 * `scheme` under `palette`: one every ten degrees, read off a ring held there on its way.
 */
async function ringed(scheme: Scheme, palette: Palette): Promise<readonly string[]> {
    return under(
        scheme,
        palette,
        `<ui-button style="${kinds.choice}focus-ring: rainbow">Save</ui-button>`,
        (button) => {
            const control = button.shadowRoot?.querySelector('button') ?? null;

            control?.focus({ focusVisible: true });

            const turning = control
                ?.getAnimations()
                .find(
                    (animation) =>
                        animation instanceof CSSAnimation &&
                        animation.animationName === 'ui-focus-turn',
                );

            if (control === null || turning === undefined) {
                throw new Error('the ring turns another way');
            }

            turning.pause();

            // It goes round the wheel twice.
            const once = Number(turning.effect?.getComputedTiming().endTime) / 2;

            return Promise.resolve(
                Array.from({ length: 36 }, (_, at) => {
                    turning.currentTime = (once * at) / 36;

                    return sRGB(getComputedStyle(control).outlineColor);
                }),
            );
        },
    );
}

/**
 * Mounts `markup` under `palette` in `scheme`, with the token sheet, hands its one field or drawn
 * control to `read`, and takes it all away again.
 */
async function under<T>(
    scheme: Scheme,
    palette: Palette,
    markup: string,
    read: (field: HTMLElement) => Promise<T>,
): Promise<T> {
    const style = document.createElement('style');
    style.textContent = tokenStyleSheet() + palette.sheet;

    const host = document.createElement('div');
    host.style.colorScheme = scheme;

    if (palette.theme !== undefined) {
        host.dataset['uiTheme'] = palette.theme;
    }

    host.innerHTML = markup;
    document.body.append(style, host);

    try {
        const field = host.querySelector<UiButton | UiInput | UiCheckbox | UiCard | UiToast>(
            'ui-button, ui-input, ui-checkbox, ui-card, ui-toast',
        );

        if (field === null) {
            throw new Error('no button, field, drawn control, card or toast in the markup');
        }

        await field.updateComplete;

        return await read(field);
    } finally {
        style.remove();
        host.remove();
    }
}

/**
 * A `tag`'s label at the focus — the part of it `label` selects — where the accent is chosen for
 * it, resolved in `scheme` under `palette`: an effect's, so read off a component rather than a
 * token, as the tint is.
 */
async function labelled(
    scheme: Scheme,
    palette: Palette,
    tag: 'ui-input' | 'ui-checkbox',
    label: string,
): Promise<string> {
    return under(
        scheme,
        palette,
        `<${tag} label="Name" style="${kinds.choice}focus-label: accent; --ui-duration-effect: 0s"></${tag}>`,
        async (field) => {
            const text = field.shadowRoot?.querySelector(label) ?? null;

            if (text === null) {
                throw new Error(`the ${tag} rendered no label`);
            }

            await userEvent.tab();

            return getComputedStyle(text).color;
        },
    );
}

/**
 * A card's tint under the pointer, where it is chosen, resolved in `scheme` under `palette`: read off
 * its fill's layer rather than a token, as a field's is.
 */
async function cardTint(scheme: Scheme, palette: Palette): Promise<string> {
    return under(
        scheme,
        palette,
        `<ui-card style="${kinds.choice}hover-fill: tint; --ui-duration-state: 0s"><p>Text</p></ui-card>`,
        async (card) => {
            const fill = card.shadowRoot?.querySelector("[data-layer='fill']") ?? null;

            if (fill === null) {
                throw new Error('the card rendered no fill');
            }

            await userEvent.hover(card);

            return getComputedStyle(fill).backgroundColor;
        },
    );
}

/** The middle of the light the pointer brings, out of the `picture` a component draws it as. */
function middle(picture: string): string {
    const light = /^radial-gradient\(64px [^,]+, (.+?), rgba\(0, 0, 0, 0\)\)/.exec(picture)?.[1];

    if (light === undefined) {
        throw new Error(`no light where the pointer is: ${picture}`);
    }

    return light;
}

/**
 * The middle of the light the pointer brings to a secondary button, where the spotlight is chosen,
 * resolved in `scheme` under `palette`: read off the layer under its label, as a field's is off its
 * control.
 */
async function buttonLit(scheme: Scheme, palette: Palette): Promise<string> {
    return under(
        scheme,
        palette,
        `<ui-button variant="secondary" style="${kinds.choice}hover-fill: spotlight">Save</ui-button>`,
        (button) => {
            const control = button.shadowRoot?.querySelector('button') ?? null;

            if (control === null) {
                throw new Error('the button rendered no control');
            }

            control.style.setProperty(`${kinds.animated}pointer-near`, '1');

            return Promise.resolve(middle(getComputedStyle(control, '::after').backgroundImage));
        },
    );
}

/**
 * A field with the pointer on it, where the spotlight is chosen, resolved in `scheme` under
 * `palette`: the middle of the light, read off its control as a card's tint is off its fill, and the
 * colours its placeholder and its prefix take there.
 */
async function fieldLit(
    scheme: Scheme,
    palette: Palette,
): Promise<{ light: string; placeholder: string; prefix: string }> {
    return under(
        scheme,
        palette,
        `<ui-input label="Amount" placeholder="0,00" prefix-text="R$" style="${kinds.choice}hover-fill: spotlight"></ui-input>`,
        (field) => {
            const box = field.shadowRoot?.querySelector<HTMLElement>('.glow') ?? null;
            const control = box?.querySelector('input') ?? null;
            const prefix = box?.querySelector('.affix') ?? null;

            if (box === null || control === null || prefix === null) {
                throw new Error('the field rendered no box round a control and a prefix');
            }

            box.style.setProperty(`${kinds.animated}pointer-near`, '1');

            return Promise.resolve({
                light: middle(getComputedStyle(control).backgroundImage),
                placeholder: sRGB(getComputedStyle(control, '::placeholder').color),
                prefix: sRGB(getComputedStyle(prefix).color),
            });
        },
    );
}

/**
 * A toast of `variant` with the pointer on it, where the spotlight is chosen, resolved in `scheme`
 * under `palette`: the middle of the light, read off its fill's layer, and the colour its icon takes
 * there.
 */
async function toastLit(
    scheme: Scheme,
    palette: Palette,
    variant = 'info',
): Promise<{ light: string; icon: string }> {
    return under(
        scheme,
        palette,
        `<ui-toaster><ui-toast variant="${variant}" duration="0" style="${kinds.choice}hover-fill: spotlight">Text</ui-toast></ui-toaster>`,
        (toast) => {
            const fill = toast.shadowRoot?.querySelector("[data-layer='fill']") ?? null;
            const icon = toast.shadowRoot?.querySelector('.icon') ?? null;

            if (fill === null || icon === null) {
                throw new Error('the toast rendered no fill and no icon');
            }

            toast.style.setProperty(`${kinds.animated}pointer-near`, '1');

            return Promise.resolve({
                light: middle(getComputedStyle(fill).backgroundImage),
                icon: sRGB(getComputedStyle(icon).color),
            });
        },
    );
}

/**
 * The sheen a card sweeps across itself at a focus it holds, where the shimmer is chosen, resolved
 * in `scheme` under `palette`: the middle stop of the sweep read off its focus's fill, as a full
 * control's is read off the control.
 */
async function cardSheen(scheme: Scheme, palette: Palette): Promise<string> {
    return under(
        scheme,
        palette,
        `<ui-card style="${kinds.choice}focus-fill: shimmer"><button>Choose</button></ui-card>`,
        async (card) => {
            const fill = card.shadowRoot?.querySelector("[data-layer='focus-fill']") ?? null;

            if (fill === null) {
                throw new Error('the card rendered no fill for the focus');
            }

            await userEvent.tab();

            const stop = /35%, (.+) 50%, /.exec(getComputedStyle(fill).backgroundImage)?.[1];

            if (stop === undefined) {
                throw new Error('no sheen swept across the card');
            }

            return stop;
        },
    );
}

/**
 * The sheen a shimmer sweeps under a full control's mark, where it is chosen, resolved in `scheme`
 * under `palette`: the middle stop of the sweep read off a checked box at the focus, as the button's
 * is read off a button.
 */
async function markSheen(scheme: Scheme, palette: Palette): Promise<string> {
    return under(
        scheme,
        palette,
        `<ui-checkbox label="Name" checked style="${kinds.choice}focus-fill: shimmer"></ui-checkbox>`,
        async (field) => {
            const control = field.shadowRoot?.querySelector('input') ?? null;

            if (control === null) {
                throw new Error('the checkbox rendered no control');
            }

            await userEvent.tab();

            const stop = /35%, (.+) 50%, /.exec(getComputedStyle(control).backgroundImage)?.[1];

            if (stop === undefined) {
                throw new Error('no sheen swept under the mark');
            }

            return stop;
        },
    );
}

/**
 * A field in error's fill at the start of a flash, where the flash is chosen for it, resolved in
 * `scheme` under `palette`: its first frame held still, read off the field, as the label is.
 */
async function flashed(scheme: Scheme, palette: Palette): Promise<string> {
    return under(
        scheme,
        palette,
        `<ui-input label="Name" error="Wrong." style="${kinds.choice}invalid-fill: flash; --ui-duration-flourish: 10s"></ui-input>`,
        (field) => {
            const control = field.shadowRoot?.querySelector('input') ?? null;
            const flash = control
                ?.getAnimations()
                .find(
                    (animation) =>
                        animation instanceof CSSAnimation && animation.animationName === 'ui-flash',
                );

            if (control === null || flash === undefined) {
                throw new Error('no flash on the field in error');
            }

            flash.pause();
            flash.currentTime = 0;

            return Promise.resolve(getComputedStyle(control).backgroundColor);
        },
    );
}

/**
 * A field's tint under the pointer, where it is chosen, resolved in `scheme` under `palette`: read
 * off a field rather than a token, as the button's is.
 */
async function fieldTint(scheme: Scheme, palette: Palette): Promise<string> {
    return under(
        scheme,
        palette,
        `<ui-input label="Name" style="${kinds.choice}hover-fill: tint; --ui-duration-effect: 0s; --ui-duration-state: 0s"></ui-input>`,
        async (field) => {
            const control = field.shadowRoot?.querySelector('input') ?? null;

            if (control === null) {
                throw new Error('the field rendered no control');
            }

            await userEvent.hover(control);

            return getComputedStyle(control).backgroundColor;
        },
    );
}

/**
 * The halo a field's text takes while a light passes under it, resolved in `scheme` under
 * `palette`: read off a field while its sheen sweeps, as the first ring of its text's shadow.
 */
async function haloed(scheme: Scheme, palette: Palette): Promise<string> {
    return under(
        scheme,
        palette,
        `<ui-input label="Name" style="${kinds.choice}focus-fill: shimmer; --ui-duration-loop: 10s"></ui-input>`,
        async (field) => {
            const control = field.shadowRoot?.querySelector('input') ?? null;

            if (control === null) {
                throw new Error('the field rendered no control');
            }

            await userEvent.tab();

            const ring = /^(.+?\)) 0px 0px 1px,/.exec(getComputedStyle(control).textShadow)?.[1];

            if (ring === undefined) {
                throw new Error('no halo round the text while the sheen sweeps');
            }

            return ring;
        },
    );
}

/** The page under a palette: the one it documents holding over, or the surface a host paints. */
function page(palette: Palette, scheme: Scheme): string {
    return (
        palette.page?.[scheme === 'light' ? 0 : 1] ?? painted('--ui-color-surface', scheme, palette)
    );
}

/** A raised surface as a reader sees it, laid over that page. */
function raised(palette: Palette, scheme: Scheme): string {
    return laid('--ui-color-surface-raised', page(palette, scheme), scheme, palette);
}

/**
 * What lies beside a control, outside its boundary: the page, or a raised surface over it —
 * the same colour wherever a raised surface is opaque. A floor read against what is beside
 * a control holds against both.
 */
function outside(palette: Palette, scheme: Scheme): readonly string[] {
    return [page(palette, scheme), raised(palette, scheme)];
}

/**
 * A fill as a reader sees it, over each thing a control can rest on — which is the fill's own
 * colour wherever it is opaque.
 */
function over(token: Token | DerivedToken, palette: Palette, scheme: Scheme): readonly string[] {
    return outside(palette, scheme).map((beside) => laid(token, beside, scheme, palette));
}

/**
 * A boundary's contrast, read on whichever side of it is higher: against the fill it closes
 * in, or against what lies beside it outside. RFC 0003 decided that either reaching 3:1 is
 * enough — the eye takes a border and what is laid against it for one line.
 */
function eitherSide(edge: string, inside: string, beside: string): number {
    return Math.max(contrastRatio(edge, inside), contrastRatio(edge, beside));
}

/** The channels of a resolved colour, for a question about hue rather than about luminance. */
function channels(hex: string): { red: number; green: number; blue: number } {
    const [red, green, blue] = [1, 3, 5].map((offset) =>
        Number.parseInt(hex.slice(offset, offset + 2), 16),
    );

    return { red: red ?? 0, green: green ?? 0, blue: blue ?? 0 };
}

/** Tells the browser what the reader has asked for, which no API in the page can. */
async function askForLessMotion(reduce: boolean): Promise<void> {
    await cdp().send('Emulation.setEmulatedMedia', {
        features: reduce ? [{ name: 'prefers-reduced-motion', value: 'reduce' }] : [],
    });
}

describe('tokens', () => {
    it('gives every declared token a default', () => {
        for (const token of tokens) {
            expect(defaults[token], token).toMatch(/\S/);
        }
    });

    it('names every token under the --ui- prefix', () => {
        for (const token of tokens) {
            expect(token.startsWith('--ui-'), token).toBe(true);
        }
    });

    it('declares no token twice', () => {
        expect(new Set(tokens).size).toBe(tokens.length);
    });
});

describe('derivedTokens', () => {
    it('names every derived token under the --ui- prefix, and declares none twice', () => {
        for (const token of derivedTokens) {
            expect(token.startsWith('--ui-'), token).toBe(true);
        }

        expect(new Set(derivedTokens).size).toBe(derivedTokens.length);
    });

    it('shares no name with the ground half, which would be a value and a formula at once', () => {
        for (const token of derivedTokens) {
            expect(tokens as readonly string[], token).not.toContain(token);
        }
    });

    it('gives every derived token a formula', () => {
        for (const token of derivedTokens) {
            expect(formulas[token], token).toMatch(/\S/);
        }
    });

    it('builds every formula out of grounds that exist, and out of at least one', () => {
        // The failure this catches is a typo — `var(--ui-color-surfase)` mixes against
        // nothing, and CSS says so by rendering nothing rather than by complaining. The
        // second half is what stops the loop passing over a formula that names nothing.
        for (const [token, formula] of Object.entries(formulas)) {
            expect(referenced(formula).length, token).toBeGreaterThan(0);

            for (const name of referenced(formula)) {
                expect(tokens as readonly string[], `${token} → ${name}`).toContain(name);
            }
        }
    });

    it('gives every ground inside a formula its own default', () => {
        // A formula only ever runs as the fallback of a name nobody declared, which is
        // exactly the page that inserted no `:root` block. A bare `var(--ui-color-text)`
        // there is invalid at computed-value time and takes the whole mix down with it,
        // so the declaration is dropped rather than falling back to anything.
        for (const [token, formula] of Object.entries(formulas)) {
            for (const found of formula.matchAll(/var\((--ui-[a-z0-9-]+)(.?)/g)) {
                expect(found[2], `${token} → ${found[1] ?? ''}`).toBe(',');
            }
        }
    });

    it('states the form a formula is composed into, rather than restating the composer', () => {
        expect(formulas['--ui-color-hover']).toBe(
            'color-mix(in oklab, var(--ui-color-text, #1f2937) 16%, var(--ui-color-surface, #ffffff))',
        );
        expect(formulas['--ui-duration-state']).toBe('var(--ui-duration-100, 150ms)');
    });

    it('refers to no derived name from inside a formula, which would be a derivation of one', () => {
        for (const [token, formula] of Object.entries(formulas)) {
            for (const name of referenced(formula)) {
                expect(derivedTokens as readonly string[], `${token} → ${name}`).not.toContain(
                    name,
                );
            }
        }
    });
});

describe('darkScheme', () => {
    it('varies only colours, because light-dark() takes colours', () => {
        // A dark value for `--ui-radius` would emit CSS the browser discards, silently.
        for (const name of Object.keys(darkScheme)) {
            expect(name.startsWith('--ui-color-'), name).toBe(true);
        }
    });

    it('names only tokens that exist', () => {
        for (const name of Object.keys(darkScheme)) {
            expect(tokens, name).toContain(name);
        }
    });

    it('never repeats a light value, which would be a scheme that does not vary', () => {
        for (const [name, value] of Object.entries(darkScheme)) {
            expect(value, name).not.toBe(defaults[name as Token]);
        }
    });
});

describe('tokenStyleSheet', () => {
    it('emits a :root block holding every ground token and the scheme axis, and nothing else', () => {
        expect([...root().keys()]).toEqual(['color-scheme', ...tokens]);
    });

    it('states the form of each declaration, rather than comparing it to itself', () => {
        const sheet = tokenStyleSheet();

        // Asserting `${token}: ${defaults[token]}` would compare the output against the
        // very constant that produced it — a check no change of value can ever fail. The
        // emitted form is the thing worth stating.
        expect(sheet).toContain('  --ui-radius: 0.375rem;');
        expect(sheet).toContain('  --ui-color-surface: light-dark(#ffffff, #111827);');
        expect(sheet).toContain('  --ui-duration-100: 150ms;');
        // The compact density's two, at the values RFC 0008 settled.
        expect(sheet).toContain('  --ui-space-compact: 0.375rem;');
        expect(sheet).toContain('  --ui-text-compact: 0.875em;');
    });

    it('declares the scheme axis, which no token can carry', () => {
        expect(root().get('color-scheme')).toBe('light dark');
    });

    it('pairs a token with its dark value, and only where one exists', () => {
        const declarations = root();

        for (const token of tokens) {
            const dark = darkScheme[token];
            const expected =
                dark === undefined ? defaults[token] : `light-dark(${defaults[token]}, ${dark})`;

            expect(declarations.get(token), token).toBe(expected);
        }
    });

    it('never lets a formula reach :root, which is the one measured failure of the design', () => {
        // A derivation declared beside its grounds resolves once, there, and freezes — so
        // a dark subtree inherits the light mix and a second theme inherits the first
        // one's. The gate is here rather than in a comment because the broken placement is
        // the first thing anyone will try.
        const declarations = root();

        for (const token of derivedTokens) {
            expect(declarations.has(token), token).toBe(false);
        }

        for (const [token, formula] of Object.entries(formulas)) {
            expect(tokenStyleSheet(), token).not.toContain(formula);
        }
    });

    it("collapses every duration and every loop's count when the reader has asked for less motion", () => {
        const rule = reducedMotion();

        expect(rule.conditionText).toBe('(prefers-reduced-motion: reduce)');

        const collapsed = declarations(styleRule(rule.cssRules[0]));
        const durations = declared.filter((name) => name.startsWith('--ui-duration-'));
        const counts = declared.filter((name) => name.startsWith('--ui-iteration-'));

        // Ground *and* derived, which is the half that is easy to drop: a derived name
        // falls back to its formula only while nobody has declared it, so a host who had
        // tuned `--ui-duration-state` would keep their motion right through the collapse.
        // And the counts, since with its period alone collapsed an infinite loop runs on.
        expect([...collapsed.keys()]).toEqual(
            declared.filter((name) => durations.includes(name) || counts.includes(name)),
        );
        expect(durations.length).toBeGreaterThan(1);
        expect(counts.length).toBeGreaterThan(0);
    });

    it('collapses to a duration that is short but not zero', () => {
        for (const [name, value] of declarations(styleRule(reducedMotion().cssRules[0]))) {
            if (name.startsWith('--ui-duration-')) {
                const seconds = Number.parseFloat(computed('transition-duration', value, 'light'));

                expect(seconds, name).toBeGreaterThan(0);
                expect(seconds, name).toBeLessThan(0.001);
            }
        }
    });

    it("collapses a loop's count to one round, which reads as one", () => {
        for (const [name, value] of declarations(styleRule(reducedMotion().cssRules[0]))) {
            if (name.startsWith('--ui-iteration-')) {
                // As written, for a script that reads the count off the page: an empty value
                // runs one round too, the count's initial value being one, and reads as nothing.
                expect(value, name).toBe('1');
                expect(computed('animation-iteration-count', value, 'light'), name).toBe('1');
            }
        }
    });

    it('parses as CSS the browser actually applies', () => {
        expect(parsed().cssRules.length).toBe(6);
    });

    it("writes the default theme's taste after them, at :root under :where(), the page's first", () => {
        // After them, so the three rules above keep their places; under :where(), so a host's
        // rule for a taste outweighs it wherever that rule is written.
        const rule = styleRule(parsed().cssRules[3]);

        expect(rule.selectorText).toBe(':where(:root)');
        expect([...declarations(rule)]).toEqual([
            ...Object.entries(taste.page ?? {}).map(([moment, effect]) => [
                `${kinds.taste}${moment}`,
                effect,
            ]),
            // Then each component's own, under its tag.
            ...Object.entries(taste.components ?? {}).flatMap(([component, moments]) =>
                Object.entries(moments).map(([moment, effect]) => [
                    `${kinds.taste}${component}-${moment}`,
                    effect,
                ]),
            ),
        ]);
    });

    it('writes the compact density last, the space on every region and the text on the outermost', () => {
        // Both under :where(), so a host's own rule outweighs either, as the taste's block is;
        // and both on <body> where the region is the root, so `rem` stays where it is.
        const space = styleRule(parsed().cssRules[4]);
        const text = styleRule(parsed().cssRules[5]);

        expect(space.selectorText).toBe(
            ':where([data-ui-density="compact"]:not(:root), :root[data-ui-density="compact"] > body)',
        );
        expect([...declarations(space)]).toEqual([
            ['--ui-space', 'var(--ui-space-compact, 0.375rem)'],
        ]);
        expect(text.selectorText).toBe(
            ':where([data-ui-density="compact"]:not(:root, [data-ui-density="compact"] *), :root[data-ui-density="compact"] > body)',
        );
        expect([...declarations(text)]).toEqual([['font-size', 'var(--ui-text-compact, 0.875em)']]);
    });

    it("takes the button's, the fields', the drawn controls', the card's, the toast's and the tooltip's effects as the default theme's taste, the package's motion", () => {
        expect(taste).toEqual({
            page: {
                'hover-fill': 'highlight',
                'hover-shadow': 'raise',
                'focus-move': 'lift',
                'focus-shadow': 'raise',
                'focus-ring': 'glide',
                'focus-label': 'accent',
                'press-move': 'squish',
                'press-shadow': 'sink',
                'invalid-border': 'pulse',
                'invalid-fill': 'flash',
            },
            components: {
                checkbox: { check: 'draw', 'hover-border': 'none' },
                switch: { check: 'spring', 'hover-border': 'none' },
                radio: { check: 'pop', 'hover-border': 'none' },
                card: { enter: 'fade', exit: 'fade' },
                toast: { enter: 'slide-elastic', exit: 'slide', dwell: 'ring' },
                toaster: { stack: 'spring' },
                tooltip: { enter: 'rise', exit: 'sink', next: 'glide' },
                menu: { enter: 'cascade', exit: 'fold', caret: 'flip' },
                select: { enter: 'cascade', exit: 'fold', caret: 'flip' },
                icon: { enter: 'draw', hover: 'glow' },
                table: { hover: 'highlight', enter: 'glow' },
            },
        });
    });

    it('answers more contrast with every name the answer moves, both schemes in one value', () => {
        const rule = moreContrastRule();

        expect(rule.conditionText).toBe('(prefers-contrast: more)');

        const answered = declarations(styleRule(rule.cssRules[0]));

        expect([...answered.keys()]).toEqual(Object.keys(moreContrast));
        expect(answered.get('--ui-color-surface')).toBe('light-dark(#ffffff, #000000)');
    });

    it('answers it with values rather than formulas, so nothing it declares can freeze', () => {
        // Derived names declared at :root, which is legal for a value and the measured
        // failure for a formula: a formula would resolve once, there, against the grounds
        // in force at :root.
        for (const [token, value] of declarations(styleRule(moreContrastRule().cssRules[0]))) {
            expect(value, token).not.toContain('var(');
        }
    });

    it('leaves the outcome colours out of it, because a grey error is not an error', () => {
        for (const token of [
            '--ui-color-danger',
            '--ui-color-success',
            '--ui-color-warning',
            '--ui-color-info',
        ] as const) {
            expect(moreContrast[token], token).toBeUndefined();
        }
    });

    it('emits one declaration per line, because a host reads this output as well as parses it', () => {
        // The browser is indifferent to where the newlines are, so every assertion above
        // this one passes with the whole block on a single line. It is pasted into a page
        // by hand and read there, which is the property no CSSOM check can see.
        const lines = tokenStyleSheet().split('\n');
        const collapsed = declared.filter(
            (name) => name.startsWith('--ui-duration-') || name.startsWith('--ui-iteration-'),
        );

        for (const line of lines) {
            expect(line.split(';').length, line).toBeLessThanOrEqual(2);
        }

        // `:root {`, the scheme axis, one line per token, `}`; a blank line; the media
        // rule, its own `:root {`, one line per name it collapses, and the two closing braces; a
        // blank line, and the contrast rule laid out the same way; a blank line, and the
        // taste's block, its selector, one line per moment — the page's and each component's —
        // and its brace; and the density's two rules, each after a blank line, with its
        // selector, its one declaration and its brace.
        expect(lines.length).toBe(
            tokens.length +
                collapsed.length +
                Object.keys(moreContrast).length +
                13 +
                Object.keys(taste.page ?? {}).length +
                Object.values(taste.components ?? {}).reduce(
                    (count, moments) => count + Object.keys(moments).length,
                    0,
                ) +
                3 +
                2 * 4,
        );
    });
});

/**
 * Reduced motion is honoured in the token layer, once, and nothing in a component knows.
 *
 * That is the argument for motion being tokens rather than literals, and it is stronger
 * than the theming one: a hardcoded `150ms` is not merely un-overridable, it is an
 * accessibility defect every component would have to fix on its own.
 */
describe('the reduced-motion collapse, as the browser applies it', () => {
    afterEach(async () => {
        await askForLessMotion(false);
    });

    it('takes the time out of a component-facing duration', async () => {
        const state = String(reference('--ui-duration-state'));

        expect(computed('transition-duration', state, 'light'), 'before').toBe('0.15s');

        await askForLessMotion(true);

        const collapsed = Number.parseFloat(computed('transition-duration', state, 'light'));

        expect(collapsed, 'collapsed').toBeLessThan(0.001);
        expect(collapsed, 'and not to zero').toBeGreaterThan(0);
    });

    it('leaves a transition that still fires its end event, which zero does not', async () => {
        // Measured: at 0ms the value lands and neither transitionstart nor transitionend
        // ever fires. A component that awaits the end of a transition before removing
        // itself — a dialog, a toast, a menu, a tooltip — would then wait forever, and
        // only for the people who asked for less motion. `0.01ms` is the same code path
        // with the time taken out; zero is a second behaviour nothing announces.
        await askForLessMotion(true);

        const style = document.createElement('style');
        style.textContent = tokenStyleSheet();

        const probe = document.createElement('div');
        probe.style.transitionProperty = 'opacity';
        probe.style.transitionDuration = String(reference('--ui-duration-state'));
        probe.style.opacity = '1';
        document.body.append(style, probe);

        const ended = new Promise<boolean>((resolve) => {
            probe.addEventListener('transitionend', () => {
                resolve(true);
            });
            setTimeout(() => {
                resolve(false);
            }, 2000);
        });

        // The style has to be flushed between appending the element and changing the
        // property, or both values resolve in one frame, no transition is ever started and
        // every duration reports false — including one nobody collapsed.
        expect(getComputedStyle(probe).opacity).toBe('1');
        probe.style.opacity = '0';

        expect(await ended).toBe(true);
    });
});

/**
 * The compact density, RFC 0008's: an attribute on any element, and every component under it
 * answers, with the space at its compact step and the text a step smaller.
 *
 * Each component is measured in three regions of one page: under the attribute, under the two
 * values RFC 0008 settled written by hand, and under neither. Compact is the written region
 * exactly and smaller than neither, unless a floor holds. Heights are compared rather than written
 * down: a control's height is its text's line, and the line is the font's, which is not the same
 * on every system the suite runs on.
 */
describe('the compact density, as the browser applies it', () => {
    /** What each region writes: the attribute, RFC 0008's two values by hand, and nothing. */
    const regions = {
        compact: 'data-ui-density="compact"',
        written: 'style="--ui-space: 0.375rem; font-size: 0.875em"',
        plain: '',
    } as const;

    /** One of the three. */
    type Region = keyof typeof regions;

    /** The token sheet, as a host inserts it. */
    function sheet(): HTMLStyleElement {
        const style = document.createElement('style');
        style.textContent = tokenStyleSheet();

        return style;
    }

    /** The one element `selector` finds under `parent`, so a fixture that lost it fails here. */
    function one(parent: ParentNode, selector: string): HTMLElement {
        const found = parent.querySelector<HTMLElement>(selector);

        if (found === null) {
            throw new Error(`no ${selector} in the fixture`);
        }

        return found;
    }

    /** The element `selector` finds in the shadow root of the one `tag` under `parent`. */
    function within(parent: ParentNode, tag: string, selector: string): HTMLElement {
        const root = one(parent, tag).shadowRoot;

        if (root === null) {
            throw new Error(`${tag} has no shadow root`);
        }

        return one(root, selector);
    }

    /** Every component under `parent`, rendered. */
    async function rendered(parent: ParentNode): Promise<void> {
        for (const element of parent.querySelectorAll('*')) {
            if (element instanceof LitElement) {
                await element.updateComplete;
            }
        }
    }

    /** `markup` in each of the three regions, under the token sheet, with everything rendered. */
    async function mount(markup: string): Promise<Readonly<Record<Region, HTMLElement>>> {
        const page = document.createElement('div');
        page.innerHTML = Object.entries(regions)
            .map(([name, written]) => `<div data-region="${name}" ${written}>${markup}</div>`)
            .join('');
        document.body.append(sheet(), page);
        await rendered(page);

        const region = (name: Region): HTMLElement => one(page, `[data-region="${name}"]`);

        return { compact: region('compact'), written: region('written'), plain: region('plain') };
    }

    /** How tall `element` is drawn. */
    const height = (element: Element): number => element.getBoundingClientRect().height;

    /** A length `element` computes for `property`, in pixels. */
    const length = (element: Element, property: string): number =>
        Number.parseFloat(getComputedStyle(element).getPropertyValue(property));

    /** What `--ui-space` and the text come to at `element`, in pixels. */
    function measures(element: HTMLElement): { space: number; text: number } {
        const probe = document.createElement('div');
        probe.style.paddingTop = 'var(--ui-space)';
        element.append(probe);

        try {
            return { space: length(probe, 'padding-top'), text: length(probe, 'font-size') };
        } finally {
            probe.remove();
        }
    }

    /** An item's height, in the menu `region` holds, open for as long as it takes to read. */
    async function item(region: HTMLElement): Promise<number> {
        const menu = one(region, 'ui-menu') as UiMenu;
        menu.open = true;
        await menu.updateComplete;

        try {
            return height(one(region, 'ui-menu > button'));
        } finally {
            menu.open = false;
            await menu.updateComplete;
        }
    }

    /** The menu both of its cases open. */
    const menu =
        '<ui-menu><span slot="trigger">Actions</span><button type="button">Rename</button></ui-menu>';

    // Each component, by what a reader sees the density move: a control's height, a surface's
    // padding, a tip's ceiling and a glyph's size. The tip and the glyph are the two measures
    // that are no density at all, which RFC 0008 left on the space token and the text.
    it.each([
        [
            'a button',
            '<ui-button>Save</ui-button>',
            (region: HTMLElement) => height(within(region, 'ui-button', 'button')),
        ],
        [
            'a link drawn as a button',
            '<ui-button href="#next">Next</ui-button>',
            (region: HTMLElement) => height(within(region, 'ui-button', 'a')),
        ],
        [
            'an input',
            '<ui-input label="Amount"></ui-input>',
            (region: HTMLElement) => height(within(region, 'ui-input', 'input')),
        ],
        [
            'a textarea',
            '<ui-textarea label="Notes"></ui-textarea>',
            (region: HTMLElement) => height(within(region, 'ui-textarea', 'textarea')),
        ],
        [
            'a select',
            '<ui-select label="Currency"><ui-option value="brl">Real</ui-option></ui-select>',
            (region: HTMLElement) => height(within(region, 'ui-select', 'select')),
        ],
        [
            "a menu's trigger",
            menu,
            (region: HTMLElement) => height(within(region, 'ui-menu', 'button')),
        ],
        ["a menu's item", menu, item],
        [
            "a table's row",
            '<ui-table><table><caption>Invoices</caption><tr><td>1</td></tr></table></ui-table>',
            (region: HTMLElement) => height(one(region, 'tr')),
        ],
        [
            "a card's padding",
            '<ui-card><p>Text</p></ui-card>',
            (region: HTMLElement) => length(one(region, 'ui-card'), 'padding-top'),
        ],
        [
            "a toast's padding",
            '<ui-toaster><ui-toast duration="0">Saved.</ui-toast></ui-toaster>',
            (region: HTMLElement) => length(one(region, 'ui-toast'), 'padding-top'),
        ],
        [
            "a dialog's padding",
            '<ui-dialog><h2 slot="title">Delete</h2><p>This cannot be undone.</p></ui-dialog>',
            (region: HTMLElement) => length(within(region, 'ui-dialog', 'dialog'), 'padding-top'),
        ],
        [
            "a tooltip's ceiling",
            '<ui-tooltip><button type="button">Save</button><span slot="tip">Saves it.</span></ui-tooltip>',
            (region: HTMLElement) => length(one(region, '[slot="tip"]'), 'max-inline-size'),
        ],
        [
            "an accordion's header",
            '<ui-accordion><ui-accordion-item><span slot="heading">Billing</span></ui-accordion-item></ui-accordion>',
            (region: HTMLElement) => height(within(region, 'ui-accordion-item', 'button')),
        ],
        [
            "an accordion's padding",
            '<ui-accordion><ui-accordion-item><span slot="heading">Billing</span></ui-accordion-item></ui-accordion>',
            (region: HTMLElement) => length(one(region, 'ui-accordion'), 'padding-top'),
        ],
        [
            'an avatar',
            '<ui-avatar name="Ana Souza"></ui-avatar>',
            (region: HTMLElement) => one(region, 'ui-avatar').getBoundingClientRect().width,
        ],
        [
            "an alert's padding",
            '<ui-alert>The new rate starts in March.</ui-alert>',
            (region: HTMLElement) => length(one(region, 'ui-alert'), 'padding-top'),
        ],
        [
            "a badge's padding",
            '<ui-badge variant="success">Paid</ui-badge>',
            (region: HTMLElement) => length(one(region, 'ui-badge'), 'padding-left'),
        ],
        [
            "a progress's track",
            '<ui-progress label="Uploading" value="0.4"></ui-progress>',
            (region: HTMLElement) => height(within(region, 'ui-progress', 'progress')),
        ],
        [
            "a meter's track",
            '<ui-meter label="Storage" value="0.3"></ui-meter>',
            (region: HTMLElement) => height(within(region, 'ui-meter', 'meter')),
        ],
        [
            "a file field's box",
            '<ui-file label="Receipts"></ui-file>',
            (region: HTMLElement) => length(within(region, 'ui-file', '.box'), 'padding-top'),
        ],
        [
            "a file field's button",
            '<ui-file label="Receipts"></ui-file>',
            (region: HTMLElement) => height(within(region, 'ui-file', 'input')),
        ],
        [
            "a skeleton's line, which is a line of the text",
            '<ui-skeleton lines="2"></ui-skeleton>',
            (region: HTMLElement) => height(within(region, 'ui-skeleton', '[part="shape"]')),
        ],
        [
            "a skeleton's block",
            '<ui-skeleton shape="block"></ui-skeleton>',
            (region: HTMLElement) => height(one(region, 'ui-skeleton')),
        ],
        [
            "a pagination's page",
            '<ui-pagination pages="20" current="7"></ui-pagination>',
            (region: HTMLElement) => height(within(region, 'ui-pagination', 'ui-button')),
        ],
        [
            "a stepper's mark",
            '<ui-stepper><span>Cart</span><span>Address</span></ui-stepper>',
            (region: HTMLElement) => height(within(region, 'ui-stepper', '.mark')),
        ],
        [
            "a slider's label, over its range",
            '<ui-slider label="Volume"></ui-slider>',
            (region: HTMLElement) => length(within(region, 'ui-slider', '.stack'), 'row-gap'),
        ],
        [
            "a breadcrumb's separator",
            '<ui-breadcrumb><a href="#home">Home</a><a href="#clients">Clients</a></ui-breadcrumb>',
            (region: HTMLElement) =>
                Number.parseFloat(
                    getComputedStyle(within(region, 'ui-breadcrumb', 'li + li'), '::before')
                        .marginInlineStart,
                ),
        ],
        [
            "a popover's trigger",
            '<ui-popover><span slot="trigger">Share</span><p>Copy the link.</p></ui-popover>',
            (region: HTMLElement) => height(within(region, 'ui-popover', 'button')),
        ],
        [
            "a popover's panel",
            '<ui-popover><span slot="trigger">Share</span><p>Copy the link.</p></ui-popover>',
            (region: HTMLElement) =>
                length(within(region, 'ui-popover', '[popover]'), 'padding-top'),
        ],
        [
            'a tab',
            '<ui-tabs label="Account"><button type="button" slot="tab">Profile</button><div slot="panel">Profile</div></ui-tabs>',
            (region: HTMLElement) => height(one(region, '[slot="tab"]')),
        ],
        [
            "a tab panel's frame",
            '<ui-tabs label="Account"><button type="button" slot="tab">Profile</button><div slot="panel">Profile</div></ui-tabs>',
            (region: HTMLElement) => length(within(region, 'ui-tabs', '.frame'), 'padding-top'),
        ],
        // A ring the size of an icon, which the text sizes, as it sizes a glyph.
        [
            'a spinner',
            '<ui-progress label="Syncing" shape="round"></ui-progress>',
            (region: HTMLElement) => height(within(region, 'ui-progress', 'progress')),
        ],
        // A mark of the page's own, so no registry is asked for a glyph it does not hold.
        [
            'an icon',
            '<ui-icon><svg viewBox="0 0 24 24"></svg></ui-icon>',
            (region: HTMLElement) => one(region, 'ui-icon').getBoundingClientRect().width,
        ],
    ] as const)('takes %s down to what the two values give it', async (_, markup, measure) => {
        const { compact, written, plain } = await mount(markup);
        const measured = await measure(compact);

        expect(measured).toBeCloseTo(await measure(written), 1);
        expect(measured).toBeLessThan(await measure(plain));
    });

    it.each([
        ['a checkbox', '<ui-checkbox label="Send a receipt"></ui-checkbox>', 'ui-checkbox'],
        ['a switch', '<ui-switch label="Notify me"></ui-switch>', 'ui-switch'],
        [
            'a radio',
            '<ui-radio-group label="Plan"><ui-radio value="free">Free</ui-radio></ui-radio-group>',
            'ui-radio-group',
        ],
    ] as const)(
        'keeps %s on the 24px floor it stands on, and draws its label closer and smaller',
        async (_, markup, tag) => {
            const { compact, written, plain } = await mount(markup);
            const box = (region: HTMLElement): DOMRect =>
                within(region, tag, 'input').getBoundingClientRect();
            const label = (region: HTMLElement): Element => {
                const found = within(region, tag, 'input').closest('label');

                if (found === null) {
                    throw new Error(`${tag} draws no label round its control`);
                }

                return found;
            };

            expect(box(compact).height).toBe(24);
            expect([box(compact).width, box(compact).height]).toEqual([
                box(plain).width,
                box(plain).height,
            ]);

            for (const property of ['column-gap', 'font-size']) {
                expect(length(label(compact), property), property).toBe(
                    length(label(written), property),
                );
                expect(length(label(compact), property), property).toBeLessThan(
                    length(label(plain), property),
                );
            }
        },
    );

    it('writes the compact space and the smaller text on the region, and nothing outside it', () => {
        document.body.insertAdjacentHTML(
            'beforeend',
            '<div id="inside" data-ui-density="compact"></div><div id="outside"></div>',
        );
        document.body.append(sheet());

        expect(measures(one(document, '#inside'))).toEqual({ space: 6, text: 14 });
        expect(measures(one(document, '#outside'))).toEqual({ space: 8, text: 16 });
    });

    it('takes the text a step down once, however many compact regions it is inside', () => {
        document.body.insertAdjacentHTML(
            'beforeend',
            '<div data-ui-density="compact"><div id="nested" data-ui-density="compact"></div></div>',
        );
        document.body.append(sheet());

        expect(measures(one(document, '#nested'))).toEqual({ space: 6, text: 14 });
    });

    it('spaces a region compact again inside one a host spaced apart', () => {
        // A length in `rem` does not compound, so the space is written on every region.
        document.body.insertAdjacentHTML(
            'beforeend',
            '<div data-ui-density="compact"><div style="--ui-space: 1rem"><div id="again" data-ui-density="compact"></div></div></div>',
        );
        document.body.append(sheet());

        expect(measures(one(document, '#again'))).toEqual({ space: 6, text: 14 });
    });

    it('writes both on <body> when the root says compact, and leaves rem where it was', () => {
        document.documentElement.dataset['uiDensity'] = 'compact';
        document.body.insertAdjacentHTML(
            'beforeend',
            '<div id="page"></div><div id="nested" data-ui-density="compact"></div>',
        );
        document.body.append(sheet());

        const rem = document.createElement('div');
        rem.style.paddingTop = '1rem';
        document.body.append(rem);

        expect(length(document.documentElement, 'font-size'), 'the root').toBe(16);
        expect(length(rem, 'padding-top'), 'a rem').toBe(16);
        expect(measures(one(document, '#page'))).toEqual({ space: 6, text: 14 });
        // A region on a compact page is inside one already, so its text goes no further down.
        expect(measures(one(document, '#nested'))).toEqual({ space: 6, text: 14 });
    });

    it('takes a step down on <body> too, when <body> is the region', () => {
        document.body.dataset['uiDensity'] = 'compact';

        try {
            document.body.insertAdjacentHTML('beforeend', '<div id="page"></div>');
            document.body.append(sheet());

            expect(length(document.documentElement, 'font-size'), 'the root').toBe(16);
            expect(measures(one(document, '#page'))).toEqual({ space: 6, text: 14 });
        } finally {
            delete document.body.dataset['uiDensity'];
        }
    });

    it("lets a host's own rule outweigh it, and retunes it through its two tokens", () => {
        const host = document.createElement('style');
        host.textContent = [
            ':root { --ui-space-compact: 0.25rem; --ui-text-compact: 0.75em; }',
            '.roomy { --ui-space: 1rem; font-size: 20px; }',
        ].join('\n');
        document.body.insertAdjacentHTML(
            'beforeend',
            '<div id="retuned" data-ui-density="compact"></div><div id="roomy" class="roomy" data-ui-density="compact"></div>',
        );
        document.body.append(sheet(), host);

        expect(measures(one(document, '#retuned'))).toEqual({ space: 4, text: 12 });
        expect(measures(one(document, '#roomy'))).toEqual({ space: 16, text: 20 });
    });
});

/**
 * Every `var(--ui-*, fallback)` a component writes used to carry a hand-copied literal,
 * and nothing compared the copies.
 *
 * They all agreed, which is why the duplication looked harmless — it was unchecked rather
 * than broken, and it grew with the component count. Generated from `defaults` and
 * `formulas` by `src/reference.ts`, a fallback can no longer drift; what this block now
 * catches is a component going back to writing one by hand, which is how the copies got
 * here in the first place.
 */
describe('the references components write', () => {
    // Every component, and the list is the assertion: one left out is a component free to
    // hand-write a fallback, which is exactly what this block exists to stop.
    const styles = [
        UiAccordion.styles,
        UiAccordionItem.styles,
        UiAlert.styles,
        UiAvatar.styles,
        UiBadge.styles,
        UiBreadcrumb.styles,
        UiButton.styles,
        UiButtonGroup.styles,
        // The rules the group adopts into the tree its buttons are in, as the table's are.
        groupRules,
        UiCard.styles,
        // The rules the card adopts into the tree its link is in, as the table's are.
        cardRules,
        UiCheckbox.styles,
        UiDialog.styles,
        UiFile.styles,
        UiIcon.styles,
        UiInput.styles,
        UiMenu.styles,
        // The rules the menu adopts into the tree its sections are in, as the table's are.
        menuRules,
        UiMeter.styles,
        UiPagination.styles,
        UiPopover.styles,
        UiProgress.styles,
        UiRadio.styles,
        UiRadioGroup.styles,
        UiSelect.styles,
        UiSkeleton.styles,
        UiSlider.styles,
        UiStepper.styles,
        UiSwitch.styles,
        UiTable.styles,
        // The rules the table adopts into the tree its rows are in, a component's as much as its
        // shadow root's are.
        tableRules,
        UiTabs.styles,
        UiTextarea.styles,
        UiToast.styles,
        UiToaster.styles,
        UiTooltip.styles,
    ]
        .map(String)
        .join('\n');

    /** Every `--ui-` name mentioned anywhere in a component's CSS. */
    const mentioned = [...styles.matchAll(/--ui-[a-z0-9-]+/g)].map((match) => match[0]);

    it('finds them at all, so a passing suite is not an empty loop', () => {
        expect(mentioned.length).toBeGreaterThan(0);
    });

    /**
     * Whether a name is of a kind RFC 0004 declares and no token is: a choice, a taste, or a
     * property an effect animates — `src/motion.ts` says what each is.
     */
    function ofAKind(name: string): boolean {
        return Object.values(kinds).some((prefix) => name.startsWith(prefix));
    }

    it('names only tokens that exist, or names of a kind that is not a token', () => {
        for (const name of mentioned) {
            expect(declared.includes(name) || ofAKind(name), name).toBe(true);
        }
    });

    it('declares three kinds that are not tokens, and nothing else passes as one', () => {
        expect(ofAKind('--ui-motion-hover-fill'), 'a choice').toBe(true);
        expect(ofAKind('--ui-taste-card-hover-move'), 'a taste').toBe(true);
        expect(ofAKind('--ui-fx-pointer-x'), 'an animated property').toBe(true);
        // A near miss of each, and a name nobody declared, which a category refuses too.
        expect(ofAKind('--ui-motions-hover-fill'), 'a near miss').toBe(false);
        expect(ofAKind('--ui-tastes'), 'another').toBe(false);
        expect(ofAKind('--ui-z-100'), 'a name in no kind').toBe(false);
    });

    it('keeps the kinds apart from the tokens, so no token reads as one', () => {
        for (const name of declared) {
            expect(ofAKind(name), name).toBe(false);
        }
    });

    /** A taste's entries: each moment, the effect it names, and the component it is for, if one. */
    function entries(one: Taste | undefined): (readonly [string, string, string?])[] {
        return [
            ...Object.entries(one?.page ?? {}).map(([moment, effect]) => [moment, effect] as const),
            ...Object.entries(one?.components ?? {}).flatMap(([component, moments]) =>
                Object.entries(moments).map(
                    ([moment, effect]) => [moment, effect, component] as const,
                ),
            ),
        ];
    }

    /**
     * Whether some component draws `effect` for `moment`, which is what a taste is read through:
     * inside it, over what its host reads, or on the host itself, over the choice.
     */
    function drawn(moment: string, effect: string): boolean {
        return new RegExp(
            `style\\((${kinds.animated}choice-[a-z]+-|${kinds.choice})${moment}: ${effect}\\)`,
        ).test(styles);
    }

    it('names in a taste only effects some component draws', () => {
        // A taste is read through the queries the components draw under, so an entry no
        // query asks for runs nothing anywhere: a misspelling there costs the effect and says
        // nothing. The default theme's, which every theme's stands on.
        expect(entries(taste).length, 'some taste to check').toBeGreaterThan(0);

        for (const [moment, effect] of entries(taste)) {
            expect(drawn(moment, effect), `${moment}: ${effect}`).toBe(true);
        }
    });

    it("names in a theme's taste what some component draws, or none for what the default's names", () => {
        // A theme's `none` is the one entry that asks for nothing on purpose: the default
        // theme's taste stands under every theme, so taking one of its effects back is the
        // only way a theme does without it. Anywhere the default names nothing it takes
        // nothing back, and is one more name no query reads.
        const themed = [matrix, glass].flatMap((theme) => entries(theme.taste));
        const back = (moment: string, component?: string): boolean =>
            (taste.components?.[component ?? '']?.[moment] ?? taste.page?.[moment]) !== undefined;

        expect(
            themed.filter(([, effect]) => effect === 'none').length,
            'some none to check',
        ).toBeGreaterThan(0);

        for (const [moment, effect, component] of themed) {
            expect(
                drawn(moment, effect) || (effect === 'none' && back(moment, component)),
                `${component ?? 'page'} ${moment}: ${effect}`,
            ).toBe(true);
        }
    });

    it('carries the fallback the layer declares, never a copy of it', () => {
        for (const name of declared) {
            const expected = String(reference(name as Token | DerivedToken));

            for (let at = styles.indexOf(`var(${name},`); at !== -1;) {
                expect(styles.startsWith(expected, at), name).toBe(true);
                at = styles.indexOf(`var(${name},`, at + 1);
            }
        }
    });

    // A step in a scale is a position, and a component that reads one makes the host
    // reverse-engineer which step a button or a card happens to use before they can slow
    // it down or flatten it. Take the purpose out of the styles and the step goes with it:
    // every mention of the ground is inside the purpose's own fallback, which is a
    // reference to the scale rather than a reading of it.
    //
    // A table rather than a case per scale, because the rule is the scale-and-purpose
    // shape itself: whichever category grows a scale next inherits the check by adding a
    // row, and a scale that arrives without a purpose has nothing to add. A step two purposes
    // stand over is mentioned in both their fallbacks, so each is taken out before the step is
    // looked for.
    const purposes = [
        ['--ui-duration-state', '--ui-duration-100'],
        ['--ui-duration-effect', '--ui-duration-200'],
        ['--ui-duration-travel', '--ui-duration-300'],
        ['--ui-duration-flourish', '--ui-duration-400'],
        ['--ui-duration-follow', '--ui-duration-50'],
        ['--ui-duration-enter', '--ui-duration-300'],
        ['--ui-duration-exit', '--ui-duration-200'],
        ['--ui-duration-modal', '--ui-duration-150'],
        ['--ui-duration-overlay', '--ui-duration-200'],
        ['--ui-elevation-raised', '--ui-elevation-100'],
        ['--ui-text-supporting', '--ui-text-100'],
    ] as const;

    it.each(purposes)('reads %s rather than the step under it', (name, step) => {
        const purpose = String(reference(name));
        const over = purposes
            .filter(([, under]) => under === step)
            .map(([each]) => String(reference(each)));

        expect(styles).toContain(purpose);
        expect(over.reduce((text, each) => text.split(each).join(''), styles)).not.toContain(step);
    });
});

/**
 * The browser is the validator, and one table buys two invariants.
 *
 * The suite runs in a real browser, so `CSS.supports` is available and is the same idiom
 * as *parses as CSS the browser actually applies* above. The second invariant is the
 * **lookup failing**: a token matching no prefix has no property to be checked against, so
 * a new name cannot invent a category nobody declared. Together they replace the weakest
 * assertion this layer had — that a default is a non-blank string.
 */
describe('every value is legal for the property its token serves', () => {
    const properties = [
        ['--ui-color-', 'color'],
        ['--ui-duration-', 'transition-duration'],
        ['--ui-iteration-', 'animation-iteration-count'],
        ['--ui-easing-', 'transition-timing-function'],
        ['--ui-radius', 'border-radius'],
        ['--ui-space', 'padding'],
        ['--ui-font', 'font-family'],
        // Two rows rather than one `--ui-icon-` prefix: the pair serves two different
        // properties, and a prefix row would have to pick one of them and stop checking
        // the other.
        ['--ui-icon-size', 'inline-size'],
        ['--ui-icon-stroke', 'stroke-width'],
        ['--ui-elevation-', 'box-shadow'],
        ['--ui-backdrop-', 'backdrop-filter'],
        ['--ui-text-', 'font-size'],
    ] as const;

    function propertyFor(token: string): string {
        const found = properties.find(([prefix]) => token.startsWith(prefix));

        if (found === undefined) {
            throw new Error(`no property declared for ${token} — a token cannot invent a category`);
        }

        return found[1];
    }

    it('declares a property for every name in either half', () => {
        for (const token of declared) {
            expect(() => propertyFor(token), token).not.toThrow();
        }
    });

    it('refuses a name in no declared category', () => {
        // Layering, which is the category `ROADMAP.md` expected the first overlay to bring
        // and it brought none — a modal `<dialog>` is promoted to the top layer, so there
        // is no `z-index` anywhere to name. So this is a name nobody has declared *and*
        // one somebody might, which is the shape this check exists for. It was
        // `--ui-elevation-100` until `ui-card` declared that one.
        expect(() => propertyFor('--ui-z-100')).toThrow(/invent a category/);
    });

    it('accepts every default', () => {
        for (const token of tokens) {
            expect(CSS.supports(propertyFor(token), defaults[token]), token).toBe(true);
        }
    });

    it('accepts every dark value', () => {
        for (const [name, value] of Object.entries(darkScheme)) {
            expect(CSS.supports(propertyFor(name), value), name).toBe(true);
        }
    });

    it('accepts the composed light-dark() the sheet actually emits', () => {
        for (const [name, value] of Object.entries(darkScheme)) {
            const composed = `light-dark(${defaults[name as Token]}, ${value})`;

            expect(CSS.supports('color', composed), name).toBe(true);
        }
    });

    it('resolves every formula to a value of the right kind, which supports() cannot see', () => {
        // A value holding `var()` is valid for *every* property at parse time, so
        // `CSS.supports` says yes to a duration under a colour name and to a typo under
        // either. Resolving it is what discriminates: an unresolvable reference computes
        // to nothing, and a mixed colour computes to a colour.
        for (const token of derivedTokens) {
            const resolved = computed(propertyFor(token), String(reference(token)), 'light');

            expect(resolved, token).toMatch(/\S/);

            // An unresolvable colour computes to transparent, which `sRGB` writes with its
            // opacity; every colour the default palette derives is opaque.
            if (token.startsWith('--ui-color-')) {
                expect(painted(token, 'light'), token).toMatch(/^#[0-9a-f]{6}$/);
            }
        }
    });

    it('rejects the wrong category and a typo, so the check is not vacuous', () => {
        expect(CSS.supports('color', '0.375rem')).toBe(false);
        expect(CSS.supports('color', 'rebeccapurpel')).toBe(false);
        expect(CSS.supports('transition-duration', 'ease-out')).toBe(false);
        expect(CSS.supports('transition-timing-function', '150ms')).toBe(false);
    });
});

/**
 * The accent's label and its two states, over the accents a host could pick.
 *
 * RFC 0003 made the label a derivation so that a host who moves the accent moves the label
 * with it — a claim about every accent rather than about the shipped one, so it is measured
 * over a grid. The proposal swept sixteen steps a channel, 4096 accents, once; the suite
 * keeps eight, 512 with both ends of every channel in, because it runs on every mutant and
 * sixteen took most of a minute.
 */
describe("the accent's label and states, derived", () => {
    /** One accent and what the browser resolved beside it. */
    interface Swept {
        readonly accent: string;
        readonly label: string;
        readonly hover: string;
        readonly pressed: string;
        readonly light: string;
    }

    /** Each scheme's sweep, taken once and read by every test below. */
    const sweeps = new Map<Scheme, Swept[]>();

    /** The five values, resolved by the browser for each accent in `scheme`. */
    function sweep(scheme: Scheme): Swept[] {
        const taken = sweeps.get(scheme);

        if (taken !== undefined) {
            return taken;
        }

        const style = document.createElement('style');
        style.textContent = tokenStyleSheet();

        const host = document.createElement('div');
        host.style.colorScheme = scheme;

        const read = [
            ...(
                [
                    '--ui-color-accent',
                    '--ui-color-accent-contrast',
                    '--ui-color-accent-hover',
                    '--ui-color-accent-pressed',
                ] as const
            ).map((token) => String(reference(token))),
            lightOn('--ui-color-accent'),
        ].map((value) => {
            const probe = document.createElement('div');
            probe.style.backgroundColor = value;
            host.append(probe);

            return (): string => sRGB(getComputedStyle(probe).backgroundColor);
        });
        document.body.append(style, host);

        const steps = [0x00, 0x24, 0x49, 0x6d, 0x92, 0xb6, 0xdb, 0xff];
        const swept: Swept[] = [];

        try {
            for (const red of steps) {
                for (const green of steps) {
                    for (const blue of steps) {
                        const accent = `#${[red, green, blue].map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
                        host.style.setProperty('--ui-color-accent', accent);

                        const [resting, label, hover, pressed, light] = read.map((value) =>
                            value(),
                        );

                        swept.push({
                            accent: resting ?? '',
                            label: label ?? '',
                            hover: hover ?? '',
                            pressed: pressed ?? '',
                            light: light ?? '',
                        });
                    }
                }
            }
        } finally {
            style.remove();
            host.remove();
        }

        sweeps.set(scheme, swept);

        return swept;
    }

    it.each(['light', 'dark'] as const)(
        'gives every accent a label at 4.5:1 or more, in %s',
        (scheme) => {
            const swept = sweep(scheme);

            expect(swept, 'the whole grid').toHaveLength(512);
            expect(
                swept.filter(({ label }) => label !== '#ffffff' && label !== '#000000'),
                'only ever a pole',
            ).toEqual([]);
            expect(
                swept.filter(({ accent, label }) => contrastRatio(label, accent) < 4.5),
                'legible on the accent',
            ).toEqual([]);
            expect(
                swept.filter(
                    ({ label, hover, pressed }) =>
                        contrastRatio(label, hover) < 4.5 || contrastRatio(label, pressed) < 4.5,
                ),
                'and on both of its states',
            ).toEqual([]);
        },
    );

    it.each(['light', 'dark'] as const)('moves every accent but black visibly, in %s', (scheme) => {
        const swept = sweep(scheme);

        // Black has no room toward black and its label is white at 21:1, so it lightens
        // toward the label and stays at 1.03 — under every shape measured, which is why it
        // is named here rather than fixed.
        expect(
            swept
                .filter(({ accent, hover }) => contrastRatio(hover, accent) <= 1.05)
                .map(({ accent }) => accent),
            'the hover',
        ).toEqual(['#000000']);
        expect(
            swept.filter(({ hover, pressed }) => contrastRatio(pressed, hover) <= 1.05),
            'the pressed',
        ).toEqual([]);
    });

    it.each(['light', 'dark'] as const)(
        'lights every accent where it shows, and leaves its label at 4.5:1 or more, in %s',
        (scheme) => {
            const swept = sweep(scheme);
            /** The light over `fill`, as strong as it is or at `most` out of 255. */
            const lit = (light: string, fill: string, most = 255): string =>
                atop(light.slice(0, 7), Math.min(most, Number.parseInt(light.slice(7), 16)), fill);

            expect(
                swept.filter(
                    ({ accent, light }) => contrastRatio(lit(light, accent), accent) < 1.2,
                ),
                'it shows',
            ).toEqual([]);
            expect(
                swept.filter(
                    ({ label, hover, light }) => contrastRatio(label, lit(light, hover)) < 4.5,
                ),
                'over the hover colour',
            ).toEqual([]);

            // The ripple as it starts over the spotlight, which is at 0.24 at most.
            expect(
                swept.filter(
                    ({ accent, label, light }) =>
                        contrastRatio(label, lit(light, lit(light, accent, 0.24 * 255))) < 4.5,
                ),
                'two at once',
            ).toEqual([]);
        },
    );

    it.each([
        ['a white label with little to spare', '#2563eb', '#000000', 0.36],
        ['a black label with little to spare', '#60a5fa', '#ffffff', 0.36],
        ['a white label at 10:1 or more', '#334155', '#ffffff', 0.15],
        ['a black label at 10:1 or more', '#00ff00', '#000000', 0.2463],
        ['a black label at 21:1', '#ffffff', '#000000', 0.3175],
    ] as const)(
        'lights a fill under %s toward the pole its states go to, as strongly as that label can take',
        (_what, accent, pole, strength) => {
            const light = sRGB(
                computed('background-color', lightOn('--ui-color-accent'), 'light', {
                    ...byDefault,
                    sheet: `:root { --ui-color-accent: ${accent}; }`,
                }),
            );

            expect(light.slice(0, 7)).toBe(pole);
            expect(Number.parseInt(light.slice(7), 16) / 255).toBeCloseTo(strength, 2);
        },
    );

    // The shipped accent's own values, which is what a host who changed nothing sees move:
    // the dark label from `#111827` to black, and the light hover from `#255cd4` to the
    // `#1d52c6` RFC 0003 measured, the pole being black there.
    it.each([
        ['light', '#ffffff', '#1d52c6'],
        ['dark', '#000000', '#74b0fc'],
    ] as const)(
        'gives the shipped accent the label and the hover it now ships with, in %s',
        (scheme, label, hover) => {
            expect(painted('--ui-color-accent-contrast', scheme)).toBe(label);
            expect(painted('--ui-color-accent-hover', scheme)).toBe(hover);
        },
    );
});

/**
 * Each kind of button a light is drawn on: how it is written, the fill it has at rest and the one
 * under the pointer, the one a press takes it to, and its label.
 */
const lighted = [
    [
        'a primary button',
        'primary',
        '',
        ['--ui-color-primary', '--ui-color-primary-hover'],
        '--ui-color-primary-pressed',
        '--ui-color-primary-contrast',
    ],
    [
        'a danger button',
        'danger',
        '',
        ['--ui-color-danger-button', '--ui-color-danger-button-hover'],
        '--ui-color-danger-button-pressed',
        '--ui-color-danger-button-contrast',
    ],
    [
        'a secondary button',
        'secondary',
        '',
        ['--ui-color-surface-control', '--ui-color-hover'],
        '--ui-color-pressed',
        '--ui-color-text',
    ],
    [
        'a pressed toggle',
        'secondary',
        'toggle pressed',
        ['--ui-color-selected', '--ui-color-selected-hover'],
        '--ui-color-selected-hover',
        '--ui-color-selected-contrast',
    ],
] as const;

/**
 * The floors the values themselves have to clear, before any component paints them.
 *
 * **They run over every palette this package ships, in each scheme it keeps**, which is RFC
 * 0003's answer to its third question: no rule about the grounds predicts the floors, so the
 * engine measures each palette. Every colour is resolved by the browser under the palette's
 * own sheet rather than read from the data, because what a palette is, is what it renders.
 */
describe('the contrast floors', () => {
    it('is a real ratio, checked against the two colours everyone knows', () => {
        expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 5);
        expect(contrastRatio('#ffffff', '#ffffff')).toBeCloseTo(1, 5);
    });

    it('refuses a value it cannot measure, rather than returning a number anyway', () => {
        expect(() => contrastRatio(defaults['--ui-font'], '#ffffff')).toThrow(/hex colour/);
    });

    it('reads a boundary on whichever side clears it, and on neither when none does', () => {
        // `#767676` is 4.54:1 against white and nothing against itself, so each order says
        // which side was read.
        expect(eitherSide('#767676', '#ffffff', '#767676'), 'the fill side').toBeCloseTo(4.54, 2);
        expect(eitherSide('#767676', '#767676', '#ffffff'), 'the outer side').toBeCloseTo(4.54, 2);
        expect(eitherSide('#ffffff', '#ffffff', '#ffffff'), 'neither').toBeCloseTo(1, 5);
    });

    /**
     * The reader's contrast setting is a third axis, and every floor runs again under it:
     * the token sheet answers `prefers-contrast: more`, and an answer that broke a floor would
     * break it for exactly the reader who asked for more. Emulated, which is the one way a
     * page can be told the reader asked.
     */
    describe.each([
        { setting: 'as the reader leaves it', more: false },
        { setting: 'when the reader asks for more contrast', more: true },
    ])('$setting', ({ more }) => {
        beforeAll(async () => {
            await askForMoreContrast(more);
        });

        afterAll(async () => {
            await askForMoreContrast(false);
        });

        describe.each(palettes)('under $name', (palette) => {
            /**
             * A second scheme is a second contrast obligation, and it is the same obligation
             * rather than a lighter one. `--ui-color-danger` is why the dark half exists:
             * red-700 is legible on white and 2.74:1 on charcoal, which no amount of looking at
             * the light scheme would have revealed.
             */
            describe.each(['light', 'dark'] as const)('in the %s scheme', (scheme) => {
                const paint = (token: Token | DerivedToken): string =>
                    painted(token, scheme, palette);

                it('answers the setting it is rendered under', () => {
                    // The emulation is what every floor below rests on, so it is checked rather
                    // than trusted: a setting that never reached the page would run the same
                    // floors twice and call it two.
                    expect(matchMedia('(prefers-contrast: more)').matches).toBe(more);
                    // And it reached the tokens: what floats over the page is edged in the
                    // text only when asked. Not the text going to its pole, which Glass's is at
                    // already.
                    expect(paint('--ui-color-border-overlay') === paint('--ui-color-text')).toBe(
                        more,
                    );
                });

                it.runIf(more)(
                    'keeps every text pair of the text and a surface at 7:1, the enhanced level',
                    () => {
                        // WCAG 1.4.6. The reader asked for more, and the poles give it to every pair
                        // the text makes with a surface — at rest, under the pointer, pressed and on
                        // a striped row. The muted text is held to the text floor above, not this.
                        const text = paint('--ui-color-text');

                        for (const surface of [
                            '--ui-color-surface',
                            '--ui-color-hover',
                            '--ui-color-pressed',
                            '--ui-color-surface-muted',
                        ] as const) {
                            expect(
                                contrastRatio(text, paint(surface)),
                                surface,
                            ).toBeGreaterThanOrEqual(7);
                        }
                    },
                );

                it('keeps body text at 4.5:1 against the surface', () => {
                    expect(
                        contrastRatio(paint('--ui-color-text'), paint('--ui-color-surface')),
                    ).toBeGreaterThanOrEqual(4.5);
                });

                // The four outcomes, held to the text floor rather than to the 3:1 a coloured
                // edge would owe. The floor a value has to clear is the strictest use it is put
                // to, and nothing stops a host writing one as text — `--ui-color-danger` is that
                // use, in every control's message, today. Each is inverted for the dark surface
                // for the reason the error is: green-700 is 3.54:1 there and amber-700 is 3.53.
                it.each([
                    '--ui-color-danger',
                    '--ui-color-success',
                    '--ui-color-warning',
                    '--ui-color-info',
                ] as const)('keeps %s at 4.5:1 against the surface', (token) => {
                    expect(
                        contrastRatio(paint(token), paint('--ui-color-surface')),
                    ).toBeGreaterThanOrEqual(4.5);
                });

                it('keeps a primary button legible, which is its own pair rather than the surface', () => {
                    // Its label against its fill, laid over whatever the button rests on: a
                    // theme may fill it at an opacity, as Glass does.
                    for (const fill of over('--ui-color-primary', palette, scheme)) {
                        expect(
                            contrastRatio(paint('--ui-color-primary-contrast'), fill),
                        ).toBeGreaterThanOrEqual(4.5);
                    }
                });

                it('keeps a danger button legible, which is its own pair as the primary is', () => {
                    for (const fill of over('--ui-color-danger-button', palette, scheme)) {
                        expect(
                            contrastRatio(paint('--ui-color-danger-button-contrast'), fill),
                        ).toBeGreaterThanOrEqual(4.5);
                    }
                });

                it("keeps a checked control's mark, an avatar's initials and a done step's tick legible, at rest and under the pointer", () => {
                    // The tick, the dot, the thumb, an avatar's initials and a done step's tick are
                    // the accent's label, drawn whole on a fill that may let the page through. The
                    // initials are text, and the mark is held at the text's 4.5:1 already.
                    for (const token of ['--ui-color-accent', '--ui-color-accent-hover'] as const) {
                        for (const fill of over(token, palette, scheme)) {
                            expect(
                                contrastRatio(paint('--ui-color-accent-contrast'), fill),
                                token,
                            ).toBeGreaterThanOrEqual(4.5);
                        }
                    }
                });

                it.each([
                    ['its text', '--ui-color-text'],
                    ['its muted text', '--ui-color-text-muted'],
                ] as const)('keeps a card legible over its tint, %s', async (_what, token) => {
                    // The tint is laid over the card's own surface, laid over whatever the card
                    // rests on; RFC 0004 held it light enough that every palette's text and muted
                    // text clear 4.5:1 over it.
                    const tinted = await cardTint(scheme, palette);

                    for (const beside of outside(palette, scheme)) {
                        const surface = laid('--ui-color-surface-raised', beside, scheme, palette);

                        expect(
                            contrastRatio(paint(token), layered(tinted, surface, scheme, palette)),
                        ).toBeGreaterThanOrEqual(4.5);
                    }
                });

                it.each([
                    ['its text', '--ui-color-text'],
                    ['its muted text', '--ui-color-text-muted'],
                ] as const)(
                    'keeps a card legible where its sheen passes under it, %s',
                    async (_what, token) => {
                        // The shimmer sweeps the light a spotlight brings the card: its tint in the
                        // light scheme and over glass, and otherwise part of a button's, which as
                        // strong as a button sweeps it took the muted text to 2.12:1. A halo round the
                        // text would ring everything the card holds. Laid over the card's own surface,
                        // laid over whatever the card rests on.
                        const swept = await cardSheen(scheme, palette);

                        for (const beside of outside(palette, scheme)) {
                            const surface = laid(
                                '--ui-color-surface-raised',
                                beside,
                                scheme,
                                palette,
                            );

                            expect(
                                contrastRatio(
                                    paint(token),
                                    layered(swept, surface, scheme, palette),
                                ),
                            ).toBeGreaterThanOrEqual(4.5);
                        }
                    },
                );

                it("keeps a full control's mark legible where the shimmer's sheen passes under it", async () => {
                    // The sheen is swept under the mark, on the control's own background, as a
                    // button's lies under its label: over it, the mark fell to 2.47:1 at the
                    // sheen's peak. Laid over the fill laid over whatever the control rests on.
                    const swept = await markSheen(scheme, palette);

                    for (const fill of over('--ui-color-accent', palette, scheme)) {
                        expect(
                            contrastRatio(
                                paint('--ui-color-accent-contrast'),
                                layered(swept, fill, scheme, palette),
                            ),
                        ).toBeGreaterThanOrEqual(4.5);
                    }
                });

                it("keeps the choice already made in a select's list legible, at rest and under the pointer", () => {
                    // Its text and its check are the fill's own label, on a fill that may let the
                    // list through, as Glass's tint does.
                    for (const token of [
                        '--ui-color-selected',
                        '--ui-color-selected-hover',
                    ] as const) {
                        for (const fill of over(token, palette, scheme)) {
                            expect(
                                contrastRatio(paint('--ui-color-selected-contrast'), fill),
                                token,
                            ).toBeGreaterThanOrEqual(4.5);
                        }
                    }
                });

                it('keeps a choice drawn as a card legible, chosen or not, at rest and under the pointer', () => {
                    // A card is a control's fill, its text and its description the text and the
                    // muted text; the card chosen lays the selected names over that fill. Each is
                    // read through to whatever the set rests on, as a theme may let it through.
                    for (const beside of outside(palette, scheme)) {
                        const card = laid('--ui-color-surface-control', beside, scheme, palette);

                        for (const token of ['--ui-color-text', '--ui-color-text-muted'] as const) {
                            expect(contrastRatio(paint(token), card), token).toBeGreaterThanOrEqual(
                                4.5,
                            );
                        }

                        for (const fill of [
                            '--ui-color-selected',
                            '--ui-color-selected-hover',
                        ] as const) {
                            expect(
                                contrastRatio(
                                    paint('--ui-color-selected-contrast'),
                                    laid(fill, card, scheme, palette),
                                ),
                                fill,
                            ).toBeGreaterThanOrEqual(4.5);
                        }
                    }
                });

                it("keeps a menu item's shortcut and description legible, at rest and under the pointer", () => {
                    // Both are the muted text on the panel, a raised surface laid over the page,
                    // and the item's own text on an item under the pointer, whose fill is laid over
                    // the panel: the muted text fell to 3.28:1 there.
                    const panel = raised(palette, scheme);

                    expect(
                        contrastRatio(paint('--ui-color-text-muted'), panel),
                        'at rest',
                    ).toBeGreaterThanOrEqual(4.5);
                    expect(
                        contrastRatio(
                            paint('--ui-color-text'),
                            laid('--ui-color-hover', panel, scheme, palette),
                        ),
                        'under the pointer',
                    ).toBeGreaterThanOrEqual(4.5);
                });

                it('keeps the focus ring at 3:1 against the surface — WCAG 1.4.11, which axe cannot see', () => {
                    // `outline-offset` shows the surface on both sides of the ring, so the
                    // surface is what the ring is adjacent to. This is the assertion the shipped
                    // `#f59e0b` failed.
                    expect(
                        contrastRatio(paint('--ui-color-focus'), paint('--ui-color-surface')),
                    ).toBeGreaterThanOrEqual(3);
                });

                it('keeps the focus ring at 3:1 through every colour it turns to, against the page and a raised surface', async () => {
                    // Darker on a light page than the light that goes round a button's edge, which
                    // is no focus indicator. Nearest on the darkest page Glass holds over in the
                    // light scheme, where a turquoise is 3.11:1 off it.
                    const colours = await ringed(scheme, palette);
                    const own = paint('--ui-color-focus');

                    // A ring of no colour has none to turn to, as the black and the white one the
                    // default palette and Glass answer a reader's more contrast with.
                    expect(colours.every((colour) => contrastRatio(colour, own) < 1.02)).toBe(
                        ['#000000', '#ffffff'].includes(own),
                    );

                    for (const colour of colours) {
                        for (const beside of outside(palette, scheme)) {
                            expect(contrastRatio(colour, beside), colour).toBeGreaterThanOrEqual(3);
                        }
                    }
                });

                /*
                 * And the derived colours have the same floors, which nothing else can check.
                 *
                 * A hovered button is a state axe never sees — it inspects a rendering, and no
                 * automated pass hovers anything — so a hover colour that puts text under 4.5:1
                 * is invisible to every gate this repository has.
                 */
                it.each([
                    ['--ui-color-accent', '--ui-color-accent-hover', '--ui-color-accent-pressed'],
                    [
                        '--ui-color-primary',
                        '--ui-color-primary-hover',
                        '--ui-color-primary-pressed',
                    ],
                    [
                        '--ui-color-danger-button',
                        '--ui-color-danger-button-hover',
                        '--ui-color-danger-button-pressed',
                    ],
                ] as const)('moves %s visibly', (resting, hover, pressed) => {
                    // A component that accepts interaction and shows no feedback is defective,
                    // and *no feedback* includes a mix too small to see. 1.05 is about the least
                    // a real display renders as a difference at all. Read over whatever the
                    // control rests on, which a fill at an opacity lets through.
                    for (const beside of outside(palette, scheme)) {
                        const at = (token: DerivedToken | Token): string =>
                            laid(token, beside, scheme, palette);

                        expect(
                            contrastRatio(at(hover), at(resting)),
                            'hover against resting',
                        ).toBeGreaterThan(1.05);
                        expect(
                            contrastRatio(at(pressed), at(hover)),
                            'pressed against hover',
                        ).toBeGreaterThan(1.05);
                    }
                });

                it("moves the choice already made in a select's list visibly under the pointer", () => {
                    // The least difference a real display renders, as above, read over whatever
                    // the list rests on, which a tint at an opacity lets through.
                    for (const beside of outside(palette, scheme)) {
                        const at = (token: DerivedToken | Token): string =>
                            laid(token, beside, scheme, palette);

                        expect(
                            contrastRatio(
                                at('--ui-color-selected-hover'),
                                at('--ui-color-selected'),
                            ),
                        ).toBeGreaterThan(1.05);
                    }
                });

                it('moves the surface visibly', () => {
                    const resting = paint('--ui-color-surface');
                    const hover = paint('--ui-color-hover');
                    const pressed = paint('--ui-color-pressed');

                    // 1.25 rather than the accent's 1.05, because 1.05 answers *renders as
                    // different* and a neutral state has to be *seen* as different: 1.17 cleared
                    // it and was reported, on a dark menu, as a hover that looked like the items
                    // beside it. The number was chosen by looking at both schemes, not derived.
                    expect(
                        contrastRatio(hover, resting),
                        'hover against resting',
                    ).toBeGreaterThanOrEqual(1.25);
                    expect(
                        contrastRatio(pressed, hover),
                        'pressed against hover',
                    ).toBeGreaterThanOrEqual(1.25);
                });

                it('moves a secondary button visibly from its own fill, whatever it rests on', () => {
                    // A secondary button and the menu's trigger rest on a control's fill, which
                    // a theme may let the page through, and hover to the neutral state.
                    for (const fill of over('--ui-color-surface-control', palette, scheme)) {
                        expect(
                            contrastRatio(paint('--ui-color-hover'), fill),
                        ).toBeGreaterThanOrEqual(1.25);
                    }
                });

                it('moves a neutral state visibly where it rests on a raised surface', () => {
                    // A menu's items and a toast's dismiss rest on the raised surface with no
                    // fill of their own, so the hover is read against it, and they have nothing
                    // else to show the pointer by. Over Glass's light limit the formula's hover
                    // was 1.15:1 from the glass.
                    expect(
                        contrastRatio(paint('--ui-color-hover'), raised(palette, scheme)),
                    ).toBeGreaterThanOrEqual(1.25);
                });

                it('keeps a hovered primary legible', () => {
                    const label = paint('--ui-color-primary-contrast');

                    for (const token of [
                        '--ui-color-primary-hover',
                        '--ui-color-primary-pressed',
                    ] as const) {
                        for (const fill of over(token, palette, scheme)) {
                            expect(contrastRatio(label, fill), token).toBeGreaterThanOrEqual(4.5);
                        }
                    }
                });

                it('keeps a hovered danger button legible', () => {
                    const label = paint('--ui-color-danger-button-contrast');

                    for (const token of [
                        '--ui-color-danger-button-hover',
                        '--ui-color-danger-button-pressed',
                    ] as const) {
                        for (const fill of over(token, palette, scheme)) {
                            expect(contrastRatio(label, fill), token).toBeGreaterThanOrEqual(4.5);
                        }
                    }
                });

                it('keeps a secondary button legible on the tint under the pointer', async () => {
                    // Its label against the tint, laid over whatever the button rests on: the
                    // tint stays at least 0.6 opaque over a fill a theme lets the page through.
                    const label = paint('--ui-color-text');
                    const tinted = await tint(scheme, palette);

                    for (const beside of outside(palette, scheme)) {
                        expect(
                            contrastRatio(label, layered(tinted, beside, scheme, palette)),
                        ).toBeGreaterThanOrEqual(4.5);
                    }
                });

                it("keeps a pressed toggle's label legible where the shimmer's sheen passes under it", async () => {
                    // Drawn as a primary in the selected names, so the sheen is the accent moved
                    // toward the selected names' label, over their fill.
                    const swept = await sheen(scheme, palette, 'secondary', 'toggle pressed');

                    for (const beside of outside(palette, scheme)) {
                        const under = laid('--ui-color-selected', beside, scheme, palette);

                        expect(
                            contrastRatio(
                                paint('--ui-color-selected-contrast'),
                                layered(swept, under, scheme, palette),
                            ),
                        ).toBeGreaterThanOrEqual(4.5);
                    }
                });

                it.each([
                    ['primary', '--ui-color-primary', '--ui-color-primary-contrast'],
                    ['danger', '--ui-color-danger-button', '--ui-color-danger-button-contrast'],
                    ['secondary', '--ui-color-surface-control', '--ui-color-text'],
                ] as const)(
                    "keeps a %s button's label legible where the shimmer's sheen passes under it",
                    async (variant, fill, label) => {
                        // At the sheen's peak, laid over the fill laid over whatever the button
                        // rests on: an effect that colours the ground under text keeps the text's
                        // 4.5:1, RFC 0004 says.
                        const swept = await sheen(scheme, palette, variant);

                        for (const beside of outside(palette, scheme)) {
                            const under = laid(fill, beside, scheme, palette);

                            expect(
                                contrastRatio(paint(label), layered(swept, under, scheme, palette)),
                            ).toBeGreaterThanOrEqual(4.5);
                        }
                    },
                );

                it.each(lighted)(
                    'keeps the label of %s legible under what the pointer and a press throw past it',
                    async (_what, variant, attributes, fills, pressed, label) => {
                        // The band and the circle over the fill at rest and the one under the
                        // pointer, which they leave as it was: a press that goes to its own colour
                        // puts out the one the pointer sent. The circle over the spotlight too, on
                        // the fill at rest, which the spotlight leaves as it was. And the disc under
                        // any of them, which a fill a theme lets the page through shows.
                        const band = await thrown(scheme, palette, 'scan', variant, attributes);
                        const circle = await thrown(scheme, palette, 'ripple', variant, attributes);
                        const spot = await thrown(
                            scheme,
                            palette,
                            'spotlight',
                            variant,
                            attributes,
                        );
                        const disc = await thrown(scheme, palette, 'bloom', variant, attributes);
                        const text = paint(label);

                        for (const beside of outside(palette, scheme)) {
                            const over = (lights: readonly string[], fill: Token | DerivedToken) =>
                                contrastRatio(
                                    text,
                                    lights.reduce(
                                        (under, light) => layered(light, under, scheme, palette),
                                        laid(fill, beside, scheme, palette),
                                    ),
                                );

                            for (const fill of fills) {
                                expect(
                                    over([band], fill),
                                    `the scan over ${fill}`,
                                ).toBeGreaterThanOrEqual(4.5);
                                expect(
                                    over([circle], fill),
                                    `the ripple over ${fill}`,
                                ).toBeGreaterThanOrEqual(4.5);
                            }

                            expect(
                                over([spot, circle], fills[0]),
                                'the ripple over the spotlight',
                            ).toBeGreaterThanOrEqual(4.5);

                            for (const fill of [...fills, pressed]) {
                                const lit = layered(disc, beside, scheme, palette);

                                expect(
                                    contrastRatio(text, laid(fill, lit, scheme, palette)),
                                    `the bloom under ${fill}`,
                                ).toBeGreaterThanOrEqual(4.5);
                            }
                        }
                    },
                );

                it.each(lighted)(
                    'lights %s in what shows on it',
                    async (_what, variant, attributes, [fill]) => {
                        // Over the default palette's primary and Matrix's the ripple stood 1.01 to
                        // 1.15:1 off the fill, which nobody saw, and over Glass's 1.30, which read as
                        // too little. The spotlight is as wide as the button and there for as long as
                        // the pointer is, so it shows at less.
                        const lights = [
                            [
                                'the shimmer',
                                await sheen(scheme, palette, variant, attributes),
                                1.35,
                            ],
                            [
                                'the scan',
                                await thrown(scheme, palette, 'scan', variant, attributes),
                                1.35,
                            ],
                            [
                                'the ripple',
                                await thrown(scheme, palette, 'ripple', variant, attributes),
                                1.35,
                            ],
                            [
                                'the spotlight',
                                await thrown(scheme, palette, 'spotlight', variant, attributes),
                                1.15,
                            ],
                        ] as const;

                        for (const beside of outside(palette, scheme)) {
                            const under = laid(fill, beside, scheme, palette);

                            for (const [light, colour, floor] of lights) {
                                expect(
                                    contrastRatio(layered(colour, under, scheme, palette), under),
                                    light,
                                ).toBeGreaterThanOrEqual(floor);
                            }
                        }
                    },
                );

                it.each(lighted)(
                    'draws the lines the pointer brings to the edge of %s in what shows beside its fill',
                    async (_what, variant, attributes, [rest, hover]) => {
                        // Over the fill the pointer brings, and over the one at rest, which a choice
                        // may keep under the pointer. Nearest on Matrix's dark accent at rest, a
                        // green white itself stands only 1.37:1 off.
                        const { line } = await lined(scheme, palette, variant, attributes);

                        for (const beside of outside(palette, scheme)) {
                            for (const [fill, least] of [
                                [rest, 1.15],
                                [hover, 1.55],
                            ] as const) {
                                const under = laid(fill, beside, scheme, palette);

                                expect(
                                    contrastRatio(layered(line, under, scheme, palette), under),
                                    fill,
                                ).toBeGreaterThanOrEqual(least);
                            }
                        }
                    },
                );

                it.each(lighted)(
                    'draws the lines on the edge of %s apart from what lies round it',
                    async (_what, variant, attributes) => {
                        // The ring a glowing theme lights there, or what the button rests on. A line
                        // in the ring's colour reads as the glow running into the button, as one
                        // moved toward the label did under Matrix. Nearest for the reader who asks
                        // for more contrast, whose dark accent is white and has only darker to go.
                        const least = more ? 1.55 : 2.8;
                        const { line, ring } = await lined(scheme, palette, variant, attributes);

                        for (const beside of outside(palette, scheme)) {
                            const round =
                                ring === undefined
                                    ? beside
                                    : layered(ring, beside, scheme, palette);

                            expect(
                                contrastRatio(layered(line, round, scheme, palette), round),
                            ).toBeGreaterThanOrEqual(least);
                        }
                    },
                );

                it.each(lighted)(
                    'floods %s in what shows on it, and keeps its label legible over that',
                    async (_what, variant, attributes, [rest], pressed, label) => {
                        // Laid over the fill it spreads across, which shows through where a theme lets
                        // the page through: what the pointer brings over the fill at rest, and the
                        // pressed colour over the pressed. It shows as the hover colour does in the
                        // fill's place, nearest on the default palette's dark accent.
                        const brought = await flooding(scheme, palette, variant, attributes);

                        for (const beside of outside(palette, scheme)) {
                            const under = laid(rest, beside, scheme, palette);
                            const flooded = layered(brought, under, scheme, palette);
                            const held = laid(pressed, beside, scheme, palette);

                            expect(contrastRatio(flooded, under)).toBeGreaterThanOrEqual(1.12);
                            expect(contrastRatio(paint(label), flooded)).toBeGreaterThanOrEqual(
                                4.5,
                            );
                            expect(
                                contrastRatio(paint(label), laid(pressed, held, scheme, palette)),
                                'pressed',
                            ).toBeGreaterThanOrEqual(4.5);
                        }
                    },
                );

                it.each(lighted)(
                    'draws every colour that goes round the edge of %s in what shows on the page',
                    async (_what, variant, attributes) => {
                        // Each as light as the others, so the light goes missing nowhere on its way.
                        // Against what the button rests on alone, since the comet runs clear of it.
                        // Nearest on Glass's light page, which is tinted: a green 1.52:1 off it.
                        const round = outside(palette, scheme);

                        for (const hue of await hues(scheme, palette, variant, attributes)) {
                            for (const beside of round) {
                                expect(contrastRatio(hue, beside), hue).toBeGreaterThanOrEqual(1.5);
                            }
                        }
                    },
                );

                it.each([
                    ['its text', '--ui-color-text'],
                    ['its placeholder', '--ui-color-text-muted'],
                ] as const)('keeps a field legible over its tint, %s', async (_what, token) => {
                    // The tint is every component's light, and RFC 0004 held it light enough that
                    // every palette's text and placeholder clear 4.5:1 over it, laid over whatever
                    // the field rests on.
                    const tinted = await fieldTint(scheme, palette);

                    for (const beside of outside(palette, scheme)) {
                        expect(
                            contrastRatio(paint(token), layered(tinted, beside, scheme, palette)),
                        ).toBeGreaterThanOrEqual(4.5);
                    }
                });

                it("keeps a field's text legible where the shimmer's sheen passes under it", async () => {
                    // A field sweeps the sheen a secondary button sweeps, over the same fill, so it
                    // is read off that button: at the sheen's peak, laid over the fill laid over
                    // whatever the field rests on. The placeholder is held against its halo.
                    const swept = await sheen(scheme, palette, 'secondary');

                    for (const beside of outside(palette, scheme)) {
                        const under = laid('--ui-color-surface-control', beside, scheme, palette);

                        expect(
                            contrastRatio(
                                paint('--ui-color-text'),
                                layered(swept, under, scheme, palette),
                            ),
                        ).toBeGreaterThanOrEqual(4.5);
                    }
                });

                it.each([
                    ['a field', 'ui-input', 'label'],
                    ['a drawn control', 'ui-checkbox', "[part='text']"],
                ] as const)(
                    "keeps %s's label legible where the accent takes it at the focus",
                    async (_what, tag, part) => {
                        // A label is text, laid on whatever the component rests on. The accent alone
                        // fell under 4.5:1 on Matrix's light page and Glass's dark one, and a fifth of
                        // the text mixed in clears it everywhere, RFC 0004 measured.
                        const label = await labelled(scheme, palette, tag, part);

                        for (const beside of outside(palette, scheme)) {
                            expect(
                                contrastRatio(layered(label, beside, scheme, palette), beside),
                            ).toBeGreaterThanOrEqual(4.5);
                        }
                    },
                );

                it("keeps a field in error's text legible at each flash's start", async () => {
                    // The flash's first frame is the most of the danger it mixes in, laid over
                    // whatever the field rests on: an effect that colours the ground under text
                    // keeps the text's 4.5:1, RFC 0004 says, and the text typed in does. The
                    // placeholder does not, and is held against its halo below.
                    const start = await flashed(scheme, palette);

                    for (const beside of outside(palette, scheme)) {
                        expect(
                            contrastRatio(
                                paint('--ui-color-text-invalid'),
                                layered(start, beside, scheme, palette),
                            ),
                        ).toBeGreaterThanOrEqual(4.5);
                    }
                });

                it.each([
                    ['its text', '--ui-color-text'],
                    ['its placeholder', '--ui-color-text-muted'],
                    ['its text in error', '--ui-color-text-invalid'],
                ] as const)(
                    'keeps a field legible against the halo a light rings it with, %s',
                    async (_what, token) => {
                        // Where a light passes under a field's text — the flash, the shimmer's
                        // sheen — the text takes a halo in the fill made opaque, and a halo that
                        // fills the letters' inner details is the text's background, WCAG says:
                        // the placeholder clears 4.5:1 at rest and no more, and fell to 2.8:1
                        // under the sheen's peak and 3.49 at the flash's start without it.
                        const ring = await haloed(scheme, palette);

                        expect(
                            contrastRatio(
                                paint(token),
                                layered(ring, page(palette, scheme), scheme, palette),
                            ),
                        ).toBeGreaterThanOrEqual(4.5);
                    },
                );

                it('keeps a hovered secondary legible', () => {
                    const label = paint('--ui-color-text');

                    expect(
                        contrastRatio(label, paint('--ui-color-hover')),
                        'hovered',
                    ).toBeGreaterThanOrEqual(4.5);
                    expect(
                        contrastRatio(label, paint('--ui-color-pressed')),
                        'pressed',
                    ).toBeGreaterThanOrEqual(4.5);
                });

                it('keeps text legible on a striped row', () => {
                    // A stripe is a surface that a row of text sits on, so what it owes is the
                    // text floor rather than the 3:1 a tint might look like it owes. The value
                    // arrived with `ui-table`, which stripes its rows and rests its header on
                    // it, and this is the reading that says how far the tint may go. It lies on
                    // the table's own fill, which lies on whatever is beside the table.
                    for (const table of over('--ui-color-surface-control', palette, scheme)) {
                        expect(
                            contrastRatio(
                                paint('--ui-color-text'),
                                laid('--ui-color-surface-muted', table, scheme, palette),
                            ),
                        ).toBeGreaterThanOrEqual(4.5);
                    }
                });

                /** The row under the pointer as it shows: `share` of the text laid over the row. */
                const veiled = (share: number, under: string): string =>
                    layered(
                        `rgb(from ${String(reference('--ui-color-text'))} r g b / ${String(share)})`,
                        under,
                        scheme,
                        palette,
                    );

                it('moves a row visibly under the pointer, striped or not', () => {
                    // The row under the pointer takes a veil of the text over its own colour,
                    // which owes the 1.25 a neutral state does, as above: from a row resting on
                    // the table's own fill, and from a stripe laid on it. The hover colour itself
                    // fell short of the stripe in the dark scheme, which is why it is a veil.
                    for (const table of over('--ui-color-surface-control', palette, scheme)) {
                        const stripe = laid('--ui-color-surface-muted', table, scheme, palette);

                        for (const [name, resting] of [
                            ['plain', table],
                            ['striped', stripe],
                        ] as const) {
                            expect(
                                contrastRatio(veiled(veils.highlight, resting), resting),
                                name,
                            ).toBeGreaterThanOrEqual(1.25);
                        }
                    }
                });

                it.runIf(palette.page !== undefined && !more)(
                    'moves a row visibly under the pointer where frost turns it to the glass',
                    () => {
                        // Over glass the veil is frost's, lighter, and owes the same from either
                        // row. Where the glass stands down, as it does for more contrast, frost is
                        // the highlight, which the floor above holds.
                        for (const table of over('--ui-color-surface-control', palette, scheme)) {
                            const stripe = laid('--ui-color-surface-muted', table, scheme, palette);

                            for (const [name, resting] of [
                                ['plain', table],
                                ['striped', stripe],
                            ] as const) {
                                expect(
                                    contrastRatio(veiled(veils.frost, resting), resting),
                                    name,
                                ).toBeGreaterThanOrEqual(1.25);
                            }
                        }
                    },
                );

                it('keeps what is written in a control legible, whatever the control rests on', () => {
                    // A value, a placeholder and a value in error are text, so each owes 4.5:1
                    // against the fill — read through, where a theme makes it translucent, to
                    // whatever the control rests on. A file field's box is that fill, and the names
                    // and the lines it writes are this text.
                    for (const fill of over('--ui-color-surface-control', palette, scheme)) {
                        for (const token of [
                            '--ui-color-text',
                            '--ui-color-text-muted',
                            '--ui-color-text-invalid',
                        ] as const) {
                            expect(contrastRatio(paint(token), fill), token).toBeGreaterThanOrEqual(
                                4.5,
                            );
                        }
                    }
                });

                it('keeps a value in error legible as text', () => {
                    // A field's value is text whatever colour a theme writes it in when it is
                    // in error, so it owes 4.5:1 against the surface the field is filled with.
                    expect(
                        contrastRatio(
                            paint('--ui-color-text-invalid'),
                            paint('--ui-color-surface'),
                        ),
                    ).toBeGreaterThanOrEqual(4.5);
                });

                it('keeps muted text legible as text', () => {
                    // A placeholder is text, so 4.5:1 rather than 3:1 — the floor that makes a
                    // muted role only just muted.
                    expect(
                        contrastRatio(paint('--ui-color-text-muted'), paint('--ui-color-surface')),
                    ).toBeGreaterThanOrEqual(4.5);
                });

                it('gives a control a boundary that clears 3:1 on either side of it', () => {
                    // WCAG 1.4.11: a control's boundary is what identifies the component. It is
                    // read against the fill it closes in or against what lies beside it, and
                    // either reaching 3:1 is enough. The step below the shipped border is 2.94
                    // in light — what a percentage chosen by eye would have shipped.
                    const least = (edge: string): number =>
                        Math.min(
                            ...outside(palette, scheme).map((beside) =>
                                eitherSide(
                                    edge,
                                    laid('--ui-color-surface-control', beside, scheme, palette),
                                    beside,
                                ),
                            ),
                        );

                    expect(least(paint('--ui-color-border')), 'a field').toBeGreaterThanOrEqual(3);
                    expect(
                        least(paint('--ui-color-danger')),
                        'a field in error',
                    ).toBeGreaterThanOrEqual(3);
                    // A switch that is off is an empty box, its thumb in the boundary's colour
                    // on the fill — the one part of it the eye reads for its state.
                    for (const fill of over('--ui-color-surface-control', palette, scheme)) {
                        expect(
                            contrastRatio(paint('--ui-color-border'), fill),
                            "a switch's thumb",
                        ).toBeGreaterThanOrEqual(3);
                    }
                });

                it("identifies a checked control, and a slider's thumb, against what lies beside it", () => {
                    // A checked box's boundary is its fill's own colour, so the fill is what owes
                    // 3:1 against what lies beside it; a slider's thumb is ringed in it, round the
                    // raised surface, which is one of the two things beside it. Where a shadow or
                    // a glow lies outside, the mark may meet the floor against the fill instead —
                    // RFC 0003's decision — and only there, so a palette without one is held to
                    // the fill.
                    const fill = Math.min(
                        ...outside(palette, scheme).map((beside) =>
                            contrastRatio(
                                laid('--ui-color-accent', beside, scheme, palette),
                                beside,
                            ),
                        ),
                    );
                    const mark = Math.min(
                        ...over('--ui-color-accent', palette, scheme).map((accent) =>
                            contrastRatio(paint('--ui-color-accent-contrast'), accent),
                        ),
                    );

                    expect(palette.glows ? Math.max(fill, mark) : fill).toBeGreaterThanOrEqual(3);
                });

                it("keeps a progress's fill, a meter's in each region and a slider's run, at 3:1 against the track it fills", () => {
                    // WCAG 1.4.11: the fill is the share done, or the value a slider stands at,
                    // which the eye reads against the track it runs along, laid on the page or on
                    // a raised surface.
                    for (const beside of outside(palette, scheme)) {
                        const track = laid('--ui-color-surface-muted', beside, scheme, palette);

                        for (const fill of [
                            '--ui-color-accent',
                            '--ui-color-success',
                            '--ui-color-warning',
                            '--ui-color-danger',
                        ] as const) {
                            expect(
                                contrastRatio(laid(fill, track, scheme, palette), track),
                                fill,
                            ).toBeGreaterThanOrEqual(3);
                        }
                    }
                });

                it("edges a progress's track, a meter's and a slider's where the whole ends, at 3:1 on one side of the edge", () => {
                    // The muted track all but vanishes beside the page, 1.03 to 1.52:1, so its
                    // edge is what says where the whole ends, which the share is read against —
                    // a boundary, held as a field's is, on whichever side of it is higher.
                    for (const beside of outside(palette, scheme)) {
                        const track = laid('--ui-color-surface-muted', beside, scheme, palette);

                        expect(
                            eitherSide(paint('--ui-color-border'), track, beside),
                        ).toBeGreaterThanOrEqual(3);
                    }
                });

                it('edges what floats over the page in the text only when the reader asks', () => {
                    // RFC 0003: the boundary's mix falls short of the text, which is the edge a
                    // reader who asked for more contrast gets on a dialog, a tip and a menu.
                    // Otherwise it is a card's edge, so the two are edged alike.
                    expect(paint('--ui-color-border-overlay')).toBe(
                        paint(more ? '--ui-color-text' : '--ui-color-border-raised'),
                    );
                });

                it("edges a card as the boundary until a palette gives a raised surface's own", () => {
                    // Glass softens it; every other palette leaves it the boundary's mix.
                    expect(paint('--ui-color-border-raised') === paint('--ui-color-border')).toBe(
                        palette.page === undefined || more,
                    );
                });

                /*
                 * What rests on a raised surface is read against it, laid over the page — which,
                 * where the surface lets the page through, is the page the palette documents
                 * holding over. RFC 0003 measured that text has the most room there, and the
                 * error message is what runs out first in the light scheme: the limit the page
                 * is set at there. In the dark it is a secondary button's hover, above.
                 */
                it('keeps what rests on a raised surface at its floor, over the page beneath it', () => {
                    const surface = raised(palette, scheme);

                    for (const [token, floor] of [
                        ['--ui-color-text', 4.5],
                        ['--ui-color-text-muted', 4.5],
                        ['--ui-color-danger', 4.5],
                        ['--ui-color-focus', 3],
                    ] as const) {
                        expect(contrastRatio(paint(token), surface), token).toBeGreaterThanOrEqual(
                            floor,
                        );
                    }
                });

                it.each([
                    '--ui-color-info',
                    '--ui-color-success',
                    '--ui-color-warning',
                    '--ui-color-danger',
                ] as const)("keeps a toast's %s icon at 3:1 on the toast", (token) => {
                    // WCAG 1.4.11: the icon is what tells a variant by more than its colour,
                    // and it is painted opaque whatever the edge's opacity. Under more contrast
                    // it is the text, which the floors above already hold.
                    expect(
                        contrastRatio(paint(token), raised(palette, scheme)),
                    ).toBeGreaterThanOrEqual(3);
                });

                it.each([
                    '--ui-color-info',
                    '--ui-color-success',
                    '--ui-color-warning',
                    '--ui-color-danger',
                ] as const)("keeps a toast's %s icon at 3:1 over its tint", async (token) => {
                    // The tint a toast takes under the pointer and at a focus is the card's,
                    // one formula over the one raised surface, so it is read off a card. The
                    // hover colour was left out of the toast for taking the icon under this.
                    const tinted = await cardTint(scheme, palette);

                    expect(
                        contrastRatio(
                            paint(token),
                            layered(tinted, raised(palette, scheme), scheme, palette),
                        ),
                    ).toBeGreaterThanOrEqual(3);
                });

                it('keeps what is written in a field legible under the light the pointer brings', async () => {
                    // It brings the ground nearer the muted text, which has little to spare: the
                    // placeholder and the prefix are read as they are drawn there, with some of the
                    // text taken in.
                    const { light, placeholder, prefix } = await fieldLit(scheme, palette);

                    for (const fill of over('--ui-color-surface-control', palette, scheme)) {
                        const lit = layered(light, fill, scheme, palette);

                        for (const [written, colour] of [
                            ['a value', paint('--ui-color-text')],
                            ['a value in error', paint('--ui-color-text-invalid')],
                            ['its placeholder', placeholder],
                            ['its prefix', prefix],
                        ] as const) {
                            expect(contrastRatio(colour, lit), written).toBeGreaterThanOrEqual(4.5);
                        }
                    }
                });

                it("keeps a toast's text and its dismiss button's cross at their floors under the light the pointer brings", async () => {
                    const { light } = await toastLit(scheme, palette);
                    const lit = layered(light, raised(palette, scheme), scheme, palette);

                    expect(
                        contrastRatio(paint('--ui-color-text'), lit),
                        'its text',
                    ).toBeGreaterThanOrEqual(4.5);
                    expect(
                        contrastRatio(paint('--ui-color-text-muted'), lit),
                        'its cross',
                    ).toBeGreaterThanOrEqual(3);
                });

                it.each(['info', 'success', 'warning', 'danger'])(
                    "keeps a toast's %s icon at 3:1 under the light the pointer brings, as it is drawn there",
                    async (variant) => {
                        const { light, icon } = await toastLit(scheme, palette, variant);

                        expect(
                            contrastRatio(
                                icon,
                                layered(light, raised(palette, scheme), scheme, palette),
                            ),
                        ).toBeGreaterThanOrEqual(3);
                    },
                );

                it("lights a field and a toast where the pointer is in a button's own light, visibly", async () => {
                    // One effect in one colour: a light of their own, the tint, moved a field by
                    // 1.04:1 over a white page and lit it white over any other, where a button
                    // darkens. In the light scheme it owes the 1.25 a neutral state does, on the
                    // side a button takes; in the dark a button's own comes to 1.24 over black.
                    const light = await buttonLit(scheme, palette);
                    const field = await fieldLit(scheme, palette);
                    const toast = await toastLit(scheme, palette);
                    const [pole, least] = scheme === 'light' ? ['#ffffff', 1.25] : ['#000000', 1.2];

                    expect([field.light, toast.light]).toEqual([light, light]);

                    for (const ground of [
                        ...over('--ui-color-surface-control', palette, scheme),
                        raised(palette, scheme),
                    ]) {
                        const lit = layered(light, ground, scheme, palette);

                        expect(contrastRatio(lit, ground), ground).toBeGreaterThanOrEqual(least);
                        expect(contrastRatio(lit, pole), ground).toBeGreaterThan(
                            contrastRatio(ground, pole),
                        );
                    }
                });

                it.runIf(scheme === 'dark')(
                    "sweeps a card in two thirds of a button's light, and in its tint over glass",
                    async () => {
                        // Whole, it took the muted text under its floor; in the light scheme no part
                        // of it that shows leaves that text legible, so a card takes its tint there.
                        const light = await buttonLit(scheme, palette);
                        const glassy = palette.page !== undefined && !more;

                        expect(light).toContain(' / 0.24)');
                        expect(await cardSheen(scheme, palette)).toBe(
                            glassy
                                ? await cardTint(scheme, palette)
                                : light.replace(' / 0.24)', ' / 0.16)'),
                        );
                    },
                );

                it.runIf(scheme === 'dark' && palette.page !== undefined && !more)(
                    "lights a card on glass over a dark page as far as a button's light whole would",
                    async () => {
                        // Two thirds of the light moved it by 1.12:1 over black, the darkest page a
                        // glass can lie on, where the light whole comes to 1.21:1 and a field takes it.
                        const surface = laid(
                            '--ui-color-surface-raised',
                            '#000000',
                            scheme,
                            palette,
                        );
                        const moved = (light: string): number =>
                            contrastRatio(layered(light, surface, scheme, palette), surface);

                        expect(moved(await cardSheen(scheme, palette))).toBeGreaterThanOrEqual(
                            moved(await buttonLit(scheme, palette)),
                        );
                    },
                );
            });
        });
    });
});

/**
 * The playground's gate. A story that stops compiling or stops rendering fails here rather
 * than on the deploy, which runs after the required check.
 */
describe('token stories', () => {
    it('shows every declared token, so the page cannot fall behind the set', async () => {
        const container = await mountStory(Defaults, meta, 'Defaults');

        for (const token of tokens) {
            expect(container.textContent, token).toContain(token);
        }
    });

    it('meets the bar, which a table of swatches is not exempt from', async () => {
        await expectAccessible(await mountStory(Defaults, meta, 'Defaults'));
    });

    it('shows every derived role with the formula it computes from', async () => {
        const container = await mountStory(Derived, meta, 'Derived');

        for (const token of derivedTokens) {
            expect(container.textContent, token).toContain(token);
            expect(container.textContent, token).toContain(formulas[token]);
        }
    });

    it('meets the bar over the derived roles too', async () => {
        await expectAccessible(await mountStory(Derived, meta, 'Derived'));
    });

    it('renders the dark scheme from the sheet, without restating a value', async () => {
        const container = await mountStory(DarkScheme, meta, 'DarkScheme');
        const painted = container.querySelector('.panel');

        if (painted === null) {
            throw new Error('the dark story rendered no panel');
        }

        // The browser resolved `light-dark()` rather than the test asserting it did: this
        // is the dark branch, computed, and it is not the light one.
        expect(getComputedStyle(painted).backgroundColor).toBe('rgb(17, 24, 39)');
        expect(getComputedStyle(painted).colorScheme).toBe('dark');
    });

    it('meets the bar in the dark scheme too — a scheme with no story has no floor', async () => {
        await expectAccessible(await mountStory(DarkScheme, meta, 'DarkScheme'));
    });

    it('carries a derived role into a second theme, hue and all', async () => {
        const container = await mountStory(YourOwnTheme, meta, 'YourOwnTheme');
        const swatch = container.querySelector(
            '[data-ui-theme] [data-token="--ui-color-accent-hover"]',
        );

        if (swatch === null) {
            throw new Error('the theme story rendered no accent-hover swatch');
        }

        const themed = channels(sRGB(getComputedStyle(swatch).backgroundColor));
        const shipped = channels(painted('--ui-color-accent-hover', 'light'));

        // Nothing in the theme block declares this name — it redeclares three grounds and
        // stops. The swatch is purple because the formula resolved against those grounds
        // where it was used, which is the whole measurement item 1 turned on.
        expect(themed.red, 'the theme is purple').toBeGreaterThan(themed.green);
        expect(shipped.red, 'the default is blue').toBeLessThan(shipped.green);
    });

    it('meets the bar under a second theme — a theme with no story has no floor', async () => {
        await expectAccessible(await mountStory(YourOwnTheme, meta, 'YourOwnTheme'));
    });

    it("keeps a host's theme on its own formulas when the toolbar picks a shipped one", async () => {
        const container = await mountStory(YourOwnTheme, meta, 'YourOwnTheme', {
            theme: matrix.name,
        });
        const swatch = container.querySelector('[data-ui-theme] [data-token="--ui-color-hover"]');

        if (swatch === null) {
            throw new Error('the theme story rendered no hover swatch');
        }

        const hover = channels(sRGB(getComputedStyle(swatch).backgroundColor));

        // Matrix writes its hover as a value, #cfd9ce, and a theme nested under it inherits
        // that value instead of resolving its own formula: green over red. Mixed from the
        // host's own grounds, the formula is purple, red over green.
        expect(hover.red, "the host's purple").toBeGreaterThan(hover.green);
    });
});

/**
 * The playground renders under the sheet, which is what a host does and what the site did
 * not.
 *
 * Every component writes `var(--ui-token, fallback)`, and a fallback is a bare literal —
 * the `light-dark()` pairs live only in {@link tokenStyleSheet}. So a preview that inserted
 * nothing rendered the fallbacks, and the dark half of this package could not be seen at
 * all except in the one story that built its own sheet. `.storybook/preview.ts` inserts it
 * under every story now, and `tests/stories.ts` composes those annotations, so the claim is
 * checkable here rather than only visible in a browser.
 *
 * **The third leg needs no test of its own.** That `color-scheme` plus the sheet yields the
 * dark values is what the whole *in the dark scheme* block above already measures; what was
 * missing was never the mechanism, only whether the playground had it.
 */
describe('what the playground renders under', () => {
    it('puts the sheet under a story, so a token resolves to its value and not its fallback', async () => {
        const container = await mountStory(Defaults, meta, 'Defaults');
        const probe = document.createElement('div');
        // The ground alone, with no fallback behind it: this is blank on a page that
        // declared no `:root` block, and the declared value on a page that did.
        probe.style.color = 'var(--ui-color-accent)';
        container.append(probe);

        expect(sRGB(getComputedStyle(probe).color)).toBe(defaults['--ui-color-accent']);
    });

    it('declares the scheme axis, which is what makes a dark value reachable at all', async () => {
        await mountStory(Defaults, meta, 'Defaults');

        // `color-scheme` is a real property rather than a custom one, so it can never be a
        // token — and without it declared, `light-dark()` resolves to its first argument
        // whatever the reader asked for.
        expect(getComputedStyle(document.documentElement).colorScheme).toBe('light dark');
    });

    it('writes the scheme the toolbar asked for, on the root rather than on a wrapper', async () => {
        await mountStory(Defaults, meta, 'Defaults');

        // The page takes its scheme from the root and not from the story, so a scheme written
        // on a wrapper would leave a dark component on a light page. The default is the
        // reader's own setting, which is what the sheet already declares.
        expect(document.documentElement.style.colorScheme).toBe('light dark');
    });

    describe('the page it draws a story on', () => {
        afterEach(() => {
            // The scheme a test chose, which every test after it would be under.
            document.documentElement.style.removeProperty('color-scheme');
        });

        it.each(['light', 'dark'])(
            'is painted in the %s scheme when asked for it',
            async (scheme) => {
                await mountStory(Defaults, meta, 'Defaults', { scheme });

                const probe = document.createElement('div');
                probe.style.colorScheme = scheme;
                probe.style.backgroundColor = 'Canvas';
                document.body.append(probe);

                // With no colour of its own the page would show the white Storybook lays behind
                // it, whichever the scheme.
                expect(getComputedStyle(document.body).backgroundColor).toBe(
                    getComputedStyle(probe).backgroundColor,
                );
            },
        );

        it('is left unpainted once the story goes', async () => {
            await mountStory(Defaults, meta, 'Defaults');
            document.body.replaceChildren();

            expect(getComputedStyle(document.body).backgroundColor).toBe('rgba(0, 0, 0, 0)');
        });
    });
});

/**
 * The playground's reduced-motion control, which RFC 0004 put first in its rollout: the
 * second state of every effect is the one easiest to ship broken, because nobody sees it by
 * accident.
 *
 * A page cannot ask for less motion on the reader's behalf, so the control writes what the
 * reader's setting would — the sheet's own reduced-motion rule, without its condition. What
 * it has to collapse is read off that rule here too, so the check follows the collapse as it
 * grows, as the control does.
 */
describe('the reduced-motion control the playground carries', () => {
    /** Every name the reader's setting collapses. */
    const collapsed = [...declarations(styleRule(reducedMotion().cssRules[0])).keys()];

    /** A duration as the story's tree resolves it, in seconds, with no fallback behind it. */
    function resolved(container: HTMLElement, name: string): number {
        const probe = document.createElement('div');
        probe.style.transitionDuration = `var(${name})`;
        container.append(probe);

        return Number.parseFloat(getComputedStyle(probe).transitionDuration);
    }

    /** A loop's count as the story's tree resolves it, with no fallback behind it. */
    function rounds(container: HTMLElement, name: string): string {
        const probe = document.createElement('div');
        probe.style.animationIterationCount = `var(${name})`;
        container.append(probe);

        return getComputedStyle(probe).animationIterationCount;
    }

    /** How long the button a story rendered takes to change colour, in seconds. */
    function transition(container: HTMLElement): number {
        const button = container.querySelector('ui-button')?.shadowRoot?.querySelector('button');

        if (button === null || button === undefined) {
            throw new Error('the story rendered no button');
        }

        return Number.parseFloat(getComputedStyle(button).transitionDuration);
    }

    it("collapses every name the reader's setting collapses when the toolbar asks for less motion", async () => {
        const container = await mountStory(Defaults, meta, 'Defaults', { motion: 'reduce' });

        // Short but not zero, as the setting leaves it, and a loop one round. A derived name
        // nobody declared resolves to no duration at all, and a ground left alone to its own.
        expect(collapsed.length).toBeGreaterThan(1);

        for (const name of collapsed) {
            if (name.startsWith('--ui-iteration-')) {
                expect(rounds(container, name), name).toBe('1');
            } else {
                expect(resolved(container, name), name).toBeGreaterThan(0);
                expect(resolved(container, name), name).toBeLessThan(0.001);
            }
        }
    });

    it('takes the time out of a component a story renders, as the setting does', async () => {
        const container = await mountStory(Primary, buttonMeta, 'Primary', { motion: 'reduce' });

        expect(transition(container)).toBeGreaterThan(0);
        expect(transition(container)).toBeLessThan(0.001);
    });

    it('leaves the motion to the reader by default, and nothing behind once a story goes', async () => {
        await mountStory(Primary, buttonMeta, 'Primary', { motion: 'reduce' });
        document.body.replaceChildren();

        // The collapse went with the story that carried it, so the next one, asking for
        // nothing, moves on the step the sheet declares. Read through the purpose the button
        // reads, which only the collapse declares: a collapse left in the head would still be
        // in force there, where the next story's sheet redeclares the step and hides it.
        const container = await mountStory(Primary, buttonMeta, 'Primary');

        expect(transition(container)).toBe(0.15);
    });
});

/**
 * The playground's density control, RFC 0008's axis beside the scheme and the theme: the
 * attribute, written on the root as the theme is, where the token sheet makes the page compact
 * from `<body>` down.
 */
describe('the density control the playground carries', () => {
    /** The button a story rendered. */
    function button(container: HTMLElement): HTMLButtonElement {
        const found = container.querySelector('ui-button')?.shadowRoot?.querySelector('button');

        if (found === null || found === undefined) {
            throw new Error('the story rendered no button');
        }

        return found;
    }

    it('leaves the root without a density by default', async () => {
        await mountStory(Primary, buttonMeta, 'Primary');

        expect(document.documentElement.hasAttribute('data-ui-density')).toBe(false);
    });

    it('makes the page compact when the toolbar asks for it, from <body> down', async () => {
        const container = await mountStory(Primary, buttonMeta, 'Primary', { density: 'compact' });

        expect(document.documentElement.dataset['uiDensity']).toBe('compact');
        expect(getComputedStyle(document.body).fontSize).toBe('14px');
        expect(getComputedStyle(button(container)).paddingTop).toBe('6px');
    });

    it('takes the density away with the next story that asks for none', async () => {
        await mountStory(Primary, buttonMeta, 'Primary', { density: 'compact' });
        document.body.replaceChildren();

        const container = await mountStory(Primary, buttonMeta, 'Primary');

        expect(document.documentElement.hasAttribute('data-ui-density')).toBe(false);
        expect(getComputedStyle(button(container)).paddingTop).toBe('8px');
    });
});
