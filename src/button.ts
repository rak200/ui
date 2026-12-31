import { LitElement, css, nothing, unsafeCSS, type TemplateResult } from 'lit';
import { html, literal } from 'lit/static-html.js';
import { Description } from './description.js';
import { buttonEffects, clicked, entered, focused, pressed, usable } from './effects.js';
import { reference } from './reference.js';
import { followed } from './pointer.js';
import './progress.js';
import { watch } from './ring.js';

/**
 * How long a busy button waits before it draws its ring in its label's place, in seconds: Spectrum's
 * second, so a task that ends sooner flashes nothing. A reading of how long a reader waits before an
 * answer looks late rather than motion, so no token, and the collapse leaves it as it is.
 */
const settling = 1;

/** How much visual weight a button carries, and a primary's weight in the danger. */
export type ButtonVariant = 'primary' | 'secondary' | 'danger';

/** What a button does to the form it is in, as `<button>` spells it. */
export type ButtonType = 'submit' | 'reset' | 'button';

/**
 * A button.
 *
 * It delegates to a real `<button>` in its shadow root rather than reimplementing one,
 * which is what makes the keyboard behaviour, the accessible name and the disabled
 * semantics the platform's job instead of this file's. No state machine is involved
 * because a button has no state to model.
 *
 * **What the platform cannot do from in there is act on a form**, so this element does it.
 * A `<button>` in a shadow root has no form owner, and a click on it submits nothing,
 * measured in three engines (#379). The element joins the form through `ElementInternals`,
 * as the fields do, and a click submits or resets it as a `<button>` of the same `type`
 * would, through `requestSubmit()` and `reset()`.
 *
 * **A danger button is a primary drawn in the danger**, for an action that cannot be taken back.
 * It takes the primary's class, so every rule and effect a primary takes is its own, and a class
 * of its own hands those rules the danger's names in the place of the primary's and the accent's.
 *
 * **A toggle says whether it is pressed**, through `aria-pressed` on its own button, and a click
 * turns it, a task later as it acts on a form, so a listener that cancels the click keeps it as it
 * was. It has one weight of its own, whatever its `variant`: a secondary's while it is not pressed,
 * and a primary's in the selected names a select's chosen option has while it is, since a
 * primary's fill is the accent those names are too, and a primary toggle would look the same
 * pressed or not.
 *
 * **A button the page marks `aria-disabled="true"` cannot be used and keeps its tab stop**, so the
 * keys reach it and show a tooltip on it, where a disabled one takes no stop. It is drawn as a
 * disabled one is, its effects stood down, and refuses a press as one does: a click on it is
 * cancelled and reaches neither the page nor the form, so <kbd>Enter</kbd> in a field sends nothing
 * by it either. Its
 * own button carries the state too, for a tree that does not take it from the element.
 *
 * **A busy button refuses a press and keeps its tab stop**, as one marked `aria-disabled` does:
 * `disabled` would take the focus from the reader who pressed it, to `<body>`, measured in three
 * engines for RFC 0010. It is drawn as it rests, its effects stood down, and after a second it draws
 * the indeterminate ring of a `<ui-progress>` in its label's place, in the label's colour, keeping
 * its width, and joins `busy-label` to its name: Spectrum's pending button, whose spinner waits a
 * second so a quick task flashes nothing. What a reader hears as the name of a focused button
 * changes is the reader's, which `tests/manual/button-busy.html` measures.
 *
 * **Given an address, it is a link**: it renders an `<a>` in its `<button>`'s place, under sheets
 * that name the two together, so the link takes the button's look and its effects, and a click and
 * <kbd>Enter</kbd> follow it as the platform follows any link, into a new tab too. It acts on no
 * form and turns as no toggle, and <kbd>Space</kbd>, which follows no link, presses none. A link has
 * no state for `disabled`, so a disabled one is drawn and heard as the disabled button it renders
 * instead. One that refuses a press and keeps its stop, busy or marked `aria-disabled`, stays a
 * link without its address, named a link and kept in the tab order, so nothing follows it, from a
 * click, a middle click or a menu.
 *
 * **What it is the current one of is written on what it renders**, as `aria-current`, the way
 * `pressed` is written as `aria-pressed`, so the element itself carries none: written there, it
 * would stay on a generic round the control, which Chromium keeps in the tree as it keeps a
 * `<span>`, measured for RFC 0009, and a reader could hear twice that it is the current one.
 *
 * @example
 * ```html
 * <ui-button variant="primary">Save</ui-button>
 * ```
 */
export class UiButton extends LitElement {
    /** The styles its shadow root adopts. */
    static override readonly styles = [
        css`
            :host {
                display: inline-block;
            }

            :is(button, a) {
                font: inherit;
                font-family: ${reference('--ui-font')};
                border: 1px solid transparent;
                border-radius: ${reference('--ui-radius')};
                padding: ${reference('--ui-space')} calc(${reference('--ui-space')} * 2);
                cursor: pointer;
                /* Measured in WebKit and in Chromium under a phone viewport: the platform
           paints its own wash on tap — 40% black in WebKit, the Android blue in
           Chromium — over whatever the component decided, so the pressed colour below
           arrives underneath it and is not what a finger sees.

           Removing it is only correct because the pressed state exists. Until it did,
           this wash was the ONLY response a touch got, and turning it off would have
           left a button that answers a finger with nothing. */
                -webkit-tap-highlight-color: transparent;
                /* Only the colour moves. The focus ring is deliberately not in this list:
           delaying the affordance that says *this is where you are* is the opposite of
           what it exists to do. */
                transition: background-color ${reference('--ui-duration-state')}
                    ${reference('--ui-easing-state')};
                /* What a theme's glow is laid out against, and a stacking context of its own, so
               the layer under the label is drawn over the button's fill. */
                position: relative;
                isolation: isolate;
            }

            /* What a <button> has from the browser, and a link does not: the button's box, and text
               that takes none of the spacing, the case, the indent or the shadow a page hands down,
               which the browser resets on a button. Measured in the three engines, a link left
               without them took all five from the page round it. */
            a {
                display: inline-block;
                box-sizing: border-box;
                text-align: center;
                text-decoration: none;
                letter-spacing: normal;
                word-spacing: normal;
                text-transform: none;
                text-indent: 0;
                text-shadow: none;
            }

            /* An icon written in the button is fitted to the label's line, which src/icon.ts says
           how it takes: centred on it and no taller than it, so a button holding an icon, or
           only one, is as tall as one with a label and stands on the same baseline beside it in
           a line of text. Stood on its foot, it sat 3.5 to 5px above the label's middle in a
           button 2.5 to 4.5px taller — measured in the three engines, #393. The room between
           icon and label is the space the markup writes, as between two words, which a flex row
           with a gap would decide. Written on the icon, so it reaches none inside an element of
           yours, which may lay one out where no line is: in a column over its label, an icon
           twice the text fitted to a line drew 4.5 to 5.5px over the label. */
            ::slotted(ui-icon) {
                --ui-fx-line: 1;
            }

            /* What a theme's glow is drawn on: a layer over the button rather than the button,
           because a theme writes the glow in currentColor and a button's own colour is its
           label. inset: -1px reaches back over the border, so the glow hugs the boundary. */
            :is(button, a)::before {
                content: '';
                position: absolute;
                inset: -1px;
                border-radius: inherit;
                color: ${reference('--ui-color-accent')};
                box-shadow: ${reference('--ui-elevation-control')};
            }

            :is(button, a)${usable}:hover::before {
                box-shadow: ${reference('--ui-elevation-control-hover')};
            }

            /* The edge, and the lift a theme gives a button, on a layer of their own over the
           border the button keeps as room. The layer's colour is the variant's — the text on
           a secondary button, nothing on a primary — and the edge defaults to it, so each
           draws what it drew before until a theme softens the edge. A button hovers on its
           fill, and on its edge too where a theme gives the pointer one: a translucent fill's
           own hover is the least of what moves. */
            :is(button, a)::after {
                content: '';
                position: absolute;
                /* Under the label, so what a fill effect paints on this layer lights the button's
               fill and never the label; the edge and the lift lie past where the label reaches. */
                z-index: -1;
                inset: -1px;
                border: 1px solid ${reference('--ui-color-border-button')};
                border-radius: inherit;
                box-shadow: ${reference('--ui-elevation-button')};
                transition: border-color ${reference('--ui-duration-state')}
                    ${reference('--ui-easing-state')};
            }

            :is(button, a).primary::after {
                color: transparent;
            }

            :is(button, a)${usable}:hover::after {
                /* Named, since the shade on a sunk button's edge is mixed from it. */
                --ui-fx-rim: ${reference('--ui-color-border-button-hover')};
                border-color: var(--ui-fx-rim);
            }

            :is(button, a):disabled {
                cursor: not-allowed;
                opacity: 0.5;
            }

            /* A button marked aria-disabled is drawn as a disabled one is, and keeps its tab stop,
           so the ring the keys show it by is drawn at its full strength: its fill and its label
           are faded by half rather than the button, whose opacity faded the ring with them, to
           2.1:1 from the light surface and 2.7:1 from the dark, under the 3:1 its floor asks. The
           edge is the label's colour, and fades with it. */
            :is(button, a)[aria-disabled='true'] {
                cursor: not-allowed;
            }

            /* A busy button refuses a press as one marked aria-disabled does, and is drawn as it
               rests: the work is the page's answer to the reader, so the button does not fade. The
               fades below leave it out inside :where(), which weighs nothing, so the forced
               colours' GrayText still comes after them and wins. */
            :is(button, a)[data-busy] {
                cursor: progress;
            }

            :is(button, a).primary[aria-disabled='true']:where(:not([data-busy])) {
                background: color-mix(in srgb, ${reference('--ui-color-primary')} 50%, transparent);
                color: color-mix(
                    in srgb,
                    ${reference('--ui-color-primary-contrast')} 50%,
                    transparent
                );
            }

            :is(button, a).secondary[aria-disabled='true']:where(:not([data-busy])) {
                background: color-mix(
                    in srgb,
                    ${reference('--ui-color-surface-control')} 50%,
                    transparent
                );
                color: color-mix(in srgb, ${reference('--ui-color-text')} 50%, transparent);
            }

            /* Forced colours draw every button alike, where a disabled one is drawn in GrayText, the
           mode's colour for what is unavailable, which a fade does not survive: so one marked
           aria-disabled names it, after the fades it takes the place of. */
            @media (forced-colors: active) {
                :is(button, a):is(.primary, .secondary)[aria-disabled='true'] {
                    color: GrayText;
                }

                :is(button, a)[aria-disabled='true']::after {
                    border-color: GrayText;
                }
            }

            /* Nothing that cannot be used glows: a glow says a control is there to be reached. */
            :is(button, a):is(:disabled, [aria-disabled='true'])::before {
                box-shadow: none;
            }

            /* A visible focus ring is not decoration: removing it is the single most common
       way a component stops being usable by keyboard. */
            :is(button, a):focus-visible {
                outline: 2px solid ${reference('--ui-color-focus')};
                outline-offset: 2px;
            }

            /* The primary's own four names, which are the accent's until a theme fills the
           button apart from the checked controls — Glass inverts it. */
            :is(button, a).primary {
                background: ${reference('--ui-color-primary')};
                color: ${reference('--ui-color-primary-contrast')};
            }

            /* A danger button carries the primary's class as well, so this is all it adds: the
           danger button's four names where the primary's rules read the primary's, and the danger
           where the effects read the accent a primary is lit in. What it holds inherits them, so
           an icon in it glows in the danger too. */
            :is(button, a).danger {
                --ui-color-accent: ${reference('--ui-color-danger')};
                --ui-color-primary: ${reference('--ui-color-danger-button')};
                --ui-color-primary-contrast: ${reference('--ui-color-danger-button-contrast')};
                --ui-color-primary-hover: ${reference('--ui-color-danger-button-hover')};
                --ui-color-primary-pressed: ${reference('--ui-color-danger-button-pressed')};
            }

            /* What a button throws past its edge, the span laid behind it for a ring and the flock
           a press throws, is laid beside the control and inherits nothing from it, so a danger
           button's is handed the danger here: each comes before the control, and one thrown while
           the last is still out comes between them. */
            :is(.wave, .flock):has(~ .danger) {
                --ui-color-accent: ${reference('--ui-color-danger')};
            }

            /* A toggle that is pressed is drawn as a primary, so this hands the primary's rules the
           selected names a select's chosen option is drawn in. Those names have no pressed state of
           their own, so a press on it is drawn in their hover. */
            :is(button, a)[aria-pressed='true'] {
                --ui-color-primary: ${reference('--ui-color-selected')};
                --ui-color-primary-contrast: ${reference('--ui-color-selected-contrast')};
                --ui-color-primary-hover: ${reference('--ui-color-selected-hover')};
                --ui-color-primary-pressed: ${reference('--ui-color-selected-hover')};
            }

            /* Forced colours draw every button in the system's two colours for one, which would
           take a toggle's state away with its fill, and the current one's with the primary it is
           drawn as, so a pressed one and a current one name the system's colours for a highlight,
           which the mode keeps, as a checked box does. The one important declaration here: every
           fill the effects' sheet draws in a moment comes after this sheet and outweighs this rule,
           and the mode would force that fill back to a button's colour. */
            @media (forced-colors: active) {
                :is(button, a)[aria-pressed='true'],
                :is(button, a)[aria-current]:not([aria-current='false']) {
                    background: Highlight !important;
                    color: HighlightText !important;
                }

                /* And their ring in the page's text. The mode takes a ring's own colour away, and
                   Firefox then draws it in the button's, which on these two is the highlight's
                   text: the page's own colour, or near it, so the ring was not seen. */
                :is(button, a)[aria-pressed='true']:focus-visible,
                :is(button, a)[aria-current]:not([aria-current='false']):focus-visible {
                    outline-color: CanvasText;
                }
            }

            /* A control's fill, as a field's: a theme may let the page through it. */
            :is(button, a).secondary {
                background: ${reference('--ui-color-surface-control')};
                color: ${reference('--ui-color-text')};
            }

            /* The guard is measured rather than assumed: a disabled button still matches :hover and
       :active, so without it the button would light up under a pointer that cannot activate it,
       and one marked aria-disabled matches them as any button does. Ordering does not substitute
       for the guard — both rules below outrank the resting one on specificity whatever their
       position. src/effects.ts writes the guard, for its own rules and these. */
            :is(button, a).primary${usable}:hover {
                background: ${reference('--ui-color-primary-hover')};
            }

            :is(button, a).secondary${usable}:hover {
                background: ${reference('--ui-color-hover')};
            }

            /* A press is over in about 100ms, so an entering transition of 150ms would land
       after the finger has left and the pressed colour would never be seen. Zero here
       rather than a second token: it is a fact about how long a click lasts, not a
       decision a host would want to retune. And the pressed state is never the only
       feedback a component gives — activating by Enter produces no :active at all. */
            :is(button, a).primary${usable}:active {
                background: ${reference('--ui-color-primary-pressed')};
                transition-duration: 0s;
            }

            :is(button, a).secondary${usable}:active {
                background: ${reference('--ui-color-pressed')};
                transition-duration: 0s;
            }

            /* Busy, and settled into it: the ring in the label's place, the label kept where it was
               so the button keeps its width, and the word that says it busy joined to its name. Both
               wait a second, so a task that ends sooner changes nothing a reader sees or hears. */
            .busy {
                position: absolute;
                inset: 0;
                display: grid;
                place-items: center;
                pointer-events: none;
                visibility: hidden;
                animation: ui-busy-settle 0s ${unsafeCSS(String(settling))}s forwards;
            }

            :is(button, a)[data-busy] .label {
                animation: ui-busy-label 0s ${unsafeCSS(String(settling))}s forwards;
            }

            /* The ring, drawn in the label's colour, the one colour every variant holds against its
               own fill, and without its track, which a fill would show through. */
            .busy ui-progress {
                --ui-color-accent: currentColor;
                --ui-color-surface-muted: transparent;
                column-gap: 0;
                /* The progress writes the text's colour on itself, which the ring's currentColor
                   would read; the button's label is the colour it is drawn in. */
                color: inherit;
            }

            /* Said and not seen, once the ring is drawn. */
            .busy span {
                position: absolute;
                inline-size: 1px;
                block-size: 1px;
                overflow: hidden;
                clip-path: inset(50%);
                white-space: nowrap;
            }

            @keyframes ui-busy-settle {
                to {
                    visibility: visible;
                }
            }

            @keyframes ui-busy-label {
                to {
                    opacity: 0;
                }
            }
        `,
        // The effects drawn on the link as on the button, which it renders in the button's place.
        buttonEffects('button', unsafeCSS(':is(button, a)')),
    ];

    /** Takes part in the form it sits in. */
    static readonly formAssociated = true;

    /**
     * Focus is delegated, so `focus()` on the element lands on its button, and a `tabindex` on
     * the element decides that button's stop, which a toolbar's roving tabindex is written in.
     * Measured for RFC 0010 in the three engines: without it, `focus()` landed on the element,
     * where <kbd>Enter</kbd> and <kbd>Space</kbd> press nothing, and `tabindex="0"` made two stops
     * of one button. An element with no `tabindex` keeps the one stop it had.
     */
    static override readonly shadowRootOptions = {
        ...LitElement.shadowRootOptions,
        delegatesFocus: true,
    };

    /** The properties Lit observes on this element. */
    static override readonly properties = {
        variant: { type: String, reflect: true },
        // Written onto the attribute by `willUpdate()` rather than reflected, which says why.
        disabled: { type: Boolean },
        type: { type: String, reflect: true },
        name: { type: String, reflect: true },
        value: { type: String, reflect: true },
        toggle: { type: Boolean, reflect: true },
        pressed: { type: Boolean, reflect: true },
        busy: { type: Boolean, reflect: true },
        busyLabel: { type: String, attribute: 'busy-label' },
        href: { type: String, reflect: true },
        current: { type: String, reflect: true },
    };

    /**
     * How much visual weight the button carries.
     *
     * A plain field, not the `accessor` keyword: `accessor` is an auto-accessor, the
     * browser the suite runs in does not implement it, and the transform leaves it in
     * place — the module then fails to parse. The classic Lit pattern, a `static
     * properties` map beside plain fields with `useDefineForClassFields: false`, needs
     * neither the keyword nor decorators.
     */
    variant: ButtonVariant = 'primary';

    /** Whether the button rejects interaction. Written onto the attribute, so CSS can select on it. */
    disabled = false;

    /**
     * What a click does to the form the button is in: `submit` sends it, `reset` returns it to
     * its defaults, and `button` leaves it alone. A value the platform does not know submits, as
     * it does on `<button>`. Reflected, so CSS can select on it.
     */
    type: ButtonType = 'submit';

    /**
     * The name the button's `value` is submitted under, while it is the button submitting.
     *
     * **Reflected, and that is a requirement rather than a convenience**, as on every field
     * here: a form names a form-associated custom element's entry from the content attribute.
     */
    name = '';

    /** What the button submits under its `name`, while it is the one submitting. Reflected. */
    value = '';

    /** Whether the button is a toggle, which says whether it is pressed and turns on a click. */
    toggle = false;

    /**
     * Whether a toggle is pressed. A click turns it, and the element says so with `change`;
     * written by the page, it says nothing. Reflected, so CSS can select on it.
     */
    pressed = false;

    /**
     * Whether the task the button started is still running. A busy button refuses a press and
     * keeps its tab stop, as one marked `aria-disabled` does, and after a second draws the
     * indeterminate ring in its label's place, keeping its width, and adds {@link busyLabel} to its
     * name. Reflected, so CSS can select on it.
     */
    busy = false;

    /** What a busy button adds to its name once its ring is drawn — `busy` unless the host says. */
    busyLabel = 'busy';

    /**
     * The address the button is a link to, for which it renders an `<a>` in its `<button>`'s place,
     * drawn as the button is. None, or an empty one, leaves it a button. Reflected, so CSS can
     * select on it.
     */
    href: string | null = null;

    /**
     * What the button is the current one of, in `aria-current`'s words — `page` in a pagination,
     * `step`, `location`, `date`, `time` or `true` — written on the link or the button it renders.
     * None, or an empty one, says nothing. Reflected, so CSS can select on it.
     */
    current: string | null = null;

    readonly #internals = this.attachInternals();

    /**
     * The sentence a `<ui-tooltip>` handed over, and the node its `<button>` points at.
     *
     * **Built in the field initialiser**, which runs inside the constructor: the tooltip
     * waits on `customElements.whenDefined` before it hands anything over and that
     * resolves after the constructor, so this is in time where a listener added on first
     * render would not be.
     *
     * Private, because a writable `description` is the option RFC 0006 rejected twice
     * over: it makes the host write a sentence the tooltip is already holding, and a
     * property written before an element upgrades shadows its accessor permanently on
     * anything not built on Lit. What is public here is the event, which reports whether
     * anyone took it.
     */
    readonly #description = new Description(this);

    /** Hears every click that reaches the element, the inner button's and any dispatched on it. */
    constructor() {
        super();
        this.addEventListener('click', this.#clicked);
    }

    /** The attributes the element watches: its properties', and `aria-disabled`, which the page writes. */
    static override get observedAttributes(): string[] {
        return [...super.observedAttributes, 'aria-disabled'];
    }

    /**
     * Draws again for each attribute it watches: Lit's own already ask through their properties,
     * and `aria-disabled`, which its own button carries as well, has none to ask through.
     */
    override attributeChangedCallback(
        name: string,
        old: string | null,
        value: string | null,
    ): void {
        super.attributeChangedCallback(name, old, value);
        this.requestUpdate();
    }

    /**
     * Starts watching the page's focus as the first button connects, so the ring the reader saw
     * before the button's first focus is already recorded when the glide needs it.
     */
    override connectedCallback(): void {
        super.connectedCallback();
        watch();
    }

    /** The form the button acts on, for a host that needs it. */
    get form(): HTMLFormElement | null {
        return this.#internals.form;
    }

    /**
     * Writes `disabled` onto the attribute before the render, where Lit would reflect it after.
     *
     * **The render reads the platform's word on whether the button is disabled**, `:disabled`,
     * which follows the attribute and a `<fieldset disabled>` above the element together, so
     * the attribute has to be there first. Reflected after the render, a change to the property
     * would reach the inner button one update late.
     *
     * **The attribute stays the host's own**, as `disabled` does on `<button>`: a fieldset
     * reaches the inner button through `:disabled` and never through the attribute. Written into
     * it, a fieldset's state would outlive the fieldset, the attribute it left keeping the
     * element disabled once the fieldset was enabled again.
     */
    override willUpdate(): void {
        this.toggleAttribute('disabled', this.disabled);
    }

    /**
     * A change to whether the platform holds the button disabled, which a `<fieldset disabled>`
     * makes as well as the attribute: measured, the callback reports the two together in all
     * three engines. The render reads the new state.
     */
    formDisabledCallback(): void {
        this.requestUpdate();
    }

    /**
     * A click, acted on a task later: by then it has reached every listener, so one that
     * cancelled it, wherever it sits, has cancelled what it does, as it does on `<button>`.
     */
    readonly #clicked = (event: Event): void => {
        // Refused as a disabled button's is, which sends no click at all: kept from every listener
        // after this one, the first the element has, and from what the element does with it.
        if (this.#refused()) {
            event.preventDefault();
            event.stopImmediatePropagation();

            return;
        }

        setTimeout(() => {
            this.#act(event);
        });
    };

    /**
     * Whether the button refuses a press while keeping its stop: it is busy, or the page marked it
     * `aria-disabled="true"`, which ARIA reads as disabled. Its own button carries the state for
     * both, so a reader hears it can not be used now, and the effects stand down by the guard.
     */
    #refused(): boolean {
        return this.busy || this.getAttribute('aria-disabled') === 'true';
    }

    /**
     * What a click does, once nothing cancelled it and the button can be used: a toggle turns, and
     * says so, and then the form is acted on. On a link, nothing: the platform follows it.
     */
    #act(event: Event): void {
        // Read here as well as given to the inner button, which refuses a click by hand and not one
        // a script dispatches on the element.
        if (event.defaultPrevented || this.matches(':disabled') || addressed(this)) {
            return;
        }

        if (this.toggle) {
            this.pressed = !this.pressed;
            this.dispatchEvent(new Event('change', { bubbles: true }));
        }

        const { form } = this;

        if (form === null) {
            return;
        }

        if (this.type === 'reset') {
            form.reset();
        } else if (submitting(this)) {
            // The platform takes only a real submit button as a submitter, and this one has no
            // form, so the event reports none. The button's entry is its own form value instead,
            // held while the submission builds its entries and dropped after.
            this.#internals.setFormValue(this.value);
            form.requestSubmit();
            this.#internals.setFormValue(null);
        }
    }

    /** Whether the button is a toggle: a link never is, which a click follows rather than turns. */
    #toggles(): boolean {
        return this.toggle && !addressed(this);
    }

    /**
     * The classes the button is drawn under: a toggle a secondary's, or a primary's while it is
     * pressed, whatever its variant, and a danger button the primary's as well as its own.
     */
    #classes(): string {
        if (this.#toggles()) {
            return this.pressed ? 'primary' : 'secondary';
        }

        return this.variant === 'danger' ? 'primary danger' : this.variant;
    }

    /** What `aria-current` says: what `current` says, or nothing where it is none or empty. */
    #current(): string | typeof nothing {
        const current = this.current ?? '';

        return current === '' ? nothing : current;
    }

    /**
     * A native `<button>` around the default slot, or a link where the button has an address,
     * described by what a tooltip hands it, and the ring and the word a busy one draws once it has
     * settled.
     */
    override render(): TemplateResult {
        const disabled = this.matches(':disabled');
        const refused = this.#refused();
        // A disabled link is the button, since a link has no state for it.
        const link = addressed(this) && !disabled;
        const tag = link ? literal`a` : literal`button`;

        return html`
            <${tag}
                class=${this.#classes()}
                href=${link && !refused ? this.href : nothing}
                role=${link && refused ? 'link' : nothing}
                tabindex=${link && refused ? '0' : nothing}
                ?disabled=${disabled}
                aria-pressed=${this.#toggles() ? String(this.pressed) : nothing}
                aria-current=${this.#current()}
                aria-disabled=${refused ? 'true' : nothing}
                aria-describedby=${this.#description.described()}
                ?data-busy=${this.busy}
                part="button"
                @focus=${focused}
                ${followed()}
                @pointerenter=${entered}
                @pointerdown=${pressed}
                @keydown=${pressed}
                @click=${clicked}
            >
                <span class="label"><slot></slot></span>
                ${
                    this.busy
                        ? html`<span class="busy"
                              ><span>${this.busyLabel}</span
                              ><ui-progress shape="round" aria-hidden="true"></ui-progress
                          ></span>`
                        : nothing
                }
                <span class="edge" aria-hidden="true"><span></span></span>
                <span class="focal" aria-hidden="true"></span>
            </${tag}>
            ${this.#description.carrier()}
        `;
    }
}

/**
 * Whether an element is a `<ui-button>` that submits its form when it is clicked — internal,
 * and what `src/submit.ts` finds a form's default button by among the platform's own. A `type`
 * the platform does not know submits, as `<button>` reads its own, and a link submits nothing.
 */
export function submitting(element: Element): boolean {
    return (
        element instanceof UiButton &&
        !addressed(element) &&
        element.type !== 'reset' &&
        element.type !== 'button'
    );
}

/** Whether a button has an address, which makes it a link. */
function addressed(button: UiButton): boolean {
    return (button.href ?? '') !== '';
}

// Stryker disable next-line StringLiteral: the registration runs once, at import,
// inside the warm process Stryker switches mutants in — so by the time a mutant on this
// line is active the element is already defined under the original name, and no test can
// observe the change. Outside the runner's reach, not an equivalent mutant.
customElements.define('ui-button', UiButton);

declare global {
    interface HTMLElementTagNameMap {
        'ui-button': UiButton;
    }
}
