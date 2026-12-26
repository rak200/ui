/**
 * Which effect runs, as RFC 0004 decided it: a choice a consumer writes, a taste a theme writes
 * where nobody chose, the property a component reads the two into, and the query it draws each effect
 * it offers under.
 *
 * **Three kinds of `--ui-` name live here, and none of them is a token.** A token has a default
 * at `:root` and a category its value is checked against. These have neither: a choice is
 * unwritten until a consumer writes one, a taste until a theme does, and the properties an effect
 * animates, with the few one sheet hands another, are this package's own state, which a host is
 * never meant to set. `tests/tokens.test.ts` refuses any `--ui-` name in a component's sheet that
 * is neither a token nor of one of these kinds, so a fourth cannot enter by accident.
 *
 * **This module imports no Lit, and imports nothing at all**, for the reason `src/reference.ts`
 * gives for `src/tokens.ts`: `src/tokens.ts` and `src/theme.ts` read the taste's shape and names
 * from here, and both are data a target that is not the web reads too. A component wraps the
 * query in `unsafeCSS` where it draws one.
 *
 * Internal — it is not re-exported from `src/index.ts`, but for {@link Taste}, which is a theme's
 * shape: what a consumer writes is the property, never the code that builds its name.
 */

/**
 * What a theme chooses where a consumer has chosen nothing — RFC 0004's taste: an effect for a
 * moment on every component, and for one component apart from the page.
 *
 * Read only where no choice is written, so any choice a consumer makes, at any scope, runs
 * instead. The names are a moment's and an effect's, as a component offers them; one a component
 * does not offer runs nothing there, and the component does what it does today.
 */
export interface Taste {
    /** The effect each moment runs on every component that offers it, by moment. */
    readonly page?: Readonly<Record<string, string>>;
    /**
     * The effect a moment runs on one component, by the component's tag less `ui-`, over the
     * page's.
     */
    readonly components?: Readonly<Record<string, Readonly<Record<string, string>>>>;
}

/**
 * The prefix of each kind of name that is not a token.
 *
 * - `choice` — `--ui-motion-<moment>`, the effect a consumer chooses for a moment, at any scope:
 *   inherited, so the page, a region, a component type and one instance choose apart and the
 *   narrowest wins. And `--ui-motion-<component>-<moment>`, the effect chosen for one component,
 *   which every other component leaves alone: a rule on a component's type is inherited by what the
 *   component holds, so a card's reached every button and field in it.
 * - `taste` — `--ui-taste-<moment>` and `--ui-taste-<component>-<moment>`, the effect a theme
 *   chooses for the page and for one component, read only where no choice is written.
 * - `animated` — `--ui-fx-<name>`, a property an effect animates, or one a component's sheet hands
 *   another's: the side a tip comes from, the line a control fits an icon to, the choice its host
 *   reads for every effect inside it. Only this package writes one, and a host that sets one changes
 *   an effect partway through drawing it, or a component's layout from under it.
 */
export const kinds = {
    choice: '--ui-motion-',
    taste: '--ui-taste-',
    animated: '--ui-fx-',
} as const;

/**
 * The names an effect is chosen under for one moment on one component, each outweighing the ones
 * after it: the component's own choice, the choice every component reads, the component's own taste
 * and the page's.
 */
function names(component: string, moment: string): readonly [string, string, string, string] {
    return [
        `${kinds.choice}${component}-${moment}`,
        `${kinds.choice}${moment}`,
        `${kinds.taste}${component}-${moment}`,
        `${kinds.taste}${moment}`,
    ];
}

/** What a component's sheet is written with, for the moments it answers — {@link choices}. */
interface Choices<Moment extends string> {
    /** The declarations the host reads each moment's choice in, for a rule that styles the host. */
    readonly reads: string;
    /** The condition an effect inside the component is drawn under, written inside `@container`. */
    readonly drawn: (moment: Moment, effect: string) => string;
    /** What the host read for a moment, for a sheet that hands the name itself to a script. */
    readonly chosen: (moment: Moment) => string;
}

/**
 * The choices of one component, each read once: what its host reads them in, and the condition
 * each effect inside it is drawn under.
 *
 * An effect is drawn where the consumer chose it for the moment on this component, at any scope;
 * or, where they chose nothing for it, where they chose that effect for the moment at any scope;
 * or, where they chose nothing, where the component's own taste names it; or, where that is
 * unwritten too, where the page's taste does. So the component's own choice outweighs the one every
 * component reads, wherever each is written, as its own taste outweighs the page's. A choice of any
 * other name — an effect the component does not offer, a misspelling — matches no query, so the
 * component does what it does today: a choice costs the effect and nothing else.
 *
 * **`none` is nothing**, RFC 0004 says. Where a component answered a moment with nothing before
 * effects existed, it matches no query and the component does what it did. Where it answered
 * with something of its own — the button's colour under a press — the component draws `none` as
 * it draws an effect, and takes that away.
 *
 * **The host reads each choice, and each effect asks the host**, since every effect of a moment asks
 * the same question: asked in full by each, as {@link query} writes it, it was most of what a
 * component's effects cost a page to style — measured for RFC 0004.
 *
 * ```ts
 * const { drawn, reads } = choices('button', ['hover-shadow']);
 * css`
 *     :host { ${unsafeCSS(reads)} }
 *     @container ${unsafeCSS(drawn('hover-shadow', 'raise'))} { … }
 * `;
 * ```
 *
 * @param component - The component's tag less `ui-`, which names its own choice and its own taste.
 * @param moments - Every moment an effect inside it answers: one left out is refused where an effect
 * asks for it, since the host would read no choice for it and the effect would never run.
 */
export function choices<Moment extends string>(
    component: string,
    moments: readonly Moment[],
): Choices<Moment> {
    /** The property the host reads a moment's choice into. */
    const name = (moment: Moment): string => `${kinds.animated}choice-${component}-${moment}`;

    return {
        reads: moments
            .map((moment) => {
                const [own, every, taste, page] = names(component, moment);

                return `${name(moment)}: var(${own}, var(${every}, var(${taste}, var(${page}))));`;
            })
            .join('\n'),
        drawn: (moment, effect) => `style(${name(moment)}: ${effect})`,
        chosen: (moment) => `var(${name(moment)})`,
    };
}

/**
 * The condition an effect drawn on a component's host itself is drawn under, written inside
 * `@container`: what {@link choices} has the host read, asked in full.
 *
 * A query asks the element's ancestors, never the element itself, so a rule on the host cannot ask
 * what the host reads. It asks what is round the host, and misses a choice written on that host
 * alone — RFC 0004's S8.
 *
 * Each `not` sits in parentheses of its own, which the grammar asks for: without them Chromium
 * and WebKit dropped the rule and Firefox read only its first half — measured for RFC 0004.
 *
 * ```ts
 * const around = query('card');
 * css`@container ${unsafeCSS(around('focus-move', 'lift'))} { :host { … } }`;
 * ```
 *
 * @param component - The component's tag less `ui-`, which names its own choice and its own taste.
 */
export function query(component: string): (moment: string, effect: string) => string {
    return (moment, effect) => {
        const [own, every, taste, page] = names(component, moment);

        /** True where `name` is `effect`, or where it is unwritten and `rest` is true. */
        const first = (name: string, rest: string): string =>
            `(style(${name}: ${effect}) or ((not style(${name})) and ${rest}))`;

        return first(own, first(every, first(taste, `style(${page}: ${effect})`)));
    };
}

/**
 * A duration a sheet hands a script, in milliseconds, written in either unit CSS has: the time an
 * effect drawn in script reads off the element its sheet chose it on, so a host's own time and the
 * collapse reach it as they reach the sheet.
 */
export function milliseconds(value: string): number {
    const time = Number.parseFloat(value);

    return value.endsWith('ms') ? time : time * 1000;
}

/**
 * A taste as CSS: its declarations under `:where()` of `selector`, the page's moments first and
 * then each component's, or an empty string where the taste names none.
 *
 * **Under `:where()`, so the block has no specificity**: a rule a host writes for a taste
 * outweighs it whatever order the sheets are in, as a host's choice already does by being a
 * different property. `tokenStyleSheet()` writes the default theme's at `:root`, and
 * `themeStyleSheet()` a shipped theme's under the attribute that selects it.
 */
export function tasteBlock(selector: string, taste: Taste | undefined): string {
    const page = Object.entries(taste?.page ?? {}).map(
        ([moment, effect]) => `  ${kinds.taste}${moment}: ${effect};`,
    );
    const components = Object.entries(taste?.components ?? {}).flatMap(([component, moments]) =>
        Object.entries(moments).map(
            ([moment, effect]) => `  ${kinds.taste}${component}-${moment}: ${effect};`,
        ),
    );
    const lines = [...page, ...components];

    return lines.length === 0 ? '' : `:where(${selector}) {\n${lines.join('\n')}\n}`;
}
