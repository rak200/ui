import {
    LitElement,
    css,
    html,
    svg,
    unsafeCSS,
    type CSSResult,
    type SVGTemplateResult,
    type TemplateResult,
} from 'lit';
import { warn } from './console.js';
import * as lines from './lines.js';
import { surfaceEffects, surfaceMoments } from './effects.js';
import { held, released } from './held.js';
import { choices, query } from './motion.js';
import { enter, exit, mend } from './passage.js';
import { cover, follow } from './pointer.js';
import { reference } from './reference.js';
import { watch } from './stack.js';

/** What a toast is telling the reader, which decides how it looks *and* how it is announced. */
export type ToastVariant = 'info' | 'success' | 'warning' | 'danger';

/**
 * The glyph each variant carries beside its edge: Lucide's `info`, `circle-check`,
 * `triangle-alert` and `circle-x`, the geometry `src/icons/` vendors.
 *
 * Written here rather than imported, because importing a glyph module registers it: a
 * toast would quietly put four names into the registry a host's `<ui-icon>` reads.
 * `tests/toast.test.ts` compares each with the vendored one, so the copy cannot drift. Internal,
 * and exported for `src/alert.ts`, whose variants are the toast's in the page's flow.
 */
export const glyphs: Readonly<Record<ToastVariant, SVGTemplateResult>> = {
    info: svg`<circle cx="12" cy="12" r="10" /> <path d="M12 16v-4" /> <path d="M12 8h.01" />`,
    success: svg`<circle cx="12" cy="12" r="10" /> <path d="m16 9-5.5 5.5L8 12" />`,
    warning: svg`<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" /> <path d="M12 9v4" /> <path d="M12 17h.01" />`,
    danger: svg`<circle cx="12" cy="12" r="10" /> <path d="m15 9-6 6" /> <path d="m9 9 6 6" />`,
};

/**
 * How long a toast that is not an error stays, in milliseconds.
 *
 * **Deliberately not a token, and that is the sharpest thing in this file.** Every
 * `--ui-duration-*` name is collapsed to `0.01ms` by `tokenStyleSheet()` when the reader
 * has asked for less motion — which is right for a transition and catastrophic for a dwell
 * time: a notice would vanish before it could be read, and only for the people least able
 * to chase it. A duration a component *waits* is not motion, so it is an attribute with a
 * default rather than a name in the scale.
 *
 * Five seconds is read off a rate rather than chosen: a short notice is eight or ten words,
 * and 180 words a minute is the unhurried end of silent reading — about three seconds — with
 * the rest of it spent noticing that something arrived at all.
 */
const dwell = 5000;

/** The query an effect inside the toast is drawn under, over what the surface's sheet has it read. */
const { drawn } = choices('toast', surfaceMoments);

/** The query of the time left, a moment only a toast answers, and what it reads that choice in. */
const left = choices('toast', ['dwell']);

/** The query an effect on the toast itself is drawn under, which asks what is round the toast. */
const around = query('toast');

/** True wherever a light that darkens the toast is chosen, under the pointer or at a focus in it. */
const lit = `${drawn('hover-fill', 'spotlight')} or ${drawn('focus-fill', 'shimmer')}`;

/**
 * True wherever the toaster a toast stands in chose the spring for its stack: read where the toaster
 * stands, so a choice written on the toaster reaches it.
 */
const springing = query('toaster')('stack', 'spring');

/**
 * True wherever the toast's entrance is one a surface's effects animate, which its own rise stands
 * down for; and its exit, which its own sink stands down for.
 */
const arriving = ['fade', 'slide-elastic', 'refocus', 'materialize', 'wind', 'dissolve']
    .map((effect) => around('enter', effect))
    .join(' or ');
const leaving = ['fade', 'slide', 'defocus', 'erode', 'wind', 'dissolve']
    .map((effect) => around('exit', effect))
    .join(' or ');

// Stryker disable all: the ring's property is registered once, at import, in the page's one
// registry — so in the warm process Stryker switches mutants in, the original registration stands
// before any mutant is active, and none of them changes what a test can see. Outside the runner's
// reach, not an equivalent mutant.
try {
    // The angle the time left's ring sweeps: registered, so it moves rather than jumping at half
    // way, and its own, so nothing a toast holds inherits it.
    CSS.registerProperty({
        name: '--ui-fx-swept',
        syntax: '<angle>',
        inherits: false,
        initialValue: '360deg',
    });
} catch {
    // Registered already, by another copy of this package on the page, which stands.
}
// Stryker restore all

/**
 * The live regions a toast is announced through, and the box the stack is drawn in.
 *
 * **One container, two regions, and the count is the number of politenesses rather than
 * the number of messages.** A live region has to be in the document *before* the text is
 * put into it — a region that arrives with its content already inside is the single most
 * common way a toast is never announced — so the regions are rendered on connection and
 * never removed, and a toast is added to whichever one its variant names.
 *
 * That is the whole reason there are two. `aria-live` cannot vary per message inside one
 * region, and giving each toast its own `aria-live` would make every message its own
 * region root, which is the shape this component exists to avoid. Two regions that outlive
 * every message answer *politeness is per toast* without ever creating one.
 *
 * **Neither region carries `role="alert"` or `role="status"`**, and that is not a shortcut.
 * Both roles imply `aria-atomic="true"`, so every arrival re-announces the whole stack —
 * three toasts up means the third one reads all three. `aria-live` alone leaves
 * `aria-atomic` at its `false` default, which announces the toast that arrived and nothing
 * else. The semantics of `role="alert"` are `aria-live="assertive"` plus that atomicity;
 * this keeps the half that is right for a stack.
 *
 * ## Where it sits
 *
 * A `popover`, for the reason `<ui-tooltip>` is one: the top layer escapes every stacking
 * context and every `overflow: hidden` above it, so this package still names no `z-index`
 * and opens no layering category — the third overlay in a row not to. `manual`, because an
 * `auto` popover light-dismisses, and a toast that vanished on the next click somewhere
 * else would be a notice the user never read.
 *
 * It is shown once, on connection, and never hidden — which costs the one thing promotion
 * would have bought. A modal `<dialog>` opened *after* the toaster connects sits above it
 * in the top layer, and re-promoting the stack per message would fix that ordering and
 * break the announcement, by taking the region out of the tree and putting it back with
 * content already in it. The trade is not close, and it is not the real limit anyway: a
 * modal makes the rest of the document **inert**, so a toaster outside an open modal is out
 * of the accessibility tree whichever layer it is in. `docs/toast.md` says where to put one
 * for a page that toasts from inside a dialog.
 *
 * @example
 * ```html
 * <ui-toaster></ui-toaster>
 * ```
 */
export class UiToaster extends LitElement {
    /** The styles its shadow root adopts. */
    static override readonly styles = css`
        :host {
            /* The user agent's own popover box is a centred panel with a border and a
               padding of its own. All of it is displaced, because what this is is a
               corner of the viewport rather than a dialog. */
            position: fixed;
            inset-block: auto 0;
            inset-inline: auto 0;
            margin: 0;
            border: none;
            background: none;
            /* The stack is wider than a phrase and narrower than the page. Capped in the
               space token so it scales with everything else a host retunes, and floored
               against the viewport so a narrow screen gets the margin rather than a
               horizontal scrollbar. */
            box-sizing: border-box;
            inline-size: min(100%, calc(${reference('--ui-space')} * 44));
            padding: calc(${reference('--ui-space')} * 2);
            /* The box covers a corner of the page whether or not it holds anything, so it
               takes no clicks; a toast puts them back on itself. Without this a page has a
               dead zone in the corner for as long as a toaster is on it. */
            pointer-events: none;
            /* A toast that slides in or out passes its own width past the stack's box, which the
               platform gives a popover's overflow to scroll: a slide scrolled the toaster, under
               a scrollbar, for as long as it ran — measured for RFC 0004. */
            overflow: visible;
        }

        /* display is named under :popover-open and nowhere else, and that is the rule
           src/dialog.ts states beside its own: the user agent hides a closed popover with
           display: none, and a rule here that names display unconditionally outranks it —
           so a toaster whose popover never opened would render in the page flow instead of
           being invisible. */
        :host(:popover-open) {
            display: flex;
            flex-direction: column;
            gap: ${reference('--ui-space')};
        }

        /* The polite region is first and the assertive one second, so an error sits nearest
           the corner the stack grows from — which is where the eye already is. The order is
           a rendering decision and nothing else: what a screen reader does with either
           region is decided by its aria-live, not by which came first. */
        div {
            display: flex;
            flex-direction: column;
            gap: ${reference('--ui-space')};
            min-inline-size: 0;
        }

        slot::slotted(*) {
            pointer-events: auto;
        }
    `;

    /**
     * Watches the stack for as long as the toaster lives, so its toasts move into their place as one
     * arrives or leaves, wherever in the page it is put.
     */
    constructor() {
        super();
        watch(this);
    }

    /** Becomes a manual popover and shows itself, so the stack sits above the page. */
    override connectedCallback(): void {
        super.connectedCallback();

        // Written here rather than in the template, because it is the host's own attribute
        // and Lit renders into the shadow root. Set before it is shown, which is the order
        // showPopover() requires: it throws on an element carrying no popover attribute.
        this.setAttribute('popover', 'manual');

        // No guard, and none is reachable: removing a showing popover from the document
        // hides it, so an element arriving at connectedCallback is never already open.
        this.showPopover();
    }

    /** The two live regions, polite and assertive, that a toast is announced through. */
    override render(): TemplateResult {
        return html`
            <div aria-live="polite" part="polite"><slot name="polite"></slot></div>
            <div aria-live="assertive" part="assertive"><slot name="assertive"></slot></div>
        `;
    }
}

/**
 * One message in a {@link UiToaster}.
 *
 * ## The variant decides three things, and that is the design
 *
 * `variant` is not only how the toast looks. It decides how urgently the message is
 * announced and whether it expires, because those three answers are one answer: **an error
 * is the message the reader has to see, hear, and keep.** So `danger` is announced
 * assertively and never times out, and every other variant is polite and does.
 *
 * The alternative was a second attribute for politeness, and it was rejected for what it
 * makes possible rather than for what it costs: two knobs can disagree, and a polite error
 * or an assertive success is a defect nothing reports. The issue behind this component
 * asked for `assertive` to be *reserved for errors* — a rule the API can hold is worth more
 * than a rule the documentation states. What it gives up is stated in `docs/toast.md`:
 * there is no way to write an assertive success.
 *
 * **The colour is redundant and must stay redundant.** WCAG 1.4.1 asks that colour never be
 * the only carrier of information, and here it never is: the message says what happened,
 * and the edge and an icon agree with it — the icon by its shape, so the variants stay
 * apart under `forced-colors`, where the edge goes flat. The icon carries no text and is
 * hidden from the accessibility tree, so nothing announced changes.
 *
 * ## Dismissal
 *
 * Manual always, timed unless the toast is an error, holds an action, or `duration` is `0`. There
 * is deliberately no way to remove the dismiss button: a toast that cannot be dismissed *and* does
 * not expire is a permanent obstruction, and that combination is one attribute away in every kit
 * that offers the knob.
 *
 * The timer stops while the pointer is over the toast or the focus is inside it, and starts
 * again when both have left — a notice must not expire while it is being read, which is
 * WCAG 2.2.1 aimed at the only time limit this component has.
 *
 * **A dismissed toast removes itself.** `ui-dismiss` is dispatched first, while the element
 * is still in the tree so the event can reach a listener above it; a framework rendering a
 * list of toasts drops the entry there rather than leaving the element to be put back.
 *
 * **It answers the pointer and a focus in it as a card does**, RFC 0004's: a surface's effects,
 * from `surfaceEffects()` in `src/effects.ts`, drawn on layers its shadow root renders empty, from
 * a mark `held()` puts on it while a focus the reader can see is in it. The light under the pointer is
 * the button's whole, where a card takes less of it. What moves it goes on its transform, since its own
 * rise from below holds its translate. It slides in and out, comes and goes on a wind, or comes into
 * focus and goes out of it, where the taste says so, its own rise and sink standing down — a wind's
 * pieces drawn by `enter()` and `exit()` from `src/passage.ts`, as a card's are — and while it leaves
 * it is in the custom state `leaving`, which a host's sheet reads as `ui-toast:state(leaving)`.
 *
 * **A heading goes in the `heading` slot**, above the message on a line of its own: in the toast as
 * the message is, so it joins the region with the message, before it, as the toast joins it.
 *
 * @example
 * ```html
 * <ui-toaster>
 *   <ui-toast variant="success">Saved.</ui-toast>
 * </ui-toaster>
 * ```
 */
export class UiToast extends LitElement {
    /** The styles its shadow root adopts: its own, and then a surface's effects. */
    static override readonly styles: CSSResult[] = [
        css`
            :host {
                display: flex;
                align-items: flex-start;
                gap: ${reference('--ui-space')};
                box-sizing: border-box;
                padding: ${reference('--ui-space')} calc(${reference('--ui-space')} * 1.5);
                /* The edge's room, which the layer below draws in: the stripe at the start is
               wider, and the rest of the edge one pixel. */
                border: 1px solid transparent;
                border-inline-start-width: calc(${reference('--ui-space')} / 2);
                border-radius: ${reference('--ui-radius')};
                /* A raised surface, as a card is. */
                background: ${reference('--ui-color-surface-raised')};
                backdrop-filter: ${reference('--ui-backdrop-raised')};
                /* The variant's colour, which the edge, the glow and the icon are lit in. The
               message writes the text's, which is the pair the surface was chosen against. */
                color: ${reference('--ui-color-info')};
                font-family: ${reference('--ui-font')};
                /* What the edge's layer below is laid out against. */
                position: relative;
                /* The toaster takes no clicks so it does not steal a corner of the page. This
               is the part that is not the corner. */
                pointer-events: auto;

                opacity: 1;
                translate: 0 0;
                /* Its rise and its fade, and beside them what a focus moves it by: a surface's effects
               lift it on its transform, which its own rise leaves free, and leave its transition to
               this list, which one rule of theirs would take the rise's out of. */
                transition:
                    opacity ${reference('--ui-duration-state')} ${reference('--ui-easing-enter')},
                    translate ${reference('--ui-duration-state')} ${reference('--ui-easing-enter')},
                    transform ${reference('--ui-duration-effect')} ${reference('--ui-easing-enter')};
            }

            /* The layers a surface's effects are drawn on cover the toast's edge, its wider stripe
           included, which its own border leaves transparent for the layer above to draw: a fill
           inside the border left the edge's room unlit round it. */
            :host [data-layer] {
                inset: -1px;
                inset-inline-start: calc(${reference('--ui-space')} / -2);
            }

            :host([variant='success']) {
                color: ${reference('--ui-color-success')};
            }

            :host([variant='warning']) {
                color: ${reference('--ui-color-warning')};
            }

            :host([variant='danger']) {
                color: ${reference('--ui-color-danger')};
            }

            /* The edge goes all the way round in one colour, the stripe at the start only
           wider. A stripe in one colour and three sides in the derived border met at the
           corners as a break — RFC 0003. Lifted, too, because a toast sits over the page
           rather than in it, and bounded as well as lifted for the reason src/card.ts
           gives.

           Both are drawn on a layer whose colour is --ui-color-toast-edge, which is the
           variant's until something sets it — the answer to more contrast sets it to the
           text. A theme's glow written in currentColor is lit in it too. The layer covers
           the toast and its edge, and takes no pointer, so the dismiss button is still
           what is pressed. */
            :host::before {
                content: '';
                position: absolute;
                inset: -1px;
                inset-inline-start: calc(${reference('--ui-space')} / -2);
                border: 1px solid currentColor;
                border-inline-start-width: calc(${reference('--ui-space')} / 2);
                border-radius: inherit;
                pointer-events: none;
                color: ${reference('--ui-color-toast-edge')};
                box-shadow: ${reference('--ui-elevation-raised')};
            }

            /* The icon takes the edge's colour, and sits centred on the message's first line,
           whatever height the page's text gives a line: half of what one line has to spare
           over the glyph, above it and below. A fixed eighth of an em assumed a line-height
           of 1.5 and sat low under a monospace face at normal — measured, under Matrix.

           Opaque, whatever opacity a theme softens the edge to: the icon is the one thing
           that tells a variant by more than its colour, so it owes 3:1 as a graphic. Glass's
           edge at 0.80 took every icon but the danger's under it over the page that theme
           documents, the success's to 2.70:1, and opaque the least is 3.52 — measured. */
            .icon {
                flex: none;
                margin-block: calc((1lh - ${reference('--ui-icon-size')}) / 2);
                color: rgb(from ${reference('--ui-color-toast-edge')} r g b / 1);
            }

            /* Under a light that darkens the toast in the light scheme, the pointer's and the sheen's
               at a focus in it, the icon takes a tenth of the text in, as strong as the light is:
               over the darkest page Glass holds over, the success's and the warning's fell to 2.68:1,
               and a twentieth gave them their 3:1 back. */
            @container ${unsafeCSS(lit)} {
                .icon {
                    color: color-mix(
                        in oklab,
                        rgb(from ${reference('--ui-color-toast-edge')} r g b / 1),
                        light-dark(
                                ${reference('--ui-color-text')},
                                rgb(from ${reference('--ui-color-toast-edge')} r g b / 1)
                            )
                            calc(var(--ui-fx-light, 0) * 10%)
                    );
                }
            }

            @container ${unsafeCSS(drawn('hover-fill', 'spotlight'))} {
                .icon {
                    --ui-fx-light: var(--ui-fx-pointer-near, 0);
                }
            }

            @container ${unsafeCSS(drawn('focus-fill', 'shimmer'))} {
                :host([data-focus-visible]) .icon {
                    --ui-fx-light: 1;
                }
            }

            /* The pointer's light gives way to a button the toast holds while the pointer is on it.
               The dismiss button has nothing but the fill it takes there to be read by, which the
               light took from 1.29:1 to 1.06:1 from the toast over the darkest page Glass holds
               over, and from 1.34:1 to 1.12:1 over the lightest; and the action, the page's own, is
               lit as a button is, where the toast's light came through its fill and round it. */
            @container ${unsafeCSS(drawn('hover-fill', 'spotlight'))} {
                [data-layer='fill'] {
                    transition: opacity ${reference('--ui-duration-state')}
                        ${reference('--ui-easing-state')};
                }

                :host(:not([data-focus-visible]))
                    [data-layer='fill']:has(~ :is(button, slot[name='action']):hover) {
                    opacity: 0;
                }
            }

            /* Where the entrance comes from. Without it there is nothing to transition out of:
           a toast goes from not rendered to laid out in one frame, and a transition needs a
           before-change style that an unrendered element does not have. */
            @starting-style {
                :host {
                    opacity: 0;
                    translate: 0 calc(${reference('--ui-space')} * 2);
                }
            }

            /* The exit, driven from a state the toast takes as it is dismissed rather than from the
           element leaving: the removal is what this is waiting for, so an exit keyed on it would
           never run. A host's sheet reads the state as ui-toast:state(leaving). */
            :host(:state(leaving)) {
                opacity: 0;
                translate: 0 calc(${reference('--ui-space')} * 2);
                transition-timing-function: ${reference('--ui-easing-exit')};
            }

            /* Its own rise and sink stand down for an entrance or an exit a surface's effects
           animate, which move what they move: it transitions only what moves it, its transform. A
           transition outranks an animation in the cascade, and Firefox started the rise's beside a
           slide, measured; RFC 0004's prototype turned them off for the same reason. */
            @container ${unsafeCSS(arriving)} {
                :host(:not(:state(leaving))) {
                    transition: transform ${reference('--ui-duration-effect')}
                        ${reference('--ui-easing-enter')};
                }
            }

            @container ${unsafeCSS(leaving)} {
                :host(:state(leaving)) {
                    /* At rest, since a passage drawn through a filter draws the toast as it is: its
                       sink's values would have left nothing to draw. */
                    opacity: 1;
                    translate: 0 0;
                    transition: transform ${reference('--ui-duration-effect')}
                        ${reference('--ui-easing-exit')};
                }
            }

            div {
                /* The message takes the room the button does not, and may wrap inside it — a
               flex item refuses to shrink below its content without this. */
                flex: 1;
                min-inline-size: 0;
                /* The pair, never half of it: the surface was chosen against the text, and the
               toast's own colour is its variant's. */
                color: ${reference('--ui-color-text')};
            }

            /* The heading, above the message on a line of its own, in the toast as the message
               is, so the region reads them together, once, as the toast joins it. Its weight is
               its element's, as a dialog's title's is, and a heading's own margin would only
               part it from the message: reset, where a host's own rule still beats this, since
               for slotted content the outer tree wins. With none, the slot draws nothing. */
            slot[name='heading']::slotted(*) {
                display: block;
                margin: 0;
            }

            /* The action, the host's own button, between the message and the dismiss button, at
               its own width, where the message gives way and wraps. */
            slot[name='action']::slotted(*) {
                flex: none;
            }

            button {
                flex: none;
                display: grid;
                place-items: center;
                /* WCAG 2.2 2.5.8 asks 24 by 24, and an icon-only button is the shape that
               lands under it: the glyph is drawn at 1.25em, which is 20 pixels at the
               default text size. The platform floors nothing, so this does. */
                min-inline-size: 24px;
                min-block-size: 24px;
                margin: 0;
                padding: 0;
                border: none;
                border-radius: ${reference('--ui-radius')};
                background: none;
                /* Inherited so the glyph, sized in em, is the size of the text beside it. */
                font: inherit;
                color: ${reference('--ui-color-text-muted')};
                cursor: pointer;
                transition: background-color ${reference('--ui-duration-state')}
                    ${reference('--ui-easing-state')};
            }

            /* A hover and a focus ring, and no pressed step — which is where every component
           here stops except ui-button. Pressing a button *is* the action, so its own
           pressed colour is the feedback for the thing being done; dismissing a notice is
           secondary, and a third colour for it would be a rule the suite cannot reach.
           Measured: a scripted pointer cannot be driven onto a box in the top layer from
           inside the frame the suite runs in, so an :active here would ship unmeasured. */
            button:hover {
                background: ${reference('--ui-color-hover')};
            }

            /* A visible focus ring is not decoration: removing it is the single most common way
           a component stops being usable by keyboard. */
            button:focus-visible {
                outline: 2px solid ${reference('--ui-color-focus')};
                outline-offset: 2px;
            }

            /* One dimension, not two, and the mutation floor is what proved it: an svg carrying
           a viewBox is a replaced element with an intrinsic ratio, so a square glyph given
           a width takes the same height from the ratio. Writing both was the same fact
           twice — and a fact written twice is a rule whose removal nothing can observe. */
            svg {
                inline-size: ${reference('--ui-icon-size')};
                stroke-width: ${reference('--ui-icon-stroke')};
            }

            :host {
                ${unsafeCSS(left.reads)}
            }

            /* The time left: what is left of the time the toast stays, as a ring round its dismiss
               button in the button's own colour, as its cross is — RFC 0004's dwell. Inside the
               toast, so a choice made on the one toast reaches it, and only where the toast has a
               clock, over that clock's own time. It holds full while the pointer or the focus is on
               the toast and starts again from full when both have gone, as the clock does. The time
               is no token and does not collapse, so for a reader who asked for less motion the ring
               would run the whole of it: it stands down, read off the count the collapse takes to
               one. */
            @container ${unsafeCSS(left.drawn('dwell', 'ring'))} and (not style(--ui-iteration-settle: 1)) {
                button {
                    position: relative;
                }

                :host(:state(timed)) button::after {
                    content: '';
                    position: absolute;
                    inset: -3px;
                    border-radius: 50%;
                    background: conic-gradient(currentColor var(--ui-fx-swept), transparent 0);
                    mask: radial-gradient(
                        closest-side,
                        transparent calc(100% - 2px),
                        #000 calc(100% - 2px)
                    );
                    pointer-events: none;
                    animation: ui-dwell-ring var(--ui-fx-dwell) linear forwards;
                }

                :host(:state(timed):is(:hover, :focus-within)) button::after {
                    animation: none;
                }
            }

            /* The stack, its toaster's: how this toast moves into its place as another arrives or
               leaves — handed to the toaster's script, src/stack.ts, with the time something takes
               to travel to its place and the curve that runs past its end and settles back. */
            @container ${unsafeCSS(springing)} {
                :host {
                    --ui-fx-stack: spring;
                    --ui-fx-stack-time: ${reference('--ui-duration-travel')};
                    --ui-fx-stack-curve: ${reference('--ui-easing-emphasis')};
                }
            }

            @keyframes ui-dwell-ring {
                from {
                    --ui-fx-swept: 360deg;
                }

                to {
                    --ui-fx-swept: 0deg;
                }
            }
        `,
        // Its lights are a button's whole, where a card takes less of them: its message is in the
        // text's colour, which holds its contrast over them, and the icon's colour above sees to its
        // own.
        surfaceEffects('toast', true, true),
    ];

    /** The properties Lit observes on this element. */
    static override readonly properties = {
        variant: { type: String, reflect: true },
        duration: { type: Number },
        dismissLabel: { type: String, attribute: 'dismiss-label' },
    };

    /**
     * What this toast is telling the reader.
     *
     * Reflected, because it is what the stylesheet selects on — and because it is the
     * attribute a host reads back to find out how the toast will behave.
     *
     * A plain field rather than the `accessor` keyword, for the reason `src/button.ts`
     * states beside its own.
     */
    variant: ToastVariant = 'info';

    /**
     * How long the toast waits before dismissing itself, in milliseconds; `0` never.
     *
     * Ignored when the variant is `danger`, or the toast holds an action, neither of which ever
     * expires. Not a token, for the reason the default carries: every duration name collapses under
     * reduced motion, and a dwell time that collapsed would take the notice away from the reader
     * who asked for less movement.
     */
    duration = dwell;

    /**
     * The accessible name of the dismiss button.
     *
     * A user-facing string, and an attribute precisely because it is one: a page that is not in
     * English replaces it rather than forking the component. It names the button and never
     * appears on screen, which is why there is no way to leave it empty — an unnamed control is
     * the failure this default exists to prevent.
     */
    dismissLabel = 'Dismiss';

    /** The pending auto-dismissal; `0` when there is none, which is what `clearTimeout` reads. */
    #timer = 0;

    /** Where the toast keeps its states: `leaving`, from when it is dismissed until it has gone. */
    readonly #internals = this.attachInternals();

    /**
     * Takes every listener off at once, for the reason `src/tooltip.ts` gives beside its
     * own: half of these leak invisibly if they are removed by name, and one `abort()` is
     * one thing to get right.
     */
    #listeners = new AbortController();

    /** Holds the clock while the toast is being read, which is the whole of WCAG 2.2.1 here. */
    readonly #hold = (): void => {
        this.#stop();
    };

    /** Starts it again once the pointer and the focus have both left. */
    readonly #resume = (): void => {
        this.#start();
    };

    /**
     * Dismisses on Escape.
     *
     * Bound to this element rather than to the document, which is the opposite of what
     * `<ui-tooltip>` needed and for the opposite reason: a tooltip is shown by a pointer
     * that leaves the focus elsewhere, and a toast is only reached by putting focus in it.
     * A document listener here would dismiss a toast the reader was not looking at.
     */
    readonly #onKey = (event: KeyboardEvent): void => {
        if (event.key === 'Escape') {
            this.dismiss();
        }
    };

    /** Moves into the region its variant names, listens for a reader, and starts its clock. */
    override connectedCallback(): void {
        super.connectedCallback();

        // Synchronously, and that is the point of doing it here as well as on update: a
        // custom element upgrades with its attributes already read, so the toast is in the
        // region its variant names in the same task it was inserted — nothing ever observes
        // it in the other one, and no message is announced twice by being moved.
        this.#route();

        // The regions that announce a toast are the toaster's, so one written anywhere else is
        // drawn and announced by nothing: in an element of the page's own it is drawn in the flow,
        // and inside another component not at all. Read by its kind, once a page. RFC 0011, #424
        if (!(this.parentElement instanceof UiToaster)) {
            warn('ui-toast:outside', this.localName, lines.outside(), this);
        }

        // A fresh one per connection: an aborted signal stays aborted, so a toast a
        // framework moved in the tree would come back deaf.
        this.#listeners = new AbortController();

        // And a toast put back after it was dismissed arrives as any toast does, rather than
        // standing at the end of its exit; once it is drawn, it plays an entrance a sheet cannot
        // draw, where its sheet chose one.
        this.#internals.states.delete('leaving');
        void this.updateComplete.then(() => {
            enter(this);
        });

        const watched = { signal: this.#listeners.signal };

        this.addEventListener('pointerenter', this.#hold, watched);
        this.addEventListener('pointerleave', this.#resume, watched);
        this.addEventListener('focusin', this.#hold, watched);
        this.addEventListener('focusout', this.#resume, watched);
        this.addEventListener('keydown', this.#onKey, watched);
        // The mark a surface's effects draw a focus from, and the engine their lights read the
        // pointer from, which lights nothing the toast lies over.
        this.addEventListener('focusin', held, watched);
        this.addEventListener('focusout', released, watched);
        follow(this);
        cover(this);

        this.#start();
    }

    /** Stops its clock and its listeners. */
    override disconnectedCallback(): void {
        this.#stop();
        this.#listeners.abort();

        // Stryker disable next-line CallExpression: this reaches exactly two things in Lit
        // and this element has neither — `__controllers` is empty, because nothing here
        // registers a reactive controller, and `__childPart.setConnected(false)` speaks only
        // to async directives, which this template does not use. Read from `lit-element` and
        // `reactive-element` rather than assumed, so no input distinguishes the call from its
        // absence. It stays because Lit documents the super call as the extension point it
        // reserves for later additions: the day this element grows a controller or an async
        // directive, the mutant stops being equivalent and nothing else would say so.
        super.disconnectedCallback();
    }

    /** Moves into the region its variant names, before every render. */
    override willUpdate(): void {
        // Unconditionally rather than on a change to `variant`: routing is writing the
        // value the variant already implies, so doing it every update and doing it only
        // when the variant moved are the same write — and the guard would be a branch no
        // input can tell apart from its absence.
        this.#route();

        // The time left, which the ring the taste may choose draws: the toast's own dwell, where
        // it has a clock — never an error, never a toast told to stay, and never one holding an
        // action.
        if (this.variant !== 'danger' && this.duration > 0 && !this.#acting()) {
            this.#internals.states.add('timed');
            this.style.setProperty('--ui-fx-dwell', `${String(this.duration)}ms`);
        } else {
            this.#internals.states.delete('timed');
            this.style.removeProperty('--ui-fx-dwell');
        }
    }

    /**
     * The variant's icon, the message under its heading, the host's action, and a button that
     * dismisses it, beside the empty layers the pointer's and a focus's effects are drawn on.
     */
    override render(): TemplateResult {
        return html`
            <span data-layer="fill"></span>
            <span data-layer="focus-fill"></span>
            <span data-layer="shadow"></span>
            <span data-layer="focus-shadow"></span>
            <span data-layer="border"></span>
            <svg
                class="icon"
                part="icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
            >
                ${glyphs[this.variant]}
            </svg>
            <div part="message"><slot name="heading"></slot><slot></slot></div>
            <slot name="action" @slotchange=${this.#acted}></slot>
            <button
                type="button"
                part="dismiss"
                aria-label=${this.dismissLabel}
                @click=${this.dismiss}
            >
                <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-linecap="round"
                    aria-hidden="true"
                >
                    <path d="M18 6 6 18M6 6l12 12" />
                </svg>
            </button>
        `;
    }

    /**
     * Runs the exit, announces it, and takes the toast off the page.
     *
     * Bound as a field so it can be handed to a listener and called as a method without
     * either losing `this`.
     */
    readonly dismiss = (): void => {
        void this.#exit();
    };

    /**
     * Puts the toast in the region its variant names.
     *
     * The `slot` attribute is the routing, which is what makes it observable: a host can
     * read back which region a toast landed in without this component exporting a second
     * name for it. The regions are `<ui-toaster>`'s, and a toast outside one simply carries
     * an attribute that assigns it to nothing.
     */
    #route(): void {
        this.slot = this.variant === 'danger' ? 'assertive' : 'polite';
    }

    /** Starts the clock, unless this toast has none to start. */
    #start(): void {
        // An error is never taken away from the reader, and `0` is how a host asks for the
        // same thing on any other variant; and an action is never taken away from a keyboard
        // reader, who comes to the toaster after the whole page.
        if (this.variant === 'danger' || this.duration === 0 || this.#acting()) {
            return;
        }

        this.#stop();

        this.#timer = window.setTimeout(this.dismiss, this.duration);
    }

    /** Stops it, whether or not one was running. */
    #stop(): void {
        window.clearTimeout(this.#timer);

        this.#timer = 0;
    }

    /**
     * Whether the toast holds an action, a child of the host's in its `action` slot: read off the
     * children rather than the slot, so the clock knows it as the toast connects, before the slot
     * is drawn.
     */
    #acting(): boolean {
        return this.querySelector(':scope > [slot="action"]') !== null;
    }

    /**
     * Follows an action that comes or goes after the toast has: its clock stops for one, and starts
     * again from the beginning without one, unless the reader is in the toast, which holds it; and
     * the time left is drawn again.
     */
    readonly #acted = (): void => {
        this.#stop();

        if (!this.matches(':hover, :focus-within')) {
            this.#start();
        }

        this.requestUpdate();
    };

    /** Fades the toast out, tells whoever is listening, and then removes it. */
    async #exit(): Promise<void> {
        // Dismissed twice — the button clicked while the clock was already up, say — is one
        // dismissal. Without this the second pass fires a second `ui-dismiss` for a toast
        // that has already left.
        //
        // **It is also why no `#stop()` belongs here**, which is worth writing down because
        // one used to be. A clock still running when a dismissal starts fires into this very
        // guard — the state goes on the next line with no await between, so there is no
        // window — and the removal below runs `disconnectedCallback`, which stops it anyway.
        // The call was unobservable on every input, which mutation testing reports as a
        // survivor rather than as the dead line it was.
        if (this.#internals.states.has('leaving')) {
            return;
        }

        this.#internals.states.add('leaving');
        // An exit a sheet cannot draw, its pieces or its grain, run on clocks of the toast's own.
        exit(this);

        // `finished` rejects when an animation is cancelled, so what this waits for is
        // settlement rather than fulfilment. `getAnimations` flushes the pending style
        // change before it answers, so the transition the line above started is in the list,
        // and so are the clocks a passage drawn in script runs on.
        await Promise.allSettled(this.getAnimations().map((animation) => animation.finished));

        // Before the removal, and that order is forced rather than preferred: a listener on
        // the toaster or on anything above it hears a bubbling event only while the element
        // is still in the tree.
        this.dispatchEvent(new Event('ui-dismiss', { bubbles: true, composed: true }));

        this.remove();
        mend(this);
    }
}

// Stryker disable next-line StringLiteral: the registration runs once, at import, inside
// the warm process Stryker switches mutants in — so by the time a mutant on this line is
// active the element is already defined under the original name, and no test can observe
// the change. Outside the runner's reach, not an equivalent mutant.
customElements.define('ui-toaster', UiToaster);

// Stryker disable next-line StringLiteral: as above.
customElements.define('ui-toast', UiToast);

declare global {
    interface HTMLElementTagNameMap {
        'ui-toaster': UiToaster;
        'ui-toast': UiToast;
    }
}
