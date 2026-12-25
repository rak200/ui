import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cdp, userEvent } from 'vitest/browser';
// The playwright provider is what puts `send` on `CDPSession` — see `button.test.ts`, which needs
// the same line for the same reason.
import type {} from '@vitest/browser-playwright';
import { expectAccessible } from './a11y.js';
import { mountStory } from './stories.js';
import meta, { InAForm, RightToLeft, Slider, States } from '../stories/slider.stories.js';
import '../src/slider.js';
import '../src/tooltip.js';
import type { UiSlider } from '../src/slider.js';
import { kept } from '../src/state.js';

/** The markup the behavioural tests use, unless one needs a different shape. */
const fixture = '<ui-slider label="Volume" name="volume" value="40"></ui-slider>';

/**
 * A value of its own for every token the slider's sheet reads, each told apart from the rest, so a
 * reading names the token it came from.
 */
const tuned: Readonly<Record<string, string>> = {
    '--ui-color-accent': 'rgb(1, 2, 3)',
    '--ui-color-accent-hover': 'rgb(4, 5, 6)',
    '--ui-color-surface-raised': 'rgb(7, 8, 9)',
    '--ui-elevation-control': '0px 0px 4px rgb(10, 11, 12)',
    '--ui-color-surface-muted': 'rgb(13, 14, 15)',
    '--ui-color-border': 'rgb(16, 17, 18)',
    '--ui-color-focus': 'rgb(19, 20, 21)',
    '--ui-color-danger': 'rgb(22, 23, 24)',
    '--ui-color-text': 'rgb(25, 26, 27)',
    '--ui-color-text-muted': 'rgb(28, 29, 30)',
    '--ui-space': '10px',
    '--ui-font': 'Georgia',
    '--ui-text-supporting': '11px',
};

/** Mounts a fixture inside a form, with `style` on the form, and waits for every slider to draw. */
async function mount(markup: string, style = ''): Promise<HTMLFormElement> {
    const form = document.createElement('form');
    form.setAttribute('style', style);
    form.innerHTML = markup;
    document.body.append(form);

    for (const element of form.querySelectorAll('ui-slider')) {
        await element.updateComplete;
    }

    return form;
}

/** Mounts a fixture with every token the sheet reads given a value of its own. */
function mountTuned(markup: string): Promise<HTMLFormElement> {
    return mount(
        markup,
        Object.entries(tuned)
            .map(([name, value]) => `${name}: ${value}`)
            .join('; '),
    );
}

/** The slider in a fixture, the first where it holds several. */
function slider(container: ParentNode): UiSlider {
    const element = container.querySelector('ui-slider');

    if (element === null) {
        throw new Error('no slider in the fixture');
    }

    return element;
}

/** The range the slider draws, which every drawing assertion is about. */
function range(element: UiSlider): HTMLInputElement {
    const control = element.renderRoot.querySelector('input');

    if (control === null) {
        throw new Error('the slider drew no range');
    }

    return control;
}

/** One of the exposed parts, which is how a host reaches anything in here. */
function part(element: UiSlider, name: string): HTMLElement {
    const found = element.renderRoot.querySelector<HTMLElement>(`[part='${name}']`);

    if (found === null) {
        throw new Error(`no part named ${name}`);
    }

    return found;
}

/** The fieldset a fixture holds its slider in. */
function fieldset(form: HTMLFormElement): HTMLFieldSetElement {
    const element = form.querySelector('fieldset');

    if (element === null) {
        throw new Error('no fieldset in the fixture');
    }

    return element;
}

/** What a custom property the sheet writes on the range holds. */
function held(element: UiSlider, name: string): string {
    return getComputedStyle(range(element)).getPropertyValue(name);
}

/** The share of its track the slider hands its sheet, as it wrote it. */
function share(element: UiSlider): string {
    return range(element).style.getPropertyValue('--ui-fx-share');
}

/**
 * What `property` computes to with `value` written on a probe in the page, so a length is compared
 * as the page draws it rather than as a string.
 */
function computed(property: string, value: string): string {
    const probe = document.createElement('i');
    probe.setAttribute('style', `display: block; ${property}: ${value}`);
    document.body.append(probe);
    const result = getComputedStyle(probe).getPropertyValue(property);
    probe.remove();

    return result;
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

/** Asks the page to answer as a reader's setting would, through the protocol the suite drives. */
async function emulate(name: string, value: string): Promise<void> {
    await cdp().send('Emulation.setEmulatedMedia', { features: [{ name, value }] });
}

/** Lets the task a key or a click scheduled run. */
function aTaskLater(): Promise<void> {
    return new Promise((resolve) => {
        setTimeout(resolve, 0);
    });
}

beforeEach(parkPointer);

afterEach(async () => {
    await parkPointer();
    await cdp().send('Emulation.setEmulatedMedia', { features: [] });
    document.body.replaceChildren();
});

/** The range, its label and its reading, in one tree scope. */
describe('the range and its frame, in one tree scope', () => {
    it('registers the element', () => {
        expect(customElements.get('ui-slider')).toBeDefined();
    });

    it('renders a range, leaving the host nothing to write', async () => {
        const form = await mount(fixture);

        expect(form.querySelector('input'), 'nothing in the light DOM').toBeNull();
        expect(range(slider(form)).type).toBe('range');
        expect(range(slider(form))).toBe(part(slider(form), 'control'));
    });

    it('names it with a label that points at it, which resolves in the same root', async () => {
        const form = await mount(fixture);
        const label = part(slider(form), 'label');

        expect(label.tagName).toBe('LABEL');
        expect(range(slider(form)).labels?.[0]).toBe(label);
        expect(label.textContent).toBe('Volume');
    });

    it('reads its value out beside the label, for the eye and hidden from the tree', async () => {
        const form = await mount(fixture);
        const reading = part(slider(form), 'reading');

        expect(reading.tagName).toBe('OUTPUT');
        expect(reading.getAttribute('aria-hidden')).toBe('true');
        expect(reading.getAttribute('for')).toBe(range(slider(form)).id);
        expect(reading.textContent).toBe('40');
        expect(reading.parentElement, 'on the label’s line').toBe(
            part(slider(form), 'label').parentElement,
        );
    });

    it('describes it by the help, and by the message before it in error', async () => {
        const form = await mount(
            '<ui-slider label="Volume" name="volume" help="Above 80 distorts."></ui-slider>',
        );
        const element = slider(form);

        expect(range(element).getAttribute('aria-describedby')).toBe('help');
        expect(part(element, 'help').id).toBe('help');
        expect(part(element, 'help').textContent).toBe('Above 80 distorts.');

        element.error = 'Too loud for these speakers.';
        await element.updateComplete;

        expect(range(element).getAttribute('aria-describedby')).toBe('error help');
        expect(range(element).getAttribute('aria-invalid')).toBe('true');
        expect(part(element, 'error').id).toBe('error');
        expect(part(element, 'error').textContent).toBe('Too loud for these speakers.');
    });

    it('describes it by nothing when there is nothing to say', async () => {
        const form = await mount(fixture);
        const element = slider(form);

        expect(range(element).hasAttribute('aria-describedby')).toBe(false);
        expect(range(element).hasAttribute('aria-invalid')).toBe(false);
        expect(element.renderRoot.querySelector('[part="help"]')).toBeNull();
        expect(element.renderRoot.querySelector('[part="error"]')).toBeNull();
    });

    it('writes no bound and no step it was given nothing for', async () => {
        const form = await mount(fixture);

        expect(range(slider(form)).getAttributeNames().sort()).toEqual([
            'id',
            'part',
            'style',
            'type',
        ]);
    });

    it('writes the bounds and the step it was given', async () => {
        const form = await mount(
            '<ui-slider label="Budget" name="budget" min="10" max="2000" step="50"></ui-slider>',
        );
        const control = range(slider(form));

        expect(control.getAttribute('min')).toBe('10');
        expect(control.getAttribute('max')).toBe('2000');
        expect(control.getAttribute('step')).toBe('50');
    });

    it('reflects what a host would style or read back, and not the live value', async () => {
        const form = await mount('<ui-slider value="40"></ui-slider>');
        const element = slider(form);

        element.label = 'Volume';
        element.help = 'Quiet at night.';
        element.error = 'Too loud.';
        element.name = 'volume';
        element.min = '10';
        element.max = '90';
        element.step = '5';
        element.value = '60';
        await element.updateComplete;

        expect(
            ['label', 'help', 'error', 'name', 'min', 'max', 'step'].map((name) =>
                element.getAttribute(name),
            ),
        ).toEqual(['Volume', 'Quiet at night.', 'Too loud.', 'volume', '10', '90', '5']);
        expect(element.getAttribute('value'), 'the default a reset returns to').toBe('40');
    });

    it('names nothing, and submits nothing, until it is given a label and a name', async () => {
        const form = await mount('<ui-slider></ui-slider>');

        expect(slider(form).label).toBe('');
        expect(part(slider(form), 'label').textContent).toBe('');
        expect(slider(form).name).toBe('');
        expect([...new FormData(form)], 'an entry needs a name').toEqual([]);
    });

    it('delegates its focus to the range', async () => {
        const form = await mount(fixture);
        const element = slider(form);

        element.focus();

        expect(element.shadowRoot?.activeElement).toBe(range(element));
    });
});

/** What the platform settles a value at, read before the element draws it. */
describe('the value, as the range holds it', () => {
    it('holds no value of its own until it draws, and then the midpoint of its range', async () => {
        const element = document.createElement('ui-slider');

        expect(element.value, 'nothing to settle against yet').toBe('');

        document.body.append(element);
        await element.updateComplete;

        expect(element.value).toBe('50');
        expect(range(element).value, 'what the range shows').toBe('50');
        expect(part(element, 'reading').textContent).toBe('50');
    });

    it('takes the midpoint of the bounds it was given', async () => {
        const form = await mount('<ui-slider label="Steps" min="0" max="10"></ui-slider>');

        expect(slider(form).value).toBe('5');
    });

    it('holds a value within its bounds', async () => {
        const form = await mount(
            '<ui-slider label="High" value="1000"></ui-slider><ui-slider label="Low" min="20" value="5"></ui-slider>',
        );
        const [high, low] = form.querySelectorAll('ui-slider');

        expect(high?.value).toBe('100');
        expect(low?.value).toBe('20');
    });

    it('puts a value on the nearest step, counted from the least', async () => {
        const form = await mount(`
            <ui-slider label="Down" min="0" max="2000" step="50" value="760"></ui-slider>
            <ui-slider label="Up" min="0" max="2000" step="50" value="775"></ui-slider>
            <ui-slider label="From three" min="3" max="20" step="5" value="9"></ui-slider>
            <ui-slider label="Any" step="any" value="33.3"></ui-slider>
        `);

        expect([...form.querySelectorAll('ui-slider')].map(({ value }) => value)).toEqual([
            '750',
            '800',
            '8',
            '33.3',
        ]);
    });

    it('reads the bounds written beside a value, whatever their order', async () => {
        const form = await mount(
            '<ui-slider label="Budget" value="750" min="0" max="2000"></ui-slider>',
        );
        const element = slider(form);

        expect(element.value).toBe('750');
        expect(range(element).value, 'and the drawn range took the bounds first').toBe('750');

        element.value = '1800';
        element.max = '2500';
        await element.updateComplete;

        expect(element.value).toBe('1800');
        expect(range(element).value).toBe('1800');
    });

    it('settles a value written from script as it next draws', async () => {
        const form = await mount(fixture);
        const element = slider(form);

        element.value = '1000';
        await element.updateComplete;

        expect(element.value).toBe('100');
        expect(range(element).value).toBe('100');
        expect(part(element, 'reading').textContent).toBe('100');
    });

    it('stands at its least where its most is under it', async () => {
        const form = await mount('<ui-slider label="Odd" min="10" max="5" value="7"></ui-slider>');

        expect(slider(form).value).toBe('10');
    });

    it('follows the reader, and says so as the range does', async () => {
        const form = await mount(fixture);
        const element = slider(form);
        const heard: string[] = [];
        element.addEventListener('input', () => heard.push(`input ${element.value}`));
        form.addEventListener('change', () => heard.push(`change ${element.value}`));

        range(element).focus();
        await userEvent.keyboard('{ArrowRight}');
        await element.updateComplete;

        expect(element.value).toBe('41');
        expect(part(element, 'reading').textContent).toBe('41');
        expect(heard, 'the input from the range, and the change handed on').toEqual([
            'input 41',
            'change 41',
        ]);
    });
});

/** How far along the track the value stands, which the sheet draws the run up to. */
describe('the share of the track', () => {
    it('hands the sheet where the value stands, from the least to the most', async () => {
        const form = await mount(fixture);

        expect(share(slider(form))).toBe('0.4');
    });

    it('measures it from a least that is not nothing', async () => {
        const form = await mount(
            '<ui-slider label="Mid" min="10" max="20" value="15"></ui-slider>',
        );

        expect(share(slider(form))).toBe('0.5');
    });

    it('measures it to the most, not to the last step under the most', async () => {
        const form = await mount(
            '<ui-slider label="Half" min="0" max="2.5" step="0.5" value="1"></ui-slider>',
        );

        expect(share(slider(form))).toBe('0.4');
    });

    it('hands nothing where the ends meet', async () => {
        const form = await mount(`
            <ui-slider label="Under" min="10" max="5" value="7"></ui-slider>
            <ui-slider label="Met" min="10" max="10"></ui-slider>
        `);

        expect([...form.querySelectorAll('ui-slider')].map(share)).toEqual(['0', '0']);
    });

    it('follows the reader', async () => {
        const form = await mount(fixture);
        const element = slider(form);

        range(element).focus();
        await userEvent.keyboard('{End}');
        await element.updateComplete;

        expect(share(element)).toBe('1');
    });
});

/** The form, which hears the value from this element and from nobody else. */
describe('in a form', () => {
    it('submits its value under its name, the midpoint where it was given none', async () => {
        const form = await mount(`
            ${fixture}
            <ui-slider label="Brightness" name="brightness"></ui-slider>
        `);

        expect([...new FormData(form)]).toEqual([
            ['volume', '40'],
            ['brightness', '50'],
        ]);
        expect(slider(form).form).toBe(form);
    });

    it('submits what the reader moved it to', async () => {
        const form = await mount(fixture);
        const element = slider(form);

        range(element).focus();
        await userEvent.keyboard('{Home}');
        await element.updateComplete;

        expect([...new FormData(form)]).toEqual([['volume', '0']]);
    });

    it('returns to its attribute on a reset, settled at once', async () => {
        const form = await mount(
            `${fixture}<ui-slider label="Budget" name="budget" min="0" max="2000" step="50" value="750"></ui-slider><ui-slider label="Plain" name="plain"></ui-slider>`,
        );
        const [volume, budget, plain] = [...form.querySelectorAll('ui-slider')];

        for (const element of [volume, budget, plain]) {
            if (element !== undefined) {
                element.value = '10';
                await element.updateComplete;
            }
        }

        form.reset();

        expect([volume?.value, budget?.value, plain?.value], 'read straight away').toEqual([
            '40',
            '750',
            '50',
        ]);

        await Promise.all([volume?.updateComplete, budget?.updateComplete, plain?.updateComplete]);

        expect(volume === undefined ? '' : range(volume).value, 'and drawn').toBe('40');
    });

    it('is disabled by its attribute, and submits nothing', async () => {
        const form = await mount(
            '<ui-slider label="Volume" name="volume" value="40" disabled></ui-slider>',
        );
        const element = slider(form);

        expect(range(element).disabled).toBe(true);
        expect(element.matches(':disabled')).toBe(true);
        expect([...new FormData(form)]).toEqual([]);
    });

    it('writes its disabled state onto the attribute, which the platform reads', async () => {
        const form = await mount(fixture);
        const element = slider(form);

        element.disabled = true;
        await element.updateComplete;

        expect(element.hasAttribute('disabled')).toBe(true);
        expect(range(element).disabled).toBe(true);

        element.disabled = false;
        await element.updateComplete;

        expect(element.hasAttribute('disabled')).toBe(false);
        expect(range(element).disabled).toBe(false);
    });

    it('is disabled by a fieldset above it and enabled with it again, its attribute untouched', async () => {
        const form = await mount(`<fieldset disabled>${fixture}</fieldset>`);
        const element = slider(form);

        expect(range(element).disabled, 'the range refuses interaction').toBe(true);
        expect(element.disabled, 'its own state stays its own').toBe(false);
        expect(element.hasAttribute('disabled'), 'and so does the attribute').toBe(false);
        expect([...new FormData(form)], 'nothing submitted').toEqual([]);

        fieldset(form).disabled = false;
        await element.updateComplete;

        expect(range(element).disabled, 'enabled again').toBe(false);
        expect([...new FormData(form)], 'and submitted').toEqual([['volume', '40']]);

        fieldset(form).disabled = true;
        await element.updateComplete;

        expect(range(element).disabled, 'and disabled again').toBe(true);
    });

    it('saves the value it restores from, and restores it', async () => {
        const form = await mount(fixture);
        const element = slider(form);
        const saving = vi.spyOn(ElementInternals.prototype, 'setFormValue');

        element.value = '70';
        await element.updateComplete;
        const state: unknown = saving.mock.lastCall?.[1];
        saving.mockRestore();

        expect(state).toBe(kept(element, '70'));

        element.value = '20';
        await element.updateComplete;
        element.formStateRestoreCallback(state);
        await element.updateComplete;

        expect(element.value).toBe('70');
        expect(range(element).value, 'and shows it').toBe('70');
    });

    it('refuses a state another element saved, which Firefox hands over', async () => {
        const form = await mount(fixture);
        const element = slider(form);

        for (const [which, state] of [
            [
                'another kind of field, of the same name',
                kept({ localName: 'ui-input', name: 'volume' }, '70'),
            ],
            [
                'the same kind, of another name',
                kept({ localName: 'ui-slider', name: 'bass' }, '70'),
            ],
            ['the bare value', '70'],
            ['nothing at all', null],
            ['no text, as some other element may save', new FormData()],
        ] as const) {
            element.formStateRestoreCallback(state);
            await element.updateComplete;

            expect(element.value, which).toBe('40');
        }
    });
});

/** Constraint validation, which a range never fails on its own. */
describe('the validity', () => {
    it('is satisfied whatever the value, since the platform holds it within its bounds', async () => {
        const form = await mount('<ui-slider label="High" name="high" value="1000"></ui-slider>');

        expect(slider(form).validity.valid).toBe(true);
        expect(slider(form).validationMessage).toBe('');
        expect(form.checkValidity()).toBe(true);
    });

    it('takes the message the host wrote, and lets it go again', async () => {
        const form = await mount(
            '<ui-slider label="Treble" name="treble" value="90" error="Treble above 80 distorts."></ui-slider>',
        );
        const element = slider(form);

        expect(element.validity.customError).toBe(true);
        expect(element.validationMessage).toBe('Treble above 80 distorts.');
        expect(form.checkValidity()).toBe(false);

        element.error = '';
        await element.updateComplete;

        expect(element.validity.valid).toBe(true);
        expect(form.checkValidity()).toBe(true);
    });
});

/** Who submitted the form while `run` ran, once the slider has acted. */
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
    // The slider acts a task after the key, so the submission lands a turn later.
    await aTaskLater();
    form.removeEventListener('submit', hear);

    return heard;
}

describe('Enter, which the slider hands to its form', () => {
    it("clicks the form's default button", async () => {
        const form = await mount(`${fixture}<button id="go">Go</button>`);
        range(slider(form)).focus();

        expect(await submitted(form, () => userEvent.keyboard('{Enter}'))).toEqual(['go']);
    });

    it('submits nothing to a form with no submit button, as Chromium and WebKit do', async () => {
        const form = await mount(fixture);
        range(slider(form)).focus();

        expect(await submitted(form, () => userEvent.keyboard('{Enter}'))).toEqual([]);
    });
});

describe('the description a tooltip hands over', () => {
    /** Dispatches the handoff the way `<ui-tooltip>` does, and reports whether it was taken. */
    function hand(element: UiSlider, detail: unknown): boolean {
        return !element.dispatchEvent(new CustomEvent('ui-describe', { detail, cancelable: true }));
    }

    it('renders the sentence where the range can reach it, after the message and the help', async () => {
        const form = await mount(
            '<ui-slider label="Volume" name="volume" help="Quiet at night." error="Too loud."></ui-slider>',
        );
        const element = slider(form);

        expect(hand(element, 'Sets how loud the alerts are.'), 'taken').toBe(true);
        await element.updateComplete;

        expect(range(element).getAttribute('aria-describedby')).toBe('error help description');
        expect(element.renderRoot.querySelector('#description')?.textContent).toBe(
            'Sets how loud the alerts are.',
        );
    });

    it('arrives from a real tooltip', async () => {
        const form = await mount(`
            <ui-tooltip>
                <ui-slider label="Volume" name="volume"></ui-slider>
                <span slot="tip">Sets how loud the alerts are.</span>
            </ui-tooltip>
        `);

        expect(range(slider(form)).getAttribute('aria-describedby')).toBe('description');

        await expectAccessible(form);
    });
});

/** What the slider is drawn in, read off the tokens. */
describe('the drawing', () => {
    it('lays the label, the reading and the range out from the tokens', async () => {
        const form = await mountTuned(fixture);
        const element = slider(form);
        const head = getComputedStyle(part(element, 'label').parentElement ?? element);

        expect(getComputedStyle(element).fontFamily).toBe('Georgia');
        expect(getComputedStyle(part(element, 'stack')).rowGap).toBe('5px');
        expect(head.columnGap).toBe('10px');
        expect(head.color).toBe('rgb(25, 26, 27)');
    });

    it('hands the thumb, the run up to the value and the track their colours', async () => {
        const form = await mountTuned(fixture);
        const element = slider(form);

        expect(held(element, '--ui-fx-thumb'), 'the ring').toBe('rgb(1, 2, 3)');
        expect(held(element, '--ui-fx-thumb-face'), 'its face').toBe('rgb(7, 8, 9)');
        expect(held(element, '--ui-fx-thumb-shadow'), 'its glow').toBe(
            '0px 0px 4px rgb(10, 11, 12)',
        );
        expect(held(element, '--ui-fx-filled'), 'the run').toBe('rgb(1, 2, 3)');
        expect(held(element, '--ui-fx-track'), 'the rest of the track').toBe('rgb(13, 14, 15)');
        expect(held(element, '--ui-fx-track-edge'), 'its edge').toBe('rgb(16, 17, 18)');
        expect(held(element, '--ui-fx-focus'), 'the ring the keys see').toBe('rgb(19, 20, 21)');
    });

    it('draws the thumb at three spaces and the track a quarter of it, never under 24px', async () => {
        const roomy = await mountTuned(fixture);
        const tight = await mount(fixture, '--ui-space: 6px');

        expect(getComputedStyle(range(slider(roomy))).blockSize).toBe('30px');
        expect(computed('block-size', held(slider(roomy), '--ui-fx-track-size'))).toBe('7.5px');
        expect(getComputedStyle(range(slider(tight))).blockSize).toBe('24px');
        expect(computed('block-size', held(slider(tight), '--ui-fx-track-size'))).toBe('6px');
    });

    it('rings the thumb under the pointer in the accent’s hover colour', async () => {
        const form = await mountTuned(fixture);
        const element = slider(form);

        await userEvent.hover(range(element));

        expect(held(element, '--ui-fx-thumb')).toBe('rgb(4, 5, 6)');
        expect(held(element, '--ui-fx-filled'), 'the run keeps the accent').toBe('rgb(1, 2, 3)');
    });

    it('rings the thumb in the danger in error, under the pointer too, and keeps the run', async () => {
        const form = await mountTuned(
            '<ui-slider label="Treble" value="90" error="Too sharp."></ui-slider>',
        );
        const element = slider(form);

        expect(held(element, '--ui-fx-thumb')).toBe('rgb(22, 23, 24)');
        expect(held(element, '--ui-fx-filled')).toBe('rgb(1, 2, 3)');

        await userEvent.hover(range(element));

        expect(held(element, '--ui-fx-thumb'), 'under the pointer').toBe('rgb(22, 23, 24)');
    });

    it('dims one that cannot be used, lights it with nothing, and leaves it alone under the pointer', async () => {
        const form = await mountTuned('<ui-slider label="Bass" value="60" disabled></ui-slider>');
        const element = slider(form);
        const control = getComputedStyle(range(element));

        await userEvent.hover(range(element), { force: true });

        expect(control.opacity).toBe('0.5');
        expect(control.cursor).toBe('not-allowed');
        expect(held(element, '--ui-fx-thumb-shadow')).toBe('none');
        expect(held(element, '--ui-fx-thumb'), 'no hover colour').toBe('rgb(1, 2, 3)');
        expect(
            getComputedStyle(part(element, 'label').parentElement ?? element).color,
            'its label muted',
        ).toBe('rgb(28, 29, 30)');
    });

    it('draws no outline round the range, whose ring is the thumb’s', async () => {
        const form = await mount(fixture);
        const element = slider(form);

        range(element).focus();
        await userEvent.keyboard('{ArrowRight}');

        expect(range(element).matches(':focus-visible')).toBe(true);
        expect(getComputedStyle(range(element)).outlineStyle).toBe('none');
    });

    it('draws the help and the message from the tokens', async () => {
        const form = await mountTuned(
            '<ui-slider label="Treble" value="90" help="Quiet at night." error="Too sharp."></ui-slider>',
        );
        const element = slider(form);
        const help = getComputedStyle(part(element, 'help'));
        const error = getComputedStyle(part(element, 'error'));

        expect([help.color, help.fontSize]).toEqual(['rgb(25, 26, 27)', '11px']);
        expect([error.color, error.fontSize]).toEqual(['rgb(22, 23, 24)', '11px']);
    });

    it('draws in the mode’s own colours under forced colours, in each state', async () => {
        await emulate('forced-colors', 'active');
        const form = await mount(`
            ${fixture}
            <ui-slider label="Bass" value="60" disabled></ui-slider>
            <ui-slider label="Treble" value="90" error="Too sharp."></ui-slider>
        `);
        const [plain, disabled, invalid] = [...form.querySelectorAll('ui-slider')];

        if (plain === undefined || disabled === undefined || invalid === undefined) {
            throw new Error('three sliders in the fixture');
        }

        expect(getComputedStyle(range(plain)).forcedColorAdjust).toBe('none');
        expect(
            [
                '--ui-fx-thumb',
                '--ui-fx-thumb-face',
                '--ui-fx-thumb-shadow',
                '--ui-fx-filled',
                '--ui-fx-track',
                '--ui-fx-track-edge',
                '--ui-fx-focus',
            ].map((name) => held(plain, name)),
        ).toEqual([
            'CanvasText',
            'Canvas',
            'none',
            'Highlight',
            'Canvas',
            'CanvasText',
            'CanvasText',
        ]);
        expect(
            ['--ui-fx-thumb', '--ui-fx-filled', '--ui-fx-track-edge'].map((name) =>
                held(disabled, name),
            ),
            'one that cannot be used',
        ).toEqual(['GrayText', 'GrayText', 'GrayText']);
        expect(getComputedStyle(range(disabled)).opacity, 'drawn rather than veiled').toBe('1');
        expect(held(invalid, '--ui-fx-thumb'), 'in error').toBe('CanvasText');

        await userEvent.hover(range(plain));

        expect(held(plain, '--ui-fx-thumb'), 'under the pointer').toBe('Highlight');
    });
});

/**
 * The stories are the playground, and mounting them here is what puts it behind the gate, each
 * state under axe, since each is different markup and can fail on its own.
 */
describe('accessibility', () => {
    it('has no violations as a labelled slider', async () => {
        await expectAccessible(await mountStory(Slider, meta, 'Slider'));
    });

    it('has no violations in a form, with its buttons', async () => {
        await expectAccessible(await mountStory(InAForm, meta, 'InAForm'));
    });

    it('has no violations with a help, disabled, or in error', async () => {
        await expectAccessible(await mountStory(States, meta, 'States'));
    });

    it('has no violations right to left', async () => {
        await expectAccessible(await mountStory(RightToLeft, meta, 'RightToLeft'));
    });

    it('has no violations while focused', async () => {
        const form = await mount(fixture);
        range(slider(form)).focus();

        await expectAccessible(form);
    });
});
