import { afterEach, describe, expect, it } from 'vitest';
import { unsafeCSS } from 'lit';
import { cdp, userEvent } from 'vitest/browser';
// The playwright provider is what puts `send` on `CDPSession` — see `tokens.test.ts`.
import type {} from '@vitest/browser-playwright';
import {
    buttonEffects,
    controlEffects,
    fieldEffects,
    panelEffects,
    pressed,
    surfaceEffects,
    type Panel,
} from '../src/effects.js';
import { held, released } from '../src/held.js';
import { farPole } from '../src/tokens.js';

/**
 * A component of the test's own that is a button: a host whose shadow root adopts the sheet built
 * for `component`, around a secondary control, with every duration taken out so a read is where an
 * effect lands.
 */
function mount(component: string): { host: HTMLElement; control: HTMLButtonElement } {
    const host = document.createElement('div');
    const root = host.attachShadow({ mode: 'open' });
    const sheet = buttonEffects(component).styleSheet;

    if (sheet === undefined) {
        throw new Error('the engine built no sheet to adopt');
    }

    root.adoptedStyleSheets = [sheet];
    root.innerHTML = '<button class="secondary">Press</button>';
    host.style.setProperty('--ui-duration-effect', '0s');
    host.style.setProperty('--ui-duration-state', '0s');
    document.body.append(host);

    const control = root.querySelector('button');

    if (control === null) {
        throw new Error('the fixture holds no control');
    }

    return { host, control };
}

afterEach(() => {
    for (const animation of document.getAnimations()) {
        animation.cancel();
    }

    document.body.replaceChildren();
});

describe("a button's effects", () => {
    /** Every selector a list of rules holds, its nested rules' among them, in order. */
    function selectors(rules: CSSRuleList): string[] {
        return Array.from(rules).flatMap((rule) => [
            ...(rule instanceof CSSStyleRule ? [rule.selectorText] : []),
            ...(rule instanceof CSSGroupingRule ? selectors(rule.cssRules) : []),
        ]);
    }

    /** The selectors of the sheet built for a component whose control answers to `control`. */
    function built(...control: [] | [ReturnType<typeof unsafeCSS>]): string[] {
        const sheet = buttonEffects('test', ...control).styleSheet;

        if (sheet === undefined) {
            throw new Error('the engine built no sheet');
        }

        return selectors(sheet.cssRules);
    }

    it('names the control a component hands it wherever it names a button, and a button where none', () => {
        const plain = built();
        const linked = built(unsafeCSS(':is(button, a)'));
        // A button by name, which the band inside the control, `.edge`, is not.
        const button = /(?<![\w-])button(?![\w-])/;

        expect(
            plain.filter((selector) => button.test(selector)),
            'a button named',
        ).not.toEqual([]);
        expect(linked).toEqual(
            plain.map((selector) => selector.replaceAll(new RegExp(button, 'g'), ':is(button, a)')),
        );
    });

    it("draws an effect under the component's own taste name", async () => {
        const { host, control } = mount('test');
        host.style.setProperty('--ui-taste-test-focus-move', 'lift');

        await userEvent.tab();

        expect(getComputedStyle(control).translate).toBe('0px -2px');
    });

    it.each([
        ["the page's taste", '--ui-taste-focus-move', '0px -2px'],
        ['a choice', '--ui-motion-focus-move', '0px -2px'],
        ["another component's taste", '--ui-taste-button-focus-move', 'none'],
    ])('reads %s as a component of its own does', async (_whose, name, translate) => {
        const { host, control } = mount('test');
        host.style.setProperty(name, 'lift');

        await userEvent.tab();

        expect(getComputedStyle(control).translate).toBe(translate);
    });

    it('breaks a button and spreads its ripple through one listener, where its sheet chose both', () => {
        const control = document.createElement('button');
        control.style.cssText =
            'display: block; box-sizing: border-box; width: 100px; height: 40px; margin: 20px 0 0 30px';

        for (const [name, value] of [
            ['--ui-fx-press', 'shatter'],
            ['--ui-fx-press-time', '240ms'],
            ['--ui-fx-press-curve', 'linear'],
            ['--ui-fx-ripple-time', '520ms'],
            ['--ui-fx-ripple-curve', 'linear'],
        ] as const) {
            control.style.setProperty(name, value);
        }

        control.addEventListener('pointerdown', pressed);
        document.body.append(control);

        const box = control.getBoundingClientRect();
        const at = { clientX: box.left + 30, clientY: box.top + 10 };

        control.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, ...at }));

        try {
            expect(control.style.filter, 'broken').toBe('url("#ui-break")');
            expect(control.hasAttribute('data-ripple'), 'rippling').toBe(true);
        } finally {
            // Let go, so the pieces go back together and the press's listeners leave the page.
            window.dispatchEvent(new PointerEvent('pointerup', at));
        }
    });
});

/** The button's drop, as the engine computes it on a light page. */
const raised = 'rgba(0, 0, 0, 0.25) 0px 2px 4px -1px, rgba(0, 0, 0, 0.35) 0px 6px 14px -4px';

/**
 * A field of the test's own: a host whose shadow root adopts the sheet built for `component`, whose
 * control is the element that name names, alone in the box a field draws its glow on — with every
 * duration taken out, and the effects `choices` names chosen.
 */
function field(
    component: 'input' | 'textarea' | 'select',
    able: string,
    choices: Readonly<Record<string, string>>,
    attributes = '',
): { host: HTMLElement; control: HTMLElement; box: HTMLElement; label: HTMLElement } {
    const host = document.createElement('div');
    const root = host.attachShadow({ mode: 'open', delegatesFocus: true });
    const sheet = fieldEffects(component, able).styleSheet;

    if (sheet === undefined) {
        throw new Error('the engine built no sheet to adopt');
    }

    root.adoptedStyleSheets = [sheet];
    root.innerHTML = `<label for="control">Name</label><span class="glow" style="display: grid"><${component} id="control" ${attributes}></${component}></span>`;
    host.style.setProperty('--ui-duration-effect', '0s');
    host.style.setProperty('--ui-duration-state', '0s');

    for (const [moment, effect] of Object.entries(choices)) {
        host.style.setProperty(`--ui-motion-${moment}`, effect);
    }

    document.body.append(host);

    const control = root.querySelector<HTMLElement>(component);
    const box = root.querySelector<HTMLElement>('.glow');
    const label = root.querySelector<HTMLElement>('label');

    if (control === null || box === null || label === null) {
        throw new Error('the fixture holds no field');
    }

    return { host, control, box, label };
}

/** What the engine computes `value` to as a colour, on an element of the page. */
function colour(value: string): string {
    const probe = document.createElement('div');
    probe.style.color = value;
    document.body.append(probe);

    try {
        return getComputedStyle(probe).color;
    } finally {
        probe.remove();
    }
}

/** The animations an element's one list plays, the kinds that play nothing left out. */
function playing(target: Element, pseudo?: string): readonly string[] {
    return getComputedStyle(target, pseudo)
        .animationName.split(', ')
        .filter((name) => name !== 'none');
}

/** The one CSS animation named `name` running on `target` or a layer of it. */
function running(target: HTMLElement, name: string): CSSAnimation {
    const found = target
        .getAnimations({ subtree: true })
        .find(
            (animation): animation is CSSAnimation =>
                animation instanceof CSSAnimation && animation.animationName === name,
        );

    if (found === undefined) {
        throw new Error(`no ${name} running`);
    }

    return found;
}

/** A text control's guard, as `src/input.ts` hands it over. */
const typed = ':not(:disabled):not([readonly])';

describe("a field's effects", () => {
    afterEach(async () => {
        await cdp().send('Input.dispatchMouseEvent', {
            type: 'mouseMoved',
            x: innerWidth - 1,
            y: innerHeight - 1,
            buttons: 0,
        });
    });

    it.each([
        ['an input', 'input', typed],
        ['a textarea', 'textarea', typed],
        ['a select', 'select', ':not(:disabled)'],
    ] as const)("raises %s under the pointer, the button's drop", async (_what, tag, able) => {
        const { control } = field(tag, able, { 'hover-shadow': 'raise' });

        await userEvent.hover(control);

        expect(getComputedStyle(control).boxShadow).toBe(raised);
    });

    it.each([
        ['disabled', 'disabled'],
        ['read-only', 'readonly'],
    ])('raises nothing under the pointer on a field that is %s', async (_what, attribute) => {
        const { control } = field('input', typed, { 'hover-shadow': 'raise' }, attribute);

        await userEvent.hover(control);

        expect(getComputedStyle(control).boxShadow).toBe('none');
    });

    it('lets the focus win: a pointer resting on a focused field changes nothing', async () => {
        const { control } = field('input', typed, { 'hover-shadow': 'raise' });

        await userEvent.tab();
        await userEvent.hover(control);

        expect(getComputedStyle(control).boxShadow).toBe('none');
    });

    it('raises it at the focus, and lifts the box round it two pixels, the ring with it', async () => {
        const { control, box } = field('input', typed, {
            'focus-shadow': 'raise',
            'focus-move': 'lift',
        });

        await userEvent.tab();

        expect(getComputedStyle(control).boxShadow, 'raised').toBe(raised);
        expect(getComputedStyle(control).translate, 'the control itself stays').toBe('none');
        expect(getComputedStyle(box).translate, 'the box lifted').toBe('0px -2px');
    });

    it.each([
        ['hover-fill', 'tint'],
        ['hover-shadow', 'raise'],
        ['hover-shadow', 'glow'],
        ['focus-fill', 'tint'],
        ['focus-shadow', 'raise'],
        ['focus-move', 'lift'],
    ])(
        'moves the shadow, the fill and the place once %s is %s, and only then',
        (moment, effect) => {
            const still = field('input', typed, {});
            const moving = field('input', typed, { [moment]: effect });
            // A value of its own for each token, so each is read where it is written.
            const tokens = {
                '--ui-duration-state': '0.1s',
                '--ui-duration-effect': '0.2s',
                '--ui-easing-state': 'linear',
                '--ui-easing-enter': 'ease-in',
            };

            for (const [name, value] of Object.entries(tokens)) {
                moving.host.style.setProperty(name, value);
            }

            const transitions = (control: HTMLElement, box: HTMLElement): readonly string[] => [
                getComputedStyle(control).transitionProperty,
                getComputedStyle(box).transitionProperty,
            ];

            expect(transitions(moving.control, moving.box), 'chosen').toEqual([
                'border-color, box-shadow, background-color',
                'translate',
            ]);
            expect(
                [moving.control, moving.box].map((target) => {
                    const styles = getComputedStyle(target);

                    return [styles.transitionDuration, styles.transitionTimingFunction];
                }),
                'the boundary on the state, the shadow and the place on an effect',
            ).toEqual([
                ['0.1s, 0.2s, 0.2s', 'linear, ease-in, ease-in'],
                ['0.2s', 'ease-in'],
            ]);
            expect(transitions(still.control, still.box), 'nothing chosen').toEqual(['all', 'all']);
        },
    );

    it('hands the ring the glide while the reader can see the focus, never in forced colours', async () => {
        const { control } = field('input', typed, { 'focus-ring': 'glide' });
        const handed = (): readonly string[] =>
            ['', '-time', '-curve'].map((name) =>
                getComputedStyle(control).getPropertyValue(`--ui-fx-ring${name}`),
            );

        await userEvent.tab();

        expect(handed(), 'handed').toEqual(['glide', '360ms', 'cubic-bezier(0.4, 0, 0.2, 1)']);

        await cdp().send('Emulation.setEmulatedMedia', {
            features: [{ name: 'forced-colors', value: 'active' }],
        });

        try {
            expect(handed(), 'in forced colours').toEqual(['', '', '']);
        } finally {
            await cdp().send('Emulation.setEmulatedMedia', { features: [] });
        }
    });

    it('moves the label on its own transition where the accent is chosen for it', () => {
        const { host, label } = field('input', typed, { 'focus-label': 'accent' });
        host.style.setProperty('--ui-duration-effect', '0.2s');
        host.style.setProperty('--ui-easing-state', 'linear');

        const styles = getComputedStyle(label);

        expect([
            styles.transitionProperty,
            styles.transitionDuration,
            styles.transitionTimingFunction,
        ]).toEqual(['color', '0.2s', 'linear']);
    });

    it('takes the label to the accent at the focus, with a fifth of the text in it', async () => {
        const { host, label } = field('input', typed, { 'focus-label': 'accent' });
        host.style.setProperty('--ui-color-accent', 'rgb(0, 0, 255)');
        host.style.setProperty('--ui-color-text', 'rgb(0, 0, 0)');

        const resting = getComputedStyle(label).color;

        await userEvent.tab();

        const mixed = colour('color-mix(in oklab, rgb(0, 0, 255) 80%, rgb(0, 0, 0))');

        expect(getComputedStyle(label).color, 'at the focus').toBe(mixed);
        expect(resting, 'before it').not.toBe(mixed);
    });

    it('sends a band of the danger out from a field in error, rounds of a flourish that settle', () => {
        const { host, box } = field(
            'input',
            typed,
            { 'invalid-border': 'pulse' },
            'aria-invalid="true"',
        );
        host.style.setProperty('--ui-duration-flourish', '0.5s');
        host.style.setProperty('--ui-easing-enter', 'ease-in');
        host.style.setProperty('--ui-iteration-settle', '3');

        const layer = getComputedStyle(box, '::after');

        expect([
            layer.animationName,
            layer.animationDuration,
            layer.animationTimingFunction,
            layer.animationIterationCount,
        ]).toEqual(['ui-pulse-danger', '0.5s', 'ease-in', '3']);
        expect(
            [layer.position, layer.top, layer.left, layer.pointerEvents],
            'a layer round the box, which takes no pointer',
        ).toEqual(['absolute', '0px', '0px', 'none']);
        expect(getComputedStyle(box).position, 'the box it is laid out against').toBe('relative');
    });

    it('draws the band from the boundary out to 12px, fading from half the danger to nothing', () => {
        const { host, box } = field(
            'input',
            typed,
            { 'invalid-border': 'pulse' },
            'aria-invalid="true"',
        );
        host.style.setProperty('--ui-color-danger', 'rgb(200, 0, 0)');
        host.style.setProperty('--ui-duration-flourish', '10s');
        host.style.setProperty('--ui-easing-enter', 'linear');

        const pulse = running(box, 'ui-pulse-danger');

        pulse.pause();
        pulse.currentTime = 0;

        // An animated shadow's colour is computed in the space it moves through.
        const danger = (opacity: number): string =>
            colour(`oklab(from rgb(200, 0, 0) l a b / ${String(opacity)})`);

        expect(getComputedStyle(box, '::after').boxShadow, 'leaving').toBe(
            `${danger(0.5)} 0px 0px 0px 0px`,
        );

        pulse.currentTime = 5000;

        expect(getComputedStyle(box, '::after').boxShadow, 'halfway').toBe(
            `${danger(0.25)} 0px 0px 0px 6px`,
        );
    });

    it('tints a field in error from a fifth of the danger back to its fill, rounds that settle', () => {
        const { host, control } = field(
            'input',
            typed,
            { 'invalid-fill': 'flash' },
            'aria-invalid="true"',
        );
        host.style.setProperty('--ui-duration-flourish', '0.5s');
        host.style.setProperty('--ui-easing-exit', 'linear');
        host.style.setProperty('--ui-iteration-settle', '3');

        const styles = getComputedStyle(control);

        // An error's fill's place in the control's one list, the shadow's and the focus's fill's
        // before it playing nothing.
        expect([
            styles.animationName,
            styles.animationDuration,
            styles.animationTimingFunction,
            styles.animationIterationCount,
        ]).toEqual([
            'none, none, ui-flash, ui-halo',
            '0s, 0s, 0.5s, 0.5s',
            'ease, ease, linear, linear',
            '1, 1, 3, 3',
        ]);

        host.style.setProperty('--ui-color-danger', 'rgb(200, 0, 0)');
        host.style.setProperty('--ui-color-surface-control', 'rgb(255, 255, 255)');
        host.style.setProperty('--ui-duration-flourish', '10s');

        const flash = running(control, 'ui-flash');

        flash.pause();
        flash.currentTime = 0;

        expect(getComputedStyle(control).backgroundColor).toBe(
            colour('color-mix(in oklab, rgb(200, 0, 0) 20%, rgb(255, 255, 255))'),
        );
    });

    it('sends nothing out and tints nothing where the field is not in error', () => {
        const { control, box } = field('input', typed, {
            'invalid-border': 'pulse',
            'invalid-fill': 'flash',
        });

        expect(playing(box, '::after'), 'the band').toEqual([]);
        expect(playing(control), 'the fill').toEqual([]);
    });

    it("glows a field under the pointer, the button's light of the accent round it", async () => {
        const { host, control } = field('input', typed, { 'hover-shadow': 'glow' });
        host.style.setProperty('--ui-color-accent', 'rgb(10, 20, 30)');

        await userEvent.hover(control);

        expect(getComputedStyle(control).boxShadow).toBe(
            'color(srgb 0.0392157 0.0784314 0.117647 / 0.5) 0px 0px 12px 2px',
        );
    });

    it("tints a field under the pointer and at the focus with the button's own tint", async () => {
        const tokens = {
            '--ui-color-accent': 'rgb(0, 0, 255)',
            '--ui-color-surface-control': 'rgb(240, 240, 240)',
        };
        const { host, control } = field('input', typed, {
            'hover-fill': 'tint',
            'focus-fill': 'tint',
        });
        const button = document.createElement('div');
        const root = button.attachShadow({ mode: 'open' });
        const sheet = buttonEffects('test').styleSheet;

        if (sheet === undefined) {
            throw new Error('the engine built no sheet to adopt');
        }

        root.adoptedStyleSheets = [sheet];
        root.innerHTML = '<button class="secondary" style="display: block">Tinted</button>';
        button.style.setProperty('--ui-motion-hover-fill', 'tint');

        for (const [name, value] of Object.entries(tokens)) {
            host.style.setProperty(name, value);
            button.style.setProperty(name, value);
        }

        document.body.append(button);

        const own = root.querySelector('button');

        if (own === null) {
            throw new Error('the button rendered no control');
        }

        const resting = getComputedStyle(control).backgroundColor;

        await userEvent.hover(own);

        const buttons = getComputedStyle(own).backgroundColor;

        await userEvent.hover(control);

        expect(getComputedStyle(control).backgroundColor, 'under the pointer').toBe(buttons);
        expect(buttons, 'a tint at all').not.toBe(resting);

        await userEvent.tab();

        expect(getComputedStyle(control).backgroundColor, 'at the focus').toBe(buttons);
    });

    // The edge too, whose band is the pointer's answer in the darkening's place: under the
    // darkening the whole boundary went to the text, and the band was lost in it.
    it.each([['none'], ['edge']])(
        "takes the darkening's place under the pointer under %s, the boundary at rest, a field in error's red kept",
        async (effect) => {
            const plain = field('input', typed, { 'hover-border': effect });
            const erring = field('input', typed, { 'hover-border': effect }, 'aria-invalid="true"');

            for (const { host } of [plain, erring]) {
                host.style.setProperty('--ui-color-border', 'rgb(1, 2, 3)');
                host.style.setProperty('--ui-color-danger', 'rgb(200, 0, 0)');
            }

            await userEvent.hover(plain.control);

            expect(getComputedStyle(plain.control).borderTopColor, 'at rest').toBe('rgb(1, 2, 3)');

            await userEvent.hover(erring.control);

            expect(getComputedStyle(erring.control).borderTopColor, 'in error').toBe(
                'rgb(200, 0, 0)',
            );
        },
    );

    it("bursts light out round a field as the focus arrives, on the shadow's place in its list", async () => {
        const { host, control } = field('input', typed, { 'focus-shadow': 'burst' });
        host.style.setProperty('--ui-duration-flourish', '0.5s');
        host.style.setProperty('--ui-easing-enter', 'ease-in');

        await userEvent.tab();

        const styles = getComputedStyle(control);

        expect([
            styles.animationName,
            styles.animationDuration,
            styles.animationTimingFunction,
        ]).toEqual(['ui-burst, none, none', '0.5s, 0s, 0s', 'ease-in, ease, ease']);
    });

    it('draws the burst from four fifths of the accent at the boundary out to nothing, 10px and 15px soft', async () => {
        const { host, control } = field('input', typed, { 'focus-shadow': 'burst' });
        host.style.setProperty('--ui-color-accent', 'rgb(200, 0, 0)');
        host.style.setProperty('--ui-duration-flourish', '10s');
        host.style.setProperty('--ui-easing-enter', 'linear');

        await userEvent.tab();

        const burst = running(control, 'ui-burst');
        // An animated shadow's colour is computed in the space it moves through.
        const accent = (opacity: number): string =>
            colour(`oklab(from rgb(200, 0, 0) l a b / ${String(opacity)})`);

        burst.pause();
        burst.currentTime = 0;

        expect(getComputedStyle(control).boxShadow, 'arriving').toBe(
            `${accent(0.8)} 0px 0px 0px 0px`,
        );

        burst.currentTime = 5000;

        expect(getComputedStyle(control).boxShadow, 'halfway').toBe(
            `${accent(0.4)} 0px 0px 7.5px 5px`,
        );
    });

    it('plays the burst and the flash at once on a field in error the focus arrives at', async () => {
        const { host, control } = field(
            'input',
            typed,
            { 'focus-shadow': 'burst', 'invalid-fill': 'flash' },
            'aria-invalid="true"',
        );
        host.style.setProperty('--ui-duration-flourish', '10s');

        await userEvent.tab();

        expect(playing(control)).toEqual(['ui-burst', 'ui-flash', 'ui-halo']);
    });

    it("hands the ring the glitch, a flourish's time, a straight clock and its two lines' colours", async () => {
        const { host, control } = field('input', typed, { 'focus-ring': 'glitch' });
        host.style.setProperty('--ui-color-danger', 'rgb(1, 2, 3)');
        host.style.setProperty('--ui-color-info', 'rgb(4, 5, 6)');

        await userEvent.tab();

        const styles = getComputedStyle(control);

        expect(
            ['', '-time', '-curve', '-left', '-right'].map((name) =>
                styles.getPropertyValue(`--ui-fx-ring${name}`),
            ),
        ).toEqual(['glitch', '520ms', 'linear', 'rgb(1, 2, 3)', 'rgb(4, 5, 6)']);
    });

    it('lights the label with a glow of the accent at the focus, on its own transition', async () => {
        const { host, label } = field('input', typed, { 'focus-label': 'glow' });
        host.style.setProperty('--ui-color-accent', 'rgb(10, 20, 30)');
        host.style.setProperty('--ui-duration-effect', '0.2s');
        host.style.setProperty('--ui-easing-state', 'linear');

        const styles = getComputedStyle(label);

        expect(
            [styles.transitionProperty, styles.transitionDuration, styles.transitionTimingFunction],
            'its transition',
        ).toEqual(['text-shadow', '0.2s', 'linear']);

        host.style.setProperty('--ui-duration-effect', '0s');

        await userEvent.tab();

        expect(getComputedStyle(label).textShadow, 'at the focus').toBe(
            'color(srgb 0.0392157 0.0784314 0.117647 / 0.7) 0px 0px 8px',
        );
    });

    it("splits a field in error's boundary into the danger and the info, twice the rounds an effect takes", () => {
        const { host, box } = field(
            'input',
            typed,
            { 'invalid-border': 'split' },
            'aria-invalid="true"',
        );
        host.style.setProperty('--ui-duration-effect', '0.2s');
        host.style.setProperty('--ui-iteration-settle', '3');

        const layer = getComputedStyle(box, '::after');

        expect([
            layer.animationName,
            layer.animationDuration,
            layer.animationTimingFunction,
            layer.animationIterationCount,
        ]).toEqual(['ui-split', '0.2s', 'linear', '6']);
        expect([layer.position, layer.pointerEvents], 'on the layer round the box').toEqual([
            'absolute',
            'none',
        ]);

        host.style.setProperty('--ui-color-danger', 'rgb(200, 0, 0)');
        host.style.setProperty('--ui-color-info', 'rgb(0, 0, 200)');
        host.style.setProperty('--ui-duration-effect', '10s');

        const split = running(box, 'ui-split');

        split.pause();

        // Each of its four keyframes, held where it is written: thrown 3px either way, back, 2px
        // and a pixel down, and a pixel.
        const thrown = [
            [2000, 'rgb(200, 0, 0) -3px 0px 0px 0px, rgb(0, 0, 200) 3px 0px 0px 0px'],
            [4000, 'rgb(200, 0, 0) 3px 0px 0px 0px, rgb(0, 0, 200) -3px 0px 0px 0px'],
            [6000, 'rgb(200, 0, 0) -2px 1px 0px 0px, rgb(0, 0, 200) 2px -1px 0px 0px'],
            [8000, 'rgb(200, 0, 0) 1px 0px 0px 0px, rgb(0, 0, 200) -1px 0px 0px 0px'],
        ] as const;

        for (const [time, shadow] of thrown) {
            split.currentTime = time;

            expect(getComputedStyle(box, '::after').boxShadow, String(time)).toBe(shadow);
        }
    });

    it("holds the button's light inside the boundary at the focus", async () => {
        const { host, control } = field('input', typed, { 'focus-shadow': 'inner' });
        host.style.setProperty('--ui-color-accent', 'rgb(10, 20, 30)');

        await userEvent.tab();

        expect(getComputedStyle(control).boxShadow).toBe(
            'rgb(10, 20, 30) 0px 0px 0px 1px inset, color(srgb 0.0392157 0.0784314 0.117647 / 0.5) 0px 0px 12px 2px inset',
        );
    });

    it("sweeps the button's sheen across a field at the focus, on the focus's fill's place in its list", async () => {
        const { host, control } = field('input', typed, { 'focus-fill': 'shimmer' });
        host.style.setProperty('--ui-duration-loop', '10s');
        host.style.setProperty('--ui-iteration-settle', '3');

        await userEvent.tab();

        const styles = getComputedStyle(control);

        expect(styles.backgroundImage, 'the sheen, and nothing behind it').toMatch(
            /^linear-gradient\(100deg, rgba\(0, 0, 0, 0\) 35%, .+ 50%, rgba\(0, 0, 0, 0\) 65%\), none$/,
        );
        expect([styles.backgroundSize, styles.backgroundRepeat]).toEqual([
            '250% 100%, auto',
            'no-repeat, no-repeat',
        ]);
        expect([
            styles.animationName,
            styles.animationDuration,
            styles.animationTimingFunction,
            styles.animationIterationCount,
        ]).toEqual([
            'none, ui-shimmer, ui-halo, none',
            '0s, 10s, 10s, 0s',
            'ease, linear, linear, ease',
            '1, 3, 3, 1',
        ]);

        // Through the property the button's sheen moves through, halfway across a round.
        const sweep = running(control, 'ui-shimmer');

        sweep.pause();
        sweep.currentTime = 5000;

        expect(getComputedStyle(control).getPropertyValue('--ui-fx-shimmer')).toBe('50%');
    });

    it('draws the sheen a secondary button sweeps, the accent moved off the text', async () => {
        const tokens = {
            '--ui-color-accent': 'rgb(0, 0, 255)',
            '--ui-color-text': 'rgb(0, 0, 0)',
        };
        const { host, control } = field('input', typed, { 'focus-fill': 'shimmer' });
        const button = document.createElement('div');
        const root = button.attachShadow({ mode: 'open' });
        const sheet = buttonEffects('test').styleSheet;

        if (sheet === undefined) {
            throw new Error('the engine built no sheet to adopt');
        }

        root.adoptedStyleSheets = [sheet];
        root.innerHTML = '<button class="secondary">Swept</button>';

        for (const [name, value] of Object.entries(tokens)) {
            host.style.setProperty(name, value);
            button.style.setProperty(name, value);
        }

        document.body.append(button);

        const own = root.querySelector('button');

        if (own === null) {
            throw new Error('the button rendered no control');
        }

        const sheen = colour(getComputedStyle(own).getPropertyValue('--ui-fx-sheen'));

        await userEvent.tab();

        expect(getComputedStyle(control).backgroundImage).toContain(`, ${sheen} 50%, `);
    });

    it('sweeps the sheen in front of what a component hands over as behind it', async () => {
        const { host, control } = field('input', typed, { 'focus-fill': 'shimmer' });
        host.style.setProperty('--ui-duration-loop', '10s');
        control.style.setProperty(
            '--ui-fx-behind',
            'linear-gradient(rgb(255, 0, 0), rgb(255, 0, 0))',
        );
        control.style.setProperty('--ui-fx-behind-size', '10px 10px');
        control.style.setProperty('--ui-fx-behind-position', 'right 4px center');

        await userEvent.tab();

        const styles = getComputedStyle(control);

        expect(styles.backgroundImage, 'the sheen, then what was behind').toMatch(
            /, linear-gradient\(rgb\(255, 0, 0\), rgb\(255, 0, 0\)\)$/,
        );
        expect(styles.backgroundSize, 'each its own size').toBe('250% 100%, 10px 10px');
        expect(styles.backgroundPosition, 'each its own place').toMatch(
            /, calc\(100% - 4px\) 50%$/,
        );
    });

    it.each([
        ['the sheen sweeps', { 'focus-fill': 'shimmer' }, '', 'ui-shimmer'],
        ['the flash plays', { 'invalid-fill': 'flash' }, 'aria-invalid="true"', 'ui-flash'],
    ] as const)(
        'rings the text with a halo in the fill made opaque for as long as %s, and lets it go after',
        async (_while, choices, attributes, light) => {
            const { host, control } = field('input', typed, choices, attributes);
            host.style.setProperty('--ui-color-surface-control', 'rgb(240, 240, 240, 0.2)');
            host.style.setProperty('--ui-duration-loop', '10s');
            host.style.setProperty('--ui-duration-flourish', '10s');

            await userEvent.tab();

            // The fill, opaque; an animated shadow's colour is computed in the space it moves through.
            const ring = colour('oklab(from rgb(240, 240, 240) l a b)');

            expect(getComputedStyle(control).textShadow, 'while it plays').toBe(
                `${ring} 0px 0px 1px, ${ring} 0px 0px 2px, ${ring} 0px 0px 3px, ${ring} 0px 0px 4px`,
            );

            for (const animation of [running(control, light), running(control, 'ui-halo')]) {
                animation.finish();
            }

            expect(getComputedStyle(control).textShadow, 'once it has played').toBe('none');
        },
    );

    /** Writes where the pointer is on the box round a field's control, as the engine writes it. */
    function pointed(box: HTMLElement, near: number, x: number, y: number, nx = 0, ny = 0): void {
        for (const [name, value] of Object.entries({
            near: String(near),
            x: `${String(x)}px`,
            y: `${String(y)}px`,
            nx: String(nx),
            ny: String(ny),
        })) {
            box.style.setProperty(`--ui-fx-pointer-${name}`, value);
        }
    }

    it.each([
        ['hover-fill', 'spotlight'],
        ['hover-shadow', 'cast'],
        ['hover-border', 'edge'],
    ])(
        "hands the engine an effect's time on the box where %s is %s, and only while the pointer can change the field",
        (moment, effect) => {
            const tokens = { '--ui-duration-effect': '0.3s' };
            const handed = (box: HTMLElement): string =>
                getComputedStyle(box).getPropertyValue('--ui-fx-follow');
            const chosen = field('input', typed, { [moment]: effect });
            const readonly = field('input', typed, { [moment]: effect }, 'readonly');
            const plain = field('input', typed, {});

            for (const { host } of [chosen, readonly, plain]) {
                for (const [name, value] of Object.entries(tokens)) {
                    host.style.setProperty(name, value);
                }
            }

            expect(handed(chosen.box), 'chosen').toBe('0.3s');
            expect(handed(readonly.box), 'read-only').toBe('');
            expect(handed(plain.box), 'nothing chosen').toBe('');
        },
    );

    /** What the light under the pointer is drawn from, each a value of its own in each scheme. */
    const lights = {
        '--ui-color-accent': 'rgb(0, 0, 200)',
        '--ui-color-surface-control': 'light-dark(rgb(250, 250, 250), rgb(40, 40, 40))',
        '--ui-color-text': 'light-dark(rgb(0, 0, 0), rgb(255, 255, 255))',
        '--ui-color-text-muted': 'light-dark(rgb(100, 100, 100), rgb(160, 160, 160))',
    };

    /** A field the pointer lights, drawn in {@link lights} under `scheme`, holding `extra`. */
    function lit(scheme: 'light' | 'dark', attributes = '', extra = ''): ReturnType<typeof field> {
        const drawn = field('input', typed, { 'hover-fill': 'spotlight' }, attributes);
        drawn.host.style.colorScheme = scheme;

        for (const [name, value] of Object.entries(lights)) {
            drawn.host.style.setProperty(name, value);
        }

        drawn.box.insertAdjacentHTML('beforeend', extra);

        return drawn;
    }

    it("lights the field in the button's light where the pointer is, as strong as it is near, in the light scheme", async () => {
        const { box, control } = lit('light');
        const { host, control: button } = mount('test');
        host.style.colorScheme = 'light';
        host.style.setProperty('--ui-motion-hover-fill', 'spotlight');

        for (const [name, value] of Object.entries(lights)) {
            host.style.setProperty(name, value);
        }

        const pictures: string[] = [];

        for (const near of [1, 0.5, 0]) {
            pointed(box, near, 30, 10);
            pointed(button, near, 30, 10);

            const light = getComputedStyle(button, '::after').backgroundImage;

            expect(light, 'the button has one').toMatch(/^radial-gradient\(64px at 30px 10px, /);
            expect(getComputedStyle(control).backgroundImage, `at ${String(near)}`).toBe(
                `${light}, radial-gradient(256px at 30px 10px, rgba(0, 0, 0, 0), rgba(0, 0, 0, 0) 70%), none`,
            );
            pictures.push(light);
        }

        expect(new Set(pictures).size, 'a strength for each').toBe(3);
        expect(
            [getComputedStyle(control).backgroundSize, getComputedStyle(control).backgroundRepeat],
            'and each whole',
        ).toEqual(['auto, auto, auto', 'no-repeat, no-repeat, no-repeat']);

        await userEvent.tab();

        expect(getComputedStyle(control).backgroundImage, 'the focus wins').toBe('none');
    });

    it('lights the field with its own tint where the pointer is, as strong as it is near, in the dark', async () => {
        const { box, control } = lit('dark');
        const tinted = field('input', typed, { 'hover-fill': 'tint' });
        tinted.host.style.colorScheme = 'dark';

        for (const [name, value] of Object.entries(lights)) {
            tinted.host.style.setProperty(name, value);
        }

        const tint = (): string | undefined =>
            /^radial-gradient\(64px at 30px 10px, rgba\(0, 0, 0, 0\), rgba\(0, 0, 0, 0\)\), radial-gradient\(256px at 30px 10px, (.+), rgba\(0, 0, 0, 0\) 70%\), none$/.exec(
                getComputedStyle(control).backgroundImage,
            )?.[1];

        pointed(box, 1, 30, 10);
        await userEvent.hover(tinted.control);

        expect(tint(), "the field's tint, where the pointer is nearest").toBe(
            getComputedStyle(tinted.control).backgroundColor,
        );

        pointed(box, 0.5, 30, 10);

        // The tint is as opaque as the fill, so half as near is half of it.
        expect(tint(), 'half as near').toMatch(/^oklch\([\d. ]+ \/ 0\.5\)$/);

        pointed(box, 0, 30, 10);

        expect(tint(), 'gone with the pointer').toMatch(/^oklch\([\d. ]+ \/ 0\)$/);
    });

    it('lights the field in front of what a component hands over as behind it, each at its own size and place', () => {
        const { box, control } = lit('light');
        control.style.setProperty(
            '--ui-fx-behind',
            'linear-gradient(rgb(255, 0, 0), rgb(255, 0, 0))',
        );
        control.style.setProperty('--ui-fx-behind-size', '10px 10px');
        control.style.setProperty('--ui-fx-behind-position', 'right 4px center');
        pointed(box, 1, 30, 10);

        const styles = getComputedStyle(control);

        expect(styles.backgroundImage, 'the light, then what was behind').toMatch(
            /^radial-gradient\(.+, linear-gradient\(rgb\(255, 0, 0\), rgb\(255, 0, 0\)\)$/,
        );
        expect(styles.backgroundSize).toBe('auto, auto, 10px 10px');
        expect(styles.backgroundPosition).toBe('0px 0px, 0px 0px, calc(100% - 4px) 50%');
    });

    it('takes a quarter of the text into the placeholder and into what the box holds beside the control, as strong as the light is, in the light scheme alone', async () => {
        const affix = '<span class="side"><span class="affix">R$</span></span>';
        const light = lit('light', 'placeholder="0,00"', affix);
        const dark = lit('dark', 'placeholder="0,00"', affix);
        const readonly = lit('light', 'placeholder="0,00" readonly', affix);
        /** The colour of a field's placeholder and of its affix, with the pointer `near` of it. */
        const muted = ({ box, control }: ReturnType<typeof lit>, near: number): string[] => {
            pointed(box, near, 30, 10);

            return [
                getComputedStyle(control, '::placeholder').color,
                getComputedStyle(box.querySelector('.affix') ?? box).color,
            ];
        };
        const mixed = (share: number): string[] => {
            const each = colour(
                `color-mix(in oklab, rgb(100, 100, 100), rgb(0, 0, 0) ${String(share)}%)`,
            );

            return [each, each];
        };

        expect(muted(light, 0), 'the pointer away').toEqual(mixed(0));
        expect(muted(light, 0.5), 'half as near').toEqual(mixed(12.5));
        expect(muted(light, 1), 'on the field').toEqual(mixed(25));

        const kept = colour('color-mix(in oklab, rgb(160, 160, 160), rgb(160, 160, 160) 0%)');

        expect(muted(dark, 1), 'in the dark, as it is').toEqual([kept, kept]);
        // Neither is this sheet's where the light is not: the component's own say what they are.
        const [placeholder, beside] = muted(readonly, 1);

        expect(mixed(25), 'on a field that is read-only').not.toContain(placeholder);
        expect(mixed(25)).not.toContain(beside);

        await userEvent.tab();

        const [focused, besideFocused] = muted(light, 1);

        expect(light.control.matches(':focus-visible'), 'focused').toBe(true);
        expect(mixed(25), 'the focus wins').not.toContain(focused);
        expect(mixed(25)).not.toContain(besideFocused);
    });

    it.each([
        ['of its own', '<button class="tool" type="button">Clear</button>'],
        [
            "of the page's, in the action slot",
            '<slot name="action"><button type="button">Go</button></slot>',
        ],
    ])(
        'gives its light up to a button the box holds, %s, while the pointer is on it',
        async (_whose, button) => {
            const { box, control } = lit('light', 'placeholder="0,00"', button);
            pointed(box, 1, 30, 10);

            const held = getComputedStyle(control).backgroundImage;
            const placeholder = getComputedStyle(control, '::placeholder').color;
            const inner = box.querySelector('button');

            if (inner === null) {
                throw new Error('the box holds no button');
            }

            await userEvent.hover(inner);

            expect(getComputedStyle(control).backgroundImage, 'no light').toBe(
                held.replace(' / 0.24)', ' / 0)'),
            );
            expect(held, 'where there was one').toContain(' / 0.24)');
            expect(
                getComputedStyle(control, '::placeholder').color,
                'and the placeholder as it is without one',
            ).not.toBe(placeholder);

            await userEvent.hover(control);

            expect(getComputedStyle(control).backgroundImage, 'back on the field').toBe(held);
        },
    );

    it("casts the button's shadow from the control away from the pointer, as near as it is", () => {
        const { box, control } = field('input', typed, { 'hover-shadow': 'cast' });

        pointed(box, 1, 75, 10, 0.5, -0.5);

        expect(getComputedStyle(control).boxShadow).toBe(
            'rgba(0, 0, 0, 0.3) -4px 8px 14px -2px, rgba(0, 0, 0, 0) 6px -6px 24px 2px',
        );
    });

    it('lights a band on the boundary nearest the pointer, on the layer round the box, as strong as it is near', () => {
        const { box } = field('input', typed, { 'hover-border': 'edge' });

        pointed(box, 1, 30, 10);

        const layer = getComputedStyle(box, '::after');

        expect(layer.opacity, 'as near as the pointer').toBe('1');
        expect(layer.backgroundImage).toMatch(/^radial-gradient\(100% 100% at 30px 10px, /);
        expect([layer.position, layer.paddingTop, layer.pointerEvents]).toEqual([
            'absolute',
            '2px',
            'none',
        ]);
        expect(getComputedStyle(box).position, 'the box it is laid out against').toBe('relative');
    });

    it('lets the focus win over the lights, and leaves the band to a field in error', async () => {
        const choices = {
            'hover-fill': 'spotlight',
            'hover-shadow': 'cast',
            'hover-border': 'edge',
        };
        const focused = field('input', typed, choices);
        const erring = field('input', typed, choices, 'aria-invalid="true"');

        for (const { box } of [focused, erring]) {
            pointed(box, 1, 30, 10);
        }

        expect(getComputedStyle(erring.box, '::after').backgroundImage, 'in error').toBe('none');

        await userEvent.tab();

        expect(getComputedStyle(focused.box, '::after').opacity, 'the band').toBe('0');
        expect(getComputedStyle(focused.control).boxShadow, 'the cast').toBe('none');
        expect(getComputedStyle(focused.control).backgroundImage, 'the light').toBe('none');
    });

    it("hands the ring the refocus, an effect's time and the curves it comes and goes on", async () => {
        const { host, control } = field('input', typed, { 'focus-ring': 'refocus' });
        host.style.setProperty('--ui-duration-effect', '0.3s');
        host.style.setProperty('--ui-easing-enter', 'ease-in');
        host.style.setProperty('--ui-easing-exit', 'linear');

        await userEvent.tab();

        const styles = getComputedStyle(control);

        expect(
            ['', '-time', '-curve', '-exit'].map((name) =>
                styles.getPropertyValue(`--ui-fx-ring${name}`),
            ),
        ).toEqual(['refocus', '0.3s', 'ease-in', 'linear']);
    });

    it('holds a light of the danger round a field in error, and none round one that cannot be used', () => {
        const erring = field('input', typed, { 'invalid-border': 'glow' }, 'aria-invalid="true"');
        const disabled = field(
            'input',
            typed,
            { 'invalid-border': 'glow' },
            'aria-invalid="true" disabled',
        );

        for (const { host } of [erring, disabled]) {
            host.style.setProperty('--ui-color-danger', 'rgb(10, 20, 30)');
        }

        const layer = getComputedStyle(erring.box, '::after');

        expect(layer.boxShadow, 'in error').toBe(
            'color(srgb 0.0392157 0.0784314 0.117647 / 0.5) 0px 0px 12px 2px',
        );
        expect([layer.position, layer.pointerEvents], 'on the layer round the box').toEqual([
            'absolute',
            'none',
        ]);
        expect(getComputedStyle(disabled.box, '::after').boxShadow, 'disabled').toBe('none');
    });

    it.each([
        ["the field's own taste", '--ui-taste-input-focus-move', '0px -2px'],
        ["another field's", '--ui-taste-select-focus-move', 'none'],
    ])('reads %s', async (_whose, name, translate) => {
        const { host, box } = field('input', typed, {});
        host.style.setProperty(name, 'lift');

        await userEvent.tab();

        expect(getComputedStyle(box).translate).toBe(translate);
    });
});

/**
 * A drawn control of the test's own: a host whose shadow root adopts the sheet built for
 * `component`, around an `<input type="checkbox">` with `attributes` — or around `markup`, whose
 * first control is the one returned — and the effects `choices` names chosen on the host.
 */
function drawnControl(
    component: string,
    choices: Readonly<Record<string, string>>,
    attributes = '',
    markup = `<input type="checkbox" ${attributes}>`,
): { host: HTMLElement; input: HTMLInputElement } {
    const host = document.createElement('div');
    const root = host.attachShadow({ mode: 'open' });
    const sheet = controlEffects(component).styleSheet;

    if (sheet === undefined) {
        throw new Error('the engine built no sheet to adopt');
    }

    root.adoptedStyleSheets = [sheet];
    root.innerHTML = markup;

    for (const [moment, effect] of Object.entries(choices)) {
        host.style.setProperty(`--ui-motion-${moment}`, effect);
    }

    document.body.append(host);

    const input = root.querySelector('input');

    if (input === null) {
        throw new Error('the fixture holds no control');
    }

    return { host, input };
}

describe("a drawn control's effects", () => {
    /** What the sheet hands src/check.ts on a control: the mark, its time and its curve. */
    function handed(input: HTMLInputElement): readonly string[] {
        const styles = getComputedStyle(input);

        return ['', '-time', '-curve'].map((name) =>
            styles.getPropertyValue(`--ui-fx-check${name}`),
        );
    }

    it.each([
        ['draw', '--ui-easing-enter', 'ease-in'],
        ['pop', '--ui-easing-emphasis', 'ease-out'],
    ])(
        "hands the mark %s, an effect's time and its curve, while the control can be used",
        (effect, curve, value) => {
            const usable = drawnControl('checkbox', { check: effect });
            const disabled = drawnControl('checkbox', { check: effect }, 'disabled');

            for (const { host } of [usable, disabled]) {
                host.style.setProperty('--ui-duration-effect', '0.3s');
                host.style.setProperty(curve, value);
            }

            expect(handed(usable.input), 'usable').toEqual([effect, '0.3s', value]);
            expect(handed(disabled.input), 'disabled').toEqual(['', '', '']);
        },
    );

    it("takes a control's colours out of its transitions while its mark plays", () => {
        const { input } = drawnControl('checkbox', {}, 'data-check');

        expect(getComputedStyle(input).transitionProperty).toBe('none');
    });

    it("springs a switch's thumb over a flourish on the reference's spring, its track at once and its place as the lift moves it", () => {
        const { host, input } = drawnControl(
            'switch',
            { check: 'spring', 'focus-move': 'lift' },
            'role="switch"',
        );
        host.style.setProperty('--ui-duration-state', '0.1s');
        host.style.setProperty('--ui-duration-flourish', '0.6s');
        host.style.setProperty('--ui-duration-effect', '0.2s');
        host.style.setProperty('--ui-easing-enter', 'ease-in');

        const styles = getComputedStyle(input);

        expect(styles.transitionProperty, "the lift's").toBe(
            'background-color, border-color, background-position, translate',
        );
        expect(styles.transitionDuration).toBe('0s, 0s, 0.6s, 0.2s');
        expect(styles.transitionTimingFunction).toMatch(
            /^linear, linear, linear\(0( 0%)?, 0\.45 7%, 0\.98 15%, 1\.18 22%, 1\.22 26%, 1\.15 32%, 0\.97 44%, 0\.94 52%, 1\.01 66%, 1 78%, 1( 100%)?\), ease-in$/,
        );
    });

    it('springs nothing on a control that is not a switch, which has no thumb', () => {
        const { input } = drawnControl('checkbox', { check: 'spring' });

        expect(getComputedStyle(input).transitionDuration).toBe('0s');
    });

    it.each([
        ["the control's own taste", '--ui-taste-checkbox-check', 'draw'],
        ["another control's", '--ui-taste-radio-check', ''],
    ])('reads %s', (_whose, name, mark) => {
        const { host, input } = drawnControl('checkbox', {});
        host.style.setProperty(name, 'draw');

        expect(handed(input)[0]).toBe(mark);
    });

    /** A light that is not there, as the engine computes the layer's fallback. */
    const clear = 'rgba(0, 0, 0, 0) 0px 0px 0px 0px';

    /** The inner light's place and an error's, with nothing in them. */
    const unlit =
        'rgba(0, 0, 0, 0) 0px 0px 0px 0px inset, rgba(0, 0, 0, 0) 0px 0px 0px 0px inset, rgba(0, 0, 0, 0) 0px 0px 0px 0px';

    /** A control drawn as the components draw one, which the lights' layer is laid over. */
    const drawnBox =
        'style="appearance: none; margin: 0; width: 20px; height: 20px; border-width: 1px; border-style: solid; border-radius: 5px"';

    /** Each colour the pointer's effects draw in, each its own, on the host round a control. */
    function coloured(host: HTMLElement): void {
        host.style.setProperty('--ui-color-border', 'rgb(1, 2, 3)');
        host.style.setProperty('--ui-color-hover', 'rgb(4, 5, 6)');
        host.style.setProperty('--ui-color-accent', 'rgb(0, 0, 200)');
        host.style.setProperty('--ui-color-accent-hover', 'rgb(0, 0, 100)');
        host.style.setProperty('--ui-color-danger', 'rgb(200, 0, 0)');
    }

    /** A control's fill and its boundary. */
    function colours(input: HTMLInputElement): readonly string[] {
        const styles = getComputedStyle(input);

        return [styles.backgroundColor, styles.borderTopColor];
    }

    it.each([
        ['hover-shadow', 'raise'],
        ['hover-shadow', 'glow'],
        ['hover-shadow', 'cast'],
        ['focus-shadow', 'raise'],
        ['focus-shadow', 'inner'],
        ['invalid-border', 'glow'],
    ])(
        "lays the lights' layer over the control's whole box, its boundary and corners included, once %s: %s is chosen",
        (moment, effect) => {
            // A switch, whose own sheet does not lay its control out for a layer: the sheet does.
            const { input } = drawnControl(
                'switch',
                { [moment]: effect },
                `role="switch" ${drawnBox}`,
            );
            const layer = getComputedStyle(input, '::after');

            expect([layer.width, layer.height], 'its box').toEqual([
                `${String(input.offsetWidth)}px`,
                `${String(input.offsetHeight)}px`,
            ]);
            expect(layer.borderTopLeftRadius, 'its corners').toBe('5px');
        },
    );

    it("moves the lights on an effect's time and on the curve an arrival takes", () => {
        const { host, input } = drawnControl('checkbox', { 'hover-shadow': 'raise' });
        host.style.setProperty('--ui-duration-effect', '0.3s');
        host.style.setProperty('--ui-easing-enter', 'ease-in');

        const layer = getComputedStyle(input, '::after');

        expect([
            layer.transitionProperty,
            layer.transitionDuration,
            layer.transitionTimingFunction,
        ]).toEqual(['box-shadow', '0.3s', 'ease-in']);
    });

    it('raises a control under the pointer, on a light of its own', async () => {
        const { host, input } = drawnControl('checkbox', { 'hover-shadow': 'raise' });
        host.style.setProperty('--ui-duration-effect', '0s');

        await userEvent.hover(input);

        expect(getComputedStyle(input, '::after').boxShadow).toBe(`${raised}, ${clear}, ${unlit}`);
    });

    it('raises a control at the focus, on a light of its own', async () => {
        const { host, input } = drawnControl('checkbox', { 'focus-shadow': 'raise' });
        host.style.setProperty('--ui-duration-effect', '0s');

        await userEvent.tab();

        expect(getComputedStyle(input, '::after').boxShadow).toBe(`${clear}, ${raised}, ${unlit}`);
    });

    it("moves a control's place on an effect's time beside its colours on the state's, once the lift is chosen", () => {
        const { host, input } = drawnControl('checkbox', { 'focus-move': 'lift' });
        host.style.setProperty('--ui-duration-state', '0.1s');
        host.style.setProperty('--ui-duration-effect', '0.2s');
        host.style.setProperty('--ui-easing-state', 'linear');
        host.style.setProperty('--ui-easing-enter', 'ease-in');

        const styles = getComputedStyle(input);

        expect([
            styles.transitionProperty,
            styles.transitionDuration,
            styles.transitionTimingFunction,
        ]).toEqual([
            'background-color, border-color, translate',
            '0.1s, 0.1s, 0.2s',
            'linear, linear, ease-in',
        ]);
    });

    it("moves a switch's thumb with its colours, and its place on an effect's time", () => {
        const { host, input } = drawnControl('switch', { 'focus-move': 'lift' }, 'role="switch"');
        host.style.setProperty('--ui-duration-state', '0.1s');
        host.style.setProperty('--ui-duration-effect', '0.2s');
        host.style.setProperty('--ui-easing-state', 'linear');
        host.style.setProperty('--ui-easing-enter', 'ease-in');

        const styles = getComputedStyle(input);

        expect([
            styles.transitionProperty,
            styles.transitionDuration,
            styles.transitionTimingFunction,
        ]).toEqual([
            'background-color, border-color, background-position, translate',
            '0.1s, 0.1s, 0.1s, 0.2s',
            'linear, linear, linear, ease-in',
        ]);
    });

    it('lifts a control two pixels at the focus', async () => {
        const { host, input } = drawnControl('checkbox', { 'focus-move': 'lift' });
        host.style.setProperty('--ui-duration-state', '0s');
        host.style.setProperty('--ui-duration-effect', '0s');

        await userEvent.tab();

        expect(getComputedStyle(input).translate).toBe('0px -2px');
    });

    it.each([['none'], ['edge']])(
        "takes the darkening's place under the pointer under %s, the boundary at rest, a full control's fill and boundary in the accent",
        async (effect) => {
            const empty = drawnControl('checkbox', { 'hover-border': effect }, drawnBox);
            const full = drawnControl(
                'checkbox',
                { 'hover-border': effect },
                `checked ${drawnBox}`,
            );
            const mixed = drawnControl('checkbox', { 'hover-border': effect }, drawnBox);
            mixed.input.indeterminate = true;

            for (const { host } of [empty, full, mixed]) {
                coloured(host);
            }

            await userEvent.hover(empty.input);

            expect(colours(empty.input)[1], 'empty').toBe('rgb(1, 2, 3)');

            await userEvent.hover(full.input);

            expect(colours(full.input), 'checked').toEqual(['rgb(0, 0, 200)', 'rgb(0, 0, 200)']);

            await userEvent.hover(mixed.input);

            expect(colours(mixed.input), 'mixed').toEqual(['rgb(0, 0, 200)', 'rgb(0, 0, 200)']);
        },
    );

    it.each([
        ['none for the boundary', { 'hover-border': 'none' }, 'rgb(0, 0, 200)'],
        ['the edge for the boundary', { 'hover-border': 'edge' }, 'rgb(0, 0, 200)'],
        ['highlight for the fill', { 'hover-fill': 'highlight' }, 'rgb(0, 0, 100)'],
        ['tint for the fill', { 'hover-fill': 'tint' }, 'rgb(0, 0, 100)'],
        [
            'both, as the default theme names them',
            { 'hover-border': 'none', 'hover-fill': 'highlight' },
            'rgb(0, 0, 100)',
        ],
    ])(
        'keeps the red of a full control in error under the pointer, on the control or on its set, under %s',
        async (_under, choices, fill) => {
            const own = drawnControl(
                'checkbox',
                choices,
                `checked aria-invalid="true" ${drawnBox}`,
            );
            const set = drawnControl(
                'radio',
                choices,
                '',
                `<div aria-invalid="true"><input type="radio" name="set" checked ${drawnBox}></div>`,
            );

            for (const { host } of [own, set]) {
                coloured(host);
            }

            await userEvent.hover(own.input);

            expect(colours(own.input), 'its own').toEqual([fill, 'rgb(200, 0, 0)']);

            await userEvent.hover(set.input);

            expect(colours(set.input), 'its set').toEqual([fill, 'rgb(200, 0, 0)']);
        },
    );

    it('fills a control under the pointer with the hover colour, and a full one with the deeper accent, its boundary with it', async () => {
        const pointed = { 'hover-border': 'none', 'hover-fill': 'highlight' };
        const empty = drawnControl('checkbox', pointed, drawnBox);
        const full = drawnControl('checkbox', pointed, `checked ${drawnBox}`);

        for (const { host } of [empty, full]) {
            coloured(host);
        }

        await userEvent.hover(empty.input);

        expect(colours(empty.input), 'empty').toEqual(['rgb(4, 5, 6)', 'rgb(1, 2, 3)']);

        await userEvent.hover(full.input);

        expect(colours(full.input), 'full').toEqual(['rgb(0, 0, 100)', 'rgb(0, 0, 100)']);
    });

    it('draws a radio full under the pointer only once it is chosen, though one in a group with no choice is indeterminate', async () => {
        const { host, input } = drawnControl(
            'radio',
            { 'hover-border': 'none', 'hover-fill': 'highlight' },
            '',
            `<input type="radio" name="unchosen" ${drawnBox}>`,
        );
        coloured(host);

        expect(input.matches(':indeterminate'), 'indeterminate').toBe(true);

        await userEvent.hover(input);

        expect(colours(input)).toEqual(['rgb(4, 5, 6)', 'rgb(1, 2, 3)']);
    });

    it("leaves a control with the focus as the focus has it, under the pointer's effects", async () => {
        const { host, input } = drawnControl(
            'checkbox',
            {
                'hover-border': 'none',
                'hover-fill': 'highlight',
                'hover-shadow': 'raise',
            },
            drawnBox,
        );
        coloured(host);
        host.style.setProperty('--ui-duration-effect', '0s');

        await userEvent.tab();

        const focused = colours(input);

        await userEvent.hover(input);

        expect(colours(input), 'its colours').toEqual(focused);
        expect(getComputedStyle(input, '::after').boxShadow, 'its light').toBe(
            `${clear}, ${clear}, ${unlit}`,
        );
    });

    it('hands the ring the glide at the focus, over a travel on the curve a move takes', async () => {
        const { host, input } = drawnControl('checkbox', { 'focus-ring': 'glide' });
        host.style.setProperty('--ui-duration-travel', '0.4s');
        host.style.setProperty('--ui-easing-move', 'ease-in');

        await userEvent.tab();

        const styles = getComputedStyle(input);

        expect(
            ['', '-time', '-curve'].map((name) => styles.getPropertyValue(`--ui-fx-ring${name}`)),
        ).toEqual(['glide', '0.4s', 'ease-in']);
    });

    /** A control with its label beside it, as the components lay one out. */
    const labelled =
        '<label><span class="frame"><input type="checkbox"></span><span>Notify me</span></label>';

    /** The label beside a control: the next sibling of the frame round it. */
    function text(input: HTMLInputElement): HTMLElement {
        const found = input.parentElement?.nextElementSibling;

        if (!(found instanceof HTMLElement)) {
            throw new Error('the control has no label beside it');
        }

        return found;
    }

    /** A control in error, and a control of a set in error, with the effects `choices` names. */
    function erring(choices: Readonly<Record<string, string>>): readonly HTMLInputElement[] {
        const own = drawnControl('checkbox', choices, 'aria-invalid="true"');
        const set = drawnControl(
            'radio',
            choices,
            '',
            '<div aria-invalid="true"><input type="radio" name="set"></div>',
        );

        return [own.input, set.input];
    }

    it("moves a control's label on its own transition where the accent is chosen for it", () => {
        const { host, input } = drawnControl('checkbox', { 'focus-label': 'accent' }, '', labelled);
        host.style.setProperty('--ui-duration-effect', '0.2s');
        host.style.setProperty('--ui-easing-state', 'linear');

        const styles = getComputedStyle(text(input));

        expect([
            styles.transitionProperty,
            styles.transitionDuration,
            styles.transitionTimingFunction,
        ]).toEqual(['color', '0.2s', 'linear']);
    });

    it("takes a control's label to the accent at the focus, with a fifth of the text in it", async () => {
        const { host, input } = drawnControl('checkbox', { 'focus-label': 'accent' }, '', labelled);
        host.style.setProperty('--ui-duration-effect', '0s');
        host.style.setProperty('--ui-color-accent', 'rgb(0, 0, 255)');
        host.style.setProperty('--ui-color-text', 'rgb(0, 0, 0)');

        const resting = getComputedStyle(text(input)).color;

        await userEvent.tab();

        const mixed = colour('color-mix(in oklab, rgb(0, 0, 255) 80%, rgb(0, 0, 0))');

        expect(getComputedStyle(text(input)).color, 'at the focus').toBe(mixed);
        expect(resting, 'before it').not.toBe(mixed);
    });

    it('sends a band of the danger out from a control in error, or of a set in error, rounds of a flourish that settle', () => {
        const controls = erring({ 'invalid-border': 'pulse' });

        for (const input of controls) {
            input.style.setProperty('--ui-duration-flourish', '0.5s');
            input.style.setProperty('--ui-easing-enter', 'ease-in');
            input.style.setProperty('--ui-iteration-settle', '3');
        }

        for (const input of controls) {
            const styles = getComputedStyle(input);

            // The boundary's place in the control's one list, added to what is under it, the
            // focus's shadow before it and an error's fill after it playing nothing.
            expect([
                styles.animationName,
                styles.animationDuration,
                styles.animationTimingFunction,
                styles.animationIterationCount,
                styles.animationComposition,
            ]).toEqual([
                'none, none, ui-pulse-danger, none',
                '0s, 0s, 0.5s, 0s',
                'ease, ease, ease-in, ease',
                '1, 1, 3, 1',
                'add, replace, add, replace',
            ]);
        }
    });

    it("draws the band from the boundary out to 10px, fading from half the danger to nothing, beside the control's glow", () => {
        const { host, input } = drawnControl(
            'checkbox',
            { 'invalid-border': 'pulse' },
            'aria-invalid="true" style="box-shadow: 0 0 0 1px rgb(0, 200, 0)"',
        );
        host.style.setProperty('--ui-color-danger', 'rgb(200, 0, 0)');
        host.style.setProperty('--ui-duration-flourish', '10s');
        host.style.setProperty('--ui-easing-enter', 'linear');

        const pulse = running(input, 'ui-pulse-danger');

        pulse.pause();
        pulse.currentTime = 0;

        // An animated shadow's colour is computed in the space it moves through.
        const danger = (opacity: number): string =>
            colour(`oklab(from rgb(200, 0, 0) l a b / ${String(opacity)})`);

        expect(getComputedStyle(input).boxShadow, 'leaving').toBe(
            `rgb(0, 200, 0) 0px 0px 0px 1px, ${danger(0.5)} 0px 0px 0px 0px`,
        );

        pulse.currentTime = 5000;

        expect(getComputedStyle(input).boxShadow, 'halfway').toBe(
            `rgb(0, 200, 0) 0px 0px 0px 1px, ${danger(0.25)} 0px 0px 0px 5px`,
        );
    });

    it('tints a control in error, or of a set in error, from a fifth of the danger back to its fill, rounds that settle', () => {
        const controls = erring({ 'invalid-fill': 'flash' });

        for (const input of controls) {
            input.style.setProperty('--ui-duration-flourish', '0.5s');
            input.style.setProperty('--ui-easing-exit', 'linear');
            input.style.setProperty('--ui-iteration-settle', '3');
        }

        for (const input of controls) {
            const styles = getComputedStyle(input);

            // An error's fill's place in the control's one list, the two shadows' before it
            // playing nothing.
            expect([
                styles.animationName,
                styles.animationDuration,
                styles.animationTimingFunction,
                styles.animationIterationCount,
            ]).toEqual([
                'none, none, none, ui-flash',
                '0s, 0s, 0s, 0.5s',
                'ease, ease, ease, linear',
                '1, 1, 1, 3',
            ]);
        }

        const [own] = controls;

        if (own === undefined) {
            throw new Error('no control in error');
        }

        own.style.setProperty('--ui-color-danger', 'rgb(200, 0, 0)');
        own.style.setProperty('--ui-color-surface-control', 'rgb(255, 255, 255)');
        own.style.setProperty('--ui-duration-flourish', '10s');

        const flash = running(own, 'ui-flash');

        flash.pause();
        flash.currentTime = 0;

        expect(getComputedStyle(own).backgroundColor).toBe(
            colour('color-mix(in oklab, rgb(200, 0, 0) 20%, rgb(255, 255, 255))'),
        );
    });

    it('sends nothing out and tints nothing where the control is not in error', () => {
        const { input } = drawnControl('checkbox', {
            'invalid-border': 'pulse',
            'invalid-fill': 'flash',
        });

        expect(playing(input)).toEqual([]);
    });

    it("glows a control under the pointer, the button's light of the accent round it", async () => {
        const { host, input } = drawnControl('checkbox', { 'hover-shadow': 'glow' });
        host.style.setProperty('--ui-color-accent', 'rgb(10, 20, 30)');
        host.style.setProperty('--ui-duration-effect', '0s');

        await userEvent.hover(input);

        expect(getComputedStyle(input, '::after').boxShadow).toBe(
            `color(srgb 0.0392157 0.0784314 0.117647 / 0.5) 0px 0px 12px 2px, ${clear}, ${unlit}`,
        );
    });

    it("tints a control under the pointer with the button's own tint, and a full one with the deeper accent, its boundary with it", async () => {
        const empty = drawnControl('checkbox', { 'hover-fill': 'tint' }, drawnBox);
        const full = drawnControl('checkbox', { 'hover-fill': 'tint' }, `checked ${drawnBox}`);
        const button = document.createElement('div');
        const root = button.attachShadow({ mode: 'open' });
        const sheet = buttonEffects('test').styleSheet;

        if (sheet === undefined) {
            throw new Error('the engine built no sheet to adopt');
        }

        root.adoptedStyleSheets = [sheet];
        root.innerHTML = '<button class="secondary" style="display: block">Tinted</button>';
        button.style.setProperty('--ui-motion-hover-fill', 'tint');

        for (const host of [empty.host, full.host, button]) {
            coloured(host);
            host.style.setProperty('--ui-color-surface-control', 'rgb(240, 240, 240)');
        }

        document.body.append(button);

        const own = root.querySelector('button');

        if (own === null) {
            throw new Error('the button rendered no control');
        }

        const resting = colours(empty.input)[0];

        await userEvent.hover(own);

        const buttons = getComputedStyle(own).backgroundColor;

        await userEvent.hover(empty.input);

        expect(colours(empty.input)[0], 'empty').toBe(buttons);
        expect(buttons, 'a tint at all').not.toBe(resting);

        await userEvent.hover(full.input);

        expect(colours(full.input), 'full').toEqual(['rgb(0, 0, 100)', 'rgb(0, 0, 100)']);
    });

    it("takes the hover colour into a control at the focus, and the deeper accent into a full one with its boundary, an error's red kept", async () => {
        const empty = drawnControl('checkbox', { 'focus-fill': 'highlight' }, drawnBox);
        const full = drawnControl('checkbox', { 'focus-fill': 'highlight' }, `checked ${drawnBox}`);
        const erring = drawnControl(
            'radio',
            { 'focus-fill': 'highlight' },
            '',
            `<div aria-invalid="true"><input type="radio" name="set" checked ${drawnBox}></div>`,
        );

        for (const { host } of [empty, full, erring]) {
            coloured(host);
        }

        await userEvent.tab();

        expect(colours(empty.input), 'empty').toEqual(['rgb(4, 5, 6)', 'rgb(0, 0, 0)']);

        await userEvent.tab();

        expect(colours(full.input), 'full').toEqual(['rgb(0, 0, 100)', 'rgb(0, 0, 100)']);

        await userEvent.tab();

        expect(colours(erring.input), 'in error').toEqual(['rgb(0, 0, 100)', 'rgb(200, 0, 0)']);
    });

    it("bursts light out round a control as the focus arrives, on the focus's shadow's place in its list", async () => {
        const { host, input } = drawnControl('checkbox', { 'focus-shadow': 'burst' });
        host.style.setProperty('--ui-duration-flourish', '0.5s');
        host.style.setProperty('--ui-easing-enter', 'ease-in');

        await userEvent.tab();

        const styles = getComputedStyle(input);

        expect([
            styles.animationName,
            styles.animationDuration,
            styles.animationTimingFunction,
            styles.animationIterationCount,
            styles.animationComposition,
        ]).toEqual([
            'ui-burst, none, none, none',
            '0.5s, 0s, 0s, 0s',
            'ease-in, ease, ease, ease',
            '1, 1, 1, 1',
            'add, replace, add, replace',
        ]);
    });

    it("draws the burst from four fifths of the accent at the boundary out to nothing, 10px and 15px soft, beside the control's glow", async () => {
        const { host, input } = drawnControl(
            'checkbox',
            { 'focus-shadow': 'burst' },
            'style="box-shadow: 0 0 0 1px rgb(0, 200, 0)"',
        );
        host.style.setProperty('--ui-color-accent', 'rgb(200, 0, 0)');
        host.style.setProperty('--ui-duration-flourish', '10s');
        host.style.setProperty('--ui-easing-enter', 'linear');

        await userEvent.tab();

        const burst = running(input, 'ui-burst');
        // An animated shadow's colour is computed in the space it moves through.
        const accent = (opacity: number): string =>
            colour(`oklab(from rgb(200, 0, 0) l a b / ${String(opacity)})`);

        burst.pause();
        burst.currentTime = 0;

        expect(getComputedStyle(input).boxShadow, 'arriving').toBe(
            `rgb(0, 200, 0) 0px 0px 0px 1px, ${accent(0.8)} 0px 0px 0px 0px`,
        );

        burst.currentTime = 5000;

        expect(getComputedStyle(input).boxShadow, 'halfway').toBe(
            `rgb(0, 200, 0) 0px 0px 0px 1px, ${accent(0.4)} 0px 0px 7.5px 5px`,
        );
    });

    it("lights a control's label with a glow of the accent at the focus, on its own transition", async () => {
        const { host, input } = drawnControl('checkbox', { 'focus-label': 'glow' }, '', labelled);
        host.style.setProperty('--ui-color-accent', 'rgb(10, 20, 30)');
        host.style.setProperty('--ui-duration-effect', '0.2s');
        host.style.setProperty('--ui-easing-state', 'linear');

        const styles = getComputedStyle(text(input));

        expect(
            [styles.transitionProperty, styles.transitionDuration, styles.transitionTimingFunction],
            'its transition',
        ).toEqual(['text-shadow', '0.2s', 'linear']);

        host.style.setProperty('--ui-duration-effect', '0s');

        await userEvent.tab();

        expect(getComputedStyle(text(input)).textShadow, 'at the focus').toBe(
            'color(srgb 0.0392157 0.0784314 0.117647 / 0.7) 0px 0px 8px',
        );
    });

    it("hands the ring the glitch, a flourish's time, a straight clock and its two lines' colours", async () => {
        const { host, input } = drawnControl('checkbox', { 'focus-ring': 'glitch' });
        host.style.setProperty('--ui-color-danger', 'rgb(1, 2, 3)');
        host.style.setProperty('--ui-color-info', 'rgb(4, 5, 6)');

        await userEvent.tab();

        const styles = getComputedStyle(input);

        expect(
            ['', '-time', '-curve', '-left', '-right'].map((name) =>
                styles.getPropertyValue(`--ui-fx-ring${name}`),
            ),
        ).toEqual(['glitch', '520ms', 'linear', 'rgb(1, 2, 3)', 'rgb(4, 5, 6)']);
    });

    it('splits a control in error, or of a set in error, into the danger and the info, twice the rounds an effect takes', () => {
        const controls = erring({ 'invalid-border': 'split' });

        for (const input of controls) {
            input.style.setProperty('--ui-duration-effect', '0.2s');
            input.style.setProperty('--ui-iteration-settle', '3');
        }

        for (const input of controls) {
            const styles = getComputedStyle(input);

            expect([
                styles.animationName,
                styles.animationDuration,
                styles.animationTimingFunction,
                styles.animationIterationCount,
            ]).toEqual([
                'none, none, ui-split, none',
                '0s, 0s, 0.2s, 0s',
                'ease, ease, linear, ease',
                '1, 1, 6, 1',
            ]);
        }

        const [own] = controls;

        if (own === undefined) {
            throw new Error('no control in error');
        }

        own.style.setProperty('--ui-color-danger', 'rgb(200, 0, 0)');
        own.style.setProperty('--ui-color-info', 'rgb(0, 0, 200)');
        own.style.setProperty('--ui-duration-effect', '10s');

        const split = running(own, 'ui-split');

        split.pause();

        // Each of its four keyframes, held where it is written: thrown 3px either way, back, 2px
        // and a pixel down, and a pixel.
        const thrown = [
            [2000, 'rgb(200, 0, 0) -3px 0px 0px 0px, rgb(0, 0, 200) 3px 0px 0px 0px'],
            [4000, 'rgb(200, 0, 0) 3px 0px 0px 0px, rgb(0, 0, 200) -3px 0px 0px 0px'],
            [6000, 'rgb(200, 0, 0) -2px 1px 0px 0px, rgb(0, 0, 200) 2px -1px 0px 0px'],
            [8000, 'rgb(200, 0, 0) 1px 0px 0px 0px, rgb(0, 0, 200) -1px 0px 0px 0px'],
        ] as const;

        for (const [time, shadow] of thrown) {
            split.currentTime = time;

            expect(getComputedStyle(own).boxShadow, String(time)).toBe(shadow);
        }
    });
    it('holds a light of the accent inside a control at the focus, at its scale, and over a full one in the accent moved toward its mark', async () => {
        const empty = drawnControl('checkbox', { 'focus-shadow': 'inner' });
        const full = drawnControl('checkbox', { 'focus-shadow': 'inner' }, 'checked');

        for (const { host } of [empty, full]) {
            host.style.setProperty('--ui-color-accent', 'rgb(10, 20, 30)');
            host.style.setProperty('--ui-color-accent-contrast', 'rgb(250, 250, 250)');
            host.style.setProperty('--ui-duration-effect', '0s');
        }

        /** The layer's shadows with `ink`'s inner light in its place. */
        const inside = (ink: string): string =>
            `${clear}, ${clear}, ${colour(ink)} 0px 0px 0px 1px inset, ${colour(`rgb(from ${ink} r g b / 0.5)`)} 0px 0px 6px 1px inset, ${clear}`;

        await userEvent.tab();

        expect(getComputedStyle(empty.input, '::after').boxShadow, 'empty').toBe(
            inside('rgb(10, 20, 30)'),
        );

        await userEvent.tab();

        expect(getComputedStyle(full.input, '::after').boxShadow, 'full').toBe(
            inside('color-mix(in oklab, rgb(10, 20, 30), rgb(250, 250, 250) 40%)'),
        );
    });

    it("sweeps a sheen across a control at the focus, under its mark, on the focus's fill's place in its list", async () => {
        const { host, input } = drawnControl('checkbox', { 'focus-fill': 'shimmer' }, drawnBox);
        host.style.setProperty('--ui-duration-loop', '10s');
        host.style.setProperty('--ui-iteration-settle', '3');
        host.style.setProperty('--ui-color-accent', 'rgb(0, 0, 200)');
        host.style.setProperty('--ui-color-text', 'rgb(0, 0, 0)');

        await userEvent.tab();

        const styles = getComputedStyle(input);
        // A secondary button's: the accent with a fifth of the pole further from the text.
        const sheen = colour(
            'rgb(from color-mix(in oklab, rgb(0, 0, 200), rgb(255, 255, 255) 20%) r g b / 0.5)',
        );

        expect([
            styles.animationName,
            styles.animationDuration,
            styles.animationTimingFunction,
            styles.animationIterationCount,
        ]).toEqual([
            'none, ui-shimmer, none, none',
            '0s, 10s, 0s, 0s',
            'ease, linear, ease, ease',
            '1, 3, 1, 1',
        ]);
        expect(styles.backgroundImage, 'the sheen, on the control').toBe(
            `linear-gradient(100deg, rgba(0, 0, 0, 0) 35%, ${sheen} 50%, rgba(0, 0, 0, 0) 65%)`,
        );
        expect([styles.backgroundSize, styles.backgroundRepeat]).toEqual([
            '250% 100%',
            'no-repeat',
        ]);

        const sweep = running(input, 'ui-shimmer');

        sweep.pause();
        sweep.currentTime = 0;

        expect(getComputedStyle(input).backgroundPosition, 'before its start').toBe('150% 0px');

        sweep.currentTime = 5000;

        expect(getComputedStyle(input).backgroundPosition, 'halfway').toBe('50% 0px');
    });

    it('sweeps the accent across a full control, with a fifth of the pole further from its mark in it', async () => {
        const checked = drawnControl(
            'checkbox',
            { 'focus-fill': 'shimmer' },
            `checked ${drawnBox}`,
        );
        const mixed = drawnControl('checkbox', { 'focus-fill': 'shimmer' }, drawnBox);
        mixed.input.indeterminate = true;

        for (const { host } of [checked, mixed]) {
            host.style.setProperty('--ui-color-accent', 'rgb(0, 0, 200)');
            host.style.setProperty('--ui-color-accent-contrast', 'rgb(255, 255, 255)');
        }

        const swept = `linear-gradient(100deg, rgba(0, 0, 0, 0) 35%, ${colour(
            'rgb(from color-mix(in oklab, rgb(0, 0, 200), rgb(0, 0, 0) 20%) r g b / 0.5)',
        )} 50%, rgba(0, 0, 0, 0) 65%)`;

        await userEvent.tab();

        expect(getComputedStyle(checked.input).backgroundImage, 'checked').toBe(swept);

        await userEvent.tab();

        expect(getComputedStyle(mixed.input).backgroundImage, 'mixed').toBe(swept);
    });

    it('sweeps no sheen across a switch, whose thumb is a layer of the same background', async () => {
        const { input } = drawnControl(
            'switch',
            { 'focus-fill': 'shimmer' },
            `role="switch" ${drawnBox}`,
        );

        await userEvent.tab();

        const styles = getComputedStyle(input);

        expect([styles.backgroundImage, styles.animationName]).toEqual([
            'none',
            'none, none, none, none',
        ]);
    });

    it("hands the ring the refocus, an effect's time on the curves an arrival and a departure take", async () => {
        const { host, input } = drawnControl('checkbox', { 'focus-ring': 'refocus' });
        host.style.setProperty('--ui-duration-effect', '0.3s');
        host.style.setProperty('--ui-easing-enter', 'ease-in');
        host.style.setProperty('--ui-easing-exit', 'ease-out');

        await userEvent.tab();

        const styles = getComputedStyle(input);

        expect(
            ['', '-time', '-curve', '-exit'].map((name) =>
                styles.getPropertyValue(`--ui-fx-ring${name}`),
            ),
        ).toEqual(['refocus', '0.3s', 'ease-in', 'ease-out']);
    });

    it('holds a light of the danger round a control in error, or of a set in error, and none round one that cannot be used', () => {
        const controls = erring({ 'invalid-border': 'glow' });
        const disabled = drawnControl(
            'checkbox',
            { 'invalid-border': 'glow' },
            'aria-invalid="true" disabled',
        );

        for (const input of [...controls, disabled.input]) {
            input.style.setProperty('--ui-color-danger', 'rgb(10, 20, 30)');
            input.style.setProperty('--ui-duration-effect', '0s');
        }

        for (const input of controls) {
            expect(getComputedStyle(input, '::after').boxShadow).toBe(
                `${clear}, ${clear}, rgba(0, 0, 0, 0) 0px 0px 0px 0px inset, rgba(0, 0, 0, 0) 0px 0px 0px 0px inset, color(srgb 0.0392157 0.0784314 0.117647 / 0.5) 0px 0px 12px 2px`,
            );
        }

        expect(getComputedStyle(disabled.input, '::after').boxShadow, 'disabled').toBe(
            `${clear}, ${clear}, ${unlit}`,
        );
    });
    /** A control in the frame the components lay round it, its corners the frame's. */
    function framed(
        component: string,
        choices: Readonly<Record<string, string>>,
        attributes = '',
    ): { host: HTMLElement; input: HTMLInputElement; frame: HTMLElement } {
        const { host, input } = drawnControl(
            component,
            choices,
            '',
            `<span class="frame" style="display: grid; border-radius: 5px"><input type="checkbox" ${attributes} ${drawnBox}></span>`,
        );
        const frame = input.parentElement;

        if (frame === null) {
            throw new Error('the control has no frame');
        }

        return { host, input, frame };
    }

    /** Where the engine puts the pointer, written on a frame as it writes it. */
    function pointed(frame: HTMLElement, near = '1'): void {
        frame.style.setProperty('--ui-fx-pointer-x', '5px');
        frame.style.setProperty('--ui-fx-pointer-y', '6px');
        frame.style.setProperty('--ui-fx-pointer-nx', '1');
        frame.style.setProperty('--ui-fx-pointer-ny', '0');
        frame.style.setProperty('--ui-fx-pointer-near', near);
    }

    /** What the engine computes `value` to as a picture, on an element of the page. */
    function picture(value: string): string {
        const probe = document.createElement('div');
        probe.style.backgroundImage = value;
        document.body.append(probe);

        try {
            return getComputedStyle(probe).backgroundImage;
        } finally {
            probe.remove();
        }
    }

    it.each([
        ['hover-fill', 'spotlight'],
        ['hover-shadow', 'cast'],
        ['hover-border', 'edge'],
    ])(
        'hands the pointer engine its time on the frame where %s: %s is chosen, and only round a control that can be used',
        (moment, effect) => {
            const usable = framed('checkbox', { [moment]: effect });
            const disabled = framed('checkbox', { [moment]: effect }, 'disabled');

            for (const { host } of [usable, disabled]) {
                host.style.setProperty('--ui-duration-effect', '0.3s');
            }

            expect(getComputedStyle(usable.frame).getPropertyValue('--ui-fx-follow')).toBe('0.3s');
            expect(getComputedStyle(disabled.frame).getPropertyValue('--ui-fx-follow')).toBe('');
        },
    );

    it('lights a control in its sheen where the pointer is, as strong as it is near, under its mark', () => {
        const empty = framed('checkbox', { 'hover-fill': 'spotlight' });
        const full = framed('checkbox', { 'hover-fill': 'spotlight' }, 'checked');
        const toggle = framed('switch', { 'hover-fill': 'spotlight' }, 'role="switch"');

        for (const { host, frame } of [empty, full, toggle]) {
            host.style.setProperty('--ui-color-accent', 'rgb(0, 0, 200)');
            host.style.setProperty('--ui-color-accent-contrast', 'rgb(255, 255, 255)');
            host.style.setProperty('--ui-color-text', 'rgb(0, 0, 0)');
            pointed(frame, '0.5');
        }

        /** The spotlight in `sheen`, at the point and the nearness the engine wrote. */
        const lit = (sheen: string): string =>
            picture(
                `radial-gradient(circle 4rem at 5px 6px, rgb(from ${sheen} r g b / calc(0.5 * 0.24)), transparent)`,
            );
        const sheen = (pole: string): string =>
            `rgb(from color-mix(in oklab, rgb(0, 0, 200), ${farPole(pole)} 20%) r g b / 0.5)`;

        expect(getComputedStyle(empty.input).backgroundImage, 'empty').toBe(
            lit(sheen('rgb(0, 0, 0)')),
        );
        expect(getComputedStyle(full.input).backgroundImage, 'full').toBe(
            lit(sheen('rgb(255, 255, 255)')),
        );
        expect(getComputedStyle(toggle.input).backgroundImage, 'a switch').toBe('none');
    });

    it("casts the card's shadow at a drawn control's scale on its lights' layer, as strong as the pointer is near", () => {
        const { host, input, frame } = framed('checkbox', { 'hover-shadow': 'cast' });
        host.style.setProperty('--ui-duration-effect', '0s');
        pointed(frame);

        expect(getComputedStyle(input, '::after').boxShadow).toBe(
            `rgba(0, 0, 0, 0.3) -4px 2px 7px -1px, rgba(0, 0, 0, 0) 6px 0px 12px 1px, ${clear}, ${unlit}`,
        );
    });

    it('lays the edge on the frame, a band on the boundary lit where the pointer is nearest, in the accent pushed off the page and off a full fill', () => {
        const empty = framed('checkbox', { 'hover-border': 'edge' });
        const full = framed('checkbox', { 'hover-border': 'edge' }, 'checked');

        for (const { host, frame } of [empty, full]) {
            host.style.setProperty('--ui-color-accent', 'rgb(0, 0, 200)');
            host.style.setProperty('--ui-color-accent-contrast', 'rgb(255, 255, 255)');
            pointed(frame);
        }

        const band = getComputedStyle(empty.frame, '::after');

        expect(getComputedStyle(empty.frame).position, 'the frame it is laid out against').toBe(
            'relative',
        );
        expect(
            [band.position, band.top, band.left, band.paddingTop, band.pointerEvents],
            'a band round the boundary, which takes no pointer',
        ).toEqual(['absolute', '-1px', '-1px', '2px', 'none']);
        expect(band.backgroundImage, 'empty').toBe(
            picture(
                'radial-gradient(ellipse 100% 100% at 5px 6px, light-dark(oklch(from rgb(0, 0, 200) calc(l - 0.1) c h), oklch(from rgb(0, 0, 200) calc(l + 0.2) c h)), transparent)',
            ),
        );
        expect(getComputedStyle(full.frame, '::after').backgroundImage, 'full').toBe(
            picture(
                'radial-gradient(ellipse 100% 100% at 5px 6px, color-mix(in oklab, rgb(0, 0, 200), rgb(255, 255, 255) 40%), transparent)',
            ),
        );
    });

    it('lights the edge as strongly as the pointer is near, and never round a control that cannot be used, has the focus or is in error', async () => {
        const usable = framed('checkbox', { 'hover-border': 'edge' });
        const disabled = framed('checkbox', { 'hover-border': 'edge' }, 'disabled');
        const erring = framed('checkbox', { 'hover-border': 'edge' }, 'aria-invalid="true"');
        const set = drawnControl(
            'radio',
            { 'hover-border': 'edge' },
            '',
            `<div aria-invalid="true"><span class="frame" style="display: grid"><input type="radio" name="set" ${drawnBox}></span></div>`,
        );
        const frames = [usable.frame, disabled.frame, erring.frame, set.input.parentElement];

        for (const frame of frames) {
            if (frame !== null) {
                pointed(frame, '0.6');
            }
        }

        const opacity = (frame: HTMLElement | null): string =>
            frame === null ? '' : getComputedStyle(frame, '::after').opacity;

        expect(opacity(usable.frame), 'usable').toBe('0.6');
        expect(opacity(disabled.frame), 'disabled').toBe('0');
        expect(opacity(erring.frame), 'in error').toBe('0');
        expect(opacity(set.input.parentElement), 'of a set in error').toBe('0');

        await userEvent.tab();

        expect(opacity(usable.frame), 'with the focus').toBe('0');
    });
});

/** A surface's host of the suite's own: a custom element, so it can hold a state, as the card does. */
class SurfaceHost extends HTMLElement {
    /** Where its states are kept. */
    readonly internals = this.attachInternals();
}

customElements.define('effects-surface', SurfaceHost);

/**
 * A surface of the test's own, in a region of the page: a host whose shadow root adopts the sheet
 * built for `component`, holding its layers and a slot, with a button in it and the mark bound, and
 * the effects `choices` names chosen on the region round it — where a choice reaches what the sheet
 * draws on the host as well as on its layers. `how` is handed to the sheet as it is given, so a
 * fixture that says nothing takes the sheet's own word for both.
 */
function surface(
    component: string,
    choices: Readonly<Record<string, string>>,
    ...how: [transformed?: boolean, asButton?: boolean]
): {
    region: HTMLElement;
    host: SurfaceHost;
    layer: HTMLElement;
    focus: HTMLElement;
    fill: HTMLElement;
    focusFill: HTMLElement;
    border: HTMLElement;
} {
    const region = document.createElement('div');
    const host = document.createElement('effects-surface') as SurfaceHost;
    const root = host.attachShadow({ mode: 'open' });
    const sheet = surfaceEffects(component, ...how).styleSheet;

    if (sheet === undefined) {
        throw new Error('the engine built no sheet to adopt');
    }

    root.adoptedStyleSheets = [sheet];
    root.innerHTML = [
        '<span data-layer="fill"></span><span data-layer="focus-fill"></span>',
        '<span data-layer="shadow"></span><span data-layer="focus-shadow"></span>',
        '<span data-layer="border"></span><slot></slot>',
    ].join('');
    host.innerHTML = '<button>Inside</button>';
    host.style.cssText = 'display: block; position: relative; width: 200px; height: 100px';
    host.addEventListener('focusin', held);
    host.addEventListener('focusout', released);

    for (const [moment, effect] of Object.entries(choices)) {
        region.style.setProperty(`--ui-motion-${moment}`, effect);
    }

    region.append(host);
    document.body.append(region);

    const [fill, focusFill, layer, focus, border] =
        root.querySelectorAll<HTMLElement>('[data-layer]');

    if (
        fill === undefined ||
        focusFill === undefined ||
        layer === undefined ||
        focus === undefined ||
        border === undefined
    ) {
        throw new Error('the surface holds no layers');
    }

    return { region, host, layer, focus, fill, focusFill, border };
}

describe("a surface's effects", () => {
    /** The raise, as the engine computes it on a light page over a lift written as one ring. */
    const raisedOver =
        'rgb(1, 2, 3) 0px 0px 0px 3px, rgba(0, 0, 0, 0) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0) 0px 0px 0px 1px inset, rgba(0, 0, 0, 0.35) 0px 12px 28px -8px, rgba(0, 0, 0, 0) 0px 16px 40px -4px, rgba(0, 0, 0, 0) 0px 4px 12px 0px';

    /** Each token the raise draws in, each its own, on the region round a surface. */
    function lifted(region: HTMLElement): void {
        region.style.setProperty('--ui-elevation-raised', '0 0 0 3px rgb(1, 2, 3)');
        region.style.setProperty('--ui-color-accent', 'rgb(4, 5, 6)');
        region.style.setProperty('--ui-duration-effect', '0s');
    }

    it('lays a layer per moment over the boundary, taking no pointer and invisible until an effect fades it in', () => {
        const { layer, focus, border } = surface('test', {});

        for (const each of [layer, focus, border]) {
            const styles = getComputedStyle(each);

            expect(
                [styles.position, styles.top, styles.left, styles.pointerEvents, styles.opacity],
                each.dataset['layer'],
            ).toEqual(['absolute', '-1px', '-1px', 'none', '0']);
        }
    });

    it("raises a surface under the pointer, the theme's lift drawn again with a drop, on its layer", async () => {
        const { region, host, layer } = surface('test', { 'hover-shadow': 'raise' });
        lifted(region);

        await userEvent.hover(host);

        const styles = getComputedStyle(layer);

        expect([styles.opacity, styles.color, styles.boxShadow]).toEqual([
            '1',
            'rgb(4, 5, 6)',
            raisedOver,
        ]);
    });

    it("fades each raise in and out on its layer, over an effect's time on the curve an arrival takes", () => {
        const { region, layer, focus } = surface('test', {
            'hover-shadow': 'raise',
            'focus-shadow': 'raise',
        });
        region.style.setProperty('--ui-duration-effect', '0.3s');
        region.style.setProperty('--ui-easing-enter', 'ease-in');

        for (const each of [layer, focus]) {
            const styles = getComputedStyle(each);

            expect(
                [
                    styles.transitionProperty,
                    styles.transitionDuration,
                    styles.transitionTimingFunction,
                ],
                each.dataset['layer'],
            ).toEqual(['opacity', '0.3s', 'ease-in']);
        }
    });

    it('raises a surface while a focus the reader can see is on something it holds, on its own layer', async () => {
        const { region, layer, focus } = surface('test', { 'focus-shadow': 'raise' });
        lifted(region);

        await userEvent.tab();

        expect([getComputedStyle(focus).opacity, getComputedStyle(focus).boxShadow]).toEqual([
            '1',
            raisedOver,
        ]);
        expect(getComputedStyle(focus).color, 'in the accent').toBe('rgb(4, 5, 6)');
        expect(getComputedStyle(layer).opacity, "the pointer's layer").toBe('0');
    });

    it.each([
        ['light', 'rgba(0, 0, 0, 0.1) 0px 4px 8px -2px, rgba(0, 0, 0, 0.35) 0px 12px 28px -8px'],
        [
            'dark',
            'rgba(0, 0, 0, 0) 0px 4px 8px -2px, color(srgb 0.0156863 0.0196078 0.0235294 / 0.45) 0px 12px 28px -8px',
        ],
    ])(
        "raises a surface that answers as a button does on a button's drop at twice its size, without the theme's lift, in the %s scheme",
        (scheme, drop) => {
            const { region, layer, focus } = surface(
                'test',
                { 'hover-shadow': 'raise', 'focus-shadow': 'raise' },
                false,
                true,
            );
            lifted(region);
            region.style.colorScheme = scheme;

            expect(getComputedStyle(layer).boxShadow, 'under the pointer').toBe(drop);
            expect(getComputedStyle(focus).boxShadow, 'at the focus').toBe(drop);
        },
    );

    it("draws nothing of the pointer's while a focus the reader can see is in the surface, which wins", async () => {
        const { region, host, layer } = surface('test', { 'hover-shadow': 'raise' });
        lifted(region);

        await userEvent.tab();
        await userEvent.hover(host);

        expect(getComputedStyle(layer).opacity).toBe('0');
    });

    it.each([
        ['focus-move', 'lift'],
        ['hover-move', 'tilt'],
    ])(
        "moves the surface where %s: %s is chosen, its place over an effect's time and its turn over a following's",
        (moment, effect) => {
            const { region, host } = surface('test', { [moment]: effect });
            const still = surface('test', {});
            region.style.setProperty('--ui-duration-effect', '0.3s');
            region.style.setProperty('--ui-duration-follow', '0.05s');
            region.style.setProperty('--ui-easing-enter', 'ease-in');

            expect([
                getComputedStyle(host).transitionProperty,
                getComputedStyle(host).transitionDuration,
                getComputedStyle(host).transitionTimingFunction,
            ]).toEqual(['translate, transform', '0.3s, 0.05s', 'ease-in, linear']);
            expect(getComputedStyle(still.host).transitionDuration, 'nothing chosen').toBe('0s');
        },
    );

    it('lifts the whole surface a quarter rem while a focus the reader can see is in it', async () => {
        const { region, host } = surface('test', { 'focus-move': 'lift' });
        region.style.setProperty('--ui-duration-effect', '0s');

        await userEvent.tab();

        expect(getComputedStyle(host).translate, 'lifted').toBe('0px -4px');
    });

    it('lifts a surface that moves on its transform there, and leaves its transition to the component', async () => {
        const { region, host } = surface('test', { 'focus-move': 'lift' }, true);
        region.style.setProperty('--ui-duration-effect', '0.3s');

        expect(getComputedStyle(host).transitionDuration, 'no transition of its own').toBe('0s');

        await userEvent.tab();

        expect([getComputedStyle(host).transform, getComputedStyle(host).translate]).toEqual([
            'matrix(1, 0, 0, 1, 0, -4)',
            'none',
        ]);
    });

    it("leaves a choice written on the one surface out of reach of what it draws on its host — RFC 0004's S8", async () => {
        const { host } = surface('test', {});
        host.style.setProperty('--ui-motion-focus-move', 'lift');
        host.style.setProperty('--ui-motion-hover-move', 'tilt');
        host.style.setProperty('--ui-motion-hover-fill', 'spotlight');
        host.style.setProperty('--ui-motion-enter', 'fade');

        expect(getComputedStyle(host).animationName, 'the entrance').toBe('none');
        expect(getComputedStyle(host).transform, 'the tilt').toBe('none');
        expect(getComputedStyle(host).getPropertyValue('--ui-fx-follow'), 'the engine').toBe('');

        await userEvent.tab();

        expect(getComputedStyle(host).translate, 'the lift').toBe('none');
    });
    /** The tint over a control's fill `surface` with `accent` in it, as the engine computes it on a light page. */
    function tinted(surface: string, accent: string): string {
        return colour(
            `light-dark(oklch(from color-mix(in oklab, ${surface} 88%, ${accent}) max(l, 0.98) c h / max(alpha, 0.6)), oklch(from color-mix(in oklab, ${surface} 90%, ${accent}) l c h / max(alpha, 0.6)))`,
        );
    }

    it('lays a fill per moment inside the boundary and under the content', () => {
        const { fill, focusFill } = surface('test', {});

        for (const each of [fill, focusFill]) {
            const styles = getComputedStyle(each);

            expect([styles.top, styles.left, styles.zIndex], each.dataset['layer']).toEqual([
                '0px',
                '0px',
                '-1',
            ]);
        }
    });

    it.each([
        ['hover-fill', 'tint'],
        ['hover-fill', 'spotlight'],
        ['focus-fill', 'tint'],
        ['focus-fill', 'shimmer'],
        ['focus-shadow', 'inner'],
    ])(
        "isolates the surface where %s: %s is chosen, so what lies under its content stays over the surface's own fill",
        (moment, effect) => {
            const { host } = surface('test', { [moment]: effect });

            expect(getComputedStyle(host).isolation).toBe('isolate');
        },
    );

    it('leaves a surface unisolated where nothing under its content is chosen, so what it holds stacks as it did', () => {
        const { host } = surface('test', {
            'hover-shadow': 'cast',
            'hover-border': 'edge',
            'focus-shadow': 'raise',
            'focus-move': 'lift',
        });

        expect(getComputedStyle(host).isolation).toBe('auto');
    });

    it("tints a surface under the pointer with a little of the accent in a control's fill, over the state's time", async () => {
        const { region, host, fill } = surface('test', { 'hover-fill': 'tint' });
        // The tint is a control's fill's, and a raised surface of another colour is not read.
        region.style.setProperty('--ui-color-surface-raised', 'rgb(0, 0, 0)');
        region.style.setProperty('--ui-color-surface-control', 'rgb(240, 240, 240)');
        region.style.setProperty('--ui-color-accent', 'rgb(0, 0, 200)');
        region.style.setProperty('--ui-duration-state', '0.3s');
        region.style.setProperty('--ui-easing-state', 'ease-in');

        const styles = getComputedStyle(fill);

        expect(
            [styles.transitionProperty, styles.transitionDuration, styles.transitionTimingFunction],
            'its fade',
        ).toEqual(['opacity', '0.3s', 'ease-in']);
        expect(styles.backgroundColor, 'the tint').toBe(
            tinted('rgb(240, 240, 240)', 'rgb(0, 0, 200)'),
        );

        region.style.setProperty('--ui-duration-state', '0s');

        await userEvent.hover(host);

        expect(getComputedStyle(fill).opacity, 'faded in').toBe('1');
    });

    it("tints a surface while a focus the reader can see is in it, on its own layer, over the state's time", async () => {
        const { region, fill, focusFill } = surface('test', { 'focus-fill': 'tint' });
        // The tint is a control's fill's, and a raised surface of another colour is not read.
        region.style.setProperty('--ui-color-surface-raised', 'rgb(0, 0, 0)');
        region.style.setProperty('--ui-color-surface-control', 'rgb(240, 240, 240)');
        region.style.setProperty('--ui-color-accent', 'rgb(0, 0, 200)');
        region.style.setProperty('--ui-duration-state', '0.3s');
        region.style.setProperty('--ui-easing-state', 'ease-in');

        const styles = getComputedStyle(focusFill);

        expect(
            [styles.transitionProperty, styles.transitionDuration, styles.transitionTimingFunction],
            'its fade',
        ).toEqual(['opacity', '0.3s', 'ease-in']);
        expect(styles.backgroundColor, 'the tint').toBe(
            tinted('rgb(240, 240, 240)', 'rgb(0, 0, 200)'),
        );

        region.style.setProperty('--ui-duration-state', '0s');

        await userEvent.tab();

        expect(getComputedStyle(focusFill).opacity, 'faded in').toBe('1');
        expect(getComputedStyle(fill).opacity, "the pointer's").toBe('0');
    });

    it("glows a surface under the pointer, a light of the accent round it, faded in over an effect's time", async () => {
        const { region, host, layer } = surface('test', { 'hover-shadow': 'glow' });
        region.style.setProperty('--ui-color-accent', 'rgb(10, 20, 30)');
        region.style.setProperty('--ui-duration-effect', '0.3s');
        region.style.setProperty('--ui-easing-enter', 'ease-in');

        const styles = getComputedStyle(layer);

        expect(
            [styles.transitionProperty, styles.transitionDuration, styles.transitionTimingFunction],
            'its fade',
        ).toEqual(['opacity', '0.3s', 'ease-in']);
        expect(styles.boxShadow, 'the glow').toBe(
            'color(srgb 0.0392157 0.0784314 0.117647 / 0.45) 0px 0px 16px 2px, color(srgb 0.0392157 0.0784314 0.117647 / 0.25) 0px 0px 40px 8px',
        );

        region.style.setProperty('--ui-duration-effect', '0s');

        await userEvent.hover(host);

        expect(getComputedStyle(layer).opacity, 'faded in').toBe('1');
    });

    it('bursts light out round a surface as a focus arrives in it, from four fifths of the accent to nothing, 10px and 15px soft', async () => {
        const { region, focus } = surface('test', { 'focus-shadow': 'burst' });
        region.style.setProperty('--ui-color-accent', 'rgb(200, 0, 0)');
        region.style.setProperty('--ui-duration-flourish', '10s');
        region.style.setProperty('--ui-easing-enter', 'linear');

        await userEvent.tab();

        const styles = getComputedStyle(focus);

        expect([
            styles.opacity,
            styles.animationName,
            styles.animationDuration,
            styles.animationTimingFunction,
        ]).toEqual(['1', 'ui-burst', '10s', 'linear']);

        const burst = running(focus, 'ui-burst');
        // An animated shadow's colour is computed in the space it moves through.
        const accent = (opacity: number): string =>
            colour(`oklab(from rgb(200, 0, 0) l a b / ${String(opacity)})`);

        burst.pause();
        burst.currentTime = 0;

        expect(getComputedStyle(focus).boxShadow, 'arriving').toBe(
            `${accent(0.8)} 0px 0px 0px 0px`,
        );

        burst.currentTime = 5000;

        expect(getComputedStyle(focus).boxShadow, 'halfway').toBe(
            `${accent(0.4)} 0px 0px 7.5px 5px`,
        );
    });

    /** Writes where the pointer is on a surface's host, as the engine writes it. */
    function pointed(host: HTMLElement, near: number, x: number, y: number, nx = 0, ny = 0): void {
        for (const [name, value] of Object.entries({
            near: String(near),
            x: `${String(x)}px`,
            y: `${String(y)}px`,
            nx: String(nx),
            ny: String(ny),
        })) {
            host.style.setProperty(`--ui-fx-pointer-${name}`, value);
        }
    }

    /** What the engine computes `value` to as a picture, on an element of the page. */
    function picture(value: string): string {
        const probe = document.createElement('div');
        probe.style.backgroundImage = value;
        document.body.append(probe);

        try {
            return getComputedStyle(probe).backgroundImage;
        } finally {
            probe.remove();
        }
    }

    it.each([
        ['hover-fill', 'spotlight'],
        ['hover-shadow', 'cast'],
        ['hover-border', 'edge'],
        ['hover-move', 'tilt'],
    ])(
        "hands the pointer engine an effect's time on the host where %s: %s is chosen",
        (moment, effect) => {
            const chosen = surface('test', { [moment]: effect });
            const plain = surface('test', {});

            for (const { region } of [chosen, plain]) {
                region.style.setProperty('--ui-duration-effect', '0.3s');
            }

            expect(getComputedStyle(chosen.host).getPropertyValue('--ui-fx-follow')).toBe('0.3s');
            expect(
                getComputedStyle(plain.host).getPropertyValue('--ui-fx-follow'),
                'nothing chosen',
            ).toBe('');
        },
    );

    it('cuts the border to a band over the boundary and a pixel inside it, over the content', () => {
        const { border } = surface('test', {});
        const styles = getComputedStyle(border);

        expect([styles.paddingTop, styles.zIndex, styles.maskComposite]).toEqual([
            '2px',
            'auto',
            'exclude, add',
        ]);
    });

    it('lights the surface with its tint where the pointer is, as strong as it is near, on its fill', async () => {
        const { region, host, fill } = surface('test', { 'hover-fill': 'spotlight' });
        // The tint is a control's fill's, and a raised surface of another colour is not read.
        region.style.setProperty('--ui-color-surface-raised', 'rgb(0, 0, 0)');
        region.style.setProperty('--ui-color-surface-control', 'rgb(240, 240, 240)');
        region.style.setProperty('--ui-color-accent', 'rgb(0, 0, 200)');

        pointed(host, 0.5, 30, 10);

        expect(getComputedStyle(fill).backgroundImage, 'at the pointer, 16rem out').toBe(
            picture(
                `radial-gradient(16rem circle at 30px 10px, ${tinted('rgb(240, 240, 240)', 'rgb(0, 0, 200)')}, transparent 70%)`,
            ),
        );
        expect(getComputedStyle(fill).opacity, 'as near as the pointer').toBe('0.5');

        await userEvent.tab();

        expect(getComputedStyle(fill).opacity, 'the focus wins').toBe('0');
    });

    it("darkens a surface in the button's light in the light scheme, where the component asks, and lights it with its tint in the dark", () => {
        const { region, host, fill, focusFill } = surface(
            'test',
            { 'hover-fill': 'spotlight', 'focus-fill': 'shimmer' },
            false,
            true,
        );
        region.style.setProperty('--ui-color-surface-control', 'rgb(40, 40, 40)');
        region.style.setProperty('--ui-color-accent', 'rgb(0, 0, 200)');
        region.style.setProperty('--ui-color-text', 'light-dark(rgb(0, 0, 0), rgb(255, 255, 255))');
        pointed(host, 1, 30, 10);

        const drawn = (each: HTMLElement): string => getComputedStyle(each).backgroundImage;
        const tint =
            'oklch(from color-mix(in oklab, rgb(40, 40, 40) 90%, rgb(0, 0, 200)) l c h / max(alpha, 0.6))';
        // The accent a fifth of the way to the pole the text is far from, as strong as a button's.
        const dark =
            'rgb(from color-mix(in oklab, rgb(0, 0, 200), rgb(255, 255, 255) 20%) r g b / 0.24)';

        expect(drawn(fill), "the button's, 4rem out").toBe(
            picture(
                `radial-gradient(circle 4rem at 30px 10px, ${dark}, transparent), radial-gradient(16rem circle at 30px 10px, transparent, transparent 70%)`,
            ),
        );
        expect(drawn(focusFill), 'and swept across it at a focus').toBe(
            picture(`linear-gradient(100deg, transparent 35%, ${dark} 50%, transparent 65%)`),
        );

        region.style.colorScheme = 'dark';

        expect(drawn(fill), 'the tint, 16rem out').toBe(
            picture(
                `radial-gradient(circle 4rem at 30px 10px, transparent, transparent), radial-gradient(16rem circle at 30px 10px, ${tint}, transparent 70%)`,
            ),
        );
        expect(drawn(focusFill), 'and swept across it at a focus').toBe(
            picture(`linear-gradient(100deg, transparent 35%, ${tint} 50%, transparent 65%)`),
        );
    });

    it("casts the surface's shadow away from the pointer at the card's own size, as strong as it is near", async () => {
        const { region, host, layer } = surface('test', { 'hover-shadow': 'cast' });
        const dark = surface('test', { 'hover-shadow': 'cast' });
        dark.region.style.colorScheme = 'dark';

        for (const each of [region, dark.region]) {
            each.style.setProperty('--ui-color-accent', 'rgb(10, 20, 30)');
        }

        for (const each of [host, dark.host]) {
            pointed(each, 0.5, 150, 25, 0.5, -0.5);
        }

        expect(getComputedStyle(layer).boxShadow, 'on a light page, the shadow').toBe(
            'rgba(0, 0, 0, 0.3) -8px 16px 28px -4px, rgba(0, 0, 0, 0) 12px -12px 48px 4px',
        );
        expect(getComputedStyle(dark.layer).boxShadow, 'on a dark one, the light too').toBe(
            'rgba(0, 0, 0, 0.85) -8px 16px 28px -4px, color(srgb 0.0392157 0.0784314 0.117647 / 0.35) 12px -12px 48px 4px',
        );
        expect(getComputedStyle(layer).opacity, 'as near as the pointer').toBe('0.5');

        await userEvent.tab();

        expect(getComputedStyle(layer).opacity, 'the focus wins').toBe('0');
    });

    it('lights a band on the boundary nearest the pointer, in the accent pushed off the page, as strong as it is near', async () => {
        const { region, host, border } = surface('test', { 'hover-border': 'edge' });
        region.style.setProperty('--ui-color-accent', 'rgb(0, 0, 200)');

        pointed(host, 0.5, 30, 10);

        expect(getComputedStyle(border).backgroundImage).toBe(
            picture(
                'radial-gradient(ellipse 100% 100% at 30px 10px, light-dark(oklch(from rgb(0, 0, 200) calc(l - 0.1) c h), oklch(from rgb(0, 0, 200) calc(l + 0.2) c h)), transparent)',
            ),
        );
        expect(getComputedStyle(border).opacity, 'as near as the pointer').toBe('0.5');

        await userEvent.tab();

        expect(getComputedStyle(border).opacity, 'the focus wins').toBe('0');
    });

    it('turns the surface toward the pointer, five degrees at most each way, as strong as it is near', async () => {
        const { region, host } = surface('test', { 'hover-move': 'tilt' });
        const turned = document.createElement('div');
        region.style.setProperty('--ui-duration-follow', '0s');
        turned.style.transform = 'perspective(60rem) rotateX(1.25deg) rotateY(-2.5deg)';
        document.body.append(turned);

        pointed(host, 0.5, 20, 30, -1, -0.5);

        expect(getComputedStyle(host).transform).toBe(getComputedStyle(turned).transform);

        await userEvent.tab();

        expect(getComputedStyle(host).transform, 'the focus wins').toBe('none');
    });

    it("sweeps the surface's tint across it at a focus the reader can see in it, four rounds of the loop and then at rest", async () => {
        const { region, focusFill } = surface('test', { 'focus-fill': 'shimmer' });
        // The tint is a control's fill's, and a raised surface of another colour is not read.
        region.style.setProperty('--ui-color-surface-raised', 'rgb(0, 0, 0)');
        region.style.setProperty('--ui-color-surface-control', 'rgb(240, 240, 240)');
        region.style.setProperty('--ui-color-accent', 'rgb(0, 0, 200)');
        region.style.setProperty('--ui-duration-loop', '10s');
        region.style.setProperty('--ui-iteration-settle', '3');

        expect(getComputedStyle(focusFill).backgroundImage, 'its tint, swept').toBe(
            picture(
                `linear-gradient(100deg, transparent 35%, ${tinted('rgb(240, 240, 240)', 'rgb(0, 0, 200)')} 50%, transparent 65%)`,
            ),
        );

        await userEvent.tab();

        const styles = getComputedStyle(focusFill);

        expect([
            styles.opacity,
            styles.backgroundSize,
            styles.backgroundRepeat,
            styles.animationName,
            styles.animationDuration,
            styles.animationTimingFunction,
            styles.animationIterationCount,
        ]).toEqual(['1', '250% 100%', 'no-repeat', 'ui-shimmer', '10s', 'linear', '3']);

        // Through the property the button's sheen moves through, halfway across a round.
        const sweep = running(focusFill, 'ui-shimmer');

        sweep.pause();
        sweep.currentTime = 5000;

        expect(getComputedStyle(focusFill).backgroundPosition).toBe('50% 0px');
    });

    it("holds the button's light inside the boundary while a focus the reader can see is in the surface, under its content", async () => {
        const { region, focus } = surface('test', { 'focus-shadow': 'inner' });
        region.style.setProperty('--ui-color-accent', 'rgb(10, 20, 30)');
        region.style.setProperty('--ui-duration-effect', '0.3s');
        region.style.setProperty('--ui-easing-enter', 'ease-in');

        const styles = getComputedStyle(focus);

        expect(
            [styles.transitionProperty, styles.transitionDuration, styles.transitionTimingFunction],
            'its fade',
        ).toEqual(['opacity', '0.3s', 'ease-in']);
        expect([styles.zIndex, styles.boxShadow]).toEqual([
            '-1',
            'rgb(10, 20, 30) 0px 0px 0px 1px inset, color(srgb 0.0392157 0.0784314 0.117647 / 0.5) 0px 0px 12px 2px inset',
        ]);

        region.style.setProperty('--ui-duration-effect', '0s');

        await userEvent.tab();

        expect(getComputedStyle(focus).opacity, 'faded in').toBe('1');
    });

    it('plays nothing on its host where no entrance is chosen', () => {
        const { host } = surface('test', {});

        expect(getComputedStyle(host).animationName).toBe('none');
    });

    it("fades the surface in as it is put on the page, over an entrance's time on the curve an arrival takes", () => {
        const { region, host } = surface('test', { enter: 'fade' });
        region.style.setProperty('--ui-duration-enter', '10s');
        region.style.setProperty('--ui-easing-enter', 'linear');

        const styles = getComputedStyle(host);

        expect([
            styles.animationName,
            styles.animationDuration,
            styles.animationTimingFunction,
            styles.animationFillMode,
        ]).toEqual(['ui-enter-fade', '10s', 'linear', 'backwards']);

        const fade = running(host, 'ui-enter-fade');

        fade.pause();
        fade.currentTime = 0;

        expect(getComputedStyle(host).opacity, 'from nothing').toBe('0');

        fade.currentTime = 5000;

        expect(getComputedStyle(host).opacity, 'halfway').toBe('0.5');
    });

    it("fades the surface out while it is leaving, over an exit's time on the curve a departure takes, held at its end", () => {
        const { region, host } = surface('test', { enter: 'fade', exit: 'fade' });
        region.style.setProperty('--ui-duration-exit', '10s');
        region.style.setProperty('--ui-easing-exit', 'linear');
        host.internals.states.add('leaving');

        const styles = getComputedStyle(host);

        expect([
            styles.animationName,
            styles.animationDuration,
            styles.animationTimingFunction,
            styles.animationFillMode,
        ]).toEqual(['ui-exit-fade', '10s', 'linear', 'forwards']);

        const fade = running(host, 'ui-exit-fade');

        fade.pause();
        fade.currentTime = 5000;

        expect(getComputedStyle(host).opacity, 'halfway').toBe('0.5');

        fade.finish();

        expect(getComputedStyle(host).opacity, 'held at its end').toBe('0');
    });

    it('slides the surface in from its own width past the end of the line, over an entrance and four ninths again', () => {
        const { region, host } = surface('test', { enter: 'slide-elastic' });
        const rtl = surface('test', { enter: 'slide-elastic' });
        rtl.region.dir = 'rtl';

        for (const each of [region, rtl.region]) {
            each.style.setProperty('--ui-duration-enter', '0.9s');
        }

        const styles = getComputedStyle(host);

        expect([
            styles.animationName,
            styles.animationDuration,
            styles.animationTimingFunction,
            styles.animationFillMode,
        ]).toEqual(['ui-enter-slide-elastic', '1.3s', 'linear', 'backwards']);

        const slide = running(host, 'ui-enter-slide-elastic');
        const backward = running(rtl.host, 'ui-enter-slide-elastic');

        for (const each of [slide, backward]) {
            each.pause();
            each.currentTime = 0;
        }

        expect([getComputedStyle(host).translate, getComputedStyle(host).opacity]).toEqual([
            '100%',
            '0',
        ]);
        expect(getComputedStyle(rtl.host).translate, 'from the left in right-to-left text').toBe(
            '-100%',
        );

        // Flung a rem past where it lands, at forty-two hundredths of the way.
        slide.currentTime = 546;

        expect(getComputedStyle(host).translate).toBe('-16px');
    });

    it('slides the surface out past the end of the line as it leaves, over an exit on the curve a departure takes', () => {
        const { region, host } = surface('test', { exit: 'slide' });
        region.style.setProperty('--ui-duration-exit', '10s');
        region.style.setProperty('--ui-easing-exit', 'linear');
        host.internals.states.add('leaving');

        const styles = getComputedStyle(host);

        expect([
            styles.animationName,
            styles.animationDuration,
            styles.animationTimingFunction,
            styles.animationFillMode,
        ]).toEqual(['ui-exit-slide', '10s', 'linear', 'forwards']);

        const slide = running(host, 'ui-exit-slide');

        slide.pause();
        slide.currentTime = 6000;

        expect(getComputedStyle(host).opacity, 'whole three fifths of the way').toBe('1');

        slide.finish();

        expect([getComputedStyle(host).translate, getComputedStyle(host).opacity]).toEqual([
            '100%',
            '0',
        ]);
    });

    it('brings the surface into focus as it is put on the page, from half a rem out of it, over an entrance and a quarter', () => {
        const { region, host } = surface('test', { enter: 'refocus' });
        region.style.setProperty('--ui-duration-enter', '8s');
        region.style.setProperty('--ui-easing-enter', 'linear');

        const styles = getComputedStyle(host);

        expect([
            styles.animationName,
            styles.animationDuration,
            styles.animationTimingFunction,
            styles.animationFillMode,
        ]).toEqual(['ui-enter-refocus', '10s', 'linear', 'backwards']);

        const refocus = running(host, 'ui-enter-refocus');

        refocus.pause();
        refocus.currentTime = 0;

        expect([getComputedStyle(host).filter, getComputedStyle(host).opacity]).toEqual([
            'blur(8px)',
            '0',
        ]);

        refocus.currentTime = 5000;

        expect(getComputedStyle(host).opacity, 'whole by half the way').toBe('1');
    });

    it('takes the surface out of focus as it leaves, over an exit and a quarter', () => {
        const { region, host } = surface('test', { exit: 'defocus' });
        region.style.setProperty('--ui-duration-exit', '8s');
        region.style.setProperty('--ui-easing-exit', 'linear');
        host.internals.states.add('leaving');

        const styles = getComputedStyle(host);

        expect([
            styles.animationName,
            styles.animationDuration,
            styles.animationTimingFunction,
            styles.animationFillMode,
        ]).toEqual(['ui-exit-defocus', '10s', 'linear', 'forwards']);

        const defocus = running(host, 'ui-exit-defocus');

        defocus.pause();
        defocus.currentTime = 5000;

        expect(getComputedStyle(host).opacity, 'whole half the way').toBe('1');

        defocus.finish();

        expect([getComputedStyle(host).filter, getComputedStyle(host).opacity]).toEqual([
            'blur(8px)',
            '0',
        ]);
    });

    it('plays no entrance while the surface is leaving, so it goes at once where no exit is chosen', () => {
        const { host } = surface('test', { enter: 'fade' });
        host.internals.states.add('leaving');

        expect(getComputedStyle(host).animationName).toBe('none');
    });

    it('keeps its passage its own, never playing one a surface round it plays', () => {
        const outer = surface('test', { exit: 'fade' });
        const inner = surface('test', {});
        outer.host.append(inner.region);
        outer.host.internals.states.add('leaving');

        expect(getComputedStyle(outer.host).animationName, 'the surface leaving').toBe(
            'ui-exit-fade',
        );
        expect(getComputedStyle(inner.host).animationName, 'the one it holds').toBe('none');
    });

    it.each([
        ['enter', 'materialize', '--ui-duration-enter', '--ui-easing-enter'],
        ['exit', 'erode', '--ui-duration-exit', '--ui-easing-exit'],
        ['enter', 'wind', '--ui-duration-enter', '--ui-easing-enter'],
        ['exit', 'wind', '--ui-duration-exit', '--ui-easing-exit'],
    ])(
        "hands the pieces their effect where %s: %s is chosen, with that moment's time and curve",
        (moment, effect, time, curve) => {
            const { region, host } = surface('test', { [moment]: effect });
            region.style.setProperty(time, '0.7s');
            region.style.setProperty(curve, 'ease-in');

            const styles = getComputedStyle(host);

            expect(
                ['', '-time', '-curve'].map((kind) =>
                    styles.getPropertyValue(`--ui-fx-${moment}${kind}`),
                ),
            ).toEqual([effect, '0.7s', 'ease-in']);
        },
    );

    it.each([
        ['enter', '--ui-duration-enter'],
        ['exit', '--ui-duration-exit'],
    ])(
        "hands the grain its effect where %s: dissolve is chosen, with that moment's time on a straight clock",
        (moment, time) => {
            const { region, host } = surface('test', { [moment]: 'dissolve' });
            region.style.setProperty(time, '0.7s');

            const styles = getComputedStyle(host);

            expect(
                ['', '-time', '-curve'].map((kind) =>
                    styles.getPropertyValue(`--ui-fx-${moment}${kind}`),
                ),
            ).toEqual(['dissolve', '0.7s', 'linear']);
        },
    );

    it('hands the pieces nothing where nothing is chosen, nor what a surface round it was handed', () => {
        const plain = surface('test', {});
        const outer = surface('test', { enter: 'materialize', exit: 'erode' });
        const inner = surface('test', { enter: 'none', exit: 'none' });
        outer.host.append(inner.region);

        for (const { host } of [plain, inner]) {
            expect(
                ['enter', 'exit'].map((moment) =>
                    getComputedStyle(host).getPropertyValue(`--ui-fx-${moment}`),
                ),
            ).toEqual(['none', 'none']);
        }
    });

    it("runs its passage at its own pace, never taking the whole of a dialog's it is held in", () => {
        const outer = document.createElement('div');
        outer.style.setProperty('--ui-fx-fit', 'whole');
        const { region, host } = surface('test', { enter: 'materialize' });
        outer.append(region);
        document.body.append(outer);

        expect(getComputedStyle(host).getPropertyValue('--ui-fx-fit')).toBe('pace');
    });
});

/** Where the suite's own panel keeps its parts, as the menu's does. */
const parts: Panel = {
    panel: '[popover]',
    open: '[popover]:popover-open',
    closed: '[popover]:not(:popover-open)',
    above: "[popover][data-side='block-start']",
    items: '[popover]:popover-open slot::slotted(:not([slot]))',
    item: (place) =>
        `[popover]:popover-open slot::slotted(:nth-child(${String(place)} of :not([slot])))`,
    rest: '[popover]:popover-open slot::slotted(:nth-child(n + 7 of :not([slot])))',
    caret: 'svg',
    turned: ':host([open]) svg',
};

/**
 * A panel of the suite's own: a host whose shadow root holds a caret and a popover round eight
 * items, under `choices`, with `tokens` written round it.
 */
function hung(
    choices: Readonly<Record<string, string>>,
    tokens = '',
): { host: HTMLElement; popover: HTMLElement; caret: SVGElement; items: HTMLElement[] } {
    const region = document.createElement('div');
    region.style.cssText = tokens;

    for (const [moment, effect] of Object.entries(choices)) {
        region.style.setProperty(`--ui-motion-${moment}`, effect);
    }

    const host = document.createElement('div');
    const root = host.attachShadow({ mode: 'open' });
    const sheet = panelEffects('test', parts).styleSheet;

    if (sheet === undefined) {
        throw new Error('the engine built no sheet to adopt');
    }

    root.adoptedStyleSheets = [sheet];
    root.innerHTML =
        '<svg viewBox="0 0 24 24" width="16" height="16"></svg><div popover="manual"><slot></slot></div>';
    host.innerHTML = Array.from(
        { length: 8 },
        (_, index) => `<button>Item ${String(index + 1)}</button>`,
    ).join('');
    region.append(host);
    document.body.append(region);

    const popover = root.querySelector<HTMLElement>('[popover]');
    const caret = root.querySelector('svg');

    if (popover === null || caret === null) {
        throw new Error('the panel holds no popover or no caret');
    }

    return { host, popover, caret, items: [...host.children] as HTMLElement[] };
}

/** The transitions `element` runs, sorted by the property each moves. */
function transitions(element: Element): CSSTransition[] {
    return element
        .getAnimations()
        .filter((each): each is CSSTransition => each instanceof CSSTransition)
        .sort((one, other) => one.transitionProperty.localeCompare(other.transitionProperty));
}

/** The animation the sheet set going on `element`, held at `fraction` of its way. */
function heldAt(element: Element, fraction: number): CSSAnimation | undefined {
    const animation = element
        .getAnimations()
        .find((each): each is CSSAnimation => each instanceof CSSAnimation);
    const duration = Number(animation?.effect?.getTiming().duration);

    animation?.pause();

    if (animation !== undefined) {
        animation.currentTime = duration * fraction;
    }

    return animation;
}

/** What a glitch's shadows read as where they are not split: before its first step, the none it
 *  starts from drawn as two shadows of nothing. */
const drawnAs: Readonly<Record<string, string>> = {
    nothing: 'rgba(0, 0, 0, 0) 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px',
    none: 'none',
};

/** The colours the glitch splits a label into, each its own. */
const split = '--ui-color-danger: rgb(200, 0, 0); --ui-color-info: rgb(0, 0, 200)';

describe("a panel's effects", () => {
    it('tells the panel which side of it its trigger is on', () => {
        const { popover } = hung({});
        const below = getComputedStyle(popover).getPropertyValue('--ui-fx-toward');

        popover.setAttribute('data-side', 'block-start');

        expect([below, getComputedStyle(popover).getPropertyValue('--ui-fx-toward')]).toEqual([
            '-1',
            '1',
        ]);
    });

    it('brings the items in one after another, the seventh on together, over five sixths of the step', () => {
        const { popover, items } = hung(
            { enter: 'cascade' },
            '--ui-duration-overlay: 1.2s; --ui-easing-enter: steps(3); --ui-duration-state: 0.3s; --ui-easing-state: steps(2)',
        );

        popover.showPopover();

        expect(
            items.map((item) => getComputedStyle(item).transitionDelay),
            'a wait of five thirty-seconds of the step for each item before',
        ).toEqual([
            '0.1875s, 0.1875s, 0s',
            '0.375s, 0.375s, 0s',
            '0.5625s, 0.5625s, 0s',
            '0.75s, 0.75s, 0s',
            '0.9375s, 0.9375s, 0s',
            '1.125s, 1.125s, 0s',
            '1.3125s, 1.3125s, 0s',
            '1.3125s, 1.3125s, 0s',
        ]);

        const style = getComputedStyle(items[0] ?? popover);

        expect([
            style.transitionProperty,
            style.transitionDuration,
            style.transitionTimingFunction,
        ]).toEqual([
            'opacity, transform, background-color',
            '1s, 1s, 0.3s',
            'steps(3), steps(3), steps(2)',
        ]);

        const first = items[0] ?? popover;

        for (const each of transitions(first)) {
            each.pause();
            each.currentTime = 0;
        }

        expect(
            [getComputedStyle(first).opacity, getComputedStyle(first).transform],
            'from its trigger, below it',
        ).toEqual(['0', 'matrix(1, 0, 0, 1, 0, -4)']);
    });

    it('comes into focus as it opens, over five quarters of the step, whole by half the way', () => {
        const { popover } = hung(
            { enter: 'refocus' },
            '--ui-duration-overlay: 1.2s; --ui-easing-enter: steps(3)',
        );

        popover.showPopover();

        expect(
            transitions(popover).map((each) => [
                each.transitionProperty,
                each.effect?.getTiming().duration,
                each.effect?.getTiming().easing,
            ]),
        ).toEqual([
            ['filter', 1500, 'steps(3)'],
            ['opacity', 750, 'steps(3)'],
        ]);

        for (const each of transitions(popover)) {
            each.pause();
            each.currentTime = 0;
        }

        expect([getComputedStyle(popover).filter, getComputedStyle(popover).opacity]).toEqual([
            'blur(8px)',
            '0',
        ]);
    });

    it.each([
        [0.1, '0', 'matrix(1, 0, 0, 1, 0, 0)', 'none', 'nothing'],
        [0.25, '1', 'matrix(1, 0, 0, 1, -3, 0)', 'inset(0% -48px 55%)', '2px|-2px'],
        [0.45, '0.5', 'matrix(1, 0, 0, 1, 3, 0)', 'inset(40% -48px 0%)', '-2px|2px'],
        [0.65, '1', 'matrix(1, 0, 0, 1, -1, 0)', 'inset(20% -48px 25%)', '1px|-1px'],
        [0.85, '1', 'none', 'inset(-48px)', 'none'],
    ] as const)(
        'jumps in in bands as it opens, its labels split, held at %s of the way',
        (fraction, opacity, transform, clip, shadow) => {
            const { popover } = hung({ enter: 'glitch' }, `--ui-duration-overlay: 6s; ${split}`);

            popover.showPopover();

            const animation = heldAt(popover, fraction);
            const style = getComputedStyle(popover);
            const [red, blue] = shadow.split('|');

            expect([
                animation?.animationName,
                animation?.effect?.getTiming().duration,
                style.animationTimingFunction,
            ]).toEqual(['ui-panel-glitch-in', 6000, 'steps(1)']);
            expect([style.opacity, style.transform, style.clipPath, style.textShadow]).toEqual([
                opacity,
                transform,
                clip,
                drawnAs[shadow] ??
                    `rgb(200, 0, 0) ${String(red)} 0px 0px, rgb(0, 0, 200) ${String(blue)} 0px 0px`,
            ]);
        },
    );

    it.each([
        ['below its trigger', '', 'inset(0% -48px 100%)'],
        ['above it', 'block-start', 'inset(100% -48px 0%)'],
    ] as const)(
        'folds back toward its trigger as it closes, %s, held on the page over the step',
        (_name, side, covered) => {
            const { popover } = hung(
                { exit: 'fold' },
                '--ui-duration-overlay: 1.2s; --ui-easing-exit: steps(4)',
            );
            popover.setAttribute('data-side', side);
            popover.showPopover();

            expect(getComputedStyle(popover).clipPath, 'open, clear of its shadow').toBe(
                'inset(-48px)',
            );

            popover.hidePopover();

            expect(
                transitions(popover).map((each) => [
                    each.transitionProperty,
                    each.effect?.getTiming().duration,
                    each.effect?.getTiming().easing,
                ]),
            ).toEqual([
                ['clip-path', 1200, 'steps(4)'],
                ['display', 1200, 'ease'],
                ['overlay', 1200, 'ease'],
            ]);
            expect(getComputedStyle(popover).display, 'still on the page').not.toBe('none');

            for (const each of transitions(popover)) {
                each.finish();
            }

            expect(getComputedStyle(popover).clipPath).toBe(covered);
        },
    );

    it('goes out of focus as it closes, gone over the second half', () => {
        const { popover } = hung(
            { exit: 'defocus' },
            '--ui-duration-overlay: 0.8s; --ui-easing-exit: steps(5)',
        );
        popover.showPopover();

        popover.hidePopover();

        expect(
            transitions(popover).map((each) => {
                const timing = each.effect?.getTiming();

                return [each.transitionProperty, timing?.duration, timing?.delay, timing?.easing];
            }),
        ).toEqual([
            ['display', 1000, 0, 'ease'],
            ['filter', 1000, 0, 'steps(5)'],
            ['opacity', 500, 500, 'steps(5)'],
            ['overlay', 1000, 0, 'ease'],
        ]);

        for (const each of transitions(popover)) {
            each.finish();
        }

        expect([getComputedStyle(popover).filter, getComputedStyle(popover).opacity]).toEqual([
            'blur(8px)',
            '0',
        ]);
    });

    it.each([
        [0.25, '1', 'matrix(1, 0, 0, 1, 2, 0)', 'inset(20% -48px 25%)', '1px|-1px'],
        [0.45, '0.5', 'matrix(1, 0, 0, 1, -3, 0)', 'inset(40% -48px 0%)', '-2px|2px'],
        [0.65, '1', 'matrix(1, 0, 0, 1, 3, 0)', 'inset(0px -48px 55%)', '2px|-2px'],
        [0.85, '0', 'matrix(1, 0, 0, 1, 3, 0)', 'inset(0px -48px 55%)', '2px|-2px'],
    ] as const)(
        'flickers out in bands as it closes, its labels split, held at %s of the way',
        (fraction, opacity, transform, clip, shadow) => {
            const { popover } = hung({ exit: 'glitch' }, `--ui-duration-overlay: 6s; ${split}`);
            popover.showPopover();

            popover.hidePopover();

            const animation = heldAt(popover, fraction);
            const style = getComputedStyle(popover);
            const [red, blue] = shadow.split('|');

            expect([
                animation?.animationName,
                animation?.effect?.getTiming().duration,
                animation?.effect?.getTiming().fill,
            ]).toEqual(['ui-panel-glitch-out', 6000, 'forwards']);
            expect(transitions(popover).map((each) => each.transitionProperty)).toEqual([
                'display',
                'overlay',
            ]);
            expect([style.opacity, style.transform, style.clipPath, style.textShadow]).toEqual([
                opacity,
                transform,
                clip,
                `rgb(200, 0, 0) ${String(red)} 0px 0px, rgb(0, 0, 200) ${String(blue)} 0px 0px`,
            ]);
        },
    );

    it('flips the caret over its middle line as the panel opens, over a step and a half', () => {
        const { host, caret } = hung(
            { caret: 'flip' },
            '--ui-duration-overlay: 1.2s; --ui-easing-move: steps(4)',
        );
        const reference = document.createElement('div');
        document.body.append(reference);
        const drawn = (transform: string): string => {
            reference.style.transform = transform;

            return getComputedStyle(reference).transform;
        };
        const style = getComputedStyle(caret);

        expect([
            style.transitionProperty,
            style.transitionDuration,
            style.transitionTimingFunction,
        ]).toEqual(['transform', '1.8s', 'steps(4)']);
        expect(style.transform, 'at rest').toBe(drawn('perspective(3rem) rotateX(0deg)'));

        host.setAttribute('open', '');

        // Turned over all the way, as the transition leaves it.
        for (const each of transitions(caret)) {
            each.finish();
        }

        expect(
            [getComputedStyle(caret).rotate, getComputedStyle(caret).transform],
            'turned',
        ).toEqual(['none', drawn('perspective(3rem) rotateX(180deg)')]);
    });

    it('turns the caret over at once under none', () => {
        const { caret } = hung({ caret: 'none' });

        expect(getComputedStyle(caret).transitionProperty).toBe('none');
    });

    it('opens and closes at once where nothing is chosen', () => {
        const { popover, items } = hung({});

        popover.showPopover();

        expect(
            [...items, popover].flatMap((each) => transitions(each)),
            'opening',
        ).toEqual([]);

        popover.hidePopover();

        expect([transitions(popover), getComputedStyle(popover).display], 'closing').toEqual([
            [],
            'none',
        ]);
    });
});
