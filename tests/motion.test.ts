import { afterEach, describe, expect, it } from 'vitest';
import { choices, kinds, query } from '../src/motion.js';

/** The colour a probe takes when its effect is drawn, and no rule here gives it otherwise. */
const drawn = 'rgb(255, 0, 0)';

/**
 * A component that offers one effect for one moment, `glow` for `hover-fill`, drawn on an element
 * inside its shadow root — where every effect a component draws is drawn, RFC 0004's S5.
 */
class Probe extends HTMLElement {
    constructor() {
        super();
        const { drawn: glows, reads } = choices('probe', ['hover-fill']);
        this.attachShadow({ mode: 'open' }).innerHTML = `<style>
            :host { ${reads} }
            @container ${glows('hover-fill', 'glow')} {
                span { color: ${drawn}; }
            }
        </style><span>probe</span>`;
    }
}

/** The same effect drawn on the host itself, which asks in full, and is what S8 is about. */
class HostProbe extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' }).innerHTML = `<style>
            @container ${query('probe')('hover-fill', 'glow')} {
                :host { color: ${drawn}; }
            }
        </style>`;
    }
}

/**
 * A component that holds others, as a card does: the same effect drawn inside its shadow root under
 * a name of its own, `holder`, and a slot for what it holds.
 */
class HolderProbe extends HTMLElement {
    constructor() {
        super();
        const { drawn: glows, reads } = choices('holder', ['hover-fill']);
        this.attachShadow({ mode: 'open' }).innerHTML = `<style>
            :host { ${reads} }
            @container ${glows('hover-fill', 'glow')} {
                span { color: ${drawn}; }
            }
        </style><span>holder</span><slot></slot>`;
    }
}

customElements.define('test-motion', Probe);
customElements.define('test-motion-host', HostProbe);
customElements.define('test-motion-holder', HolderProbe);

afterEach(() => {
    document.body.replaceChildren();
});

/** Mounts the markup under the CSS a page writes, and returns what holds it. */
function mount(sheet: string, markup = '<test-motion></test-motion>'): HTMLElement {
    const style = document.createElement('style');
    style.textContent = sheet;

    const holder = document.createElement('div');
    holder.innerHTML = markup;
    document.body.append(style, holder);

    return holder;
}

/** Whether the probe matched by `selector` draws its effect. */
function draws(holder: HTMLElement, selector = 'test-motion'): boolean {
    const probe = holder.querySelector(selector)?.shadowRoot?.querySelector('span');

    if (probe === null || probe === undefined) {
        throw new Error(`no probe under ${selector}`);
    }

    return getComputedStyle(probe).color === drawn;
}

describe('kinds', () => {
    it('names each kind of name that is not a token by its own prefix under --ui-', () => {
        expect(kinds).toEqual({
            choice: '--ui-motion-',
            taste: '--ui-taste-',
            animated: '--ui-fx-',
        });
    });
});

describe('choices', () => {
    it("has the host read the component's own choice, then the choice, then its own taste, then the page's, and each effect ask for what it read", () => {
        const { drawn: condition, reads, chosen } = choices('card', ['hover-fill', 'enter']);

        expect(reads).toBe(
            [
                '--ui-fx-choice-card-hover-fill: var(--ui-motion-card-hover-fill, var(--ui-motion-hover-fill, var(--ui-taste-card-hover-fill, var(--ui-taste-hover-fill))));',
                '--ui-fx-choice-card-enter: var(--ui-motion-card-enter, var(--ui-motion-enter, var(--ui-taste-card-enter, var(--ui-taste-enter))));',
            ].join('\n'),
        );
        expect(condition('enter', 'fade')).toBe('style(--ui-fx-choice-card-enter: fade)');
        expect(chosen('enter'), 'the name itself').toBe('var(--ui-fx-choice-card-enter)');
    });

    it('draws nothing where nothing is chosen and no taste is written', () => {
        expect(draws(mount(''))).toBe(false);
    });

    it('draws the effect a page chooses', () => {
        expect(draws(mount(':root { --ui-motion-hover-fill: glow; }'))).toBe(true);
    });

    it('lets a region choose apart from the page', () => {
        const holder = mount(
            ':root { --ui-motion-hover-fill: raise; } .region { --ui-motion-hover-fill: glow; }',
            '<test-motion id="out"></test-motion><div class="region"><test-motion id="in"></test-motion></div>',
        );

        expect(draws(holder, '#out'), 'outside').toBe(false);
        expect(draws(holder, '#in'), 'inside').toBe(true);
    });

    it('lets a component type choose apart from the region around it', () => {
        const holder = mount(
            '.region { --ui-motion-hover-fill: raise; } test-motion { --ui-motion-hover-fill: glow; }',
            '<div class="region"><test-motion></test-motion></div>',
        );

        expect(draws(holder)).toBe(true);
    });

    it('lets one instance choose apart from its type', () => {
        const holder = mount(
            'test-motion { --ui-motion-hover-fill: raise; }',
            '<test-motion id="typed"></test-motion><test-motion id="own" style="--ui-motion-hover-fill: glow"></test-motion>',
        );

        expect(draws(holder, '#typed'), 'the type').toBe(false);
        expect(draws(holder, '#own'), 'the instance').toBe(true);
    });

    it('lets a component choose under its own name, which reaches nothing it holds', () => {
        const holder = mount(
            ':root { --ui-motion-holder-hover-fill: glow; }',
            '<test-motion-holder><test-motion></test-motion></test-motion-holder>',
        );

        expect(draws(holder, 'test-motion-holder'), 'the component').toBe(true);
        expect(draws(holder, 'test-motion'), 'what it holds').toBe(false);
    });

    it('reaches what a component holds by a rule on its type, as a region does', () => {
        // Why the component's own name is there: a choice is inherited, and a moment has one name
        // on every component, so a rule on a card's type reached every button in the card.
        const holder = mount(
            'test-motion-holder { --ui-motion-hover-fill: glow; }',
            '<test-motion-holder><test-motion></test-motion></test-motion-holder>',
        );

        expect(draws(holder, 'test-motion-holder'), 'the component').toBe(true);
        expect(draws(holder, 'test-motion'), 'what it holds').toBe(true);
    });

    it("takes the component's own choice over the choice, wherever each is written, in both directions", () => {
        expect(
            draws(
                mount(
                    ':root { --ui-motion-probe-hover-fill: glow; } .region { --ui-motion-hover-fill: raise; }',
                    '<div class="region"><test-motion></test-motion></div>',
                ),
            ),
            'its own names the effect',
        ).toBe(true);
        document.body.replaceChildren();
        expect(
            draws(
                mount(
                    ':root { --ui-motion-probe-hover-fill: raise; } .region { --ui-motion-hover-fill: glow; }',
                    '<div class="region"><test-motion></test-motion></div>',
                ),
            ),
            'its own names another',
        ).toBe(false);
    });

    it('lets one instance choose under its own name apart from its type', () => {
        const holder = mount(
            ':root { --ui-motion-probe-hover-fill: raise; }',
            '<test-motion id="typed"></test-motion><div style="--ui-motion-probe-hover-fill: glow"><test-motion id="own"></test-motion></div>',
        );

        expect(draws(holder, '#typed'), 'every instance').toBe(false);
        expect(draws(holder, '#own'), 'the one').toBe(true);
    });

    it("draws the page's taste where nothing is chosen", () => {
        expect(draws(mount(':root { --ui-taste-hover-fill: glow; }'))).toBe(true);
    });

    it("takes the component's own taste over the page's, in both directions", () => {
        expect(
            draws(
                mount(':root { --ui-taste-hover-fill: raise; --ui-taste-probe-hover-fill: glow; }'),
            ),
            'its own names the effect',
        ).toBe(true);
        document.body.replaceChildren();
        expect(
            draws(
                mount(':root { --ui-taste-hover-fill: glow; --ui-taste-probe-hover-fill: raise; }'),
            ),
            'its own names another',
        ).toBe(false);
    });

    it('runs any choice instead of every taste', () => {
        const sheet =
            ':root { --ui-taste-hover-fill: glow; --ui-taste-probe-hover-fill: glow; --ui-motion-hover-fill: raise; }';

        expect(draws(mount(sheet)), 'the choice').toBe(false);
        document.body.replaceChildren();
        expect(
            draws(
                mount(
                    ':root { --ui-taste-hover-fill: glow; --ui-taste-probe-hover-fill: glow; --ui-motion-probe-hover-fill: raise; }',
                ),
            ),
            "the component's own",
        ).toBe(false);
    });

    it('draws nothing for none, for an effect the component does not offer, or for a misspelling', () => {
        for (const choice of ['none', 'raise', 'glwo']) {
            const sheet = `:root { --ui-taste-hover-fill: glow; --ui-motion-hover-fill: ${choice}; }`;

            expect(draws(mount(sheet)), choice).toBe(false);
            document.body.replaceChildren();
        }
    });

    it("reads another component's taste or choice, or another moment's choice, as none of its own", () => {
        expect(draws(mount(':root { --ui-taste-other-hover-fill: glow; }')), 'taste').toBe(false);
        document.body.replaceChildren();
        expect(
            draws(mount(':root { --ui-motion-other-hover-fill: glow; }')),
            "another's choice",
        ).toBe(false);
        document.body.replaceChildren();
        expect(draws(mount(':root { --ui-motion-hover-shadow: glow; }')), 'choice').toBe(false);
    });

    it('keeps a component from reading as its own what one round it read', () => {
        // What a host reads is inherited, and a card holds cards: with nothing chosen for the
        // inner one, its own reading is nothing, and never the outer one's.
        const holder = mount(
            '',
            '<test-motion-holder style="--ui-motion-holder-hover-fill: glow"><div style="--ui-motion-holder-hover-fill: initial"><test-motion-holder id="in"></test-motion-holder></div></test-motion-holder>',
        );

        expect(draws(holder, 'test-motion-holder'), 'the outer').toBe(true);
        expect(draws(holder, '#in'), 'the inner').toBe(false);
    });
});

describe('query', () => {
    it("asks for the component's own choice, then the choice, then its own taste, then the page's, each `not` in parentheses of its own", () => {
        // Without the parentheses Chromium and WebKit dropped the rule and Firefox read only its
        // first half, which is a measurement the suite cannot repeat in the two engines it does
        // not run. The string is held here so a rewrite cannot lose them unnoticed.
        expect(query('card')('hover-move', 'tilt')).toBe(
            '(style(--ui-motion-card-hover-move: tilt) or ((not style(--ui-motion-card-hover-move)) and (style(--ui-motion-hover-move: tilt) or ((not style(--ui-motion-hover-move)) and (style(--ui-taste-card-hover-move: tilt) or ((not style(--ui-taste-card-hover-move)) and style(--ui-taste-hover-move: tilt)))))))',
        );
    });

    it('draws on a host what the choices draw inside it, whatever is chosen round it', () => {
        const names = [
            '--ui-motion-probe-hover-fill',
            '--ui-motion-hover-fill',
            '--ui-taste-probe-hover-fill',
            '--ui-taste-hover-fill',
        ];
        const holder = mount(
            '',
            '<test-motion></test-motion><test-motion-host></test-motion-host>',
        );
        const host = holder.querySelector('test-motion-host');

        if (host === null) {
            throw new Error('the fixture holds no host');
        }

        let glowing = 0;

        // Each name unwritten, the effect, another, or nothing: every way the four can stand.
        for (let which = 0; which < 4 ** names.length; which += 1) {
            names.forEach((name, place) => {
                const value = ['', 'glow', 'raise', ' '][Math.floor(which / 4 ** place) % 4] ?? '';

                if (value === '') {
                    holder.style.removeProperty(name);
                } else {
                    holder.style.setProperty(name, value);
                }
            });

            const inside = draws(holder);

            glowing += inside ? 1 : 0;
            expect(getComputedStyle(host).color === drawn, holder.style.cssText).toBe(inside);
        }

        expect(glowing, 'where one of them names the effect first').toBe(64 + 16 + 4 + 1);
    });

    it('misses a choice written on the host for an effect drawn on the host — S8', () => {
        // A query asks the element's ancestors, never the element itself, so a rule on `:host`
        // reads what is around the component: the page's choice, and not the instance's own.
        const holder = mount(
            '',
            '<test-motion-host id="own" style="--ui-motion-hover-fill: glow"></test-motion-host><div style="--ui-motion-hover-fill: glow"><test-motion-host id="around"></test-motion-host></div>',
        );
        const color = (selector: string): string => {
            const host = holder.querySelector(selector);

            return host === null ? '' : getComputedStyle(host).color;
        };

        expect(color('#own'), 'written on the host').not.toBe(drawn);
        expect(color('#around'), 'written around it').toBe(drawn);
    });
});
