import { LitElement, css, html, type TemplateResult } from 'lit';
import { Description } from './description.js';
import { reference } from './reference.js';

/** What a popover is to a reader: a disclosure, the default, or a dialog that is not modal. */
export type PopoverKind = 'disclosure' | 'dialog';

/** The ids the trigger and the panel take, fixed in the one root each popover has. */
const triggerId = 'trigger';
const panelId = 'panel';

/** Writes an attribute where there is a value for it, and takes it off where there is none. */
function write(element: Element, name: string, value: string | undefined): void {
    if (value === undefined) {
        element.removeAttribute(name);
    } else {
        element.setAttribute(name, value);
    }
}

/**
 * Focuses the first element among `elements`, or drawn under them, that Tab stops at, in the order
 * they are drawn: a shadow root where its host draws it, a slot by what it was given or by what it
 * falls back to. Says whether one took the focus.
 *
 * **The platform says what takes the focus**, by taking it or not: only an element at a tab stop of
 * its own is asked, and a disabled control, a link with no address or a field hidden from the page
 * refuses, so the walk goes on past it.
 */
function enter(elements: Iterable<Element>): boolean {
    for (const element of elements) {
        if (element instanceof HTMLElement && element.tabIndex >= 0) {
            element.focus();

            if (element.matches(':focus')) {
                return true;
            }
        }

        const drawn =
            element instanceof HTMLSlotElement
                ? element.assignedElements({ flatten: true })
                : (element.shadowRoot ?? element).children;

        if (enter(drawn)) {
            return true;
        }
    }

    return false;
}

/**
 * A button that shows the host's content in a panel beside it: a disclosure, or a dialog that is
 * not modal.
 *
 * **The menu's arrangement round any content.** The trigger and the panel are rendered in one root,
 * so the trigger's `aria-expanded` and `aria-controls` resolve, and a consumer has nothing to
 * miswire; the trigger's label and the panel's content are the host's, slotted. The panel is
 * `popover="auto"`, which lifts it into the top layer, closes it on a click outside and on Escape,
 * and takes Tab from the trigger into what it holds and on past it, measured across this root. It
 * hangs from the trigger by anchor positioning, as the menu's panel does, turned back inside the
 * screen at its edges, and is a raised surface, blurred where a theme raises its surfaces as glass.
 * The trigger is a secondary button, its box written out as the menu writes its own.
 *
 * **What it is to a reader is the host's to say, by `kind`.** A disclosure, the default, leaves the
 * focus on the trigger as it opens, and the trigger says whether it is expanded. A dialog that is
 * not modal says so on the trigger, is named by the trigger's text unless `label` names it, and
 * takes the focus to the first control it holds, or to itself where it holds none, since the
 * platform's own dialog takes the focus to itself and never into what is slotted, measured.
 *
 * **The focus comes back to the trigger where the reader was inside as the panel closed**: on
 * Escape, which left the focus on the page's body across this root, measured as the menu measured
 * it, or as the page closes it. A click outside has already put the focus where the reader wants
 * it, and is left alone. Whether the reader was inside is read as the panel starts to close, so an
 * Escape that closes a menu in the panel, and not the panel, decides nothing.
 *
 * **A `<ui-tooltip>`'s sentence is taken on the trigger**, as every control here takes it.
 *
 * @example
 * ```html
 * <ui-popover>
 *   <span slot="trigger">What is a credit note?</span>
 *   <p>An invoice that cancels another, in part or in whole.</p>
 * </ui-popover>
 *
 * <ui-popover kind="dialog">
 *   <span slot="trigger">Share</span>
 *   <ui-input label="Email" type="email"></ui-input>
 * </ui-popover>
 * ```
 */
export class UiPopover extends LitElement {
    /** The styles its shadow root adopts. */
    static override readonly styles = css`
        /* The trigger rests on the host, so the panel hangs from where it rests, by a name given
           from this root and so this popover's alone, as the menu's is. */
        :host {
            display: inline-block;
            anchor-name: --popover;
        }

        /* The trigger is a secondary ui-button, its box written out as src/menu.ts writes its
           own, for the reason it gives, and measured against that button in
           tests/popover.test.ts. */
        button {
            display: inline-flex;
            align-items: center;
            gap: calc(${reference('--ui-space')} / 2);
            font: inherit;
            font-family: ${reference('--ui-font')};
            border: 1px solid transparent;
            border-radius: ${reference('--ui-radius')};
            padding: ${reference('--ui-space')} calc(${reference('--ui-space')} * 2);
            background: ${reference('--ui-color-surface-control')};
            color: ${reference('--ui-color-text')};
            cursor: pointer;
            -webkit-tap-highlight-color: transparent;
            transition: background-color ${reference('--ui-duration-state')}
                ${reference('--ui-easing-state')};
            position: relative;
            isolation: isolate;
        }

        /* A secondary button's lift, on a layer in the accent, as src/button.ts lays it. */
        button::before {
            content: '';
            position: absolute;
            inset: -1px;
            border-radius: inherit;
            color: ${reference('--ui-color-accent')};
            box-shadow: ${reference('--ui-elevation-control')};
        }

        button:hover {
            background: ${reference('--ui-color-hover')};
        }

        button:hover::before {
            box-shadow: ${reference('--ui-elevation-control-hover')};
        }

        /* A secondary button's edge, on a layer under the label, as src/button.ts lays it. */
        button::after {
            content: '';
            position: absolute;
            z-index: -1;
            inset: -1px;
            border: 1px solid ${reference('--ui-color-border-button')};
            border-radius: inherit;
            box-shadow: ${reference('--ui-elevation-button')};
            transition: border-color ${reference('--ui-duration-state')}
                ${reference('--ui-easing-state')};
        }

        button:hover::after {
            border-color: ${reference('--ui-color-border-button-hover')};
        }

        /* Zero rather than a token, for the reason src/button.ts gives beside its own press. */
        button:active {
            background: ${reference('--ui-color-pressed')};
            transition-duration: 0s;
        }

        button:focus-visible {
            outline: 2px solid ${reference('--ui-color-focus')};
            outline-offset: 2px;
        }

        /* The line an icon in the label is fitted to, as the menu's trigger hands it on. */
        ::slotted([slot='trigger']) {
            --ui-fx-line: 1;
        }

        /* The panel: a raised surface, as the menu's is, its fill letting the page through and the
           backdrop blurring it where a theme raises its surfaces as glass, so what it holds is not
           read over the page's own text. position: fixed is what a popover already is, restated
           for the anchored insets below, which place it against the viewport. */
        [popover] {
            position: fixed;
            margin: 0;
            inset: auto;
            box-sizing: border-box;
            /* As wide as what it holds, up to its ceiling, rather than shrunk to the room beside the
               trigger: near the screen's edge it then turns to hang from the trigger's other edge,
               as the menu's does, where shrunk it narrowed to a column against the edge. */
            inline-size: max-content;
            max-inline-size: min(
                calc(${reference('--ui-space')} * 44),
                calc(100vw - ${reference('--ui-space')} * 4)
            );
            padding: ${reference('--ui-space')};
            border: 1px solid ${reference('--ui-color-border-overlay')};
            border-radius: ${reference('--ui-radius')};
            background: ${reference('--ui-color-surface-raised')};
            backdrop-filter: ${reference('--ui-backdrop-raised')};
            box-shadow: ${reference('--ui-elevation-raised')};
            color: ${reference('--ui-color-text')};
            font-family: ${reference('--ui-font')};
        }

        /* Where the panel lands, as the menu's does: below the trigger from its leading edge, above
           it where there is no room below, and from its other edge where the panel would run off
           the screen, by anchored insets for the reason src/menu.ts gives. The gap is a margin on
           the trigger's side, which the flip moves with the panel. */
        [popover] {
            position-anchor: --popover;
            top: anchor(bottom);
            left: anchor(left);
            margin-block-start: calc(${reference('--ui-space')} / 2);
            position-try-fallbacks:
                flip-block,
                flip-inline,
                flip-block flip-inline;
        }

        :host(:dir(rtl)) [popover] {
            left: auto;
            right: anchor(right);
        }

        /* A dialog that holds no control takes the focus itself. */
        [popover]:focus-visible {
            outline: 2px solid ${reference('--ui-color-focus')};
            outline-offset: 2px;
        }
    `;

    /** The properties Lit observes on this element. */
    static override readonly properties = {
        open: { type: Boolean, reflect: true },
        kind: { type: String, reflect: true },
        label: { type: String, reflect: true },
    };

    /**
     * Whether the panel is showing. Reflected, and settable: the platform's own state is the source
     * of truth, and {@link UiPopover.updated} reconciles the two, as the menu's does.
     */
    open = false;

    /**
     * What the popover is to a reader: `disclosure`, the default, which leaves the focus on the
     * trigger, or `dialog`, a dialog that is not modal, which takes it in. Reflected.
     */
    kind: PopoverKind = 'disclosure';

    /** What a dialog is, which names it in place of its trigger's text. Reflected. */
    label = '';

    /** The button this component owns, so the relationship below cannot be miswired. */
    readonly #trigger = document.createElement('button');

    /** The panel, in the same root as the trigger that points at it. */
    readonly #panel = document.createElement('div');

    /** The sentence a `<ui-tooltip>` hands over, and the node the trigger points at. */
    readonly #description = new Description(this);

    /** Whether the close hands the focus back, read as the panel starts to close. */
    // Stryker disable next-line BooleanLiteral: every close is announced by a `beforetoggle` that
    // writes this before the `toggle` reads it, so what it starts as is never read — an
    // equivalent mutant.
    #returning = false;

    /** Builds the trigger and the panel, and wires the one to the other. */
    constructor() {
        super();
        const trigger = this.#trigger;
        const panel = this.#panel;
        const label = document.createElement('slot');

        // No `type`, as the menu's trigger has none: a button in a shadow root has no form owner,
        // so there is no submission for one to defend against.
        label.name = 'trigger';
        trigger.id = triggerId;
        trigger.setAttribute('part', 'trigger');
        trigger.setAttribute('aria-controls', panelId);
        // The platform's own invoker, rather than a click handler that opens it, for the reason
        // src/menu.ts gives: a click on the trigger of an open popover would close and reopen it.
        trigger.setAttribute('popovertarget', panelId);
        trigger.append(label);
        panel.id = panelId;
        panel.setAttribute('part', 'panel');
        panel.setAttribute('popover', 'auto');
        panel.addEventListener('beforetoggle', this.#onBeforeToggle);
        panel.addEventListener('toggle', this.#onToggle);
        panel.append(document.createElement('slot'));
    }

    /** The trigger, the panel, and the carrier beside the trigger, whose tree it is read from. */
    override render(): TemplateResult {
        return html`${this.#trigger}${this.#panel}${this.#description.carrier()}`;
    }

    /** Mirrors the state and the kind onto the trigger and the panel, and shows or hides the panel. */
    override updated(): void {
        const dialog = this.kind === 'dialog';
        const named = this.label !== '';

        this.#trigger.setAttribute('aria-expanded', String(this.open));
        write(this.#trigger, 'aria-haspopup', dialog ? 'dialog' : undefined);
        this.#description.point(this.#trigger);
        write(this.#panel, 'role', dialog ? 'dialog' : undefined);
        write(this.#panel, 'aria-label', dialog && named ? this.label : undefined);
        write(this.#panel, 'aria-labelledby', dialog && !named ? triggerId : undefined);
        write(this.#panel, 'tabindex', dialog ? '-1' : undefined);

        // Stryker disable next-line ConditionalExpression,BlockStatement: as src/menu.ts measured,
        // a redundant showPopover() or hidePopover() returns rather than throwing, so with this
        // guard gone nothing a test can reach behaves differently. It stays for the reason given
        // there: the invoker sets `open` to what the platform has already done, so every click
        // would make one redundant call, and an engine that refused one would throw on the most
        // ordinary interaction this component has.
        if (this.open === this.#panel.matches(':popover-open')) {
            return;
        }

        if (this.open) {
            this.#panel.showPopover();
        } else {
            this.#panel.hidePopover();
        }
    }

    /**
     * As the panel starts to open or close, reads whether the reader is inside it, the last moment
     * the focus is still there as it closes: on Escape, and as the page closes it. A click outside
     * has already moved it, a menu in the panel that Escape closes leaves the panel open, and on the
     * way in nothing inside can hold the focus, the panel being hidden, so none of them reads as in.
     */
    readonly #onBeforeToggle = (): void => {
        this.#returning = this.#panel.matches(':focus-within');
    };

    /**
     * Follows the platform's own state, whichever way it moved, and sends the focus where the kind
     * and the way out say: into a dialog as it opens, and back to the trigger as the panel closes
     * with the reader inside it.
     */
    readonly #onToggle = (event: ToggleEvent): void => {
        this.open = event.newState === 'open';

        if (this.open) {
            if (this.kind === 'dialog' && !enter(this.#panel.children)) {
                this.#panel.focus();
            }

            return;
        }

        if (this.#returning) {
            this.#trigger.focus();
        }
    };
}

// Stryker disable next-line StringLiteral: the registration runs once, at import, inside the warm
// process Stryker switches mutants in — so by the time a mutant on this line is active the element
// is already defined under the original name, and no test can observe the change. Outside the
// runner's reach, not an equivalent mutant.
customElements.define('ui-popover', UiPopover);

declare global {
    interface HTMLElementTagNameMap {
        'ui-popover': UiPopover;
    }
}
