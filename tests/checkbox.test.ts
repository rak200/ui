import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cdp, userEvent } from 'vitest/browser';
// The playwright provider is what puts `send` on `CDPSession` — see `button.test.ts`,
// which needs the same line for the same reason.
import type {} from '@vitest/browser-playwright';
import { expectAccessible } from './a11y.js';
import { mountStory } from './stories.js';
import meta, {
    Checkbox,
    Help,
    Invalid,
    Markup,
    States,
    Switch,
} from '../stories/checkbox.stories.js';
import '../src/checkbox.js';
import '../src/tooltip.js';
import type { UiCheckbox, UiSwitch } from '../src/checkbox.js';
import { glass, matrix, themeStyleSheet, type Theme } from '../src/theme.js';
import { tokenStyleSheet } from '../src/tokens.js';
import { kept } from '../src/state.js';

/** Either element, since almost everything under test is the pair's rather than one's. */
type Toggle = UiCheckbox | UiSwitch;

/** The markup the behavioural tests use, unless one needs a different shape. */
const fixture = '<ui-checkbox label="Send a receipt" name="receipt"></ui-checkbox>';

/** Mounts a fixture inside a form and waits for the first render. */
async function mount(markup: string): Promise<HTMLFormElement> {
    const form = document.createElement('form');
    form.innerHTML = markup;
    document.body.append(form);

    for (const element of form.querySelectorAll<Toggle>('ui-checkbox, ui-switch')) {
        await element.updateComplete;
    }

    return form;
}

/** The element under test, which is now the control rather than a box around one. */
function toggle(form: HTMLFormElement): Toggle {
    // The tag map resolves a single tag name, not a list, so the union is named here.
    const element = form.querySelector<Toggle>('ui-checkbox, ui-switch');

    if (element === null) {
        throw new Error('no toggle in the fixture');
    }

    return element;
}

/** The fieldset a fixture holds its toggle in. */
function fieldset(form: HTMLFormElement): HTMLFieldSetElement {
    const element = form.querySelector('fieldset');

    if (element === null) {
        throw new Error('no fieldset in the fixture');
    }

    return element;
}

/** The rendered control, which is what every drawing assertion is about. */
function box(element: Toggle): HTMLInputElement {
    const control = element.renderRoot.querySelector('input');

    if (control === null) {
        throw new Error('the toggle rendered no control');
    }

    return control;
}

/** One of the exposed parts, which is how a host reaches anything in here. */
function part(element: Toggle, name: string): HTMLElement {
    const found = element.renderRoot.querySelector<HTMLElement>(`[part='${name}']`);

    if (found === null) {
        throw new Error(`no part named ${name}`);
    }

    return found;
}

/** One element of the host's own markup, which only the label slot ever carries any of. */
function light<K extends keyof HTMLElementTagNameMap>(
    form: HTMLFormElement,
    selector: K,
): HTMLElementTagNameMap[K] {
    const found = form.querySelector(selector);

    if (found === null) {
        throw new Error(`no ${selector} in the fixture`);
    }

    return found;
}

/**
 * Takes the motion out, flushed, so that a colour read is the destination rather than
 * whichever frame of a 150ms interpolation the read landed on.
 *
 * The duration is the host's own knob, and flushing between setting it and changing the
 * colour is not optional: both in one recalculation and the transition starts under the
 * duration that was in force before it.
 */
function withoutMotion(element: Toggle): void {
    element.style.setProperty('--ui-duration-state', '0s');

    // Every declared transition, not the first: these sheets transition two properties and
    // the switch's three, so a check on the whole string would be a check on how many.
    const durations = getComputedStyle(box(element)).transitionDuration.split(', ');

    expect(new Set(durations), 'the motion is out').toEqual(new Set(['0s']));
}

/**
 * Waits out whatever is transitioning on the control.
 *
 * `withoutMotion` is the cheaper answer and only works when the test schedules the change
 * itself. Where the change lands during mount — an `error` written in the markup, say —
 * the transition is already in flight before any test code runs, and changing the duration
 * then does not retract a running one.
 */
async function settled(element: Element): Promise<void> {
    await Promise.allSettled(element.getAnimations().map((animation) => animation.finished));
}

/** The component's own stylesheet, as text, for the rules no rendering can show. */
function styleText(tag: string): string {
    return String((customElements.get(tag) as unknown as { styles: unknown }).styles);
}

/**
 * Moves the pointer out of the way, because nothing in the page can.
 *
 * The pointer keeps its position across tests *and across files*, and a control left under
 * it is a control matching `:hover` before its test has done anything — so a rule about
 * the *resting* boundary reads the hover colour on its way in. `input.test.ts` measured
 * that within one file; this file measured the other half, as a test that passed alone,
 * passed in the file, and failed in the full run: `button.test.ts` sorts immediately
 * before it and its own teardown leaves the pointer wherever the last press landed.
 *
 * So it runs **before** each test as well as after. After alone protects the next test in
 * this file and nothing else, which is exactly the gap that showed up.
 */
async function parkPointer(): Promise<void> {
    await cdp().send('Input.dispatchMouseEvent', {
        type: 'mouseMoved',
        x: window.innerWidth - 1,
        y: window.innerHeight - 1,
        buttons: 0,
    });
}

beforeEach(parkPointer);

afterEach(async () => {
    await parkPointer();

    document.body.replaceChildren();
});

/**
 * The shape RFC 0005 decided, and the one thing it turns on.
 *
 * The variable was never whether the control is rendered — it is whether every end of the
 * relationship shares a tree scope. These assertions are that sentence, measured.
 */
describe('the control and its label, in one tree scope', () => {
    it('registers both elements', () => {
        expect(customElements.get('ui-checkbox')).toBeDefined();
        expect(customElements.get('ui-switch')).toBeDefined();
    });

    it('renders the control, leaving the host nothing to write', async () => {
        const form = await mount(fixture);

        expect(form.querySelector('input'), 'nothing in the light DOM').toBeNull();
        expect(box(toggle(form)).type).toBe('checkbox');
    });

    it('labels it the platform way, by containing it', async () => {
        const form = await mount(fixture);
        const label = part(toggle(form), 'label');

        // A `<label>` around the control needs no IDREF and therefore no id — which is why
        // the arrangement survives the shadow boundary that strands `<label for>`.
        expect(label.tagName).toBe('LABEL');
        expect(box(toggle(form)).labels?.[0]).toBe(label);
        expect(label.contains(box(toggle(form)))).toBe(true);
    });

    it('takes the label from an attribute, which is the short road', async () => {
        const form = await mount(fixture);

        expect(part(toggle(form), 'text').textContent).toBe('Send a receipt');
    });

    it('lets markup fill the label instead, and the attribute steps aside', async () => {
        const form = await mount(`
            <ui-checkbox label="ignored" name="terms">
                <span slot="label">I accept the <a href="#terms">terms</a></span>
            </ui-checkbox>
        `);
        const assigned = part(toggle(form), 'text').querySelector('slot')?.assignedNodes() ?? [];

        expect(assigned.map((node) => node.textContent)).toEqual(['I accept the terms']);
        // The markup stays in the host's own tree — only the `<label>` around it is in
        // here, which is the arrangement that makes the association the platform's.
        expect(assigned[0]?.parentElement).toBe(toggle(form));
    });

    it('makes the label text a click target, which a host used to build by hand', async () => {
        const form = await mount(fixture);

        await userEvent.click(part(toggle(form), 'text'));

        expect(toggle(form).checked).toBe(true);
    });

    it('leaves a link in the label to the link, which is the platform being right', async () => {
        const form = await mount(`
            <ui-checkbox name="terms">
                <span slot="label">I accept the <a href="#terms">terms</a></span>
            </ui-checkbox>
        `);

        await userEvent.click(light(form, 'a'));

        expect(toggle(form).checked, 'a link inside a label follows the link').toBe(false);
    });

    it('takes its initial state from the attribute, the way the platform does', async () => {
        const form = await mount('<ui-checkbox label="On" checked></ui-checkbox>');

        expect(toggle(form).checked).toBe(true);
        expect(box(toggle(form)).checked).toBe(true);
    });

    it('reflects what a host writes back or styles on, and nothing more', async () => {
        const form = await mount(fixture);
        const element = toggle(form);

        element.label = 'Send two';
        element.name = 'copies';
        element.value = 'both';
        element.error = 'Pick one.';
        element.disabled = true;
        element.required = true;
        element.checked = true;
        await element.updateComplete;

        expect(element.getAttribute('label')).toBe('Send two');
        expect(element.getAttribute('name')).toBe('copies');
        expect(element.getAttribute('value')).toBe('both');
        expect(element.getAttribute('error')).toBe('Pick one.');
        expect(element.hasAttribute('disabled')).toBe(true);
        expect(element.hasAttribute('required')).toBe(true);
        // The live state deliberately does not: the content attribute is the *default*, and
        // one that followed every click would make the default whatever the user last did.
        expect(element.hasAttribute('checked'), 'checked is the default, not the state').toBe(
            false,
        );
    });

    it('starts with nothing to say, which is the host not having said it', async () => {
        const form = await mount('<ui-checkbox checked></ui-checkbox>');

        expect(part(toggle(form), 'text').textContent, 'no label').toBe('');
        // And no name, so nothing is submitted however the box is set: a form names the
        // entry from the content attribute, and there is not one to name it from.
        expect([...new FormData(form)]).toEqual([]);
    });

    it('puts the two states a host cannot otherwise reach where CSS can', async () => {
        // A part reaches the box by its state — the test below holds that — and the box is
        // all it reaches. So without these a host had no way to select the element itself on
        // a state kept in this shadow root, which is what would have made *not reflecting*
        // `checked` cost the host something.
        const form = await mount(fixture);
        const element = toggle(form);

        expect(element.matches(':state(checked)'), 'off').toBe(false);

        element.checked = true;
        await element.updateComplete;

        expect(element.matches(':state(checked)'), 'on').toBe(true);

        element.checked = false;
        await element.updateComplete;

        expect(element.matches(':state(checked)'), 'off again — it is removed, not left').toBe(
            false,
        );
    });

    it('lets a part select the box on its state too, which is the second route', async () => {
        // A `::part()` takes any pseudo-class that is not structural, and `:checked` is a fact
        // about the box rather than about the tree around it. This was once written down as
        // not matching, and nothing failed when the engine disagreed — so the claim is held
        // here rather than measured once.
        const form = await mount(`
            <style>
                ::part(box):checked { outline-color: rgb(1, 2, 3); }
                ::part(box):indeterminate { outline-color: rgb(4, 5, 6); }
            </style>
            <ui-checkbox label="On" checked></ui-checkbox>
            <ui-checkbox label="Mixed" indeterminate></ui-checkbox>
            <ui-switch label="On" checked></ui-switch>
            <ui-switch label="Off"></ui-switch>
        `);
        const outlines = [...form.querySelectorAll<Toggle>('ui-checkbox, ui-switch')].map(
            (element) => getComputedStyle(box(element)).outlineColor,
        );

        expect(outlines).toEqual([
            'rgb(1, 2, 3)',
            'rgb(4, 5, 6)',
            'rgb(1, 2, 3)',
            expect.not.stringMatching(/^rgb\((1, 2, 3|4, 5, 6)\)$/),
        ]);
    });

    it('exposes the mixed state the same way, and only the checkbox has one', async () => {
        const form = await mount(`
            <ui-checkbox label="All" indeterminate></ui-checkbox>
            <ui-switch label="Notify" checked></ui-switch>
        `);
        const [checkbox, uiSwitch] = [
            ...form.querySelectorAll<Toggle>('ui-checkbox, ui-switch'),
        ] as [UiCheckbox, UiSwitch];

        expect(checkbox.matches(':state(indeterminate)')).toBe(true);
        expect(uiSwitch.matches(':state(checked)'), 'the shared one still reaches it').toBe(true);
        expect(uiSwitch.matches(':state(indeterminate)'), 'and the other never does').toBe(false);

        checkbox.indeterminate = false;
        await checkbox.updateComplete;

        expect(checkbox.matches(':state(indeterminate)')).toBe(false);
    });

    it('takes part in the pseudo-classes a form control already has', async () => {
        // Nothing here is this element's work — a form-associated custom element matches
        // them because it is one, which is why only the two states above are written.
        const form = await mount(`
            <ui-checkbox label="Terms" required></ui-checkbox>
            <ui-checkbox label="Off" disabled></ui-checkbox>
        `);
        const [required, disabled] = [...form.querySelectorAll<UiCheckbox>('ui-checkbox')] as [
            UiCheckbox,
            UiCheckbox,
        ];

        expect(required.matches(':invalid'), 'required and off').toBe(true);

        required.checked = true;
        await required.updateComplete;

        expect(required.matches(':valid')).toBe(true);
        expect(disabled.matches(':disabled')).toBe(true);
        // And the trap that comes with reflecting a string whose default is empty: Lit
        // writes `error=""`, which a presence selector matches. `:invalid` is the one to
        // reach for, and the docs say so.
        expect(disabled.matches('[error]'), 'an empty attribute is still an attribute').toBe(true);
    });

    it('hugs its content rather than filling the line', async () => {
        const form = await mount(fixture);

        expect(getComputedStyle(toggle(form)).display).toBe('inline-flex');
    });

    it('takes the typeface from the host', async () => {
        const form = await mount(fixture);
        toggle(form).style.setProperty('--ui-font', 'Courier');

        expect(getComputedStyle(part(toggle(form), 'text')).fontFamily).toBe('Courier');
    });
});

/**
 * The element joins the form, because the control cannot: an `<input>` in a shadow root has
 * no form owner. Everything here is `ElementInternals` paying that back.
 */
describe('the form, which the element joins in the place of the control', () => {
    it('submits under its name when checked, and nothing when not', async () => {
        const form = await mount(fixture);

        expect([...new FormData(form)], 'off, so there is no entry').toEqual([]);

        toggle(form).checked = true;
        await toggle(form).updateComplete;

        expect([...new FormData(form)]).toEqual([['receipt', 'on']]);
    });

    it('takes the name from a property, because a form reads the attribute', async () => {
        // The failure this is here for is silent: a form-associated custom element's entry
        // is named from the content attribute, so a name set only as a property submits
        // nothing at all while every other sign says the control is participating.
        const form = await mount('<ui-checkbox label="Send a receipt"></ui-checkbox>');
        toggle(form).name = 'receipt';
        toggle(form).checked = true;
        await toggle(form).updateComplete;

        expect([...new FormData(form)]).toEqual([['receipt', 'on']]);
    });

    it('submits the value it was given, rather than the default the platform writes', async () => {
        const form = await mount(
            '<ui-checkbox label="Send a receipt" name="receipt" value="pdf" checked></ui-checkbox>',
        );

        expect([...new FormData(form)]).toEqual([['receipt', 'pdf']]);
    });

    it('submits nothing while disabled, which is what a native control does', async () => {
        const form = await mount(
            '<ui-checkbox label="Send a receipt" name="receipt" checked disabled></ui-checkbox>',
        );

        expect([...new FormData(form)]).toEqual([]);
    });

    it('knows the form it is in', async () => {
        const form = await mount(fixture);

        expect(toggle(form).form).toBe(form);
    });

    it('resets to the attribute, which is the default rather than the last click', async () => {
        const form = await mount(`
            <ui-checkbox label="Off by default" name="a"></ui-checkbox>
            <ui-checkbox label="On by default" name="b" checked></ui-checkbox>
        `);
        const [off, on] = [...form.querySelectorAll<UiCheckbox>('ui-checkbox')] as [
            UiCheckbox,
            UiCheckbox,
        ];

        off.checked = true;
        on.checked = false;
        await Promise.all([off.updateComplete, on.updateComplete]);

        form.reset();
        await Promise.all([off.updateComplete, on.updateComplete]);

        expect([off.checked, on.checked]).toEqual([false, true]);
    });

    it.each(['ui-checkbox', 'ui-switch'])(
        'is disabled by a fieldset above it and enabled with it again, a %s, its attribute untouched',
        async (tag) => {
            const form = await mount(
                `<fieldset disabled><${tag} label="Notify me" name="notify" checked></${tag}></fieldset>`,
            );
            const element = toggle(form);
            element.style.setProperty('--ui-color-text-muted', 'rgb(1, 2, 3)');

            expect(box(element).disabled, 'the control refuses interaction').toBe(true);
            expect(element.matches(':disabled'), 'the platform holds it disabled').toBe(true);
            expect(element.disabled, 'its own state stays its own, as on a native one').toBe(false);
            expect(element.hasAttribute('disabled'), 'and so does the attribute').toBe(false);
            expect(getComputedStyle(part(element, 'label')).color, 'muted').toBe('rgb(1, 2, 3)');
            expect([...new FormData(form)], 'nothing submitted').toEqual([]);

            fieldset(form).disabled = false;
            await element.updateComplete;

            expect(box(element).disabled, 'enabled again').toBe(false);
            expect(getComputedStyle(part(element, 'label')).color, 'no more').not.toBe(
                'rgb(1, 2, 3)',
            );
            expect([...new FormData(form)], 'and submitted').toEqual([['notify', 'on']]);

            fieldset(form).disabled = true;
            await element.updateComplete;

            expect(box(element).disabled, 'and disabled again').toBe(true);
        },
    );

    it('stays disabled by its own attribute through a fieldset disabled and enabled', async () => {
        const form = await mount(`<fieldset>${fixture}</fieldset>`);
        const element = toggle(form);

        element.disabled = true;
        await element.updateComplete;

        expect(box(element).disabled, 'in the update a script started').toBe(true);

        fieldset(form).disabled = true;
        await element.updateComplete;
        fieldset(form).disabled = false;
        await element.updateComplete;

        expect(element.hasAttribute('disabled'), 'the attribute it was given').toBe(true);
        expect(box(element).disabled, 'and the control refusing').toBe(true);

        element.disabled = false;
        await element.updateComplete;

        expect(box(element).disabled, 'until it is enabled itself').toBe(false);
    });

    it('restores what a back-navigation hands back, where it saved that itself', async () => {
        const form = await mount(fixture);

        toggle(form).formStateRestoreCallback(kept(toggle(form), 'true'));
        await toggle(form).updateComplete;

        expect(toggle(form).checked).toBe(true);
        expect(box(toggle(form)).checked, 'and shows it').toBe(true);

        toggle(form).formStateRestoreCallback(kept(toggle(form), 'false'));
        await toggle(form).updateComplete;

        expect(toggle(form).checked).toBe(false);
    });

    it.each(['ui-checkbox', 'ui-switch'])(
        'saves the state it restores from, a %s ticked as well as unticked',
        async (tag) => {
            const form = await mount(`<${tag} label="Notify me" name="notify"></${tag}>`);
            const saving = vi.spyOn(ElementInternals.prototype, 'setFormValue');

            toggle(form).checked = true;
            await toggle(form).updateComplete;
            const ticked: unknown = saving.mock.lastCall?.[1];
            toggle(form).checked = false;
            await toggle(form).updateComplete;
            const unticked: unknown = saving.mock.lastCall?.[1];
            saving.mockRestore();

            toggle(form).formStateRestoreCallback(ticked);
            await toggle(form).updateComplete;

            expect(toggle(form).checked, 'ticked').toBe(true);

            toggle(form).formStateRestoreCallback(unticked);
            await toggle(form).updateComplete;

            expect(toggle(form).checked, 'unticked').toBe(false);
        },
    );

    it('brings back a box the reader unticked, though its default is ticked', async () => {
        const form = await mount('<ui-switch label="Notify me" name="notify" checked></ui-switch>');
        const saving = vi.spyOn(ElementInternals.prototype, 'setFormValue');

        // The reader unticks it, and the page comes back with the box at its default.
        toggle(form).checked = false;
        await toggle(form).updateComplete;
        const state: unknown = saving.mock.lastCall?.[1];
        saving.mockRestore();
        toggle(form).checked = true;
        await toggle(form).updateComplete;

        toggle(form).formStateRestoreCallback(state);
        await toggle(form).updateComplete;

        expect(toggle(form).checked).toBe(false);
    });

    it('refuses a state another element saved, which Firefox hands over', async () => {
        const form = await mount(fixture);

        for (const [which, state] of [
            [
                'another kind of field, of the same name',
                kept({ localName: 'ui-switch', name: 'receipt' }, 'true'),
            ],
            [
                'the same kind, of another name',
                kept({ localName: 'ui-checkbox', name: 'notify' }, 'true'),
            ],
            ['the bare value an older version saved', 'on'],
            ['nothing at all', null],
            ['no text, as some other element may save', new FormData()],
        ] as const) {
            // Each from both sides: an unticked box shows a state taken by mistake, and a ticked
            // one a refusal that unticks it.
            for (const [start, checked] of [
                ['unticked', false],
                ['ticked', true],
            ] as const) {
                toggle(form).checked = checked;
                await toggle(form).updateComplete;

                toggle(form).formStateRestoreCallback(state);
                await toggle(form).updateComplete;

                expect(toggle(form).checked, `${which}, ${start}`).toBe(checked);
            }
        }
    });
});

/**
 * Constraint validation, which moved here with the value: a control in a shadow root is not
 * a submittable element, so a form asks this element and nobody else.
 */
describe('the validity', () => {
    it('is missing while a required box is off, with a message a form can report', async () => {
        const form = await mount('<ui-checkbox label="Terms" name="terms" required></ui-checkbox>');

        expect(toggle(form).validity.valueMissing).toBe(true);
        expect(toggle(form).validationMessage).toBe('Please tick this box if you want to proceed.');
        expect(form.checkValidity(), 'and the form knows').toBe(false);
    });

    it('is satisfied once the required box is ticked', async () => {
        const form = await mount('<ui-checkbox label="Terms" name="terms" required></ui-checkbox>');
        toggle(form).checked = true;
        await toggle(form).updateComplete;

        expect(toggle(form).validity.valueMissing).toBe(false);
        expect(toggle(form).validationMessage).toBe('');
        expect(form.checkValidity()).toBe(true);
    });

    it('leaves a box nobody required alone while it is off', async () => {
        const form = await mount(fixture);

        expect(toggle(form).validity.valid).toBe(true);
        expect(form.checkValidity()).toBe(true);
    });

    it('takes the message the host wrote, which wins over the one it writes itself', async () => {
        const form = await mount(
            '<ui-checkbox label="Terms" name="terms" required error="Nope."></ui-checkbox>',
        );

        expect(toggle(form).validity.customError).toBe(true);
        expect(toggle(form).validity.valueMissing, 'the host said it first').toBe(false);
        expect(toggle(form).validationMessage).toBe('Nope.');
    });

    it('drops the message when the host takes it back', async () => {
        const form = await mount(
            '<ui-checkbox label="Terms" name="terms" error="Nope."></ui-checkbox>',
        );
        toggle(form).error = '';
        await toggle(form).updateComplete;

        expect(toggle(form).validity.valid).toBe(true);
        expect(toggle(form).validationMessage).toBe('');
    });

    it('blocks a submit while invalid, and allows one once it is not', async () => {
        const form = await mount('<ui-checkbox label="Terms" name="terms" required></ui-checkbox>');
        let submits = 0;

        form.addEventListener('submit', (event) => {
            event.preventDefault();
            submits += 1;
        });

        form.requestSubmit();

        expect(submits, 'the platform stopped it').toBe(0);

        toggle(form).checked = true;
        await toggle(form).updateComplete;
        form.requestSubmit();

        expect(submits).toBe(1);
    });

    it('delegates focus, so the browser can put the reader on the control', async () => {
        // Neither half is decoration: the host is not a focusable element, so without the
        // delegation `focus()` lands on something that cannot take it — and `focus()` is
        // what the platform calls itself when a form reports an invalid control.
        const form = await mount('<ui-checkbox label="Terms" name="terms" required></ui-checkbox>');

        expect(form.reportValidity()).toBe(false);
        expect(document.activeElement).toBe(toggle(form));
        expect(toggle(form).shadowRoot?.activeElement).toBe(box(toggle(form)));
    });

    it('describes the control by the message it renders, in the root that holds both', async () => {
        const form = await mount(fixture);

        expect(box(toggle(form)).hasAttribute('aria-describedby'), 'nothing to point at').toBe(
            false,
        );
        expect(box(toggle(form)).hasAttribute('aria-invalid'), 'and nothing wrong').toBe(false);
        // Not an empty one, which would be a described-by target with no text and a red
        // boundary waiting on a selector.
        expect(
            toggle(form).shadowRoot?.querySelector('[part="error"]'),
            'and no message at all',
        ).toBeNull();

        toggle(form).error = 'The terms have to be accepted.';
        await toggle(form).updateComplete;

        const message = part(toggle(form), 'error');

        expect(message.textContent).toBe('The terms have to be accepted.');
        expect(box(toggle(form)).getAttribute('aria-describedby')).toBe(message.id);
    });
});

/** What a person does to it, and what a host hears back. */
describe('the interaction', () => {
    it('toggles on a click and mirrors the platform back into the property', async () => {
        const form = await mount(fixture);

        await userEvent.click(box(toggle(form)));

        expect(toggle(form).checked).toBe(true);

        await userEvent.click(box(toggle(form)));

        expect(toggle(form).checked).toBe(false);
    });

    it('toggles on Space, which is the key the platform binds', async () => {
        const form = await mount(fixture);
        toggle(form).focus();

        await userEvent.keyboard(' ');

        expect(toggle(form).checked).toBe(true);
    });

    it('re-dispatches the change the platform keeps inside the shadow root', async () => {
        // `change` is non-composed, so the one the inner control fires stops at the
        // boundary and a host listening on the tag would hear nothing. `input` is
        // composed and needs no help, arriving retargeted on its own — both are asserted
        // from the form, which is where a host most often listens.
        const form = await mount(fixture);
        const heard: string[] = [];
        const targets: (EventTarget | null)[] = [];

        for (const type of ['input', 'change']) {
            form.addEventListener(type, (event) => {
                heard.push(event.type);
                targets.push(event.target);
            });
        }

        await userEvent.click(box(toggle(form)));

        expect(heard).toEqual(['input', 'change']);
        expect(new Set(targets), 'retargeted to the element, not the inner control').toEqual(
            new Set([toggle(form)]),
        );
    });

    it('refuses a click it would do nothing with', async () => {
        const form = await mount(
            '<ui-checkbox label="Send a receipt" name="receipt" disabled></ui-checkbox>',
        );

        await userEvent.click(part(toggle(form), 'label'), { force: true });

        expect(toggle(form).checked).toBe(false);
    });
});

describe('ui-checkbox', () => {
    it('drops the margin the user agent puts around a checkbox', async () => {
        const form = await mount(fixture);

        expect(getComputedStyle(box(toggle(form))).margin).toBe('0px');
    });

    it('draws at the target-size floor, and holds it against a smaller space token', async () => {
        const form = await mount(fixture);

        // WCAG 2.2 2.5.8 asks 24x24 of a target the author sized, which this one is.
        expect(getComputedStyle(box(toggle(form))).blockSize).toBe('24px');
        expect(getComputedStyle(box(toggle(form))).inlineSize).toBe('24px');

        toggle(form).style.setProperty('--ui-space', '4px');

        expect(getComputedStyle(box(toggle(form))).blockSize, 'the floor holds').toBe('24px');
    });

    it('grows with the space token above the floor', async () => {
        const form = await mount(fixture);
        toggle(form).style.setProperty('--ui-space', '16px');

        expect(getComputedStyle(box(toggle(form))).blockSize).toBe('48px');
    });

    it('rests on the surface, inside the boundary the rest of the kit uses', async () => {
        const form = await mount(fixture);
        const styles = getComputedStyle(box(toggle(form)));

        expect(styles.appearance).toBe('none');
        expect(styles.backgroundColor).toBe('rgb(255, 255, 255)');
        expect(styles.borderTopWidth).toBe('1px');
        expect(styles.borderTopStyle).toBe('solid');
        expect(styles.borderRadius).toBe('6px');
        expect(styles.cursor).toBe('pointer');
    });

    it("takes its fill from the controls' own, which a theme may set apart from the surface", async () => {
        const form = await mount(fixture);
        withoutMotion(toggle(form));
        toggle(form).style.setProperty('--ui-color-surface-control', 'rgb(1, 2, 3)');

        expect(getComputedStyle(box(toggle(form))).backgroundColor).toBe('rgb(1, 2, 3)');
    });

    it('sets the control beside its text, a space apart', async () => {
        const form = await mount(fixture);
        const styles = getComputedStyle(part(toggle(form), 'label'));

        // Not inline-flex: a flex item's display is blockified, so the two would render
        // identically here and the sheet declares the one that is readable back.
        expect(styles.display).toBe('flex');
        expect(styles.alignItems).toBe('center');
        expect(styles.columnGap).toBe('8px');
        expect(styles.color, '--ui-color-text').toBe('rgb(31, 41, 55)');
    });

    it('fills with the accent when checked', async () => {
        const form = await mount(fixture);
        withoutMotion(toggle(form));
        toggle(form).checked = true;
        await toggle(form).updateComplete;

        const styles = getComputedStyle(box(toggle(form)));

        expect(styles.backgroundColor).toBe('rgb(37, 99, 235)');
        expect(styles.borderTopColor).toBe('rgb(37, 99, 235)');
    });

    it('paints the tick over the fill in the accent label, cut to its shape by a mask', async () => {
        const form = await mount('<ui-checkbox label="Send a receipt" checked></ui-checkbox>');
        const element = toggle(form);

        // Retuned and read back, which is the whole difference from the hole this used to
        // be: a hole shows whatever the control sits on, and the label is the colour
        // anything on the accent owes its contrast to.
        element.style.setProperty('--ui-color-accent-contrast', 'rgb(1, 2, 3)');

        const control = getComputedStyle(box(element));
        const mark = getComputedStyle(box(element), '::before');

        expect(mark.backgroundColor, 'the accent label').toBe('rgb(1, 2, 3)');
        expect(mark.maskImage, 'a shape from a path').toContain('svg');
        expect(mark.maskSize).toBe('100% 100%');
        expect(mark.maskRepeat).toBe('no-repeat');
        expect(mark.width, 'laid out over the whole control, border included').toBe(control.width);
        expect(control.maskImage, 'and the fill is whole').toBe('none');
    });

    it('paints no mark while it is off', async () => {
        const form = await mount(fixture);

        expect(getComputedStyle(box(toggle(form)), '::before').content).toBe('none');
    });

    it('draws a dash for the mixed state the platform stopped drawing', async () => {
        const form = await mount('<ui-checkbox label="All" indeterminate></ui-checkbox>');
        withoutMotion(toggle(form));
        toggle(form).style.setProperty('--ui-color-accent-contrast', 'rgb(1, 2, 3)');

        expect(box(toggle(form)).indeterminate, 'an attribute the platform never had').toBe(true);

        const styles = getComputedStyle(box(toggle(form)));
        const mark = getComputedStyle(box(toggle(form)), '::before');

        expect(styles.backgroundColor, 'filled, like checked').toBe('rgb(37, 99, 235)');
        expect(styles.borderTopColor, 'boundary included').toBe('rgb(37, 99, 235)');
        expect(mark.backgroundColor, 'in the label, like the tick').toBe('rgb(1, 2, 3)');
        expect(mark.maskImage, 'a rectangle needs no picture').not.toContain('svg');
        expect(mark.maskImage, 'and it is a rectangle, not nothing').toContain('linear-gradient');
        expect(mark.maskSize, 'a bar across the middle').toBe('12px 2px');
        expect(mark.maskPosition).toBe('50% 50%');
    });

    it('shows the mixed state over the tick when a control is both', async () => {
        // The platform's own drawing does, and the order of the two rules is what does it
        // here: the mixed state's comes later at the same specificity.
        const form = await mount('<ui-checkbox label="All" checked indeterminate></ui-checkbox>');

        expect(box(toggle(form)).checked, 'both, really').toBe(true);
        const mark = getComputedStyle(box(toggle(form)), '::before');

        expect(mark.maskImage, 'not the tick').not.toContain('svg');
        expect(mark.maskImage, 'but the dash').toContain('linear-gradient');
    });

    it('lets a toggle answer the question the mixed state was asking', async () => {
        // The platform clears `indeterminate` on the control as part of the toggle, so the
        // property is read back rather than assumed — without it the next render would put
        // the mixed state straight back on.
        const form = await mount('<ui-checkbox label="All" indeterminate></ui-checkbox>');

        await userEvent.click(box(toggle(form)));
        await toggle(form).updateComplete;

        expect((toggle(form) as UiCheckbox).indeterminate).toBe(false);
        expect(box(toggle(form)).indeterminate).toBe(false);
    });

    it('takes the boundary from the host', async () => {
        const form = await mount(fixture);
        // The boundary is transitioned, so a read taken straight after the change returns
        // the first frame of a 150ms interpolation — which is the *resting* colour, and
        // reads exactly like the override having been ignored. Measured: with the duration
        // held at 5s the immediate read is the resting `color-mix()`, every time.
        withoutMotion(toggle(form));
        toggle(form).style.setProperty('--ui-color-border', 'rgb(1, 2, 3)');

        expect(getComputedStyle(box(toggle(form))).borderTopColor).toBe('rgb(1, 2, 3)');
    });

    it('paints the boundary and the message from one error, never from two', async () => {
        const form = await mount(
            '<ui-checkbox label="Terms" error="The terms have to be accepted."></ui-checkbox>',
        );

        // The error is in the markup, so the boundary is already transitioning by the time
        // this test runs and there is no earlier moment to take the motion out at.
        await settled(box(toggle(form)));

        expect(getComputedStyle(box(toggle(form))).borderTopColor).toBe('rgb(185, 28, 28)');

        const message = getComputedStyle(part(toggle(form), 'error'));

        expect(message.color, '--ui-color-danger').toBe('rgb(185, 28, 28)');

        toggle(form).style.setProperty('--ui-text-supporting', '19px');

        expect(getComputedStyle(part(toggle(form), 'error')).fontSize, '--ui-text-supporting').toBe(
            '19px',
        );
    });

    it('stacks the message under the control without widening the click target', async () => {
        const form = await mount(
            '<ui-checkbox label="Yes" error="A message longer than that label"></ui-checkbox>',
        );
        const label = part(toggle(form), 'label').getBoundingClientRect();
        const message = part(toggle(form), 'error').getBoundingClientRect();

        expect(message.top, 'under, not beside').toBeGreaterThanOrEqual(label.bottom);
        expect(getComputedStyle(toggle(form)).rowGap, 'half a space apart').toBe('4px');
        // Stretched to the message's width, the label would be a click target running
        // under text that is not part of it.
        expect(label.width).toBeLessThan(toggle(form).getBoundingClientRect().width);
    });

    it('refuses a pointer it will do nothing with', async () => {
        const form = await mount('<ui-checkbox label="Send a receipt" disabled></ui-checkbox>');

        expect(getComputedStyle(box(toggle(form))).opacity).toBe('0.5');

        expect(getComputedStyle(part(toggle(form), 'label')).cursor).toBe('not-allowed');

        // The muted text is a derived token, so its value is a `color-mix()` that computes
        // in oklab — overridden rather than compared to a literal, which would assert the
        // mix rather than that the rule reads this name.
        toggle(form).style.setProperty('--ui-color-text-muted', 'rgb(1, 2, 3)');

        expect(getComputedStyle(part(toggle(form), 'label')).color).toBe('rgb(1, 2, 3)');
    });

    it('keeps a visible focus ring — removing it is how a component stops being usable', () => {
        expect(styleText('ui-checkbox')).toContain('focus-visible');
        expect(styleText('ui-checkbox')).toContain('outline:');
        expect(styleText('ui-checkbox')).toContain('outline-offset:');
    });

    it('takes the focus ring colour from the host', async () => {
        // Tabbed to rather than focused by script: `:focus-visible` is what carries the
        // ring, and it matches on a keyboard interaction rather than on a `focus()` call.
        const form = await mount(fixture);
        toggle(form).style.setProperty('--ui-color-focus', 'rgb(1, 2, 3)');

        await userEvent.tab();

        expect(document.activeElement, 'tab reached the element').toBe(toggle(form));
        expect(toggle(form).shadowRoot?.activeElement, 'and the control inside it').toBe(
            box(toggle(form)),
        );
        expect(getComputedStyle(box(toggle(form))).outlineColor).toBe('rgb(1, 2, 3)');
    });

    it('announces nothing about itself — an input already says what it is', async () => {
        const form = await mount(fixture);

        expect(box(toggle(form)).hasAttribute('role')).toBe(false);
    });
});

describe('ui-switch', () => {
    const fixture = '<ui-switch label="Email notifications" name="notify"></ui-switch>';

    it('announces itself as a switch, so the host cannot forget to', async () => {
        const form = await mount(fixture);

        expect(box(toggle(form)).getAttribute('role')).toBe('switch');
    });

    it('is a pill wider than it is tall, and an empty box while it is off', async () => {
        const form = await mount(fixture);
        const styles = getComputedStyle(box(toggle(form)));

        expect(styles.blockSize).toBe('24px');
        expect(styles.inlineSize).toBe('40px');
        expect(styles.borderRadius, 'at half the height or more, the ends are round').toBe('24px');
        // Compared against an unchecked checkbox rather than to literals: the boundary is
        // derived, so its value is a `color-mix()` that computes in oklab, and asserting the
        // number would assert the mix rather than that both draw the same box.
        const other = await mount('<ui-checkbox label="Send a receipt"></ui-checkbox>');
        const empty = getComputedStyle(box(toggle(other)));

        expect(styles.backgroundColor, 'the surface inside').toBe(empty.backgroundColor);
        expect(styles.borderTopColor, 'the 3:1 boundary around it').toBe(empty.borderTopColor);
    });

    it('draws the thumb in the boundary colour while off, and the accent label on', async () => {
        const form = await mount(fixture);
        const element = toggle(form);

        // Retuned rather than compared with the defaults, so each colour is read back from
        // the name it was written with: off, the thumb has to clear 3:1 against the surface
        // it sits on, which is the boundary's own floor; on, it sits on the accent, so it
        // takes the accent's label, as the checkbox's mark does.
        element.style.setProperty('--ui-color-border', 'rgb(1, 2, 3)');
        element.style.setProperty('--ui-color-accent-contrast', 'rgb(4, 5, 6)');

        expect(getComputedStyle(box(element)).backgroundImage, 'off').toContain('rgb(1, 2, 3)');

        element.checked = true;
        await element.updateComplete;

        expect(getComputedStyle(box(element)).backgroundImage, 'on').toContain('rgb(4, 5, 6)');
    });

    it('carries the thumb as a layer, because an element could not be told it is on', async () => {
        const form = await mount(fixture);
        const styles = getComputedStyle(box(toggle(form)));

        expect(styles.backgroundImage).toContain('radial-gradient');

        // The width alone, because `background-size` takes one value and the engine decides
        // whether to serialise the elided height. Chromium 151 answers `16px` and Chromium
        // 153 answers `16px auto` for the same declaration — measured, on the same code. What
        // this asserts is the thumb's size, not how the engine writes it down.
        const [thumb] = styles.backgroundSize.split(' ');

        expect(thumb).toBe('16px');
        expect(styles.backgroundRepeat, 'one thumb, not a row of them').toBe('no-repeat');
    });

    it('slides the thumb across on the way to on', async () => {
        const form = await mount(fixture);
        withoutMotion(toggle(form));

        const off = getComputedStyle(box(toggle(form))).backgroundPosition;

        expect(off).toBe('4px 50%');

        toggle(form).checked = true;
        await toggle(form).updateComplete;

        expect(getComputedStyle(box(toggle(form))).backgroundPosition).not.toBe(off);
    });

    it('moves the thumb over the state duration, along with the colours', async () => {
        const form = await mount(fixture);
        const styles = getComputedStyle(box(toggle(form)));

        expect(styles.transitionProperty).toBe(
            'background-color, border-color, background-position',
        );
        expect(styles.transitionDuration).toBe('0.15s, 0.15s, 0.15s');
    });

    it('has no mixed state, because a switch has no third value', async () => {
        const form = await mount(fixture);

        // The property is a checkbox's and this element does not answer it, so the control
        // it renders is never in the mixed state — read rather than asserted against the
        // stylesheet's text, which does name `:indeterminate` in the forced-colors block.
        expect(box(toggle(form)).indeterminate, 'the control is never mixed').toBe(false);
        expect('indeterminate' in toggle(form), 'and no property invites one').toBe(false);
    });
});

/**
 * A component that accepts interaction and shows no feedback is defective. Nothing here
 * restates a colour: the question a hover asks is *did it move*.
 */
describe('the interaction states', () => {
    it('answers a pointer while unchecked, on the boundary', async () => {
        const form = await mount(fixture);
        withoutMotion(toggle(form));

        const resting = getComputedStyle(box(toggle(form))).borderColor;

        await userEvent.hover(box(toggle(form)));

        expect(getComputedStyle(box(toggle(form))).borderColor).not.toBe(resting);
    });

    it('answers a pointer while checked, on the fill', async () => {
        const form = await mount('<ui-checkbox label="Send a receipt" checked></ui-checkbox>');
        withoutMotion(toggle(form));

        const resting = getComputedStyle(box(toggle(form))).backgroundColor;

        await userEvent.hover(box(toggle(form)));

        const hovered = getComputedStyle(box(toggle(form)));

        expect(hovered.backgroundColor).not.toBe(resting);
        // The boundary moves with the fill rather than being left at the resting accent,
        // which would draw a ring around a control that is only being pointed at.
        expect(hovered.borderTopColor).toBe(hovered.backgroundColor);
    });

    it.each([
        ['an empty checkbox', '<ui-checkbox label="A" error="Wrong."></ui-checkbox>'],
        ['a full one', '<ui-checkbox label="A" checked error="Wrong."></ui-checkbox>'],
        ['a switch that is on', '<ui-switch label="A" checked error="Wrong."></ui-switch>'],
    ])("keeps an error's red round %s under the pointer", async (_what, markup) => {
        const form = await mount(markup);
        withoutMotion(toggle(form));

        await userEvent.hover(box(toggle(form)));

        expect(getComputedStyle(box(toggle(form))).borderTopColor).toBe('rgb(185, 28, 28)');
    });

    it('ignores a pointer while disabled', async () => {
        const form = await mount('<ui-checkbox label="Send a receipt" disabled></ui-checkbox>');
        withoutMotion(toggle(form));

        const resting = getComputedStyle(box(toggle(form))).borderColor;

        await userEvent.hover(box(toggle(form)));

        expect(getComputedStyle(box(toggle(form))).borderColor).toBe(resting);
    });

    it('moves the boundary and the fill over the state duration, and nothing else', async () => {
        const form = await mount(fixture);
        const styles = getComputedStyle(box(toggle(form)));

        expect(styles.transitionProperty).toBe('background-color, border-color');
        expect(styles.transitionDuration).toBe('0.15s, 0.15s');
    });

    it('guards every interaction rule against the state that refuses it', () => {
        // Structural, and it reaches the rules a later control might add: a disabled
        // control still matches :hover.
        const rules = [...styleText('ui-checkbox').matchAll(/input[a-z:()-]*:hover[a-z:()-]*/g)];

        expect(rules.length, 'there are hover rules to check').toBeGreaterThan(0);

        for (const [rule] of rules) {
            expect(rule, rule).toContain(':not(:disabled)');
        }
    });
});

/**
 * The glow a theme lights a control with. It is none until a theme writes one, and a theme
 * writes it in `currentColor`, so the box's own colour is what it is lit in.
 */
describe('the glow a theme lights', () => {
    const glow = '0 0 0 1px currentColor';

    it.each(['ui-checkbox', 'ui-switch'])('lights nothing on a %s by default', async (tag) => {
        const form = await mount(`<${tag} label="Notify"></${tag}>`);

        expect(getComputedStyle(box(toggle(form))).boxShadow).toBe('none');
    });

    it.each(['ui-checkbox', 'ui-switch'])('lights a %s in the accent', async (tag) => {
        const form = await mount(`<${tag} label="Notify"></${tag}>`);

        toggle(form).style.setProperty('--ui-elevation-control', glow);
        toggle(form).style.setProperty('--ui-color-accent', 'rgb(1, 2, 3)');

        expect(getComputedStyle(box(toggle(form))).boxShadow).toBe('rgb(1, 2, 3) 0px 0px 0px 1px');
    });

    it('lights an invalid control in the danger, as its boundary is', async () => {
        const form = await mount(
            '<ui-checkbox label="Terms" error="Accept the terms."></ui-checkbox>',
        );

        toggle(form).style.setProperty('--ui-elevation-control', glow);
        toggle(form).style.setProperty('--ui-color-danger', 'rgb(4, 5, 6)');

        expect(getComputedStyle(box(toggle(form))).boxShadow).toBe('rgb(4, 5, 6) 0px 0px 0px 1px');
    });

    it('lights nothing that cannot be used', async () => {
        const form = await mount('<ui-checkbox label="Notify" disabled></ui-checkbox>');

        toggle(form).style.setProperty('--ui-elevation-control', glow);

        expect(getComputedStyle(box(toggle(form))).boxShadow).toBe('none');
    });
});

/**
 * Forced colors replaces every author colour, so a state told apart by colour alone stops
 * being told apart — for the people who turned the mode on to see states more clearly.
 */
describe('under forced colors', () => {
    async function forcedColors(active: boolean): Promise<void> {
        await cdp().send('Emulation.setEmulatedMedia', {
            features: [{ name: 'forced-colors', value: active ? 'active' : 'none' }],
        });
    }

    afterEach(async () => {
        await forcedColors(false);
    });

    it('keeps checked and unchecked apart', async () => {
        const form = await mount(fixture);
        withoutMotion(toggle(form));
        await forcedColors(true);

        expect(matchMedia('(forced-colors: active)').matches, 'the mode is on').toBe(true);

        const resting = getComputedStyle(box(toggle(form))).backgroundColor;

        toggle(form).checked = true;
        await toggle(form).updateComplete;

        expect(getComputedStyle(box(toggle(form))).backgroundColor).not.toBe(resting);
    });

    it('keeps the mixed state apart from unchecked too', async () => {
        const form = await mount(fixture);
        withoutMotion(toggle(form));
        await forcedColors(true);

        const resting = getComputedStyle(box(toggle(form))).backgroundColor;

        (toggle(form) as UiCheckbox).indeterminate = true;
        await toggle(form).updateComplete;

        expect(getComputedStyle(box(toggle(form))).backgroundColor).not.toBe(resting);
    });

    it.each([
        ['checked', '<ui-checkbox label="Send a receipt" checked></ui-checkbox>'],
        ['mixed', '<ui-checkbox label="All" indeterminate></ui-checkbox>'],
    ])('keeps the mark apart from the fill it sits on, %s', async (_, markup) => {
        const form = await mount(markup);
        withoutMotion(toggle(form));
        await forcedColors(true);

        // The fill names Highlight and the mark HighlightText, the colour the mode pairs
        // with it. The emulated palette makes HighlightText the same white the mode forces
        // an author colour to, so what this can read is the half that matters: the mark
        // is not the fill.
        expect(getComputedStyle(box(toggle(form)), '::before').backgroundColor).not.toBe(
            getComputedStyle(box(toggle(form))).backgroundColor,
        );
    });

    it('says unavailable with a colour rather than a veil, which is not forced', async () => {
        const form = await mount('<ui-checkbox label="Send a receipt" disabled></ui-checkbox>');
        await forcedColors(true);

        expect(getComputedStyle(box(toggle(form))).opacity).toBe('1');
        expect(getComputedStyle(box(toggle(form))).borderTopColor, 'GrayText').not.toBe(
            'rgb(255, 255, 255)',
        );
    });
});

/**
 * RFC 0006's handoff, on the pair that had the attribute and no composer. The protocol
 * itself is graded in `description.test.ts`; what these are about is the composition —
 * `error` and the handed sentence coexisting on one control, in the order a reader needs.
 */
/**
 * The check — RFC 0004's — under the default theme's taste: the tick drawn on as the reader checks
 * the box, and the switch's thumb sprung over. What the mark plays is graded in
 * `tests/check.test.ts`, and the sheet's hand-offs in `tests/effects.test.ts`.
 */
describe("the check, under the default theme's taste", () => {
    /** Inserts the token sheet, which carries the default theme's taste. */
    function sheet(): void {
        const style = document.createElement('style');
        style.textContent = tokenStyleSheet();
        document.body.append(style);
    }

    /** The marks playing on a control's `::before`. */
    function marks(control: HTMLInputElement): Animation[] {
        return control
            .getAnimations({ subtree: true })
            .filter(
                (animation) => (animation.effect as KeyframeEffect).pseudoElement === '::before',
            );
    }

    it('draws the tick on as the reader checks the box, the box taking its colour at once', async () => {
        sheet();

        const form = await mount(fixture);
        const element = toggle(form);

        await userEvent.click(box(element));

        expect(marks(box(element)), 'the tick').toHaveLength(1);
        // The click began the fill's fade; the mark took the colours out of the transitions,
        // which ended it where it was going.
        expect(
            box(element)
                .getAnimations()
                .filter((animation) => animation instanceof CSSTransition),
            'no colour still fading',
        ).toEqual([]);
    });

    it('draws nothing as a box renders checked, or as a script checks it', async () => {
        sheet();

        const form = await mount('<ui-checkbox label="Send a receipt" checked></ui-checkbox>');
        const element = toggle(form);

        expect(marks(box(element)), 'rendered checked').toEqual([]);

        element.checked = false;
        await element.updateComplete;
        element.checked = true;
        await element.updateComplete;

        expect(marks(box(element)), 'checked by a script').toEqual([]);
    });

    it("springs the switch's thumb over, its track taking its colour at once", async () => {
        sheet();

        const form = await mount('<ui-switch label="Notify me"></ui-switch>');
        const styles = getComputedStyle(box(toggle(form)));

        // The fourth is the lift's, the control's place, which the default theme moves at the focus.
        expect(styles.transitionDuration).toBe('0s, 0s, 0.52s, 0.24s');
        expect(styles.transitionTimingFunction).toMatch(/^linear, linear, linear\(.+\), ease-out$/);
    });
});

/**
 * The pointer, the focus and a form's moments on a drawn control — RFC 0004's — under the default
 * theme's taste, Matrix's in its place, and what Glass keeps of today's. What each effect draws is
 * graded on a control of the suite's own in `tests/effects.test.ts`; what these are about is that
 * both elements draw it.
 */
describe("the pointer, the focus and a form's moments, under the default theme's taste", () => {
    /** The button's drop, as the engine computes it on a light page. */
    const raised = 'rgba(0, 0, 0, 0.25) 0px 2px 4px -1px, rgba(0, 0, 0, 0.35) 0px 6px 14px -4px';

    /** A light that is not there, as the engine computes the layer's fallback. */
    const clear = 'rgba(0, 0, 0, 0) 0px 0px 0px 0px';

    /** The inner light's place and an error's, with nothing in them. */
    const unlit =
        'rgba(0, 0, 0, 0) 0px 0px 0px 0px inset, rgba(0, 0, 0, 0) 0px 0px 0px 0px inset, rgba(0, 0, 0, 0) 0px 0px 0px 0px';

    afterEach(() => {
        // A ring still in the air lands, so nothing flies on into the next test.
        for (const flight of document.querySelector('[data-ui-ring]')?.getAnimations() ?? []) {
            flight.finish();
        }
    });

    /**
     * Mounts `markup` under the token sheet, and under a theme's after it where one is named, which
     * the form then takes.
     */
    async function under(markup: string, theme?: Theme): Promise<HTMLFormElement> {
        const style = document.createElement('style');
        style.textContent = tokenStyleSheet() + (theme === undefined ? '' : themeStyleSheet(theme));
        document.body.append(style);

        const form = await mount(markup);

        if (theme !== undefined) {
            form.dataset['uiTheme'] = theme.name;
        }

        return form;
    }

    /** Takes every duration the effects move over out, on the form round the fixture. */
    function stilled(form: HTMLElement): void {
        form.style.setProperty('--ui-duration-effect', '0s');
        form.style.setProperty('--ui-duration-state', '0s');
    }

    /** Whether the page's ring is in the air. */
    function aloft(): boolean {
        return document.querySelector('[data-ui-ring]:popover-open') !== null;
    }

    it.each([['ui-checkbox'], ['ui-switch']])(
        "takes a %s's darkening away under the pointer, for the hover colour in its fill and a raise",
        async (tag) => {
            const form = await under(`<${tag} label="Notify me"></${tag}>`);
            stilled(form);
            form.style.setProperty('--ui-color-border', 'rgb(1, 2, 3)');
            form.style.setProperty('--ui-color-hover', 'rgb(4, 5, 6)');
            const control = box(toggle(form));

            await userEvent.hover(control);

            const styles = getComputedStyle(control);

            expect(styles.borderTopColor, 'the boundary at rest').toBe('rgb(1, 2, 3)');
            expect(styles.backgroundColor, 'the hover colour').toBe('rgb(4, 5, 6)');
            expect(getComputedStyle(control, '::after').boxShadow, 'raised').toBe(
                `${raised}, ${clear}, ${unlit}`,
            );
        },
    );

    it('draws a mixed box full under the pointer, as a checked one is', async () => {
        const form = await under('<ui-checkbox label="Select all" indeterminate></ui-checkbox>');
        stilled(form);
        form.style.setProperty('--ui-color-accent', 'rgb(0, 0, 200)');
        form.style.setProperty('--ui-color-accent-hover', 'rgb(0, 0, 100)');
        const control = box(toggle(form));

        await userEvent.hover(control);

        const styles = getComputedStyle(control);

        // The boundary goes with the fill, so no ring is drawn round it.
        expect([styles.backgroundColor, styles.borderTopColor]).toEqual([
            'rgb(0, 0, 100)',
            'rgb(0, 0, 100)',
        ]);
    });

    it.each([['ui-checkbox'], ['ui-switch']])('raises and lifts a %s at the focus', async (tag) => {
        const form = await under(`<${tag} label="Notify me"></${tag}>`);
        stilled(form);
        const control = box(toggle(form));

        await userEvent.tab();

        expect(getComputedStyle(control, '::after').boxShadow, 'raised').toBe(
            `${clear}, ${raised}, ${unlit}`,
        );
        expect(getComputedStyle(control).translate, 'lifted').toBe('0px -2px');
    });

    it('glides the ring from one drawn control to the next, which hands it the flight', async () => {
        await under(
            '<ui-checkbox label="First"></ui-checkbox><ui-switch label="Second"></ui-switch>',
        );

        await userEvent.tab();
        await userEvent.tab();

        expect(aloft()).toBe(true);
    });

    it.each([['ui-checkbox'], ['ui-switch']])(
        "follows the pointer over a %s under Glass, Glass's edge reaching it over the default theme's none: a band, no shadow and its boundary at rest",
        async (tag) => {
            const form = await under(`<${tag} label="Notify me"></${tag}>`, glass);
            form.style.setProperty('--ui-duration-state', '0s');
            form.style.setProperty('--ui-color-border', 'rgb(1, 2, 3)');
            const control = box(toggle(form));
            const frame = control.parentElement;

            await userEvent.hover(control);
            await new Promise<void>((resolve) => {
                requestAnimationFrame(() => {
                    resolve();
                });
            });

            for (const transition of control.getAnimations({ subtree: true })) {
                transition.finish();
            }

            expect(getComputedStyle(control).borderTopColor, 'the boundary at rest').toBe(
                'rgb(1, 2, 3)',
            );
            expect(frame === null ? '' : getComputedStyle(frame, '::after').opacity, 'a band').toBe(
                '1',
            );
            expect(getComputedStyle(control, '::after').boxShadow, 'no shadow').toMatch(
                /^rgba\(0, 0, 0, 0\) 0px 0px 0px 0px, /,
            );
        },
    );

    it.each([['ui-checkbox'], ['ui-switch']])(
        "gives the frame round a %s the control's own size and corners, which the edge's band takes",
        async (tag) => {
            const form = await under(`<${tag} label="Notify me"></${tag}>`);
            form.style.setProperty('--ui-radius', '7px');
            const control = box(toggle(form));
            const frame = control.parentElement;

            if (frame === null) {
                throw new Error('the control has no frame');
            }

            const [own, round] = [getComputedStyle(control), getComputedStyle(frame)];

            expect(
                [round.width, round.height, round.borderTopLeftRadius],
                'its size and corners',
            ).toEqual([own.width, own.height, own.borderTopLeftRadius]);
        },
    );

    it('lights a checkbox in its sheen where the pointer is under Glass, and a switch not', async () => {
        const form = await under(
            '<ui-checkbox label="First"></ui-checkbox><ui-switch label="Second"></ui-switch>',
            glass,
        );
        const [checkbox, toggled] = [...form.querySelectorAll<Toggle>('ui-checkbox, ui-switch')];

        if (checkbox === undefined || toggled === undefined) {
            throw new Error('the fixture holds two controls');
        }

        await userEvent.hover(box(checkbox));
        await new Promise<void>((resolve) => {
            requestAnimationFrame(() => {
                resolve();
            });
        });

        expect(getComputedStyle(box(checkbox)).backgroundImage, 'the checkbox').toMatch(
            /^radial-gradient\(64px at /,
        );
        expect(getComputedStyle(box(toggled)).backgroundImage, 'the switch').not.toMatch(
            /radial-gradient\(64px/,
        );
    });

    it.each([['ui-checkbox'], ['ui-switch']])(
        "takes a %s's label to the accent at the focus, with a fifth of the text in it",
        async (tag) => {
            const form = await under(`<${tag} label="Notify me"></${tag}>`);
            stilled(form);
            form.style.setProperty('--ui-color-accent', 'rgb(0, 0, 255)');
            form.style.setProperty('--ui-color-text', 'rgb(0, 0, 0)');
            const text = part(toggle(form), 'text');

            await userEvent.tab();

            // What the engine computes the mix to, on an element of the page.
            const probe = document.createElement('div');
            probe.style.color = 'color-mix(in oklab, rgb(0, 0, 255) 80%, rgb(0, 0, 0))';
            document.body.append(probe);

            expect(getComputedStyle(text).color).toBe(getComputedStyle(probe).color);
        },
    );

    it.each([['ui-checkbox'], ['ui-switch']])(
        'tints a %s under the pointer under Matrix and glows it, its boundary at rest',
        async (tag) => {
            const form = await under(`<${tag} label="Notify me"></${tag}>`, matrix);
            stilled(form);
            form.style.setProperty('--ui-color-border', 'rgb(1, 2, 3)');
            form.style.setProperty('--ui-color-accent', 'rgb(10, 20, 30)');
            const control = box(toggle(form));
            const resting = getComputedStyle(control).backgroundColor;

            await userEvent.hover(control);

            const styles = getComputedStyle(control);

            expect(styles.borderTopColor, 'the boundary at rest').toBe('rgb(1, 2, 3)');
            expect(styles.backgroundColor, 'tinted').not.toBe(resting);
            expect(getComputedStyle(control, '::after').boxShadow, 'glowing').toBe(
                `color(srgb 0.0392157 0.0784314 0.117647 / 0.5) 0px 0px 12px 2px, ${clear}, ${unlit}`,
            );
        },
    );

    it.each([['ui-checkbox'], ['ui-switch']])(
        'takes the hover colour into a %s at the focus under Matrix, bursts light round it and glows its label',
        async (tag) => {
            const form = await under(`<${tag} label="Notify me"></${tag}>`, matrix);
            stilled(form);
            form.style.setProperty('--ui-color-hover', 'rgb(4, 5, 6)');
            const element = toggle(form);

            await userEvent.tab();

            const styles = getComputedStyle(box(element));

            expect(styles.backgroundColor, 'the hover colour').toBe('rgb(4, 5, 6)');
            expect(styles.animationName, 'the burst').toBe('ui-burst, none, none, none, none');
            expect(getComputedStyle(part(element, 'text')).textShadow, 'the label').toMatch(
                / 0px 0px 8px$/,
            );
        },
    );

    it.each([['ui-checkbox'], ['ui-switch']])(
        'gives the ring of a %s asked for none to what the focus holds in it or under it, or bursts round it',
        async (tag) => {
            const form = await under(`<${tag} label="Notify me"></${tag}>`);
            form.style.setProperty('--ui-motion-focus-ring', 'none');
            form.style.setProperty('--ui-motion-focus-shadow', 'none');
            const styles = getComputedStyle(box(toggle(form)));

            await userEvent.tab();

            expect(styles.outlineStyle, 'the ring, with nothing in its place').toBe('solid');

            form.style.setProperty('--ui-motion-focus-shadow', 'inner');

            expect(styles.outlineStyle, 'a light inside').toBe('none');

            form.style.setProperty('--ui-motion-focus-shadow', 'raise');

            expect(styles.outlineStyle, 'a drop under it').toBe('none');

            form.style.setProperty('--ui-motion-focus-shadow', 'burst');

            expect(styles.outlineStyle, 'a burst').toBe('solid');
            expect(styles.animationName, 'and the ring aside').toBe(
                'ui-burst, none, none, none, ui-ring-aside',
            );
        },
    );

    it('glitches the ring onto a drawn control under Matrix, which hands it the flight', async () => {
        await under('<ui-checkbox label="Notify me"></ui-checkbox>', matrix);

        await userEvent.tab();

        expect(aloft()).toBe(true);
    });

    it.each([['ui-checkbox'], ['ui-switch']])(
        'splits a %s in error under Matrix, and flashes nothing',
        async (tag) => {
            const form = await under(
                `<${tag} label="Notify me" error="Required."></${tag}>`,
                matrix,
            );

            expect(getComputedStyle(box(toggle(form))).animationName).toBe(
                'none, none, ui-split, none, none',
            );
        },
    );

    it.each([['ui-checkbox'], ['ui-switch']])(
        'holds a light inside a %s at the focus under Glass, and does not lift it',
        async (tag) => {
            const form = await under(`<${tag} label="Notify me"></${tag}>`, glass);
            stilled(form);
            const control = box(toggle(form));

            await userEvent.tab();

            expect(getComputedStyle(control, '::after').boxShadow, 'the inner light').toContain(
                '0px 0px 0px 1px inset',
            );
            expect(getComputedStyle(control).translate, 'not lifted').toBe('none');
        },
    );

    it('sweeps the sheen across a checkbox at the focus under Glass, and none across a switch', async () => {
        const form = await under(
            '<ui-checkbox label="First"></ui-checkbox><ui-switch label="Second"></ui-switch>',
            glass,
        );
        const [checkbox, toggled] = [...form.querySelectorAll<Toggle>('ui-checkbox, ui-switch')];

        if (checkbox === undefined || toggled === undefined) {
            throw new Error('the fixture holds two controls');
        }

        await userEvent.tab();

        expect(getComputedStyle(box(checkbox)).animationName, 'the checkbox').toBe(
            'none, ui-shimmer, none, none, none',
        );

        await userEvent.tab();

        expect(getComputedStyle(box(toggled)).animationName, 'the switch').toBe(
            'none, none, none, none, none',
        );
    });

    it('refocuses the ring onto a drawn control under Glass, which hands it the flight', async () => {
        await under('<ui-checkbox label="Notify me"></ui-checkbox>', glass);

        await userEvent.tab();

        expect(aloft()).toBe(true);
    });

    it.each([['ui-checkbox'], ['ui-switch']])(
        'holds a light of the danger round a %s in error under Glass, and flashes its fill',
        async (tag) => {
            const form = await under(
                `<${tag} label="Notify me" error="Required."></${tag}>`,
                glass,
            );
            stilled(form);
            const control = box(toggle(form));

            expect(getComputedStyle(control, '::after').boxShadow, 'the glow').toMatch(
                / 0px 0px 12px 2px$/,
            );
            expect(getComputedStyle(control).animationName, 'the flash').toBe(
                'none, none, none, ui-flash, none',
            );
        },
    );

    it.each([['ui-checkbox'], ['ui-switch']])(
        'sends a band of the danger out from a %s in error, and flashes its fill',
        async (tag) => {
            const form = await under(`<${tag} label="Notify me" error="Required."></${tag}>`);

            expect(getComputedStyle(box(toggle(form))).animationName).toBe(
                'none, none, ui-pulse-danger, ui-flash, none',
            );
        },
    );
});

/** The instruction every field takes, which these two take as well. */
describe('the help', () => {
    it.each(['ui-checkbox', 'ui-switch'])(
        'paints a help under a %s, describes the control by it, and takes it away',
        async (tag) => {
            const form = await mount(`<${tag} label="Send a receipt" name="receipt"></${tag}>`);
            const element = toggle(form);

            expect(element.shadowRoot?.querySelector('[part="help"]'), 'none unasked').toBeNull();
            expect(box(element).hasAttribute('aria-describedby')).toBe(false);

            element.help = 'One goes to the address on the order.';
            await element.updateComplete;

            const help = part(element, 'help');

            expect(help.textContent).toBe('One goes to the address on the order.');
            expect(element.getAttribute('help'), 'reflected').toBe(
                'One goes to the address on the order.',
            );
            expect(box(element).getAttribute('aria-describedby')).toBe(help.id);

            element.help = '';
            await element.updateComplete;

            expect(element.shadowRoot?.querySelector('[part="help"]'), 'gone').toBeNull();
            expect(box(element).hasAttribute('aria-describedby')).toBe(false);
        },
    );

    it("comes after the error and before a tooltip's sentence, as a field's does", async () => {
        const form = await mount(fixture);
        const element = toggle(form);

        element.error = 'The terms have to be accepted.';
        element.help = 'They are linked below.';
        element.dispatchEvent(
            new CustomEvent('ui-describe', { detail: 'Read them first.', cancelable: true }),
        );
        await element.updateComplete;

        expect(box(element).getAttribute('aria-describedby')).toBe('error help description');
    });

    it('is drawn in the text at the supporting size, between the label and the error', async () => {
        const form = await mount(
            '<ui-checkbox label="Terms" help="They are linked below." error="Accept them."></ui-checkbox>',
        );
        const element = toggle(form);

        element.style.setProperty('--ui-color-text', 'rgb(1, 2, 3)');
        element.style.setProperty('--ui-text-supporting', '19px');

        const help = part(element, 'help');
        const styles = getComputedStyle(help);

        expect(styles.color).toBe('rgb(1, 2, 3)');
        expect(styles.fontSize).toBe('19px');

        const label = part(element, 'label').getBoundingClientRect();
        const drawn = help.getBoundingClientRect();
        const error = part(element, 'error').getBoundingClientRect();

        expect(drawn.top, 'under the label').toBeGreaterThanOrEqual(label.bottom);
        expect(error.top, 'over the error').toBeGreaterThanOrEqual(drawn.bottom);
    });
});

describe('the description a tooltip hands over', () => {
    /** Dispatches the handoff the way `<ui-tooltip>` does, and reports whether it was taken. */
    function hand(element: Toggle, detail: unknown): boolean {
        return !element.dispatchEvent(new CustomEvent('ui-describe', { detail, cancelable: true }));
    }

    /** The clipped node the control's `aria-describedby` has to resolve to. */
    function carrier(element: Toggle): HTMLElement | null {
        return element.renderRoot.querySelector<HTMLElement>('#description');
    }

    const sentence = 'Ticking this is how a receipt is sent.';

    it('renders the sentence where its own control can reach it', async () => {
        const form = await mount(fixture);
        const element = toggle(form);

        expect(box(element).hasAttribute('aria-describedby'), 'bare until handed').toBe(false);

        expect(hand(element, sentence), 'taken').toBe(true);
        await element.updateComplete;

        expect(box(element).getAttribute('aria-describedby')).toBe('description');
        expect(carrier(element)?.textContent).toBe(sentence);
    });

    it('composes the message and the sentence instead of one replacing the other', async () => {
        // The refactor this element needed, and the reason RFC 0006 named it before the
        // rollout started: `error` used to be written straight into the attribute, so a
        // second description had nowhere to go that did not overwrite the first.
        const form = await mount(fixture);
        const element = toggle(form);

        element.error = 'The terms have to be accepted.';
        hand(element, sentence);
        await element.updateComplete;

        // The error is announced first because it is what sent the reader looking; the
        // handed sentence is supplementary by construction and follows it.
        expect(box(element).getAttribute('aria-describedby')).toBe('error description');
        expect(part(element, 'error').id, 'and both resolve in this root').toBe('error');
        expect(carrier(element)?.textContent).toBe(sentence);
    });

    it('keeps the message when the sentence is withdrawn', async () => {
        const form = await mount(fixture);
        const element = toggle(form);

        element.error = 'The terms have to be accepted.';
        hand(element, sentence);
        await element.updateComplete;

        expect(hand(element, ''), 'the withdrawal is taken too').toBe(true);
        await element.updateComplete;

        expect(box(element).getAttribute('aria-describedby')).toBe('error');
        expect(carrier(element), 'and the carrier goes with it').toBeNull();
    });

    it('leaves a payload that is not a sentence unclaimed', async () => {
        const form = await mount(fixture);
        const element = toggle(form);

        expect(hand(element, 42)).toBe(false);
        await element.updateComplete;

        expect(box(element).hasAttribute('aria-describedby')).toBe(false);
    });

    it('reaches ui-switch too, which shares the composition rather than repeating it', async () => {
        const form = await mount(
            '<ui-switch label="Email notifications" name="notify"></ui-switch>',
        );
        const element = toggle(form);

        element.error = 'Pick a channel first.';
        hand(element, 'Sent the moment anything changes.');
        await element.updateComplete;

        expect(box(element).getAttribute('role'), 'and is still announced as a switch').toBe(
            'switch',
        );
        expect(box(element).getAttribute('aria-describedby')).toBe('error description');
        expect(carrier(element)?.textContent).toBe('Sent the moment anything changes.');
    });

    it('arrives from a real tooltip, and is not painted beside the tip', async () => {
        const form = await mount(`
            <ui-tooltip>
                <ui-checkbox label="Send a receipt" name="receipt"></ui-checkbox>
                <span slot="tip">Ticking this is how a receipt is sent.</span>
            </ui-tooltip>
        `);
        const element = toggle(form);

        expect(box(element).getAttribute('aria-describedby')).toBe('description');

        const clip = carrier(element)?.getBoundingClientRect();

        expect(clip?.width, 'the tip is already showing it').toBeLessThanOrEqual(1);

        await expectAccessible(form);
    });
});

/**
 * The stories are the playground, and mounting them here is what puts it behind the gate.
 * `expectAccessible` is called per state rather than once, because a checked control, a
 * mixed one and a disabled one are different markup and each can fail on its own.
 */
describe('accessibility', () => {
    it('has no violations as a labelled checkbox', async () => {
        await expectAccessible(await mountStory(Checkbox, meta, 'Checkbox'));
    });

    it('has no violations as a switch, with the role it sets itself', async () => {
        await expectAccessible(await mountStory(Switch, meta, 'Switch'));
    });

    it('has no violations in any drawn state, mixed and disabled included', async () => {
        await expectAccessible(await mountStory(States, meta, 'States'));
    });

    it('has no violations in error', async () => {
        await expectAccessible(await mountStory(Invalid, meta, 'Invalid'));
    });

    it('has no violations with a help, on either control', async () => {
        await expectAccessible(await mountStory(Help, meta, 'Help'));
    });

    it('has no violations named by markup the slot carries', async () => {
        await expectAccessible(await mountStory(Markup, meta, 'Markup'));
    });
});

/** Who submitted the form while `run` ran, once the box has acted. */
async function submitted(
    form: HTMLFormElement,
    run: () => Promise<void> | void,
): Promise<string[]> {
    const heard: string[] = [];
    const hear = (event: SubmitEvent): void => {
        event.preventDefault();
        heard.push(event.submitter === null ? 'none' : event.submitter.id);
    };

    form.addEventListener('submit', hear);
    await run();
    // The box acts a task after the key, so the submission lands a turn later.
    await new Promise((resolve) => {
        setTimeout(resolve, 0);
    });
    form.removeEventListener('submit', hear);

    return heard;
}

describe('Enter, which the box hands to its form', () => {
    it.each(['ui-checkbox', 'ui-switch'])(
        "clicks the form's default button from a %s",
        async (tag) => {
            const form = await mount(
                `<${tag} label="B" name="b"></${tag}><button id="go">Go</button>`,
            );
            box(toggle(form)).focus();

            expect(await submitted(form, () => userEvent.keyboard('{Enter}'))).toEqual(['go']);
        },
    );

    it('submits nothing to a form with no submit button, as Chromium and WebKit do', async () => {
        const form = await mount(
            '<ui-checkbox label="B" name="b"></ui-checkbox><input name="a" />',
        );
        box(toggle(form)).focus();

        expect(await submitted(form, () => userEvent.keyboard('{Enter}'))).toEqual([]);
    });
});
