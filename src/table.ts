import { LitElement, css, html, unsafeCSS, type CSSResult, type TemplateResult } from 'lit';
import { choices } from './motion.js';
import { reference } from './reference.js';

/** The query each of a table's effects is drawn under, and what its body reads the choices in. */
const { drawn, reads } = choices('table', ['hover', 'enter']);

/** Where the row under the pointer takes a veil: highlight chosen, or frost, which is one too. */
const lit = [drawn('hover', 'highlight'), drawn('hover', 'frost')].join(' or ');

/** Where a row eases anything at all: an effect under the pointer, or an entrance. */
const eased = [lit, drawn('enter', 'glow')].join(' or ');

/**
 * The veils the row under the pointer takes, each the share of the text laid over the row as it
 * rests, plain or striped: `highlight`'s, and `frost`'s over glass. The highlight's is the default
 * hover colour's own mix, laid over the row rather than taking its place, because the hover colour
 * itself stood 1.235 to 1.25:1 from a stripe in the dark scheme, short of the 1.25 a neutral state
 * owes, where the veil holds 1.34:1 or more from either row, in every shipped palette, both
 * schemes and with more contrast — `tests/tokens.test.ts` measures both.
 */
export const veils = { highlight: 0.16, frost: 0.12 } as const;

// Stryker disable all: the row's properties are registered once, at import, in the page's one
// registry — so in the warm process Stryker switches mutants in, the original registration stands
// before any mutant is active, and none of them changes what a test can see. Outside the runner's
// reach, not an equivalent mutant.
for (const name of ['--ui-fx-veil', '--ui-fx-tint']) {
    try {
        // The veil a row takes under the pointer and the tint it arrives in: registered, so each
        // eases rather than jumping, and the row's own, so the stripe under them stays what it is.
        CSS.registerProperty({
            name,
            syntax: '<color>',
            inherits: false,
            initialValue: 'transparent',
        });
    } catch {
        // Registered already, by another copy of this package on the page, which stands.
    }
}
// Stryker restore all

/**
 * The rules that cannot live in a shadow root, and the reason they cannot.
 *
 * `::slotted()` matches the **top level** of what a slot was given and nothing below it.
 * `<ui-select>` styles one `::slotted(select)` and needs no more; a table is a tree — the
 * cells, the rows, the header and the caption are all descendants of the slotted element,
 * and no selector written inside a shadow root reaches them. Measured, and it is not a
 * quirk to route around: shadow CSS is scoped to its own tree, and the host's table is in
 * the host's tree.
 *
 * So these rules are adopted into **that** tree instead, and `#adopt()` finds it with
 * `getRootNode()` rather than reaching for `document` — a `<ui-table>` inside another
 * component's shadow root has to be styled in that shadow root, and hardcoding the
 * document would leave it bare exactly there.
 *
 * Every selector is prefixed with the element, so what is adopted cannot reach a table
 * the host wrote somewhere else.
 *
 * **A numeric column is marked cell by cell**, `data-ui-numeric` on each of its cells and on its
 * header, as GOV.UK's tables mark theirs: a column is no element of the table's, `<col>` takes no
 * `text-align`, and reading which cells share a column off its header would be script for what an
 * attribute on each cell says.
 *
 * **RFC 0004's motion for a row is here too, for the same reason**: the row under the pointer and
 * a row the host adds are the host's, in the host's tree. A row's container is its `tbody`, which
 * reads each choice for its rows and inherits one from the `<ui-table>` round it and anywhere
 * above, so every scope reaches it.
 */
export const rules: CSSResult = css`
    ui-table table {
        /* The box the cells' own borders are drawn against: separate borders would double
           every internal rule and leave a gap at each junction. */
        border-collapse: collapse;
        inline-size: 100%;
        font-family: ${reference('--ui-font')};
        /* The pair, never half of it — the argument src/card.ts makes beside its own. */
        color: ${reference('--ui-color-text')};
        background: ${reference('--ui-color-surface-control')};
    }

    ui-table th,
    ui-table td {
        padding: ${reference('--ui-space')};
        /* start rather than left, so a right-to-left page needs no second rule — and
           declared at all because the platform centres a th and only a th, which makes a
           header sit off the column it heads. A numeric cell the host marks goes to the end,
           below. */
        text-align: start;
        vertical-align: top;
        border-block-end: 1px solid ${reference('--ui-color-border')};
    }

    /* A numeric cell the host marks, and the header it marks over it: to the end, so a column of
       amounts lines up by its last figure, and in tabular figures, each the same width, so the
       places line up above one another. end rather than right, for start's reason above. */
    ui-table :is(th, td)[data-ui-numeric] {
        text-align: end;
        font-variant-numeric: tabular-nums;
    }

    /* The header rests on the second surface tone rather than on a heavier rule, so a
       table with one row still reads as having a header. font-weight is the platform's
       own on a th and is deliberately not restated. */
    ui-table thead th {
        background: ${reference('--ui-color-surface-muted')};
    }

    /* Zebra rows, on the same tone. nth-child rather than nth-of-type: a tbody holds tr
       and nothing else, so the two agree, and the first is what a reader expects to find.

       Scoped to tbody on purpose — a striped thead or tfoot would be counting rows the
       reader is not scanning. */
    ui-table tbody tr:nth-child(even) {
        background: ${reference('--ui-color-surface-muted')};
    }

    /* The header sticks to the top of the box: the box scrolls sideways, which makes it the
       header's scroll container, so the header sticks within it once the host gives it a
       height to scroll down in, and stays where it is otherwise — measured for RFC 0010. Over
       the rows, and over a first column made sticky, which pass under it. */
    ui-table thead :is(th, td) {
        position: sticky;
        inset-block-start: 0;
        z-index: 2;
        /* Its rule drawn inside it, so it goes where the header goes: a collapsed border is the
           table's, and stayed where the header started as the header stuck, in all three
           engines — measured. */
        border-block-end: 0;
        box-shadow: inset 0 -1px 0 ${reference('--ui-color-border')};
    }

    /* Forced colours take every shadow away, the header's rule with it, so the rule is a border
       there again, drawn where the header starts. */
    @media (forced-colors: active) {
        ui-table thead :is(th, td) {
            border-block-end: 1px solid;
        }
    }

    /* sticky-column: the first cell of each row sticks to the box's start as the box scrolls
       sideways, which it does already — measured for RFC 0010 — and the cell at the header's
       corner sticks both ways, over both. Each takes its row's fill, the table's where the row
       has none at no weight, so what scrolls under it does not show through. */
    ui-table[sticky-column] :is(th, td):first-child {
        position: sticky;
        inset-inline-start: 0;
        z-index: 1;
    }

    ui-table[sticky-column] thead :is(th, td):first-child {
        z-index: 3;
    }

    :where(ui-table[sticky-column] :is(tbody, tfoot) > tr) {
        background-color: ${reference('--ui-color-surface-control')};
    }

    ui-table[sticky-column] :is(tbody, tfoot) > tr > :is(th, td):first-child {
        background: inherit;
    }

    /* Under glass, where a fill is a fifth opaque, what sticks over the rows blurs what passes
       under it, as a raised surface blurs the page: the header where the box scrolls down, which
       the element marks, and a first column made sticky. Each cell blurs apart, which leaves a
       faint line between two where a row's frost, blurred as one, has none: a header that stuck
       as one row and blurred as one showed what passed under its corner unblurred in Chromium —
       measured. The backdrop is none outside glass. */
    ui-table:state(overflowing-block) thead :is(th, td),
    ui-table[sticky-column] :is(th, td):first-child {
        backdrop-filter: ${reference('--ui-backdrop-raised')};
    }

    /* Below the table rather than above it, which is the platform's default reversed on
       purpose: a caption that explains a table reads after it, and one that titles it is a
       heading the host writes outside this element. */
    ui-table caption {
        caption-side: bottom;
        text-align: start;
        padding-block: ${reference('--ui-space')};
        color: ${reference('--ui-color-text-muted')};
        font-size: ${reference('--ui-text-supporting')};
    }

    ui-table tbody {
        ${unsafeCSS(reads)}
    }

    /* One list for everything a row eases and one for what it lays over itself, each part's time
       handed over by the effect that moves it and nothing where none does — two rules writing
       either would leave one unplayed. Only where an effect is chosen, so a table nobody chose for
       keeps whatever the host's rows ease and paint. Each layer is a picture of the one colour, so
       the row's own colour, a stripe or none, stays under both. :nth-child(n) matches every row,
       and lifts these over the stripe's rule. */
    @container ${unsafeCSS(eased)} {
        ui-table tbody tr:nth-child(n) {
            background-image:
                linear-gradient(var(--ui-fx-tint), var(--ui-fx-tint)),
                linear-gradient(var(--ui-fx-veil), var(--ui-fx-veil));
            transition:
                --ui-fx-veil var(--ui-fx-veil-time, 0s) ${reference('--ui-easing-state')},
                --ui-fx-tint var(--ui-fx-tint-time, 0s) ${reference('--ui-easing-exit')};
        }
    }

    /* highlight: the row under the pointer takes a veil of the text, over a state's step, since
       what it does is recolour the row as a state recolours a control. */
    @container ${unsafeCSS(lit)} {
        ui-table tbody tr:nth-child(n) {
            --ui-fx-veil-time: ${reference('--ui-duration-state')};
        }

        ui-table tbody tr:nth-child(n):hover {
            --ui-fx-veil: rgb(from ${reference('--ui-color-text')} r g b / ${veils.highlight});
        }
    }

    /* Whether the theme raises its surfaces as glass, as the dialog reads it: the backdrop filter
       of a raised surface, through the token's fallback, which reads a glass standing down as
       none where a query on the token itself took it for glass. */
    ui-table tbody {
        --ui-fx-glass: ${reference('--ui-backdrop-raised')};
    }

    /* frost: over glass, the row under the pointer turns to it — what is behind it blurred and
       its colour lifted, under a lighter veil of the text, which held the row 1.30:1 or more from
       itself at rest over the pages Glass holds. The blur is the row's, since each cell blurred
       apart broke the page behind at every cell's edge; and the rules between rows went under the
       glass and were blurred away, so the row draws them again inside its cells — measured for RFC
       0004. Where there is no glass, or it stands down, frost is the highlight above. */
    @container ${unsafeCSS(drawn('hover', 'frost'))} and (not style(--ui-fx-glass: none)) {
        ui-table tbody tr:nth-child(n):hover {
            --ui-fx-veil: rgb(from ${reference('--ui-color-text')} r g b / ${veils.frost});
            backdrop-filter: ${reference('--ui-backdrop-raised')};
        }

        ui-table tbody tr:nth-child(n):hover > * {
            box-shadow:
                inset 0 1px 0 ${reference('--ui-color-border')},
                inset 0 -1px 0 ${reference('--ui-color-border')};
        }
    }

    /* glow: a row the host adds arrives tinted with the accent, and the tint drains away over a
       flourish, so the eye finds what changed after it has happened. Only once the table is
       settled: a row drawn as the table first is, or is put back, is not one the host added, and
       would take the tint with every other row. */
    @container ${unsafeCSS(drawn('enter', 'glow'))} {
        ui-table tbody tr:nth-child(n) {
            --ui-fx-tint-time: ${reference('--ui-duration-flourish')};
        }

        @starting-style {
            ui-table:state(settled) tbody tr:nth-child(n) {
                --ui-fx-tint: rgb(from ${reference('--ui-color-accent')} r g b / 0.28);
            }
        }
    }
`;

/** One sheet for the whole page, adopted per tree — see {@link rules}. */
const sheet = new CSSStyleSheet();
sheet.replaceSync(rules.cssText);

/**
 * A table, styled rather than rendered.
 *
 * **The `<table>` is yours**, and the whole of it: the rows, the cells, the header and the
 * caption. This element writes no markup from data, which is the same shape `<ui-select>`
 * and `<ui-input>` have and is chosen for a stronger reason here — a table's semantics are
 * the host's subject, and a component that generates them is guessing at which column is a
 * header and what the caption should say.
 *
 * **Explicitly not a data grid.** Sorting, selection, virtualization, editing and
 * pagination are each an accessibility project of its own, and RFC 0016 defers all five.
 * A `sortable` attribute here would reopen that decision, and `docs/table.md` says so
 * where a consumer looks rather than leaving them to discover it in review.
 *
 * **It claims no role**, for the reason `<ui-card>` claims none: the platform already has
 * the element that means *table*, and the host wrote it. What this adds is the surface
 * around it.
 *
 * **The element scrolls, and it takes a tab stop while it overflows.** A region that
 * overflows and cannot be reached by keyboard is unusable by keyboard, which is WCAG 2.1.1.
 * Chromium and Firefox make an overflowing box focusable of their own accord and leave one
 * that fits alone; WebKit does neither, so this element writes the stop itself, by the same
 * rule, in all three. A table that fits takes no stop, and a click in one of its cells
 * leaves the focus where it was.
 *
 * **Its header sticks to the box, and its first column where the host asks.** The box scrolls
 * sideways, which makes it the header's scroll container, so the header sticks to its top once the
 * host gives it a height to scroll down in, and stays where it is otherwise; `sticky-column` keeps
 * the first cell of each row at the box's start as it scrolls sideways — RFC 0010 measured both in
 * the three engines. The box is a stacking context of its own, so what sticks is lifted over the
 * rows inside it alone, and it marks itself `overflowing-block` while it scrolls down, where the
 * sheet frosts the header under glass.
 *
 * **It needs no name.** A focusable box that exposes the `generic` role it has does not fail
 * 4.1.2, which is what the WCAG working group answered in w3c/wcag#3029, and ARIA prohibits
 * naming a `generic`: the `<caption>` is what names the table. A host that wants the box to
 * be a named region writes `role="region"` and the name on it, which makes the name valid.
 *
 * @example
 * ```html
 * <ui-table>
 *   <table>
 *     <caption>Every invoice raised this quarter.</caption>
 *     <thead>
 *       <tr><th scope="col">Number</th><th scope="col">Total</th></tr>
 *     </thead>
 *     <tbody>
 *       <tr><td>0001</td><td>R$ 1.200,00</td></tr>
 *     </tbody>
 *   </table>
 * </ui-table>
 * ```
 */
export class UiTable extends LitElement {
    /** The styles its shadow root adopts. */
    static override readonly styles: CSSResult = css`
        :host {
            display: block;
            /* The scroll lives on the element itself rather than on a wrapper in the
               shadow root, so the box that scrolls and takes the stop is the one node a
               consumer already has their hands on: a tabindex or a role they write lands
               on what scrolls. */
            overflow-x: auto;
            /* A stacking context of its own, so the header and a column that stick, each
               lifted over the rows, are lifted inside the box alone and never over what follows
               it: the box clips what it holds already, so nothing in it rose over the page. */
            isolation: isolate;
            border: 1px solid ${reference('--ui-color-border')};
            border-radius: ${reference('--ui-radius')};
        }

        /* A visible focus ring is not decoration: removing it is the single most common
           way a component stops being usable by keyboard. */
        :host(:focus-visible) {
            outline: 2px solid ${reference('--ui-color-focus')};
            outline-offset: 2px;
        }
    `;

    /** The properties Lit observes on this element. */
    static override readonly properties = {
        stickyColumn: { type: Boolean, reflect: true, attribute: 'sticky-column' },
    };

    /**
     * Whether the first cell of each row sticks to the box's start as it scrolls sideways, the
     * cell at the header's corner both ways. Reflected as `sticky-column`.
     */
    stickyColumn = false;

    /** The attributes it watches: Lit's own, and the tab stop, which is this element's or the host's. */
    static override get observedAttributes(): string[] {
        return [...super.observedAttributes, 'tabindex'];
    }

    /**
     * Whether the tab stop is this element's to write.
     *
     * It is until the host writes a `tabindex` of their own — taking the element out of the tab
     * order, or putting it somewhere specific in it — and again once the host takes theirs away.
     * Decided by who last changed the attribute rather than by whether it is there, so the stop
     * this element wrote is not taken for the host's when a framework moves the element.
     */
    #owned = true;

    /** Set while this element writes the stop, so its own write is not read as the host's. */
    #writing = false;

    /**
     * Where the table keeps its states: `settled`, from two frames after it joins a page, and
     * `overflowing-block`, while its box scrolls down.
     */
    readonly #internals = this.attachInternals();

    /**
     * The tables that rendered since the last pass, which one microtask weighs together. Every
     * box is read before any stop is written, so a page that renders many tables at once lays
     * out once rather than once per table. Measured in WebKit on 500 tables: weighed one by one
     * as each rendered, they took 834ms to render; weighed together, 169ms to render and lay
     * out, against 156ms with the stop written unread.
     */
    static #rendered = new Set<UiTable>();

    /** The pass the tables above are waiting for, while one is pending. */
    static #pass: Promise<void> | undefined;

    /**
     * Watches the box and what it holds, either of which can start or end the overflow: the
     * box narrows with the page, and the table widens with what is written in it. A callback
     * runs only when one of them changes size, so a page that is not resizing pays nothing.
     */
    readonly #watching = new ResizeObserver(() => {
        this.#measure();
    });

    /** Weighs the stop again once the focus has left, which is the one time a kept stop can go. */
    constructor() {
        super();

        // A microtask, so the focus has moved on before the stop is weighed.
        this.addEventListener('focusout', () => {
            queueMicrotask(() => {
                this.#measure();
            });
        });
    }

    /** Styles the table in the tree it joined, and settles it once its rows are drawn. */
    override connectedCallback(): void {
        super.connectedCallback();
        this.#adopt();
        this.#settle();
    }

    /** Unsettles the table, so the rows it is put back with are not taken for rows added. */
    override disconnectedCallback(): void {
        // Stryker disable next-line CallExpression: the reading `src/toast.ts` carries at its
        // own, verified again here rather than inherited. In Lit this reaches exactly two things
        // — `__controllers`, and `__childPart.setConnected(false)`, which speaks only to async
        // directives — and this element has neither: nothing registers a reactive controller and
        // the template is a slot and a listener. So no input distinguishes the call from its
        // absence. It stays because Lit documents the super call as the extension point it
        // reserves for later additions: the day this element grows a controller or an async
        // directive the mutant stops being equivalent, and nothing else would say so.
        super.disconnectedCallback();
        this.#internals.states.delete('settled');
    }

    /**
     * Weighs the stop as the element first renders, with every table that rendered beside it,
     * so a script that waits for `updateComplete`, axe included, finds the stop there. The
     * observer's first answer comes a frame later, before that frame is painted.
     */
    override firstUpdated(): void {
        UiTable.#rendered.add(this);
        UiTable.#pass ??= Promise.resolve().then(() => {
            const tables = [...UiTable.#rendered];

            UiTable.#rendered = new Set();
            UiTable.#pass = undefined;

            const stops = tables.map((table) => table.#stop());
            const downs = tables.map((table) => table.#down());

            tables.forEach((table, at) => {
                table.#write(stops[at] === true);
                table.#mark(downs[at] === true);
            });
        });
    }

    /** Waits, beyond Lit's own update, for the pass that weighs the stop as the element renders. */
    protected override async getUpdateComplete(): Promise<boolean> {
        const complete = await super.getUpdateComplete();

        await UiTable.#pass;

        return complete;
    }

    /** Hands the stop to the host when they write a `tabindex`, and takes it back when they remove it. */
    override attributeChangedCallback(
        name: string,
        old: string | null,
        value: string | null,
    ): void {
        super.attributeChangedCallback(name, old, value);

        // `sticky-column` is observed too, as Lit maps it to its property, and is no tab stop.
        if (name === 'tabindex' && !this.#writing) {
            this.#owned = value === null;
            this.#measure();
        }
    }

    /**
     * Marks the table `settled` two frames after it joins a page: the first draws the rows it came
     * with, so only a row drawn after the second takes an entrance. A table taken out before then
     * is left unsettled.
     */
    #settle(): void {
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                if (this.isConnected) {
                    this.#internals.states.add('settled');
                }
            });
        });
    }

    /**
     * Puts {@link rules} in the tree this element is in.
     *
     * Run from `connectedCallback` rather than once at import, because the tree is not
     * known until there is an element in one — and a second element in the same tree finds
     * the sheet already there.
     */
    #adopt(): void {
        // `connectedCallback` runs when the element is connected to a document, so the
        // root is a `Document` or a `ShadowRoot` and never a bare fragment. Both carry
        // `adoptedStyleSheets`; asserted rather than narrowed, because the branch a guard
        // would add is one no connected element can take.
        const root = this.getRootNode() as Document | ShadowRoot;

        if (!root.adoptedStyleSheets.includes(sheet)) {
            root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
        }
    }

    /**
     * Watches the box and every element it was given, from each `slotchange` — the first
     * assignment is one, so a table that arrives later or replaces the first is watched too.
     */
    #watch(): void {
        // Stryker disable next-line CallExpression: what this lets go of is a table the host
        // took out, and a box out of the document reports a size of nothing, which the
        // callback answers from the element as it is now. Nothing a test can reach behaves
        // differently; it is here so a replaced table is not held for the life of the element.
        this.#watching.disconnect();
        this.#watching.observe(this);

        for (const child of this.children) {
            this.#watching.observe(child);
        }
    }

    /** Weighs the stop and the box's height and writes what it found, for the observer, the focus and the host. */
    #measure(): void {
        const stop = this.#stop();
        const down = this.#down();

        this.#write(stop);
        this.#mark(down);
    }

    /** Whether the box scrolls down: its table taller than the height the host gave it. */
    #down(): boolean {
        return this.scrollHeight > this.clientHeight;
    }

    /**
     * Marks the table `overflowing-block` while its box scrolls down, where the rows pass under
     * the header that sticks over them, which the sheet frosts there under glass.
     */
    #mark(down: boolean): void {
        if (down) {
            this.#internals.states.add('overflowing-block');
        } else {
            this.#internals.states.delete('overflowing-block');
        }
    }

    /**
     * Whether the box needs the stop: while it overflows, on either axis, and while it has the
     * focus, where taking the stop away would drop the focus on the page.
     */
    #stop(): boolean {
        // The root's own active element rather than the document's, which inside another
        // component's shadow root is that component.
        const root = this.getRootNode() as Document | ShadowRoot;

        return this.scrollWidth > this.clientWidth || this.#down() || root.activeElement === this;
    }

    /** Writes the stop or takes it away, unless the stop is the host's to decide. */
    #write(stop: boolean): void {
        if (!this.#owned) {
            return;
        }

        this.#writing = true;

        if (stop) {
            this.tabIndex = 0;
        } else {
            this.removeAttribute('tabindex');
        }

        this.#writing = false;
    }

    /** The default slot, where the host's own `<table>` goes. */
    override render(): TemplateResult {
        return html`<slot
            @slotchange=${() => {
                this.#watch();
            }}
        ></slot>`;
    }
}

// Stryker disable next-line StringLiteral: the registration runs once, at import, inside
// the warm process Stryker switches mutants in — so by the time a mutant on this line is
// active the element is already defined under the original name, and no test can observe
// the change. Outside the runner's reach, not an equivalent mutant.
customElements.define('ui-table', UiTable);

declare global {
    interface HTMLElementTagNameMap {
        'ui-table': UiTable;
    }
}
