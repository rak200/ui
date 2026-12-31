import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cdp, userEvent } from 'vitest/browser';
// The playwright provider is what puts `send` on `CDPSession` — see `button.test.ts`,
// which needs the same line for the same reason.
import type {} from '@vitest/browser-playwright';
import { expectAccessible } from './a11y.js';
import { mountStory } from './stories.js';
import meta, {
    Cards,
    CardsInARow,
    Disabled,
    Horizontal,
    Invalid,
    OneOptionDisabled,
    RadioGroup,
    RightToLeft,
    WithHelp,
} from '../stories/radio.stories.js';
import '../src/radio.js';
import '../src/checkbox.js';
import '../src/tooltip.js';
import type { UiRadio, UiRadioGroup } from '../src/radio.js';
import type { UiCheckbox } from '../src/checkbox.js';
import { glass, matrix, themeStyleSheet, type Theme } from '../src/theme.js';
import { reference } from '../src/reference.js';
import { tokenStyleSheet, type DerivedToken, type Token } from '../src/tokens.js';
import { kept } from '../src/state.js';

/** The markup the behavioural tests use, unless one needs a different shape. */
const fixture = `
    <ui-radio-group label="Plan" name="plan">
        <ui-radio value="free">Free</ui-radio>
        <ui-radio value="pro">Pro</ui-radio>
        <ui-radio value="max">Max</ui-radio>
    </ui-radio-group>
`;

/** Mounts a fixture inside a form and waits for every declaration to settle. */
async function mount(markup: string): Promise<HTMLFormElement> {
    const form = document.createElement('form');
    form.innerHTML = markup;
    document.body.append(form);

    for (const element of form.querySelectorAll('ui-radio, ui-radio-group, ui-checkbox')) {
        await (element as UiRadioGroup).updateComplete;
    }

    // A declaration announces on its own first update, which lands after the group's — so
    // the group renders a second time, on a microtask.
    await new Promise((resolve) => {
        setTimeout(resolve, 0);
    });

    return form;
}

/** The element under test, which is now the set rather than a box around one. */
function group(form: HTMLFormElement): UiRadioGroup {
    const element = form.querySelector('ui-radio-group');

    if (element === null) {
        throw new Error('no group in the fixture');
    }

    return element;
}

/** The fieldset a fixture holds its group in. */
function fieldset(form: HTMLFormElement): HTMLFieldSetElement {
    const element = form.querySelector('fieldset');

    if (element === null) {
        throw new Error('no fieldset in the fixture');
    }

    return element;
}

/** The rendered controls, which is what every drawing assertion is about. */
function controls(form: HTMLFormElement): HTMLInputElement[] {
    return [...group(form).renderRoot.querySelectorAll('input')];
}

/** The first rendered control, for the assertions that need only one. */
function radio(form: HTMLFormElement): HTMLInputElement {
    const [first] = controls(form);

    if (first === undefined) {
        throw new Error('the group rendered no control');
    }

    return first;
}

/** One declaration the host wrote, which is what the controls are built from. */
function choice(form: HTMLFormElement, value: string): UiRadio {
    const found = group(form).querySelector<UiRadio>(`ui-radio[value='${value}']`);

    if (found === null) {
        throw new Error(`no choice named ${value}`);
    }

    return found;
}

/** The label the group rendered around a control, which contains it rather than points. */
function labelOf(control: HTMLInputElement): HTMLLabelElement {
    const [label] = control.labels ?? [];

    if (label === undefined) {
        throw new Error(`the control for ${control.value} has no label`);
    }

    return label;
}

/** One of the exposed parts, which is how a host reaches anything in here. */
function part(element: UiRadioGroup, name: string): HTMLElement {
    const found = element.renderRoot.querySelector<HTMLElement>(`[part='${name}']`);

    if (found === null) {
        throw new Error(`no part named ${name}`);
    }

    return found;
}

/** The checkbox's own control, for the comparison that keeps the two drawings together. */
function checkbox(form: HTMLFormElement): HTMLInputElement {
    const element = form.querySelector<UiCheckbox>('ui-checkbox');
    const control = element?.renderRoot.querySelector('input');

    if (control == null) {
        throw new Error('no checkbox in the fixture');
    }

    return control;
}

/** Waits out the render a declaration's own announcement schedules. */
async function settled(element: UiRadioGroup): Promise<void> {
    await new Promise((resolve) => {
        setTimeout(resolve, 0);
    });

    await element.updateComplete;
}

/**
 * Takes the motion out, flushed, so that a colour read is the destination rather than
 * whichever frame of a 150ms interpolation the read landed on.
 */
function withoutMotion(form: HTMLFormElement): void {
    group(form).style.setProperty('--ui-duration-state', '0s');

    // Two properties transition here, so the computed value is a list — every entry has to
    // be out, not the string as a whole.
    for (const duration of getComputedStyle(radio(form)).transitionDuration.split(', ')) {
        expect(duration, 'the motion is out').toBe('0s');
    }
}

/** The component's own stylesheet, as text, for the rules no rendering can show. */
function styleText(tag: string): string {
    return String((customElements.get(tag) as unknown as { styles: unknown }).styles);
}

/** Moves the pointer out of the way — see `checkbox.test.ts` for why nothing else can. */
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
 * The shape RFC 0005 decided: the controls, their labels, the group's own name, help and
 * message rendered together, so every end of every relationship shares one tree scope.
 */
describe('the set and its frame, in one tree scope', () => {
    it('registers both elements', () => {
        expect(customElements.get('ui-radio')).toBeDefined();
        expect(customElements.get('ui-radio-group')).toBeDefined();
    });

    it('renders the controls, leaving the host nothing to write but the choices', async () => {
        const form = await mount(fixture);

        expect(form.querySelector('input'), 'nothing in the light DOM').toBeNull();
        expect(controls(form).map((control) => control.type)).toEqual(['radio', 'radio', 'radio']);
    });

    it('names the set rather than an option, with both ends in the same root', async () => {
        const form = await mount(fixture);
        const options = part(group(form), 'options');

        expect(options.getAttribute('role'), 'the set is the widget').toBe('radiogroup');

        const named = options.getAttribute('aria-labelledby') ?? '';

        expect(named, 'the set is named by reference').not.toBe('');
        expect(group(form).renderRoot.querySelector(`#${named}`)?.textContent).toBe('Plan');
        // A `<label for>` reaches a labelable element and a group is not one, so the name
        // is a reference — which resolves here because both ends were rendered together.
        expect(document.getElementById('label'), 'and it does not leak to the document').toBeNull();
    });

    it('labels each option by containment, so there is no id to strand', async () => {
        const form = await mount(fixture);

        expect(labelOf(radio(form)).className, 'the label contains its control').toBe('option');
        expect(labelOf(radio(form)).textContent.trim()).toBe('Free');
    });

    it('describes the set by the help, and by the message before it in error', async () => {
        const form = await mount(fixture);
        const options = part(group(form), 'options');

        expect(options.hasAttribute('aria-describedby')).toBe(false);

        group(form).help = 'Change it any time.';
        await group(form).updateComplete;

        expect(part(group(form), 'options').getAttribute('aria-describedby')).toBe('help');

        group(form).error = 'Pick one.';
        await group(form).updateComplete;

        expect(part(group(form), 'options').getAttribute('aria-describedby')).toBe('error help');
        expect(part(group(form), 'options').getAttribute('aria-invalid')).toBe('true');
    });

    it('renders the two supporting texts only when it has them', async () => {
        const form = await mount(fixture);
        const element = group(form);

        expect(element.renderRoot.querySelector('.help'), 'nothing to say').toBeNull();
        expect(element.renderRoot.querySelector('.error')).toBeNull();

        element.help = 'Change it any time.';
        element.error = 'Pick one.';
        await element.updateComplete;

        expect(part(element, 'help').textContent).toBe('Change it any time.');
        expect(part(element, 'error').textContent).toBe('Pick one.');

        element.help = '';
        element.error = '';
        await element.updateComplete;

        expect(element.renderRoot.querySelector('.help'), 'and gone again').toBeNull();
        expect(element.renderRoot.querySelector('.error')).toBeNull();
    });

    it('draws nothing for the declarations themselves', async () => {
        const form = await mount(fixture);

        expect(choice(form, 'free').getBoundingClientRect().height).toBe(0);
        expect(getComputedStyle(choice(form, 'free')).display).toBe('none');
    });

    it('announces the orientation it draws, so the two cannot disagree', async () => {
        const form = await mount(fixture);

        expect(part(group(form), 'options').getAttribute('aria-orientation')).toBe('vertical');

        group(form).orientation = 'horizontal';
        await group(form).updateComplete;

        expect(part(group(form), 'options').getAttribute('aria-orientation')).toBe('horizontal');
        expect(getComputedStyle(part(group(form), 'options')).flexDirection).toBe('row');
    });

    it('starts with nothing written on it, which no fixture here ever shows', async () => {
        const form = await mount('<ui-radio-group></ui-radio-group>');
        const element = group(form);

        expect(element.label, 'no label until a host writes one').toBe('');
        expect(part(element, 'label').textContent).toBe('');
        expect(element.name).toBe('');
        expect(element.value, 'the choice in force is the declared one, not a string').toBe('');
        expect(element.required).toBe(false);
        expect(element.disabled).toBe(false);
        expect(element.orientation).toBe('vertical');
        expect(controls(form), 'and no controls, having no choices').toEqual([]);
    });

    it('reflects what a host would style or read back, and not the choice in force', async () => {
        const form = await mount(fixture);
        const element = group(form);

        element.label = 'Tier';
        element.help = 'Change it any time.';
        element.error = 'Nope.';
        element.name = 'tier';
        element.value = 'pro';
        element.orientation = 'horizontal';
        element.required = true;
        element.disabled = true;
        await element.updateComplete;

        expect(element.getAttribute('label')).toBe('Tier');
        expect(element.getAttribute('help')).toBe('Change it any time.');
        expect(element.getAttribute('error')).toBe('Nope.');
        expect(element.getAttribute('name')).toBe('tier');
        expect(element.getAttribute('orientation')).toBe('horizontal');
        expect(element.hasAttribute('required')).toBe(true);
        expect(element.hasAttribute('disabled')).toBe(true);
        // The choice in force is state rather than a default, the way a native control's
        // `checked` IDL attribute is — so a reset has somewhere to return to.
        expect(element.hasAttribute('value'), 'value is the state, not the default').toBe(false);
    });

    it('fills the line it is given', async () => {
        const form = await mount(fixture);

        expect(getComputedStyle(group(form)).display).toBe('block');
    });
});

/**
 * The choices, which are declarations rather than controls.
 *
 * The group renders the radios because a `role="radiogroup"`, the name pointing at it and
 * the controls it contains have to share one tree scope. So `<ui-radio>` says what a choice
 * is and shows nothing, the way `<ui-option>` does for `<ui-select>`.
 */
describe('the choices', () => {
    it('become the controls the platform needs, in the order written', async () => {
        const form = await mount(fixture);

        expect(
            controls(form).map(
                (control) => `${control.value}:${labelOf(control).textContent.trim()}`,
            ),
        ).toEqual(['free:Free', 'pro:Pro', 'max:Max']);
    });

    it('start on the one declared checked, and on none where there is none', async () => {
        const declared = await mount(`
            <ui-radio-group label="Plan" name="plan">
                <ui-radio value="free">Free</ui-radio>
                <ui-radio value="pro" checked>Pro</ui-radio>
            </ui-radio-group>
        `);

        expect(controls(declared).map((control) => control.checked)).toEqual([false, true]);

        const bare = await mount(fixture);

        // A radio group differs from a drop-down exactly here: it has an empty state, so
        // there is no first-choice fallback to make.
        expect(
            controls(bare).some((control) => control.checked),
            'nothing declared',
        ).toBe(false);
    });

    it('carry a change written as a property, which no observer could see', async () => {
        // A `<option>` or an `<input>` the host wrote is somebody else's element, and a
        // property write on one is not something a MutationObserver reports. These are this
        // package's own elements, so the property is reactive.
        const form = await mount(fixture);

        choice(form, 'max').checked = true;
        await settled(group(form));

        expect(controls(form)[2]?.checked).toBe(true);
    });

    it('carry their text through the slot they render, so a re-wording lands', async () => {
        // The declaration renders a <slot> and listens to it, and that is the whole report a
        // re-wording makes: text is not a reactive property, so nothing else fires.
        const form = await mount(fixture);

        choice(form, 'pro').textContent = 'Professional';
        await settled(group(form));

        expect(controls(form).map((control) => labelOf(control).textContent.trim())).toEqual([
            'Free',
            'Professional',
            'Max',
        ]);
    });

    it('carry one disabled option, the rest of the set staying live', async () => {
        const form = await mount(`
            <ui-radio-group label="Plan" name="plan">
                <ui-radio value="free">Free</ui-radio>
                <ui-radio value="pro" disabled>Pro</ui-radio>
            </ui-radio-group>
        `);

        expect(controls(form).map((control) => control.disabled)).toEqual([false, true]);
    });

    it('report arriving and leaving through the slot they sit in', async () => {
        const form = await mount(fixture);

        choice(form, 'free').remove();
        await settled(group(form));

        expect(controls(form).map((control) => control.value)).toEqual(['pro', 'max']);

        const added = document.createElement('ui-radio');
        added.value = 'team';
        added.textContent = 'Team';
        group(form).append(added);
        await settled(group(form));

        expect(controls(form).map((control) => control.value)).toEqual(['pro', 'max', 'team']);
    });

    it('leave the set empty when there are none', async () => {
        const form = await mount('<ui-radio-group label="Plan" name="plan"></ui-radio-group>');

        expect(controls(form)).toEqual([]);
        expect([...new FormData(form)], 'an empty choice is still an entry').toEqual([
            ['plan', ''],
        ]);
    });

    it('ignore anything that is not a choice', async () => {
        const form = await mount(`
            <ui-radio-group label="Plan" name="plan">
                <span>not a choice</span>
                <ui-radio value="free">Free</ui-radio>
            </ui-radio-group>
        `);

        expect(controls(form).map((control) => control.value)).toEqual(['free']);
    });

    it('reflect what a host writes, so a stylesheet and a reader both see it', async () => {
        const form = await mount(fixture);
        const option = choice(form, 'free');

        option.value = 'starter';
        option.checked = true;
        option.disabled = true;
        await settled(group(form));

        expect(option.getAttribute('value')).toBe('starter');
        expect(option.hasAttribute('checked')).toBe(true);
        expect(option.hasAttribute('disabled')).toBe(true);
    });

    it('start empty, so an undeclared choice declares nothing', () => {
        const option = document.createElement('ui-radio');

        expect(option.value).toBe('');
        expect(option.checked).toBe(false);
        expect(option.disabled).toBe(false);
    });
});

/**
 * The element joins the form, because the controls cannot: an `<input>` in a shadow root
 * has no form owner. Everything here is `ElementInternals` paying that back.
 */
describe('the form, which the element joins in the place of the controls', () => {
    it('submits the choice in force', async () => {
        const form = await mount(fixture);

        expect([...new FormData(form)], 'nothing chosen yet').toEqual([['plan', '']]);

        group(form).value = 'pro';
        await group(form).updateComplete;

        expect([...new FormData(form)]).toEqual([['plan', 'pro']]);
    });

    it('takes the name from a property, because a form reads the attribute', async () => {
        const form = await mount(`
            <ui-radio-group label="Plan"><ui-radio value="free" checked>Free</ui-radio></ui-radio-group>
        `);
        group(form).name = 'plan';
        await group(form).updateComplete;

        expect([...new FormData(form)]).toEqual([['plan', 'free']]);
    });

    it('submits nothing while disabled, and refuses every option', async () => {
        const form = await mount(`
            <ui-radio-group label="Plan" name="plan" disabled>
                <ui-radio value="free" checked>Free</ui-radio>
            </ui-radio-group>
        `);

        expect([...new FormData(form)]).toEqual([]);
        expect(radio(form).disabled, 'one attribute, not one per option').toBe(true);
    });

    it('knows the form it is in', async () => {
        const form = await mount(fixture);

        expect(group(form).form).toBe(form);
    });

    it('resets to the choice the declarations name', async () => {
        const form = await mount(`
            <ui-radio-group label="Plan" name="plan">
                <ui-radio value="free">Free</ui-radio>
                <ui-radio value="pro" checked>Pro</ui-radio>
            </ui-radio-group>
        `);
        group(form).value = 'free';
        await group(form).updateComplete;

        expect(controls(form)[0]?.checked).toBe(true);

        form.reset();
        await group(form).updateComplete;

        expect(controls(form)[1]?.checked, 'back to the declared default').toBe(true);
        // Empty rather than 'pro': the property means *the declared default*, and a reset
        // that wrote the resolved choice back would freeze it against a later declaration.
        expect(group(form).value, 'and the property is empty again').toBe('');
    });

    it('is disabled by a fieldset above it and enabled with it again, its own attribute untouched', async () => {
        const form = await mount(`
            <fieldset disabled>
                <ui-radio-group label="Plan" name="plan">
                    <ui-radio value="free" checked>Free</ui-radio>
                    <ui-radio value="pro">Pro</ui-radio>
                </ui-radio-group>
            </fieldset>
        `);
        const element = group(form);
        const refusing = (): boolean[] => controls(form).map((control) => control.disabled);
        element.style.setProperty('--ui-color-text-muted', 'rgb(1, 2, 3)');

        expect(refusing(), 'every control refuses interaction').toEqual([true, true]);
        expect(element.matches(':disabled'), 'the platform holds it disabled').toBe(true);
        expect(element.disabled, 'its own state stays its own, as on a native one').toBe(false);
        expect(element.hasAttribute('disabled'), 'and so does the attribute').toBe(false);
        expect(getComputedStyle(part(element, 'label')).color, 'muted').toBe('rgb(1, 2, 3)');
        expect([...new FormData(form)], 'nothing submitted').toEqual([]);

        fieldset(form).disabled = false;
        await element.updateComplete;

        expect(refusing(), 'enabled again').toEqual([false, false]);
        expect(getComputedStyle(part(element, 'label')).color, 'no more').not.toBe('rgb(1, 2, 3)');
        expect([...new FormData(form)], 'and submitted').toEqual([['plan', 'free']]);

        fieldset(form).disabled = true;
        await element.updateComplete;

        expect(refusing(), 'and disabled again').toEqual([true, true]);
    });

    it('stays disabled by its own attribute through a fieldset disabled and enabled', async () => {
        const form = await mount(`<fieldset>${fixture}</fieldset>`);
        const element = group(form);

        element.disabled = true;
        await element.updateComplete;

        expect(radio(form).disabled, 'in the update a script started').toBe(true);

        fieldset(form).disabled = true;
        await element.updateComplete;
        fieldset(form).disabled = false;
        await element.updateComplete;

        expect(element.hasAttribute('disabled'), 'the attribute it was given').toBe(true);
        expect(radio(form).disabled, 'and the controls refusing').toBe(true);

        element.disabled = false;
        await element.updateComplete;

        expect(radio(form).disabled, 'until it is enabled itself').toBe(false);
    });

    it('restores what a back-navigation hands back, where it saved that itself', async () => {
        const form = await mount(fixture);

        group(form).formStateRestoreCallback(kept(group(form), 'max'));
        await group(form).updateComplete;

        expect(controls(form)[2]?.checked).toBe(true);

        group(form).formStateRestoreCallback(kept(group(form), ''));
        await group(form).updateComplete;

        expect(
            controls(form).some((control) => control.checked),
            'back to nothing',
        ).toBe(false);
        expect(group(form).value, 'by emptying the property, not by naming a choice').toBe('');
    });

    it('saves the choice made as its state, and none where none was, which it submits all the same', async () => {
        const form = await mount(`
            <ui-radio-group label="Plan" name="plan">
                <ui-radio value="free">Free</ui-radio>
                <ui-radio value="pro" checked>Pro</ui-radio>
            </ui-radio-group>
        `);
        const saving = vi.spyOn(ElementInternals.prototype, 'setFormValue');

        group(form).value = 'free';
        await group(form).updateComplete;
        const chosen: unknown = saving.mock.lastCall?.[1];
        group(form).value = '';
        await group(form).updateComplete;
        const none: unknown = saving.mock.lastCall?.[1];
        saving.mockRestore();

        expect([...new FormData(form)], 'the declared one submitted').toEqual([['plan', 'pro']]);

        group(form).formStateRestoreCallback(chosen);
        await group(form).updateComplete;

        expect(group(form).value).toBe('free');

        group(form).formStateRestoreCallback(none);
        await group(form).updateComplete;

        expect(group(form).value, 'a choice nobody made stays unmade').toBe('');
    });

    it('refuses a state another element saved, which Firefox hands over', async () => {
        const form = await mount(fixture);

        for (const [which, state] of [
            [
                'another kind of field, of the same name',
                kept({ localName: 'ui-switch', name: 'plan' }, 'true'),
            ],
            [
                'the same kind, of another name',
                kept({ localName: 'ui-radio-group', name: 'tier' }, 'max'),
            ],
            ['the bare value an older version saved', 'max'],
            ['nothing at all', null],
            ['no text, as some other element may save', new FormData()],
        ] as const) {
            group(form).formStateRestoreCallback(state);
            await group(form).updateComplete;

            expect(group(form).value, which).toBe('');
        }
    });

    it('mirrors a choice made by hand, and re-dispatches the change', async () => {
        // `change` is non-composed, so the one a control fires stops at the shadow boundary
        // and a host listening on the tag would hear nothing.
        const form = await mount(fixture);
        const heard: (EventTarget | null)[] = [];

        form.addEventListener('change', (event) => heard.push(event.target));

        radio(form).click();
        await group(form).updateComplete;

        expect(group(form).value, 'mirrored back into the property').toBe('free');
        expect(heard, 'retargeted to the element').toEqual([group(form)]);
    });
});

describe('the validity', () => {
    it('is missing while a required set has no choice made', async () => {
        const form = await mount(`
            <ui-radio-group label="Plan" name="plan" required>
                <ui-radio value="free">Free</ui-radio>
                <ui-radio value="pro">Pro</ui-radio>
            </ui-radio-group>
        `);

        // The platform computes it: `required` on the rendered radios makes the set
        // required, and the group hands the whole ValidityState over rather than deciding.
        expect(group(form).validity.valueMissing).toBe(true);
        expect(group(form).validationMessage, 'with the engine own words').not.toBe('');

        group(form).value = 'pro';
        await group(form).updateComplete;

        expect(group(form).validity.valid).toBe(true);
        expect(group(form).validationMessage).toBe('');
    });

    it('takes the message the host wrote, which wins over the platform', async () => {
        const form = await mount(fixture);

        group(form).error = 'Pick a plan.';
        await group(form).updateComplete;

        expect(group(form).validity.customError).toBe(true);
        expect(group(form).validationMessage).toBe('Pick a plan.');

        group(form).error = '';
        await group(form).updateComplete;

        expect(group(form).validity.valid).toBe(true);
    });

    it('has nothing to validate when it has no choices', async () => {
        const form = await mount(
            '<ui-radio-group label="Plan" name="plan" required></ui-radio-group>',
        );

        expect(group(form).validity.valid, 'an empty set is not an invalid one').toBe(true);

        // And it is *cleared* rather than never written, which is the half a fresh element
        // cannot show: a set that was invalid and then lost its choices has nothing left to
        // be invalid about.
        const emptied = await mount(`
            <ui-radio-group label="Plan" name="plan" required>
                <ui-radio value="free">Free</ui-radio>
            </ui-radio-group>
        `);

        expect(group(emptied).validity.valueMissing, 'invalid to begin with').toBe(true);

        choice(emptied, 'free').remove();
        await settled(group(emptied));

        expect(group(emptied).validity.valid, 'and nothing to validate after').toBe(true);
    });

    it('delegates focus, so the browser can put the reader on a control', async () => {
        const form = await mount(`
            <ui-radio-group label="Plan" name="plan" required>
                <ui-radio value="free">Free</ui-radio>
            </ui-radio-group>
        `);

        expect(form.reportValidity()).toBe(false);
        expect(document.activeElement).toBe(group(form));
        expect(group(form).shadowRoot?.activeElement).toBe(radio(form));

        // And the plain call, which is the half `reportValidity()` does not measure: the
        // browser focuses the anchor `setValidity` was given whether or not focus is
        // delegated, so only `focus()` on the host tells the two apart.
        radio(form).blur();

        expect(document.activeElement, 'the focus is off it').not.toBe(group(form));

        group(form).focus();

        expect(document.activeElement, 'and back on it by hand').toBe(group(form));
        expect(group(form).shadowRoot?.activeElement).toBe(radio(form));
    });
});

/**
 * The claim this component is made of: the APG radio group pattern is the platform's, and
 * nothing here installs it. Measured rather than trusted — and measured in the arrangement
 * the controls are actually in, which is a shadow root with no form owner, where the group
 * is scoped by its tree.
 */
describe('the behaviour, which the platform already had', () => {
    it('writes no tabindex anywhere, because the roving one is not ours', async () => {
        const form = await mount(fixture);

        for (const control of controls(form)) {
            expect(control.hasAttribute('tabindex'), control.value).toBe(false);
        }

        expect(part(group(form), 'options').hasAttribute('tabindex')).toBe(false);
    });

    it('is one tab stop, not one per option', async () => {
        const form = await mount(`${fixture}<input type="text" name="after" />`);

        await userEvent.tab();

        expect(group(form).shadowRoot?.activeElement, 'the first option takes the focus').toBe(
            radio(form),
        );

        await userEvent.tab();

        expect(
            (document.activeElement as HTMLInputElement).name,
            'and the next tab leaves the set entirely',
        ).toBe('after');
    });

    it('enters at the selected option rather than at the first', async () => {
        const form = await mount(`
            <ui-radio-group label="Plan" name="plan">
                <ui-radio value="free">Free</ui-radio>
                <ui-radio value="pro" checked>Pro</ui-radio>
            </ui-radio-group>
        `);

        await userEvent.tab();

        expect(group(form).shadowRoot?.activeElement).toBe(controls(form)[1]);
    });

    it('moves and selects with the arrow keys, and wraps at the end', async () => {
        const form = await mount(fixture);
        const [free, pro, max] = controls(form);

        await userEvent.tab();
        await userEvent.keyboard('{ArrowDown}');

        expect(pro?.checked, 'selection moved with the focus').toBe(true);
        expect(group(form).value, 'and the property followed').toBe('pro');

        await userEvent.keyboard('{ArrowDown}');

        expect(max?.checked).toBe(true);

        await userEvent.keyboard('{ArrowDown}');

        expect(free?.checked, 'the set wraps').toBe(true);
    });

    it('swaps left and right under rtl, which a hand-rolled one has to remember to', async () => {
        const form = await mount(fixture);
        group(form).setAttribute('dir', 'rtl');
        await group(form).updateComplete;

        const [free, pro] = controls(form);

        free?.focus();
        free?.click();

        await userEvent.keyboard('{ArrowLeft}');

        expect(pro?.checked, 'left advances under rtl').toBe(true);

        await userEvent.keyboard('{ArrowRight}');

        expect(free?.checked, 'and right goes back').toBe(true);
    });

    it('scopes two sets apart, which a shared form owner does not', async () => {
        // The rendered controls all carry one internal name, and that is safe precisely
        // because a group with no form owner is scoped by its TREE: two elements are two
        // shadow roots, so they are two groups.
        const form = await mount(`${fixture}${fixture}`);
        const [first, second] = [...form.querySelectorAll('ui-radio-group')];

        if (first === undefined || second === undefined) {
            throw new Error('the fixture rendered fewer than two groups');
        }

        const controlsOf = (element: UiRadioGroup): HTMLInputElement[] => [
            ...element.renderRoot.querySelectorAll('input'),
        ];

        controlsOf(first)[0]?.click();
        controlsOf(second)[0]?.click();

        expect(controlsOf(first)[0]?.checked, 'the first kept its choice').toBe(true);
    });

    it('submits one value for the set, because they never stopped being native', async () => {
        const form = await mount(fixture);

        radio(form).click();
        await group(form).updateComplete;

        expect([...new FormData(form)]).toEqual([['plan', 'free']]);

        controls(form)[1]?.click();
        await group(form).updateComplete;

        expect([...new FormData(form)], 'one entry, not one per option').toEqual([['plan', 'pro']]);
    });
});

describe('the drawing', () => {
    it('stacks the options, spaced by the space token', async () => {
        const form = await mount(fixture);
        group(form).style.setProperty('--ui-space', '10px');

        const options = getComputedStyle(part(group(form), 'options'));

        expect(options.flexDirection).toBe('column');
        expect(options.rowGap).toBe('5px');
    });

    it('lays out in a row when asked, wrapping rather than overflowing', async () => {
        const form = await mount(fixture);
        group(form).style.setProperty('--ui-space', '10px');
        group(form).orientation = 'horizontal';
        await group(form).updateComplete;

        const options = getComputedStyle(part(group(form), 'options'));

        expect(options.flexDirection).toBe('row');
        expect(options.flexWrap).toBe('wrap');
        expect(options.columnGap, 'a row is spaced wider than a column').toBe('20px');
    });

    it('sets the control half a space from the text it belongs to', async () => {
        const form = await mount(fixture);
        group(form).style.setProperty('--ui-space', '10px');

        expect(getComputedStyle(part(group(form), 'option')).columnGap).toBe('5px');
    });

    it('drops the margin the user agent puts around a radio', async () => {
        const form = await mount(fixture);

        expect(getComputedStyle(radio(form)).margin).toBe('0px');
    });

    it('draws at the target-size floor, and holds it against a smaller space token', async () => {
        const form = await mount(fixture);

        expect(getComputedStyle(radio(form)).blockSize).toBe('24px');
        expect(getComputedStyle(radio(form)).inlineSize).toBe('24px');

        group(form).style.setProperty('--ui-space', '2px');

        expect(getComputedStyle(radio(form)).blockSize, 'the floor holds').toBe('24px');
    });

    it('grows with the space token above the floor', async () => {
        const form = await mount(fixture);
        group(form).style.setProperty('--ui-space', '16px');

        expect(getComputedStyle(radio(form)).blockSize).toBe('48px');
    });

    it('is a circle, which is what tells it from a checkbox before it is read', async () => {
        const form = await mount(fixture);

        expect(getComputedStyle(radio(form)).borderRadius).toBe('50%');
    });

    it('fills with the accent when selected', async () => {
        const form = await mount(fixture);
        withoutMotion(form);
        group(form).style.setProperty('--ui-color-accent', 'rgb(1, 2, 3)');

        radio(form).click();
        await group(form).updateComplete;

        const styles = getComputedStyle(radio(form));

        expect(styles.backgroundColor).toBe('rgb(1, 2, 3)');
        expect(styles.borderTopColor, 'the boundary disappears into the fill').toBe('rgb(1, 2, 3)');
    });

    it("takes its fill from the controls' own, which a theme may set apart from the surface", async () => {
        const form = await mount(fixture);
        withoutMotion(form);
        group(form).style.setProperty('--ui-color-surface-control', 'rgb(1, 2, 3)');

        expect(getComputedStyle(radio(form)).backgroundColor).toBe('rgb(1, 2, 3)');
    });

    it('paints the dot over the fill in the accent label, cut to its shape by a mask', async () => {
        const form = await mount(fixture);
        group(form).style.setProperty('--ui-color-accent-contrast', 'rgb(1, 2, 3)');

        radio(form).click();
        await group(form).updateComplete;

        const control = getComputedStyle(radio(form));
        const mark = getComputedStyle(radio(form), '::before');

        // Read back from the name it was written with, which is the whole difference from
        // the hole this used to be: a hole shows whatever the control sits on.
        expect(mark.backgroundColor, 'the accent label').toBe('rgb(1, 2, 3)');
        expect(mark.maskImage, 'a circle').toContain('radial-gradient');
        expect(mark.maskImage, 'and no picture freezes a colour').not.toContain('url(');
        // The width alone: a size given one value may be serialised with or without the
        // elided height, which `checkbox.test.ts` measured across two engine versions.
        expect(mark.maskSize.split(' ')[0], 'half the control').toBe('12px');
        expect(mark.maskPosition).toBe('50% 50%');
        expect(mark.width, 'centred on the whole control, border included').toBe(control.width);
        expect(control.maskImage, 'and the fill is whole').toBe('none');
    });

    it('paints no dot on a choice that is not selected', async () => {
        const form = await mount(fixture);

        expect(getComputedStyle(radio(form), '::before').content).toBe('none');
    });

    it('takes the typeface from the host, for everything it draws', async () => {
        const form = await mount(fixture);
        group(form).style.setProperty('--ui-font', 'Georgia');

        expect(getComputedStyle(part(group(form), 'label')).fontFamily).toBe('Georgia');
    });

    it('takes the boundary from the host', async () => {
        const form = await mount(fixture);
        withoutMotion(form);
        group(form).style.setProperty('--ui-color-border', 'rgb(1, 2, 3)');

        expect(getComputedStyle(radio(form)).borderTopColor).toBe('rgb(1, 2, 3)');
    });

    it('takes the label and the two supporting texts from their own tokens', async () => {
        const form = await mount(`
            <ui-radio-group label="Plan" name="plan" help="How." error="Nope.">
                <ui-radio value="free">Free</ui-radio>
            </ui-radio-group>
        `);
        const element = group(form);

        element.style.setProperty('--ui-color-text', 'rgb(4, 5, 6)');
        element.style.setProperty('--ui-color-danger', 'rgb(1, 2, 3)');
        element.style.setProperty('--ui-text-supporting', '19px');

        expect(getComputedStyle(part(element, 'label')).color, '--ui-color-text').toBe(
            'rgb(4, 5, 6)',
        );

        const message = getComputedStyle(part(element, 'error'));
        const help = getComputedStyle(part(element, 'help'));

        expect(message.color, '--ui-color-danger').toBe('rgb(1, 2, 3)');
        expect(message.fontSize, '--ui-text-supporting').toBe('19px');
        expect(help.color, '--ui-color-text').toBe('rgb(4, 5, 6)');
        expect(help.fontSize).toBe('19px');
    });

    it("takes an option's text from the text token, and mutes the one that is out", async () => {
        const form = await mount(`
            <ui-radio-group label="Plan" name="plan">
                <ui-radio value="free">Free</ui-radio>
                <ui-radio value="pro" disabled>Pro</ui-radio>
            </ui-radio-group>
        `);
        const element = group(form);

        element.style.setProperty('--ui-color-text', 'rgb(4, 5, 6)');
        element.style.setProperty('--ui-color-text-muted', 'rgb(1, 2, 3)');

        const options = [...element.renderRoot.querySelectorAll<HTMLElement>("[part='option']")];

        expect(options.map((option) => getComputedStyle(option).color)).toEqual([
            'rgb(4, 5, 6)',
            'rgb(1, 2, 3)',
        ]);
    });

    it('mutes the label while the whole set is unavailable', async () => {
        const form = await mount(`
            <ui-radio-group label="Plan" name="plan" disabled>
                <ui-radio value="free">Free</ui-radio>
            </ui-radio-group>
        `);
        group(form).style.setProperty('--ui-color-text-muted', 'rgb(1, 2, 3)');

        expect(getComputedStyle(part(group(form), 'label')).color).toBe('rgb(1, 2, 3)');
        expect(getComputedStyle(radio(form)).opacity).toBe('0.5');
    });

    it('stacks the frame half a space apart', async () => {
        const form = await mount(fixture);
        group(form).style.setProperty('--ui-space', '10px');

        expect(getComputedStyle(part(group(form), 'stack')).rowGap).toBe('5px');
    });

    it('keeps a visible focus ring — removing it is how a component stops being usable', () => {
        expect(styleText('ui-radio-group')).toContain('focus-visible');
        expect(styleText('ui-radio-group')).toContain('outline:');
        expect(styleText('ui-radio-group')).toContain('outline-offset:');
    });

    it('takes the focus ring colour from the host', async () => {
        const form = await mount(fixture);
        group(form).style.setProperty('--ui-color-focus', 'rgb(1, 2, 3)');

        await userEvent.tab();

        expect(document.activeElement, 'tab reached the element').toBe(group(form));
        expect(getComputedStyle(radio(form)).outlineColor).toBe('rgb(1, 2, 3)');
    });

    it('refuses a pointer it will do nothing with', async () => {
        const form = await mount(`
            <ui-radio-group label="Plan" name="plan">
                <ui-radio value="free" disabled>Free</ui-radio>
            </ui-radio-group>
        `);

        expect(getComputedStyle(radio(form)).cursor).toBe('not-allowed');
        expect(getComputedStyle(labelOf(radio(form))).cursor).toBe('not-allowed');
    });
});

/**
 * The two drawn boolean controls have to agree, and something compares them so that it
 * fails when they drift. `src/radio.ts` writes its own out rather than importing the
 * checkbox's, for the reason `src/select.ts` gives about the box it shares with the input.
 */
describe('the control, against the checkbox it has to match', () => {
    it('agrees on the size, the boundary, the fill and the cursor', async () => {
        const form = await mount(`
            ${fixture}
            <ui-checkbox label="The drawing this one has to match"></ui-checkbox>
        `);
        const drawn = getComputedStyle(radio(form));
        const box = getComputedStyle(checkbox(form));

        for (const property of [
            'appearance',
            'inlineSize',
            'blockSize',
            'backgroundColor',
            'borderTopWidth',
            'borderTopStyle',
            'borderTopColor',
            'transitionProperty',
            'transitionDuration',
        ] as const) {
            expect(drawn[property], property).toBe(box[property]);
        }
    });

    it('agrees on the accent it fills with, and on the focus ring', async () => {
        const form = await mount(`
            ${fixture}
            <ui-checkbox label="The drawing this one has to match" checked></ui-checkbox>
        `);
        withoutMotion(form);

        radio(form).click();
        await group(form).updateComplete;

        const drawn = getComputedStyle(radio(form));
        const box = getComputedStyle(checkbox(form));

        expect(drawn.backgroundColor).toBe(box.backgroundColor);
        expect(drawn.outlineColor).toBe(box.outlineColor);
    });

    it('differs on the shape, and only on the shape', async () => {
        const form = await mount(`
            ${fixture}
            <ui-checkbox label="The drawing this one has to differ from"></ui-checkbox>
        `);

        expect(getComputedStyle(radio(form)).borderRadius).not.toBe(
            getComputedStyle(checkbox(form)).borderRadius,
        );
    });
});

/**
 * A component that accepts interaction and shows no feedback is defective. Nothing here
 * restates a colour: the question a hover asks is *did it move*.
 */
describe('the interaction states', () => {
    it('answers a pointer while unselected, on the boundary', async () => {
        const form = await mount(fixture);
        withoutMotion(form);

        const resting = getComputedStyle(radio(form)).borderColor;

        await userEvent.hover(radio(form));

        expect(getComputedStyle(radio(form)).borderColor).not.toBe(resting);
    });

    it('answers a pointer while selected, on the fill, the boundary staying in it', async () => {
        const form = await mount(fixture);
        withoutMotion(form);

        radio(form).click();
        await group(form).updateComplete;

        const fill = getComputedStyle(radio(form)).backgroundColor;

        await userEvent.hover(radio(form));

        const hovered = getComputedStyle(radio(form));

        expect(hovered.backgroundColor).not.toBe(fill);

        // Not *did the boundary move* — it moves either way, because the unselected hover
        // rule is waiting underneath and is the more specific of the two left. What the
        // selected hover owes is that no outline comes back inside the fill.
        expect(hovered.borderTopColor, 'the boundary stays in the fill').toBe(
            hovered.backgroundColor,
        );
    });

    it.each([
        ['unselected', ''],
        ['selected', 'value="free"'],
    ])("keeps the set's error round a choice %s under the pointer", async (_what, value) => {
        const form = await mount(`
            <ui-radio-group label="Plan" name="plan" error="Choose again." ${value}>
                <ui-radio value="free">Free</ui-radio>
            </ui-radio-group>
        `);
        withoutMotion(form);

        await userEvent.hover(radio(form));

        expect(getComputedStyle(radio(form)).borderTopColor).toBe('rgb(185, 28, 28)');
    });

    it('ignores a pointer while disabled', async () => {
        const form = await mount(`
            <ui-radio-group label="Plan" name="plan" disabled>
                <ui-radio value="free">Free</ui-radio>
            </ui-radio-group>
        `);
        withoutMotion(form);

        const resting = getComputedStyle(radio(form)).borderColor;

        await userEvent.hover(radio(form));

        expect(getComputedStyle(radio(form)).borderColor).toBe(resting);
    });

    it('moves the boundary and the fill over the state duration, and nothing else', async () => {
        const form = await mount(fixture);
        const durations = getComputedStyle(radio(form)).transitionDuration.split(', ');

        expect(getComputedStyle(radio(form)).transitionProperty).toBe(
            'background-color, border-color',
        );
        expect(new Set(durations).size, 'one duration for both').toBe(1);
    });

    it('guards every interaction rule against the state that refuses it', () => {
        const sheet = styleText('ui-radio-group');

        for (const rule of sheet.split('}')) {
            if (rule.includes(':hover') && rule.includes('input')) {
                expect(rule, rule.trim().slice(0, 60)).toContain(':not(:disabled)');
            }
        }
    });
});

describe('in error', () => {
    it('paints every option from the one source the group rendered', async () => {
        const form = await mount(`
            <ui-radio-group label="Plan" name="plan" error="Pick one.">
                <ui-radio value="free">Free</ui-radio>
                <ui-radio value="pro">Pro</ui-radio>
            </ui-radio-group>
        `);
        withoutMotion(form);
        group(form).style.setProperty('--ui-color-danger', 'rgb(1, 2, 3)');

        for (const control of controls(form)) {
            expect(getComputedStyle(control).borderTopColor, control.value).toBe('rgb(1, 2, 3)');
        }
    });

    it('reads the state off the rendered aria-invalid, not a reflected attribute', () => {
        // Lit reflects an empty string default as an empty attribute, and an
        // attribute-presence selector matches every element. Measured on ui-checkbox.
        const sheet = styleText('ui-radio-group');

        expect(sheet).toContain("[aria-invalid='true']");
        expect(sheet, 'never :host([error])').not.toContain(':host([error])');
    });

    it('says it in words as well as in colour', async () => {
        const form = await mount(`
            <ui-radio-group label="Plan" name="plan" error="Pick one.">
                <ui-radio value="free">Free</ui-radio>
            </ui-radio-group>
        `);

        expect(part(group(form), 'error').textContent).toBe('Pick one.');
        expect(part(group(form), 'options').getAttribute('aria-describedby')).toContain('error');
    });
});

/**
 * The glow a theme lights a control with, drawn as src/checkbox.ts draws it: none until a
 * theme writes one, and lit in the control's own colour when a theme writes it in
 * `currentColor`.
 */
describe('the glow a theme lights', () => {
    const glow = '0 0 0 1px currentColor';

    it('lights nothing by default', async () => {
        const form = await mount(fixture);

        for (const control of controls(form)) {
            expect(getComputedStyle(control).boxShadow, control.value).toBe('none');
        }
    });

    it('lights every option in the accent', async () => {
        const form = await mount(fixture);

        group(form).style.setProperty('--ui-elevation-control', glow);
        group(form).style.setProperty('--ui-color-accent', 'rgb(1, 2, 3)');

        for (const control of controls(form)) {
            expect(getComputedStyle(control).boxShadow, control.value).toBe(
                'rgb(1, 2, 3) 0px 0px 0px 1px',
            );
        }
    });

    it('lights every option in the danger when the set is in error', async () => {
        const form = await mount(`
            <ui-radio-group label="Plan" name="plan" error="Pick one.">
                <ui-radio value="free">Free</ui-radio>
                <ui-radio value="pro">Pro</ui-radio>
            </ui-radio-group>
        `);

        group(form).style.setProperty('--ui-elevation-control', glow);
        group(form).style.setProperty('--ui-color-danger', 'rgb(4, 5, 6)');

        for (const control of controls(form)) {
            expect(getComputedStyle(control).boxShadow, control.value).toBe(
                'rgb(4, 5, 6) 0px 0px 0px 1px',
            );
        }
    });

    it('lights nothing that cannot be used', async () => {
        const form = await mount(`
            <ui-radio-group label="Plan" name="plan" disabled>
                <ui-radio value="free">Free</ui-radio>
            </ui-radio-group>
        `);

        group(form).style.setProperty('--ui-elevation-control', glow);

        expect(getComputedStyle(radio(form)).boxShadow).toBe('none');
    });
});

describe('under forced colors', () => {
    async function forcedColors(active: boolean): Promise<void> {
        await cdp().send('Emulation.setEmulatedMedia', {
            features: [{ name: 'forced-colors', value: active ? 'active' : 'none' }],
        });
    }

    afterEach(async () => {
        await forcedColors(false);
    });

    it('keeps selected and unselected apart', async () => {
        const form = await mount(fixture);
        withoutMotion(form);
        await forcedColors(true);

        expect(matchMedia('(forced-colors: active)').matches, 'the mode is on').toBe(true);

        const resting = getComputedStyle(radio(form)).backgroundColor;

        radio(form).click();
        await group(form).updateComplete;

        expect(getComputedStyle(radio(form)).backgroundColor).not.toBe(resting);
    });

    it('keeps the dot apart from the fill it sits on', async () => {
        const form = await mount(fixture);
        withoutMotion(form);

        radio(form).click();
        await group(form).updateComplete;
        await forcedColors(true);

        // HighlightText on Highlight, the pair the mode has for a selected thing. The
        // emulated palette makes HighlightText the same white an author colour is forced
        // to, so what this can read is the half that matters: the dot is not the fill.
        expect(getComputedStyle(radio(form), '::before').backgroundColor).not.toBe(
            getComputedStyle(radio(form)).backgroundColor,
        );
    });

    it('says unavailable with a colour rather than a veil, which is not forced', async () => {
        const form = await mount(`
            <ui-radio-group label="Plan" name="plan">
                <ui-radio value="free" disabled>Free</ui-radio>
            </ui-radio-group>
        `);
        await forcedColors(true);

        expect(getComputedStyle(radio(form)).opacity).toBe('1');
    });
});

/**
 * The stories are the playground, and mounting them here is what puts it behind the gate.
 * `expectAccessible` is called per state rather than once, because a horizontal group, a
 * disabled option and a group in error are different markup and each can fail on its own.
 */
/**
 * RFC 0006's handoff, on the last of the eight and the one whose control is a set. The
 * protocol is graded in `description.test.ts` and the composition in `src/description.ts`;
 * what these are about is that the group takes the sentence and each radio does not.
 */
/**
 * The check — RFC 0004's — under the default theme's taste: the dot popped in as the reader chooses.
 * What the mark plays is graded in `tests/check.test.ts`.
 */
describe("the check, under the default theme's taste", () => {
    it('pops the dot in on the choice the reader makes, and on none the group renders made', async () => {
        const style = document.createElement('style');
        style.textContent = tokenStyleSheet();
        document.body.append(style);

        const form = await mount(fixture.replace('value="free"', 'value="free" checked'));
        const [first, second] = controls(form);
        const marks = (control: HTMLInputElement | undefined): Animation[] =>
            control
                ?.getAnimations({ subtree: true })
                .filter(
                    (animation) =>
                        (animation.effect as KeyframeEffect).pseudoElement === '::before',
                ) ?? [];

        expect(marks(first), 'the choice it renders made').toEqual([]);

        if (second === undefined) {
            throw new Error('the group rendered one control');
        }

        await userEvent.click(second);

        expect(marks(second), 'the choice the reader made').toHaveLength(1);
        expect(marks(first), 'the one it left').toEqual([]);
    });
});

/**
 * The pointer, the focus and a form's moments on a radio — RFC 0004's — under the default theme's
 * taste, Matrix's in its place, and what Glass keeps of today's. What each effect draws is graded on
 * a control of the suite's own in `tests/effects.test.ts`; what these are about is that the group
 * draws it on its radios.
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

    it("takes a radio's darkening away under the pointer, for the hover colour in its fill and a raise, in a group with no choice", async () => {
        // A group with no choice leaves every radio indeterminate, which is not full.
        const form = await under(fixture);
        stilled(form);
        form.style.setProperty('--ui-color-border', 'rgb(1, 2, 3)');
        form.style.setProperty('--ui-color-hover', 'rgb(4, 5, 6)');
        const control = radio(form);

        await userEvent.hover(control);

        const styles = getComputedStyle(control);

        expect(styles.borderTopColor, 'the boundary at rest').toBe('rgb(1, 2, 3)');
        expect(styles.backgroundColor, 'the hover colour').toBe('rgb(4, 5, 6)');
        expect(getComputedStyle(control, '::after').boxShadow, 'raised').toBe(
            `${raised}, ${clear}, ${unlit}`,
        );
    });

    it('raises and lifts a radio at the focus', async () => {
        const form = await under(fixture);
        stilled(form);
        const control = radio(form);

        await userEvent.tab();

        expect(getComputedStyle(control, '::after').boxShadow, 'raised').toBe(
            `${clear}, ${raised}, ${unlit}`,
        );
        expect(getComputedStyle(control).translate, 'lifted').toBe('0px -2px');
    });

    it('glides the ring to a radio from the control before it, which hands it the flight', async () => {
        await under(`<ui-checkbox label="First"></ui-checkbox>${fixture}`);

        await userEvent.tab();
        await userEvent.tab();

        expect(aloft()).toBe(true);
    });

    it("gives the frame round a radio the control's own size and corners, which the edge's band takes", async () => {
        const form = await under(fixture);
        const control = radio(form);
        const frame = control.parentElement;

        if (frame === null) {
            throw new Error('the control has no frame');
        }

        const [own, round] = [getComputedStyle(control), getComputedStyle(frame)];

        expect([round.width, round.height, round.borderTopLeftRadius]).toEqual([
            own.width,
            own.height,
            own.borderTopLeftRadius,
        ]);
    });

    it("follows the pointer over a radio under Glass, Glass's edge reaching it over the default theme's none: its sheen, a band, no shadow and its boundary at rest", async () => {
        const form = await under(fixture, glass);
        form.style.setProperty('--ui-duration-state', '0s');
        form.style.setProperty('--ui-color-border', 'rgb(1, 2, 3)');
        const control = radio(form);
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
        expect(getComputedStyle(control).backgroundImage, 'its sheen').toMatch(
            /^radial-gradient\(64px at /,
        );
        expect(frame === null ? '' : getComputedStyle(frame, '::after').opacity, 'a band').toBe(
            '1',
        );
        expect(getComputedStyle(control, '::after').boxShadow, 'no shadow').toMatch(
            /^rgba\(0, 0, 0, 0\) 0px 0px 0px 0px, /,
        );
    });

    it("takes a radio's label to the accent at the focus, with a fifth of the text in it", async () => {
        const form = await under(fixture);
        stilled(form);
        form.style.setProperty('--ui-color-accent', 'rgb(0, 0, 255)');
        form.style.setProperty('--ui-color-text', 'rgb(0, 0, 0)');
        const text = radio(form).parentElement?.nextElementSibling ?? null;

        await userEvent.tab();

        // What the engine computes the mix to, on an element of the page.
        const probe = document.createElement('div');
        probe.style.color = 'color-mix(in oklab, rgb(0, 0, 255) 80%, rgb(0, 0, 0))';
        document.body.append(probe);

        expect(text === null ? null : getComputedStyle(text).color).toBe(
            getComputedStyle(probe).color,
        );
    });

    it('sends a band of the danger out from every radio of a set in error, and flashes each', async () => {
        const form = await under(fixture.replace('name="plan"', 'name="plan" error="Pick one."'));

        for (const control of controls(form)) {
            expect(getComputedStyle(control).animationName, control.value).toBe(
                'none, none, ui-pulse-danger, ui-flash, none',
            );
        }
    });

    it('tints a radio under the pointer under Matrix and glows it, its boundary at rest', async () => {
        const form = await under(fixture, matrix);
        stilled(form);
        form.style.setProperty('--ui-color-border', 'rgb(1, 2, 3)');
        form.style.setProperty('--ui-color-accent', 'rgb(10, 20, 30)');
        const control = radio(form);
        const resting = getComputedStyle(control).backgroundColor;

        await userEvent.hover(control);

        const styles = getComputedStyle(control);

        expect(styles.borderTopColor, 'the boundary at rest').toBe('rgb(1, 2, 3)');
        expect(styles.backgroundColor, 'tinted').not.toBe(resting);
        expect(getComputedStyle(control, '::after').boxShadow, 'glowing').toBe(
            `color(srgb 0.0392157 0.0784314 0.117647 / 0.5) 0px 0px 12px 2px, ${clear}, ${unlit}`,
        );
    });

    it('takes the hover colour into a radio at the focus under Matrix, bursts light round it and glows its label', async () => {
        const form = await under(fixture, matrix);
        stilled(form);
        form.style.setProperty('--ui-color-hover', 'rgb(4, 5, 6)');
        const control = radio(form);

        await userEvent.tab();

        const styles = getComputedStyle(control);

        expect(styles.backgroundColor, 'the hover colour').toBe('rgb(4, 5, 6)');
        expect(styles.animationName, 'the burst').toBe('ui-burst, none, none, none, none');
        const label = control.parentElement?.nextElementSibling ?? null;

        expect(label === null ? null : getComputedStyle(label).textShadow, 'the label').toMatch(
            / 0px 0px 8px$/,
        );
    });

    it('gives the ring of a radio asked for none to what the focus holds in it or under it, or bursts round it', async () => {
        const form = await under(fixture);
        form.style.setProperty('--ui-motion-focus-ring', 'none');
        form.style.setProperty('--ui-motion-focus-shadow', 'none');
        const styles = getComputedStyle(radio(form));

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
    });

    it('glitches the ring onto a radio under Matrix, which hands it the flight', async () => {
        await under(fixture, matrix);

        await userEvent.tab();

        expect(aloft()).toBe(true);
    });

    it('holds a light inside a radio at the focus under Glass, sweeps the sheen under its dot, and does not lift it', async () => {
        const form = await under(fixture, glass);
        stilled(form);
        const control = radio(form);

        await userEvent.tab();

        expect(getComputedStyle(control, '::after').boxShadow, 'the inner light').toContain(
            '0px 0px 0px 1px inset',
        );
        expect(getComputedStyle(control).animationName, 'the sheen').toBe(
            'none, ui-shimmer, none, none, none',
        );
        expect(getComputedStyle(control).translate, 'not lifted').toBe('none');
    });

    it('refocuses the ring onto a radio under Glass, which hands it the flight', async () => {
        await under(fixture, glass);

        await userEvent.tab();

        expect(aloft()).toBe(true);
    });

    it('holds a light of the danger round every radio of a set in error under Glass, and flashes each', async () => {
        const form = await under(
            fixture.replace('name="plan"', 'name="plan" error="Pick one."'),
            glass,
        );
        stilled(form);

        for (const control of controls(form)) {
            expect(getComputedStyle(control, '::after').boxShadow, control.value).toMatch(
                / 0px 0px 12px 2px$/,
            );
            expect(getComputedStyle(control).animationName, control.value).toBe(
                'none, none, none, ui-flash, none',
            );
        }
    });

    it('splits every radio of a set in error under Matrix, and flashes none', async () => {
        const form = await under(
            fixture.replace('name="plan"', 'name="plan" error="Pick one."'),
            matrix,
        );

        for (const control of controls(form)) {
            expect(getComputedStyle(control).animationName, control.value).toBe(
                'none, none, ui-split, none, none',
            );
        }
    });
});

describe('the description a tooltip hands over', () => {
    /** Dispatches the handoff the way `<ui-tooltip>` does, and reports whether it was taken. */
    function hand(element: UiRadioGroup, detail: unknown): boolean {
        return !element.dispatchEvent(new CustomEvent('ui-describe', { detail, cancelable: true }));
    }

    /** The clipped node the group's `aria-describedby` has to resolve to. */
    function carrier(element: UiRadioGroup): HTMLElement | null {
        return element.renderRoot.querySelector<HTMLElement>('#description');
    }

    const sentence = 'You can change it whenever you like.';

    it('describes the group, and announces the three in the order a reader needs', async () => {
        const form = await mount(fixture);
        const element = group(form);

        element.help = 'Change it any time.';
        await settled(element);

        expect(part(element, 'options').getAttribute('aria-describedby'), 'the help').toBe('help');

        expect(hand(element, sentence), 'taken').toBe(true);
        await settled(element);

        expect(part(element, 'options').getAttribute('aria-describedby')).toBe('help description');

        element.error = 'Pick one.';
        await settled(element);

        expect(part(element, 'options').getAttribute('aria-describedby')).toBe(
            'error help description',
        );
        expect(carrier(element)?.textContent).toBe(sentence);
    });

    it('describes the set rather than each choice in it', async () => {
        // The description is about the question, and the group is the node the label and
        // the message already point at. Per radio it would be read three times over.
        const form = await mount(fixture);
        const element = group(form);

        hand(element, sentence);
        await settled(element);

        for (const control of controls(form)) {
            expect(control.hasAttribute('aria-describedby'), control.value).toBe(false);
        }
    });

    it('takes the description away when the sentence is withdrawn', async () => {
        const form = await mount(fixture);
        const element = group(form);

        hand(element, sentence);
        await settled(element);

        expect(hand(element, ''), 'the withdrawal is taken too').toBe(true);
        await settled(element);

        expect(part(element, 'options').hasAttribute('aria-describedby')).toBe(false);
        expect(carrier(element)).toBeNull();
    });

    it('leaves a payload that is not a sentence unclaimed', async () => {
        const form = await mount(fixture);
        const element = group(form);

        expect(hand(element, 42)).toBe(false);
        await settled(element);

        expect(part(element, 'options').hasAttribute('aria-describedby')).toBe(false);
    });

    it('arrives from a real tooltip, and is not painted beside the tip', async () => {
        const form = await mount(`
            <ui-tooltip>
                <ui-radio-group label="Plan" name="plan">
                    <ui-radio value="free">Free</ui-radio>
                    <ui-radio value="pro">Pro</ui-radio>
                </ui-radio-group>
                <span slot="tip">You can change it whenever you like.</span>
            </ui-tooltip>
        `);
        const element = group(form);

        expect(part(element, 'options').getAttribute('aria-describedby')).toBe('description');

        const clip = carrier(element)?.getBoundingClientRect();

        expect(clip?.width, 'the tip is already showing it').toBeLessThanOrEqual(1);

        await expectAccessible(form);
    });
});

/** What a token computes to on `property`, so an assertion names the token rather than its value. */
function resolved(token: Token | DerivedToken, property = 'color'): string {
    const probe = document.createElement('div');

    probe.style.setProperty(property, String(reference(token)));
    document.body.append(probe);

    try {
        return getComputedStyle(probe).getPropertyValue(property);
    } finally {
        probe.remove();
    }
}

/** The choices of a set, each with a description, under `attributes` on the group. */
function described(attributes = ''): string {
    return `
        <ui-radio-group label="Plan" name="plan" ${attributes}>
            <ui-radio value="free" description="One project.">Free</ui-radio>
            <ui-radio value="pro" description="Unlimited projects.">Pro</ui-radio>
            <ui-radio value="max">Max</ui-radio>
        </ui-radio-group>
    `;
}

/** The option a control is drawn in, which is its label. */
function cards(form: HTMLFormElement): HTMLLabelElement[] {
    return controls(form).map(labelOf);
}

/** The description drawn for a control, by the reference its control carries. */
function descriptionOf(control: HTMLInputElement): HTMLElement | null {
    const id = control.getAttribute('aria-describedby');
    const root = control.getRootNode() as ShadowRoot;

    return id === null ? null : root.getElementById(id);
}

describe('a description for each choice', () => {
    it('draws it under the text of its choice, from where the text starts, and describes the control with it', async () => {
        const form = await mount(described());
        const [free] = controls(form);

        if (free === undefined) {
            throw new Error('no control');
        }

        const description = descriptionOf(free);
        const text = labelOf(free).querySelector('[part="option-label"]');

        expect(description?.textContent, 'its text').toBe('One project.');
        expect(description?.getAttribute('aria-hidden'), 'out of the name').toBe('true');
        expect(labelOf(free).contains(description), 'in the label, which a click chooses').toBe(
            true,
        );
        expect(description?.getBoundingClientRect().left, 'from where the text starts').toBeCloseTo(
            text?.getBoundingClientRect().left ?? Number.NaN,
            0,
        );
        expect(
            (description?.getBoundingClientRect().top ?? 0) >=
                (text?.getBoundingClientRect().bottom ?? Number.POSITIVE_INFINITY) - 1,
            'under it',
        ).toBe(true);
    });

    it('draws it in the muted text at the supporting size', async () => {
        const form = await mount(described());
        const description = descriptionOf(radio(form));

        if (description === null) {
            throw new Error('no description');
        }

        group(form).style.setProperty('--ui-text-supporting', '13px');

        expect(getComputedStyle(description).color).toBe(resolved('--ui-color-text-muted'));
        expect(getComputedStyle(description).fontSize).toBe('13px');
    });

    it('spaces a description from its text by a quarter of the space', async () => {
        const form = await mount(described());

        group(form).style.setProperty('--ui-space', '16px');

        expect(getComputedStyle(labelOf(radio(form))).rowGap).toBe('4px');
    });

    it('gives each description an id of its own, which its own control names', async () => {
        const form = await mount(described());
        const [free, pro] = controls(form);

        expect(free?.getAttribute('aria-describedby')).not.toBe(
            pro?.getAttribute('aria-describedby'),
        );
        expect(pro === undefined ? '' : descriptionOf(pro)?.textContent).toBe(
            'Unlimited projects.',
        );
    });

    it('draws none and describes nothing for a choice without one', async () => {
        const form = await mount(described());
        const max = controls(form)[2];

        expect(max?.hasAttribute('aria-describedby')).toBe(false);
        expect(max === undefined ? null : labelOf(max).querySelector('.description')).toBeNull();
    });

    it('follows a description as it changes, and takes it away as it goes', async () => {
        const form = await mount(described());
        const free = choice(form, 'free');

        free.description = 'Two projects.';
        await settled(group(form));

        expect(descriptionOf(radio(form))?.textContent).toBe('Two projects.');

        free.description = '';
        await settled(group(form));

        expect(radio(form).hasAttribute('aria-describedby'), 'no reference').toBe(false);
        expect(labelOf(radio(form)).querySelector('.description'), 'no text').toBeNull();
    });

    it('reflects description, and takes it from the attribute', async () => {
        const form = await mount(described());
        const max = choice(form, 'max');

        max.description = 'Everything.';
        await max.updateComplete;

        expect(max.getAttribute('description')).toBe('Everything.');

        max.setAttribute('description', 'All of it.');

        expect(max.description).toBe('All of it.');
    });

    it('chooses its choice when the description is clicked', async () => {
        const form = await mount(described());
        const description = descriptionOf(radio(form));

        description?.click();
        await settled(group(form));

        expect(group(form).value).toBe('free');
    });
});

describe('drawn as cards', () => {
    /** The radius each corner of an option draws, from the top left clockwise. */
    function corners(option: Element): string[] {
        const style = getComputedStyle(option);

        return [
            style.borderTopLeftRadius,
            style.borderTopRightRadius,
            style.borderBottomRightRadius,
            style.borderBottomLeftRadius,
        ];
    }

    it('draws radios, as it always did, until it is told to draw cards', async () => {
        const form = await mount(described());

        expect(group(form).variant).toBe('radios');
        expect(group(form).getAttribute('variant'), 'reflected').toBe('radios');

        const option = getComputedStyle(cards(form)[0] ?? document.body);

        expect([option.paddingTop, option.borderTopWidth]).toEqual(['0px', '0px']);
    });

    it('draws a card larger than a radio and its text, on a control fill and edge', async () => {
        const form = await mount(described('variant="cards"'));

        group(form).style.setProperty('--ui-space', '10px');

        const option = getComputedStyle(cards(form)[0] ?? document.body);

        expect(option.paddingTop, 'larger').toBe('15px');
        expect(option.backgroundColor, 'on a control fill').toBe(
            resolved('--ui-color-surface-control', 'background-color'),
        );
        expect([option.borderTopWidth, option.borderTopColor], 'edged as a control').toEqual([
            '1px',
            resolved('--ui-color-border'),
        ]);
    });

    it('spaces the description in a card from its text by a quarter of the space', async () => {
        const form = await mount(described('variant="cards"'));

        group(form).style.setProperty('--ui-space', '20px');

        expect(getComputedStyle(cards(form)[0] ?? document.body).rowGap).toBe('5px');
    });

    it("eases a card's fill and edge over a state's step, each its own time and curve", async () => {
        const form = await mount(described('variant="cards"'));

        group(form).style.setProperty('--ui-duration-state', '123ms');
        group(form).style.setProperty('--ui-easing-state', 'steps(3)');

        const option = getComputedStyle(cards(form)[0] ?? document.body);

        expect(option.transitionProperty).toBe('background-color, border-color');
        expect(option.transitionDuration).toBe('0.123s, 0.123s');
        expect(option.transitionTimingFunction).toBe('steps(3), steps(3)');
    });

    it('joins the cards in a column, each edge they share drawn once and the corners they share squared', async () => {
        const form = await mount(described('variant="cards"'));

        group(form).style.setProperty('--ui-radius', '9px');

        const [first, second, third] = cards(form);

        if (first === undefined || second === undefined || third === undefined) {
            throw new Error('three cards');
        }

        expect(second.getBoundingClientRect().top, 'one edge between them').toBeCloseTo(
            first.getBoundingClientRect().bottom - 1,
            0,
        );
        expect(corners(first)).toEqual(['9px', '9px', '0px', '0px']);
        expect(corners(second)).toEqual(['0px', '0px', '0px', '0px']);
        expect(corners(third)).toEqual(['0px', '0px', '9px', '9px']);
    });

    it.each([
        ['left to right, the first at the left', 'ltr'],
        ['right to left, the first at the right', 'rtl'],
    ] as const)('joins the cards in a row, each as wide as the next, %s', async (_, direction) => {
        const form = await mount(
            `<div dir="${direction}" style="inline-size: 30rem">${described('variant="cards" orientation="horizontal"')}</div>`,
        );

        group(form).style.setProperty('--ui-radius', '9px');

        const [first, second, third] = cards(form);

        if (first === undefined || second === undefined || third === undefined) {
            throw new Error('three cards');
        }

        const [one, two] = [first.getBoundingClientRect(), second.getBoundingClientRect()];

        expect(two.width, 'as wide').toBeCloseTo(one.width, 0);
        expect(two.top, 'in one row').toBeCloseTo(one.top, 0);

        if (direction === 'ltr') {
            expect(two.left, 'one edge between them').toBeCloseTo(one.right - 1, 0);
            expect(corners(first)).toEqual(['9px', '0px', '0px', '9px']);
            expect(corners(third)).toEqual(['0px', '9px', '9px', '0px']);
        } else {
            expect(two.right, 'one edge between them').toBeCloseTo(one.left + 1, 0);
            expect(corners(first)).toEqual(['0px', '9px', '9px', '0px']);
            expect(corners(third)).toEqual(['9px', '0px', '0px', '9px']);
        }

        expect(corners(second), 'the middle one squared').toEqual(['0px', '0px', '0px', '0px']);
    });

    it('keeps a row of cards in one row', async () => {
        const form = await mount(
            `<div style="inline-size: 12rem">${described('variant="cards" orientation="horizontal"')}</div>`,
        );
        const tops = cards(form).map((option) => Math.round(option.getBoundingClientRect().top));

        expect(new Set(tops).size).toBe(1);
    });

    it('draws the card chosen in the selected names, edged in the accent and over its neighbours', async () => {
        const form = await mount(described('variant="cards" value="pro"'));

        withoutMotion(form);

        const [free, pro] = cards(form);
        const chosen = getComputedStyle(pro ?? document.body);
        const selected = resolved('--ui-color-selected', 'background-color');

        expect(chosen.backgroundImage, 'the selected fill').toBe(
            `linear-gradient(${selected}, ${selected})`,
        );
        expect(chosen.color, 'its label').toBe(resolved('--ui-color-selected-contrast'));
        expect(chosen.borderTopColor, 'edged in the accent').toBe(resolved('--ui-color-accent'));
        expect(chosen.zIndex, 'over its neighbours').toBe('1');
        expect(
            getComputedStyle(pro?.querySelector('.description') ?? document.body).color,
            'its description in the same label',
        ).toBe(resolved('--ui-color-selected-contrast'));
        expect(getComputedStyle(free ?? document.body).backgroundImage, 'the others').toBe('none');
    });

    it('edges an unchosen card in the text under the pointer, over its neighbours, and moves a chosen fill', async () => {
        const form = await mount(described('variant="cards" value="pro"'));

        withoutMotion(form);

        const [free, pro] = cards(form);

        if (free === undefined || pro === undefined) {
            throw new Error('two cards');
        }

        await userEvent.hover(free);

        expect(getComputedStyle(free).borderTopColor, 'its edge').toBe(resolved('--ui-color-text'));
        expect(getComputedStyle(free).zIndex, 'over its neighbours').toBe('1');

        await userEvent.hover(pro);

        const hover = resolved('--ui-color-selected-hover', 'background-color');

        expect(getComputedStyle(pro).backgroundImage, 'the chosen fill moved').toBe(
            `linear-gradient(${hover}, ${hover})`,
        );
        expect(getComputedStyle(pro).borderTopColor, 'still edged in the accent').toBe(
            resolved('--ui-color-accent'),
        );
    });

    it('leaves a disabled card as it is under the pointer', async () => {
        const form = await mount(`
            <ui-radio-group label="Plan" name="plan" variant="cards">
                <ui-radio value="free">Free</ui-radio>
                <ui-radio value="pro" disabled>Pro</ui-radio>
            </ui-radio-group>
        `);

        withoutMotion(form);

        const pro = cards(form)[1];

        if (pro === undefined) {
            throw new Error('two cards');
        }

        await userEvent.hover(pro);

        expect(getComputedStyle(pro).borderTopColor).toBe(resolved('--ui-color-border'));
        expect(getComputedStyle(pro).zIndex).toBe('auto');
    });

    it('edges every card in the danger in error, chosen or not, at rest and under the pointer', async () => {
        const form = await mount(described('variant="cards" value="pro" error="Pick again."'));

        withoutMotion(form);

        for (const option of cards(form)) {
            const danger = resolved('--ui-color-danger');

            expect(getComputedStyle(option).borderTopColor, 'at rest').toBe(danger);

            await userEvent.hover(option);

            expect(getComputedStyle(option).borderTopColor, 'under the pointer').toBe(danger);
        }
    });

    it('chooses a card from anywhere on it', async () => {
        const form = await mount(described('variant="cards"'));
        const pro = cards(form)[1];

        pro?.click();
        await settled(group(form));

        expect(group(form).value).toBe('pro');
    });

    it('keeps the platform keyboard, the arrows moving and choosing from card to card', async () => {
        const form = await mount(described('variant="cards" value="free"'));

        radio(form).focus();
        await userEvent.keyboard('{ArrowDown}');
        await settled(group(form));

        expect(group(form).value).toBe('pro');
    });

    it('is a stacking context of its own, so a card drawn over its neighbours is drawn over them alone', async () => {
        const form = await mount(described('variant="cards"'));

        expect(getComputedStyle(part(group(form), 'options')).isolation).toBe('isolate');
    });

    it('takes the variant from the attribute, and reflects it', async () => {
        const form = await mount(described());

        group(form).setAttribute('variant', 'cards');

        expect(group(form).variant).toBe('cards');

        group(form).variant = 'radios';
        await group(form).updateComplete;

        expect(group(form).getAttribute('variant')).toBe('radios');
    });

    it("edges the chosen card in the system's highlight under forced colours, which take its fill", async () => {
        await cdp().send('Emulation.setEmulatedMedia', {
            features: [{ name: 'forced-colors', value: 'active' }],
        });

        try {
            const form = await mount(described('variant="cards" value="pro"'));

            withoutMotion(form);

            expect(matchMedia('(forced-colors: active)').matches, 'the mode is on').toBe(true);
            const probe = document.createElement('div');

            probe.style.color = 'Highlight';
            document.body.append(probe);

            const highlight = getComputedStyle(probe).color;

            probe.remove();

            expect(getComputedStyle(cards(form)[1] ?? document.body).borderTopColor).toBe(
                highlight,
            );
        } finally {
            await cdp().send('Emulation.setEmulatedMedia', { features: [] });
        }
    });
});

describe('accessibility', () => {
    it('has no violations as a labelled group', async () => {
        await expectAccessible(await mountStory(RadioGroup, meta, 'RadioGroup'));
    });

    it('has no violations laid out in a row', async () => {
        await expectAccessible(await mountStory(Horizontal, meta, 'Horizontal'));
    });

    it('has no violations with supporting text', async () => {
        await expectAccessible(await mountStory(WithHelp, meta, 'WithHelp'));
    });

    it('has no violations in error', async () => {
        await expectAccessible(await mountStory(Invalid, meta, 'Invalid'));
    });

    it('has no violations while disabled', async () => {
        await expectAccessible(await mountStory(Disabled, meta, 'Disabled'));
    });

    it('has no violations with one option disabled', async () => {
        await expectAccessible(await mountStory(OneOptionDisabled, meta, 'OneOptionDisabled'));
    });

    it('has no violations right to left', async () => {
        await expectAccessible(await mountStory(RightToLeft, meta, 'RightToLeft'));
    });

    it('has no violations drawn as cards', async () => {
        await expectAccessible(await mountStory(Cards, meta, 'Cards'));
    });

    it('has no violations drawn as cards in a row', async () => {
        await expectAccessible(await mountStory(CardsInARow, meta, 'CardsInARow'));
    });

    it('has no violations drawn as cards in error, with one disabled, and with the focus on one', async () => {
        const form = await mount(`
            <ui-radio-group label="Plan" name="plan" variant="cards" error="Pick again.">
                <ui-radio value="free" description="One project.">Free</ui-radio>
                <ui-radio value="pro" description="Unlimited projects." disabled>Pro</ui-radio>
                <ui-radio value="max" description="Everything.">Max</ui-radio>
            </ui-radio-group>
        `);

        await expectAccessible(group(form));

        radio(form).focus();
        await expectAccessible(group(form));
    });
});

/** Who submitted the form while `run` ran, once the choice has acted. */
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
    // The choice acts a task after the key, so the submission lands a turn later.
    await new Promise((resolve) => {
        setTimeout(resolve, 0);
    });
    form.removeEventListener('submit', hear);

    return heard;
}

describe('Enter, which a choice hands to its form', () => {
    it("clicks the form's default button", async () => {
        const form = await mount(`${fixture}<button id="go">Go</button>`);
        radio(form).focus();

        expect(await submitted(form, () => userEvent.keyboard('{Enter}'))).toEqual(['go']);
    });

    it('submits nothing to a form with no submit button, as Chromium and WebKit do', async () => {
        const form = await mount(`${fixture}<input name="a" />`);
        radio(form).focus();

        expect(await submitted(form, () => userEvent.keyboard('{Enter}'))).toEqual([]);
    });
});
