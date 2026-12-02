import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cdp, userEvent } from 'vitest/browser';
// The playwright provider is what puts `send` on `CDPSession` — see `button.test.ts`, which needs
// the same line for the same reason.
import type {} from '@vitest/browser-playwright';
import { expectAccessible } from './a11y.js';
import { mountStory } from './stories.js';
import meta, { File as FileStory, InAForm, RightToLeft, States } from '../stories/file.stories.js';
import '../src/file.js';
import '../src/button.js';
import '../src/tooltip.js';
import type { UiFile } from '../src/file.js';
import { keptFiles } from '../src/state.js';
import { escaped } from './escaped.js';

/** The markup the behavioural tests use, unless one needs a different shape. */
const fixture = '<ui-file label="Receipts" name="receipts" multiple></ui-file>';

/**
 * A value of its own for every token the sheet reads, each told apart from the rest, so a reading
 * names the token it came from.
 */
const tuned: Readonly<Record<string, string>> = {
    '--ui-space': '10px',
    '--ui-radius': '7px',
    '--ui-font': 'Georgia',
    '--ui-color-text': 'rgb(1, 2, 3)',
    '--ui-color-text-muted': 'rgb(4, 5, 6)',
    '--ui-color-border': 'rgb(7, 8, 9)',
    '--ui-color-surface-control': 'rgb(10, 11, 12)',
    '--ui-color-accent': 'rgb(13, 14, 15)',
    '--ui-elevation-control': 'rgb(16, 17, 18) 0px 0px 3px 0px',
    '--ui-color-danger': 'rgb(19, 20, 21)',
    '--ui-color-hover': 'rgb(22, 23, 24)',
    '--ui-color-border-button': 'rgb(25, 26, 27)',
    '--ui-elevation-button': 'rgb(28, 29, 30) 1px 1px 0px 0px',
    '--ui-color-border-button-hover': 'rgb(31, 32, 33)',
    '--ui-color-pressed': 'rgb(34, 35, 36)',
    '--ui-color-focus': 'rgb(37, 38, 39)',
    '--ui-text-supporting': '11px',
    '--ui-icon-size': '19px',
    '--ui-icon-stroke': '3',
    '--ui-duration-state': '0.4s',
    '--ui-easing-state': 'linear',
};

/** Mounts a fixture inside a form, with `style` on the form, and waits for every field to draw. */
async function mount(markup: string, style = ''): Promise<HTMLFormElement> {
    const form = document.createElement('form');
    form.setAttribute('style', style);
    form.innerHTML = markup;
    document.body.append(form);

    for (const element of form.querySelectorAll('ui-file')) {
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

/** The file field in a fixture, the first where it holds several. */
function field(container: ParentNode): UiFile {
    const element = container.querySelector('ui-file');

    if (element === null) {
        throw new Error('no file field in the fixture');
    }

    return element;
}

/** What `selector` finds in the field's shadow root. */
function inside(element: UiFile, selector: string): HTMLElement {
    const found = element.renderRoot.querySelector<HTMLElement>(selector);

    if (found === null) {
        throw new Error(`no ${selector} in the shadow root`);
    }

    return found;
}

/** The platform's file input the field draws. */
function control(element: UiFile): HTMLInputElement {
    const found = inside(element, 'input');

    if (!(found instanceof HTMLInputElement)) {
        throw new Error('the field drew no input');
    }

    return found;
}

/** One of the exposed parts, which is how a host reaches anything in here. */
function part(element: UiFile, name: string): HTMLElement {
    return inside(element, `[part='${name}']`);
}

/** The buttons that take each file out, in the list's order. */
function removers(element: UiFile): HTMLButtonElement[] {
    return [...element.renderRoot.querySelectorAll<HTMLButtonElement>('[part="remove"]')];
}

/** The names the field lists, in its order. */
function listed(element: UiFile): string[] {
    return [...element.renderRoot.querySelectorAll('li > span')].map((name) => name.textContent);
}

/** The names of the files a list holds. */
function names(files: FileList | readonly File[]): string[] {
    return [...files].map((file) => file.name);
}

/** A file made in the page, of `size` bytes, last modified at `lastModified`. */
function file(name: string, size = 3, lastModified = 1_700_000_000_000): File {
    return new File(['x'.repeat(size)], name, { type: 'text/plain', lastModified });
}

/** Chooses files as the system's picker would, which the input announces itself. */
async function choose(element: UiFile, files: File | File[]): Promise<void> {
    await userEvent.upload(control(element), files);
    await element.updateComplete;
}

/** The drag events `types` dispatched on the field's box, each with the same transfer. */
async function drag(
    element: UiFile,
    types: readonly string[],
    transfer: DataTransfer | null,
): Promise<DragEvent[]> {
    const box = part(element, 'box');
    const events = types.map(
        (type) =>
            new DragEvent(type, {
                bubbles: true,
                composed: true,
                cancelable: true,
                dataTransfer: transfer,
            }),
    );

    for (const event of events) {
        box.dispatchEvent(event);
    }

    await element.updateComplete;

    return events;
}

/** A transfer carrying `files`, as a drag of files from the desktop carries them. */
function carrying(...files: File[]): DataTransfer {
    const transfer = new DataTransfer();

    for (const each of files) {
        transfer.items.add(each);
    }

    return transfer;
}

/** Drops `files` on the field's box, as a pointer would: over it, then dropped. */
async function drop(element: UiFile, ...files: File[]): Promise<DragEvent[]> {
    return drag(element, ['dragenter', 'dragover', 'drop'], carrying(...files));
}

/** Whether the field's box is drawn as one files are being dragged over. */
function dropping(element: UiFile): boolean {
    return part(element, 'box').hasAttribute('data-dropping');
}

/** What has the focus inside the field: a file's button by its name, or the input. */
function focused(element: UiFile): string {
    const active = element.shadowRoot?.activeElement ?? null;

    return active === null ? 'nothing' : (active.getAttribute('aria-label') ?? active.localName);
}

/** Lets the task the focus is handed on in run, once a file's button has been pressed. */
async function settled(element: UiFile): Promise<void> {
    await new Promise((resolve) => {
        setTimeout(resolve, 0);
    });
    await element.updateComplete;
}

/**
 * What `property` computes to with `value` written on a probe in the page, so a value is compared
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

/** The platform's button inside the field's input, as the page draws it. */
function button(element: UiFile): CSSStyleDeclaration {
    return getComputedStyle(control(element), '::file-selector-button');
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

/** Holds the pointer down on an element's middle, or lets go, for the one state a hover misses. */
async function press(element: Element, down: boolean): Promise<void> {
    const box = element.getBoundingClientRect();

    await cdp().send('Input.dispatchMouseEvent', {
        type: down ? 'mousePressed' : 'mouseReleased',
        x: box.left + box.width / 2,
        y: box.top + box.height / 2,
        button: 'left',
        buttons: down ? 1 : 0,
        clickCount: 1,
    });
}

/** Asks the page to answer as a reader's setting would, through the protocol the suite drives. */
async function emulate(name: string, value: string): Promise<void> {
    await cdp().send('Emulation.setEmulatedMedia', { features: [{ name, value }] });
}

beforeEach(parkPointer);

afterEach(async () => {
    await press(document.body, false);
    await parkPointer();
    await cdp().send('Emulation.setEmulatedMedia', { features: [] });
    document.body.replaceChildren();
});

/** The input, its label, the line about dropping and the files, in one tree scope. */
describe('the input and its frame, in one tree scope', () => {
    it('registers the element', () => {
        expect(customElements.get('ui-file')).toBeDefined();
    });

    it('renders a file input in its box, leaving the host nothing to write', async () => {
        const form = await mount(fixture);
        const element = field(form);

        expect(form.querySelector('input'), 'nothing in the light DOM').toBeNull();
        expect(control(element).type).toBe('file');
        expect(control(element)).toBe(part(element, 'control'));
        expect(control(element).parentElement).toBe(part(element, 'box'));
    });

    it('names the input with a label that points at it, which resolves in the same root', async () => {
        const form = await mount(fixture);
        const label = part(field(form), 'label');

        expect(label.tagName).toBe('LABEL');
        expect(control(field(form)).labels?.[0]).toBe(label);
        expect(label.textContent).toBe('Receipts');
    });

    it('says under the button that files can be dropped, in words a host can replace', async () => {
        const form = await mount(
            `${fixture}<ui-file label="Contract" drop-text="Ou solte o arquivo aqui."></ui-file><ui-file label="Plain" drop-text=""></ui-file>`,
        );
        const [plain, local, none] = [...form.querySelectorAll('ui-file')];

        expect(plain === undefined ? '' : part(plain, 'drop').textContent).toBe(
            'Or drop the files here.',
        );
        expect(local === undefined ? '' : part(local, 'drop').textContent).toBe(
            'Ou solte o arquivo aqui.',
        );
        expect(
            none?.renderRoot.querySelector('[part="drop"]'),
            'none where it is empty',
        ).toBeNull();
    });

    it('describes it by the help, and by the message before it in error', async () => {
        const form = await mount(
            '<ui-file label="Receipts" name="receipts" help="Pictures or PDFs."></ui-file>',
        );
        const element = field(form);

        expect(control(element).getAttribute('aria-describedby')).toBe('help');
        expect(part(element, 'help').id).toBe('help');
        expect(part(element, 'help').textContent).toBe('Pictures or PDFs.');

        element.error = 'A receipt is needed.';
        await element.updateComplete;

        expect(control(element).getAttribute('aria-describedby')).toBe('error help');
        expect(control(element).getAttribute('aria-invalid')).toBe('true');
        expect(part(element, 'error').id).toBe('error');
        expect(part(element, 'error').textContent).toBe('A receipt is needed.');
    });

    it('describes it by nothing when there is nothing to say, and lists nothing it holds none of', async () => {
        const form = await mount(fixture);
        const element = field(form);

        expect(control(element).hasAttribute('aria-describedby')).toBe(false);
        expect(control(element).hasAttribute('aria-invalid')).toBe(false);
        expect(element.renderRoot.querySelector('[part="help"]')).toBeNull();
        expect(element.renderRoot.querySelector('[part="error"]')).toBeNull();
        expect(element.renderRoot.querySelector('[part="files"]')).toBeNull();
    });

    it('writes no kind of file it was given none for, and the ones it was given', async () => {
        const form = await mount(
            `<ui-file label="Plain"></ui-file><ui-file label="Pictures" accept="image/*" multiple required></ui-file>`,
        );
        const [plain, pictures] = [...form.querySelectorAll('ui-file')];

        expect(plain === undefined ? [] : control(plain).getAttributeNames().sort()).toEqual([
            'id',
            'part',
            'type',
        ]);
        expect(pictures === undefined ? '' : control(pictures).getAttribute('accept')).toBe(
            'image/*',
        );
        expect(pictures === undefined ? false : control(pictures).multiple).toBe(true);
        expect(pictures === undefined ? false : control(pictures).required).toBe(true);
    });

    it('reflects what a host would style or read back', async () => {
        const form = await mount('<ui-file></ui-file>');
        const element = field(form);

        element.label = 'Receipts';
        element.help = 'Pictures or PDFs.';
        element.error = 'Needed.';
        element.name = 'receipts';
        element.accept = '.pdf';
        element.multiple = true;
        element.required = true;
        element.removeLabel = 'Take out';
        element.dropText = 'Or drop them.';
        await element.updateComplete;

        expect(
            ['label', 'help', 'error', 'name', 'accept', 'remove-label', 'drop-text'].map((name) =>
                element.getAttribute(name),
            ),
        ).toEqual([
            'Receipts',
            'Pictures or PDFs.',
            'Needed.',
            'receipts',
            '.pdf',
            'Take out',
            'Or drop them.',
        ]);
        expect([element.hasAttribute('multiple'), element.hasAttribute('required')]).toEqual([
            true,
            true,
        ]);
    });

    it('names nothing, holds nothing and submits nothing until it is given a label and a name', async () => {
        const form = await mount('<ui-file></ui-file>');
        const element = field(form);

        expect(element.label).toBe('');
        expect(part(element, 'label').textContent).toBe('');
        expect(element.name).toBe('');
        expect([element.multiple, element.required, element.disabled]).toEqual([
            false,
            false,
            false,
        ]);
        expect(element.files.length).toBe(0);
        expect([...new FormData(form)], 'an entry needs a name').toEqual([]);
    });

    it('delegates its focus to the input', async () => {
        const form = await mount(fixture);
        const element = field(form);

        element.focus();

        expect(element.shadowRoot?.activeElement).toBe(control(element));
    });
});

/** Files chosen with the platform's own button. */
describe('files chosen', () => {
    it('lists each file chosen, with a button that takes it out, named by its file', async () => {
        const form = await mount(fixture);
        const element = field(form);

        await choose(element, [file('one.pdf'), file('two.png')]);

        expect(listed(element)).toEqual(['one.pdf', 'two.png']);
        expect(removers(element).map((each) => each.getAttribute('aria-label'))).toEqual([
            'Remove one.pdf',
            'Remove two.png',
        ]);
        expect(names(element.files)).toEqual(['one.pdf', 'two.png']);
        expect(names(control(element).files ?? []), 'and the input holds them').toEqual([
            'one.pdf',
            'two.png',
        ]);
        expect(part(element, 'files').getAttribute('aria-labelledby')).toBe(
            part(element, 'label').id,
        );
    });

    it('names each file’s button in the words a host gives it', async () => {
        const form = await mount(
            '<ui-file label="Recibos" name="recibos" remove-label="Tirar"></ui-file>',
        );
        const element = field(form);

        await choose(element, file('um.pdf'));

        expect(removers(element)[0]?.getAttribute('aria-label')).toBe('Tirar um.pdf');
    });

    it('joins files chosen again to those it holds, where it takes several', async () => {
        const form = await mount(fixture);
        const element = field(form);

        await choose(element, [file('one.pdf')]);
        await choose(element, [file('two.png'), file('three.txt')]);

        expect(listed(element)).toEqual(['one.pdf', 'two.png', 'three.txt']);
        expect(control(element).files?.length, 'written back onto the input').toBe(3);
    });

    it('holds the last file chosen, where it takes one', async () => {
        const form = await mount('<ui-file label="Contract" name="contract"></ui-file>');
        const element = field(form);

        await choose(element, file('first.pdf'));
        await choose(element, file('second.pdf'));

        expect(listed(element)).toEqual(['second.pdf']);
    });

    it('says input and then change once each, after the files are taken', async () => {
        const form = await mount(fixture);
        const element = field(form);
        const heard: string[] = [];
        element.addEventListener('input', () =>
            heard.push(`input ${String(element.files.length)}`),
        );
        form.addEventListener('change', () => heard.push(`change ${String(element.files.length)}`));

        await choose(element, [file('one.pdf'), file('two.png')]);

        expect(heard).toEqual(['input 2', 'change 2']);
    });

    it('hands on no change the input already let out of the root, as Firefox does', async () => {
        const form = await mount(fixture);
        const element = field(form);
        let changes = 0;
        element.addEventListener('change', () => {
            changes += 1;
        });

        control(element).dispatchEvent(new Event('change', { bubbles: true, composed: true }));

        expect(changes).toBe(1);
    });
});

/** Files dropped on the box by a pointer. */
describe('files dropped', () => {
    it('takes files dropped on the box after those it holds, and says so', async () => {
        const form = await mount(fixture);
        const element = field(form);
        const heard: string[] = [];
        form.addEventListener('input', () => heard.push('input'));
        form.addEventListener('change', () => heard.push('change'));

        await choose(element, file('one.pdf'));
        heard.length = 0;
        const events = await drop(element, file('two.png'), file('three.txt'));

        expect(listed(element)).toEqual(['one.pdf', 'two.png', 'three.txt']);
        expect(
            events.map((event) => event.defaultPrevented),
            'each taken',
        ).toEqual([true, true, true]);
        expect(heard).toEqual(['input', 'change']);
    });

    it('says input composed, so it leaves a root the field is in, and change within it', async () => {
        const host = document.createElement('div');
        const root = host.attachShadow({ mode: 'open' });
        root.innerHTML = fixture;
        document.body.append(host);
        const element = field(root);
        await element.updateComplete;
        const heard: string[] = [];
        host.addEventListener('input', () => heard.push('input'));
        host.addEventListener('change', () => heard.push('change'));

        await drop(element, file('one.pdf'));

        expect(heard).toEqual(['input']);
    });

    it('holds a file once, chosen and dropped again', async () => {
        const form = await mount(fixture);
        const element = field(form);

        await choose(element, file('one.pdf'));
        const chosen = element.files[0];

        if (chosen === undefined) {
            throw new Error('nothing chosen');
        }

        await drop(element, new File(['xxx'], 'one.pdf', { lastModified: chosen.lastModified }));
        await drop(element, file('two.png'));
        await drop(element, file('two.png'));

        expect(listed(element)).toEqual(['one.pdf', 'two.png']);
    });

    it('tells two files apart by their name, their size or when they were last modified', async () => {
        const form = await mount(fixture);
        const element = field(form);

        // One at a time, each against the one held, which a drop compares it with, and each
        // differing from it in one way alone.
        await drop(element, file('a.txt', 3, 1));
        await drop(element, file('b.txt', 3, 1));
        await drop(element, file('a.txt', 4, 1));
        await drop(element, file('a.txt', 3, 2));

        expect(listed(element)).toEqual(['a.txt', 'b.txt', 'a.txt', 'a.txt']);
    });

    it('holds the last file dropped, where it takes one', async () => {
        const form = await mount('<ui-file label="Contract" name="contract"></ui-file>');
        const element = field(form);

        await drop(element, file('first.pdf'), file('second.pdf'), file('third.pdf'));

        expect(listed(element)).toEqual(['third.pdf']);
    });

    it('takes a file of any kind dropped, since accept is the picker’s, as the platform does', async () => {
        const form = await mount(
            '<ui-file label="Pictures" name="pictures" accept="image/*" multiple></ui-file>',
        );
        const element = field(form);

        await drop(element, file('notes.txt'));

        expect(listed(element)).toEqual(['notes.txt']);
    });

    it('draws the box as one files are over while a drag of them is, inside it included', async () => {
        const form = await mount(fixture);
        const element = field(form);
        const transfer = carrying(file('one.pdf'));

        expect(dropping(element), 'at rest').toBe(false);

        await drag(element, ['dragenter'], transfer);

        expect(dropping(element), 'over the box').toBe(true);

        // Into an element inside the box, which enters it before it leaves the box.
        await drag(element, ['dragenter', 'dragleave'], transfer);

        expect(dropping(element), 'over what it holds').toBe(true);

        await drag(element, ['dragleave'], transfer);

        expect(dropping(element), 'gone').toBe(false);
    });

    it('draws it at rest once the files are dropped', async () => {
        const form = await mount(fixture);
        const element = field(form);
        const transfer = carrying(file('one.pdf'));

        await drag(element, ['dragenter', 'dragenter', 'dragover', 'drop'], transfer);

        expect(dropping(element)).toBe(false);
    });

    it('counts no drag leaving it that never came, so the next one is seen', async () => {
        const form = await mount(fixture);
        const element = field(form);
        const transfer = carrying(file('one.pdf'));

        await drag(element, ['dragleave', 'dragenter'], transfer);

        expect(dropping(element)).toBe(true);
    });

    it('draws it at rest once a drag of files leaves a field disabled under it', async () => {
        const form = await mount(fixture);
        const element = field(form);
        const transfer = carrying(file('one.pdf'));

        await drag(element, ['dragenter'], transfer);
        element.disabled = true;
        await element.updateComplete;
        await drag(element, ['dragleave'], transfer);

        expect(dropping(element)).toBe(false);
    });

    it('takes no drag that carries no files', async () => {
        const form = await mount(fixture);
        const element = field(form);
        const text = new DataTransfer();
        text.setData('text/plain', 'not a file');

        const events = await drag(element, ['dragenter', 'dragover', 'drop'], text);
        let bare: DragEvent[] = [];
        // A drag with no transfer at all, which no pointer makes but a script can: refused rather
        // than thrown on, which a listener would report to nobody.
        const thrown = await escaped(async () => {
            bare = await drag(element, ['dragenter', 'dragover', 'drop'], null);
        });

        expect(thrown).toEqual([]);

        expect([...events, ...bare].map((event) => event.defaultPrevented)).toEqual([
            false,
            false,
            false,
            false,
            false,
            false,
        ]);
        expect(dropping(element)).toBe(false);
        expect(element.files.length).toBe(0);
    });

    it('takes no drop where it cannot be used', async () => {
        const form = await mount(
            '<ui-file label="Statement" name="statement" multiple disabled></ui-file>',
        );
        const element = field(form);

        const events = await drop(element, file('one.pdf'));

        expect(events.map((event) => event.defaultPrevented)).toEqual([false, false, false]);
        expect(dropping(element)).toBe(false);
        expect(element.files.length).toBe(0);
    });
});

/** A file taken out by its button. */
describe('a file taken out', () => {
    it('leaves the list, the input and the form, and says so', async () => {
        const form = await mount(fixture);
        const element = field(form);
        const heard: string[] = [];

        await choose(element, [file('one.pdf'), file('two.png'), file('three.txt')]);
        form.addEventListener('input', () => heard.push(`input ${String(element.files.length)}`));
        form.addEventListener('change', () => heard.push(`change ${String(element.files.length)}`));
        removers(element)[1]?.click();
        await settled(element);

        expect(listed(element)).toEqual(['one.pdf', 'three.txt']);
        expect(names(control(element).files ?? [])).toEqual(['one.pdf', 'three.txt']);
        expect([...new FormData(form)].map(([, value]) => (value as File).name)).toEqual([
            'one.pdf',
            'three.txt',
        ]);
        expect(heard).toEqual(['input 2', 'change 2']);
    });

    it('hands the focus to the next file’s button, the one before, then the input', async () => {
        const form = await mount(fixture);
        const element = field(form);

        await choose(element, [file('a.txt'), file('b.txt'), file('c.txt'), file('d.txt')]);

        removers(element)[1]?.click();
        await settled(element);

        expect(focused(element), 'the next, from the middle').toBe('Remove c.txt');

        removers(element)[2]?.click();
        await settled(element);

        expect(focused(element), 'the one before, from the end').toBe('Remove c.txt');

        removers(element)[0]?.click();
        await settled(element);
        removers(element)[0]?.click();
        await settled(element);

        expect(focused(element), 'the input, once none is left').toBe('input');
    });

    it('takes the button before from the end of a longer list, not its first', async () => {
        const form = await mount(fixture);
        const element = field(form);

        await choose(element, [file('a.txt'), file('b.txt'), file('c.txt'), file('d.txt')]);
        removers(element)[3]?.click();
        await settled(element);

        expect(focused(element)).toBe('Remove c.txt');
    });

    it('cannot take a file out of a field that cannot be used', async () => {
        const form = await mount(fixture);
        const element = field(form);

        await choose(element, file('one.pdf'));
        element.disabled = true;
        await element.updateComplete;

        expect(removers(element).map((each) => each.disabled)).toEqual([true]);
    });
});

/** The form, which hears the files from this element and from nobody else. */
describe('in a form', () => {
    it('sends each file it holds under its name', async () => {
        const form = await mount(fixture);
        const element = field(form);

        await choose(element, [file('one.pdf'), file('two.png')]);

        expect(
            [...new FormData(form)].map(([name, value]) => `${name}=${(value as File).name}`),
        ).toEqual(['receipts=one.pdf', 'receipts=two.png']);
        expect(element.form).toBe(form);
    });

    it('sends an empty file where it holds none, as the platform’s own input does', async () => {
        const form = await mount(fixture);
        const entries = [...new FormData(form)];
        const [entry] = entries;
        const sent = entry?.[1];

        expect(entries.length).toBe(1);
        expect(entry?.[0]).toBe('receipts');
        expect(sent instanceof File ? [sent.name, sent.size, sent.type] : sent).toEqual([
            '',
            0,
            'application/octet-stream',
        ]);
    });

    it('is emptied by a reset', async () => {
        const form = await mount(fixture);
        const element = field(form);

        await choose(element, [file('one.pdf'), file('two.png')]);
        form.reset();
        await element.updateComplete;

        expect(listed(element)).toEqual([]);
        expect(element.files.length).toBe(0);
        expect(control(element).files?.length).toBe(0);
    });

    it('is disabled by its attribute, and submits nothing', async () => {
        const form = await mount('<ui-file label="Statement" name="statement" disabled></ui-file>');
        const element = field(form);

        expect(control(element).disabled).toBe(true);
        expect(element.matches(':disabled')).toBe(true);
        expect([...new FormData(form)]).toEqual([]);
    });

    it('writes its disabled state onto the attribute, which the platform reads', async () => {
        const form = await mount(fixture);
        const element = field(form);

        element.disabled = true;
        await element.updateComplete;

        expect(element.hasAttribute('disabled')).toBe(true);
        expect(control(element).disabled).toBe(true);

        element.disabled = false;
        await element.updateComplete;

        expect(element.hasAttribute('disabled')).toBe(false);
        expect(control(element).disabled).toBe(false);
    });

    it('is disabled by a fieldset above it and enabled with it again, its attribute untouched', async () => {
        const form = await mount(`<fieldset disabled>${fixture}</fieldset>`);
        const element = field(form);
        const fieldset = form.querySelector('fieldset');

        expect(control(element).disabled).toBe(true);
        expect(element.hasAttribute('disabled')).toBe(false);

        if (fieldset === null) {
            throw new Error('no fieldset');
        }

        fieldset.disabled = false;
        await element.updateComplete;

        expect(control(element).disabled).toBe(false);
    });

    it('saves the files it restores from, and restores them', async () => {
        const form = await mount(fixture);
        const element = field(form);
        const saving = vi.spyOn(ElementInternals.prototype, 'setFormValue');

        await choose(element, [file('one.pdf'), file('two.png')]);
        const state: unknown = saving.mock.lastCall?.[1];
        saving.mockRestore();

        expect(state instanceof FormData ? state.get('mark') : state).toBe(
            '["ui-file","receipts"]',
        );

        form.reset();
        await element.updateComplete;
        element.formStateRestoreCallback(state);
        await element.updateComplete;

        expect(listed(element)).toEqual(['one.pdf', 'two.png']);
        expect(control(element).files?.length, 'and the input holds them').toBe(2);
    });

    it('refuses a state another element saved, which Firefox hands over', async () => {
        const form = await mount(fixture);
        const element = field(form);
        await choose(element, file('one.pdf'));

        for (const [which, state] of [
            ['another kind of field', keptFiles({ localName: 'ui-input', name: 'receipts' }, [])],
            ['another name', keptFiles({ localName: 'ui-file', name: 'invoices' }, [])],
            ['text, as a value saves', '["ui-file","receipts"]'],
            ['nothing at all', null],
        ] as const) {
            element.formStateRestoreCallback(state);
            await element.updateComplete;

            expect(listed(element), which).toEqual(['one.pdf']);
        }
    });
});

/** Constraint validation, which the input judges from the files written back onto it. */
describe('the validity', () => {
    it('is missing while a required field holds no file, with the platform’s own message', async () => {
        const form = await mount(
            '<ui-file label="Proof" name="proof" required></ui-file><input required />',
        );
        const element = field(form);
        const native = document.createElement('input');
        native.type = 'file';
        native.required = true;

        expect(element.validity.valueMissing).toBe(true);
        expect(element.validationMessage).toBe(native.validationMessage);
        expect(element.validationMessage).not.toBe('');
    });

    it('is satisfied once a file is chosen, and missing again once it is taken out', async () => {
        const form = await mount('<ui-file label="Proof" name="proof" required></ui-file>');
        const element = field(form);

        await choose(element, file('one.pdf'));

        expect(element.validity.valid).toBe(true);
        expect(form.checkValidity()).toBe(true);

        removers(element)[0]?.click();
        await settled(element);

        expect(element.validity.valueMissing).toBe(true);
    });

    it('takes the message the host wrote, and lets it go again', async () => {
        const form = await mount(
            '<ui-file label="Proof" name="proof" error="Dated in the last three months."></ui-file>',
        );
        const element = field(form);

        expect(element.validity.customError).toBe(true);
        expect(element.validationMessage).toBe('Dated in the last three months.');

        element.error = '';
        await element.updateComplete;

        expect(element.validity.valid).toBe(true);
    });
});

describe('the description a tooltip hands over', () => {
    it('renders the sentence where the input can reach it, after the message and the help', async () => {
        const form = await mount(
            '<ui-file label="Proof" name="proof" help="A bill or a statement." error="Needed."></ui-file>',
        );
        const element = field(form);

        expect(
            element.dispatchEvent(
                new CustomEvent('ui-describe', {
                    detail: 'Seen only by our team.',
                    cancelable: true,
                }),
            ),
            'taken',
        ).toBe(false);
        await element.updateComplete;

        expect(control(element).getAttribute('aria-describedby')).toBe('error help description');
    });
});

/** What the field is drawn in, read off the tokens. */
describe('the drawing', () => {
    it('draws the box as a field’s, lit as a field is, from the tokens', async () => {
        const form = await mountTuned(fixture);
        const element = field(form);
        const box = getComputedStyle(part(element, 'box'));

        expect(getComputedStyle(element).fontFamily).toBe('Georgia');
        expect(getComputedStyle(part(element, 'stack')).rowGap).toBe('5px');
        expect(getComputedStyle(part(element, 'label')).color).toBe('rgb(1, 2, 3)');
        expect([box.rowGap, box.paddingTop, box.borderTopWidth, box.borderTopColor]).toEqual([
            '5px',
            '10px',
            '1px',
            'rgb(7, 8, 9)',
        ]);
        expect([box.borderTopLeftRadius, box.backgroundColor]).toEqual(['7px', 'rgb(10, 11, 12)']);
        expect([box.color, box.boxShadow], 'its glow').toEqual([
            'rgb(13, 14, 15)',
            'rgb(16, 17, 18) 0px 0px 3px 0px',
        ]);
        expect([box.transitionDuration, box.transitionTimingFunction]).toEqual([
            '0.4s, 0.4s',
            'linear, linear',
        ]);
        expect(getComputedStyle(control(element)).color, 'the platform’s line').toBe(
            'rgb(4, 5, 6)',
        );
    });

    it('draws the button as the secondary button it is', async () => {
        // Measured against the real thing, as the menu's trigger is: the duplication is real, so
        // the check is that the two agree rather than that one exists.
        const form = await mount(`${fixture}<ui-button variant="secondary">Choose</ui-button>`);
        const element = field(form);
        const theirs = form.querySelector('ui-button')?.shadowRoot?.querySelector('button');

        if (theirs === null || theirs === undefined) {
            throw new Error('no button drawn');
        }

        const mine = button(element);
        const its = getComputedStyle(theirs);

        for (const property of [
            'paddingTop',
            'paddingRight',
            'borderTopLeftRadius',
            'backgroundColor',
            'color',
            'fontFamily',
            'fontSize',
            'lineHeight',
        ] as const) {
            expect(mine[property], property).toBe(its[property]);
        }

        expect(
            [mine.borderTopWidth, mine.borderTopColor],
            'its edge, as the button’s layer',
        ).toEqual([
            getComputedStyle(theirs, '::after').borderTopWidth,
            getComputedStyle(theirs, '::after').borderTopColor,
        ]);
        // The input is the button and room round it for the ring, four pixels a side.
        expect(control(element).getBoundingClientRect().height - 8).toBeCloseTo(
            theirs.getBoundingClientRect().height,
            0,
        );
    });

    it('draws the button from the tokens', async () => {
        const form = await mountTuned(fixture);
        const mine = button(field(form));

        expect([mine.marginInlineEnd, mine.paddingTop, mine.paddingLeft]).toEqual([
            '10px',
            '10px',
            '20px',
        ]);
        expect([mine.borderTopColor, mine.borderTopLeftRadius]).toEqual(['rgb(25, 26, 27)', '7px']);
        expect([mine.backgroundColor, mine.color, mine.fontFamily]).toEqual([
            'rgb(10, 11, 12)',
            'rgb(1, 2, 3)',
            'Georgia',
        ]);
        expect(mine.boxShadow, 'its lift').toBe('rgb(28, 29, 30) 1px 1px 0px 0px');
        expect([mine.transitionDuration, mine.transitionTimingFunction]).toEqual([
            '0.4s, 0.4s',
            'linear, linear',
        ]);
    });

    it('lights the button wherever the pointer is on the input, and presses it', async () => {
        const form = await mountTuned(fixture);
        const element = field(form);
        element.style.setProperty('--ui-duration-state', '0s');

        await userEvent.hover(control(element));

        expect([button(element).borderTopColor, button(element).backgroundColor]).toEqual([
            'rgb(31, 32, 33)',
            'rgb(22, 23, 24)',
        ]);

        await press(control(element), true);

        expect(button(element).backgroundColor).toBe('rgb(34, 35, 36)');
        expect(button(element).transitionDuration, 'at once').toBe('0s');
    });

    it('leaves the button alone under the pointer where the field cannot be used', async () => {
        const form = await mountTuned(
            '<ui-file label="Statement" name="statement" disabled></ui-file>',
        );
        const element = field(form);
        element.style.setProperty('--ui-duration-state', '0s');

        await userEvent.hover(control(element), { force: true });

        expect(button(element).backgroundColor).toBe('rgb(10, 11, 12)');
    });

    it('rings the button the keys press, and not the whole input', async () => {
        const form = await mountTuned(fixture);
        const element = field(form);

        control(element).focus();
        await userEvent.keyboard('{ArrowRight}');

        expect(control(element).matches(':focus-visible')).toBe(true);
        expect(getComputedStyle(control(element)).outlineStyle).toBe('none');
        expect([
            button(element).outlineStyle,
            button(element).outlineWidth,
            button(element).outlineColor,
            button(element).outlineOffset,
        ]).toEqual(['solid', '2px', 'rgb(37, 38, 39)', '2px']);
    });

    it('edges the box in the danger in error', async () => {
        const form = await mountTuned(
            '<ui-file label="Proof" name="proof" error="Needed."></ui-file>',
        );
        const box = getComputedStyle(part(field(form), 'box'));

        expect([box.borderTopColor, box.color]).toEqual(['rgb(19, 20, 21)', 'rgb(19, 20, 21)']);
    });

    it('edges the box in the accent on the pointer’s fill while files are over it', async () => {
        const form = await mountTuned(fixture);
        const element = field(form);
        element.style.setProperty('--ui-duration-state', '0s');

        await drag(element, ['dragenter'], carrying(file('one.pdf')));
        const box = getComputedStyle(part(element, 'box'));

        expect([box.borderTopColor, box.backgroundColor]).toEqual([
            'rgb(13, 14, 15)',
            'rgb(22, 23, 24)',
        ]);
        expect(
            [
                getComputedStyle(control(element)).color,
                getComputedStyle(part(element, 'drop')).color,
            ],
            'what it says, in the text on that fill',
        ).toEqual(['rgb(1, 2, 3)', 'rgb(1, 2, 3)']);
    });

    it('fades a field that cannot be used by its colours, lights it with nothing, and mutes what it says', async () => {
        const form = await mountTuned(fixture);
        const element = field(form);

        await choose(element, file('one.pdf'));
        // The motion out, flushed before the colours move, so they are read where they land.
        element.style.setProperty('--ui-duration-state', '0s');
        expect(getComputedStyle(part(element, 'box')).transitionDuration).toBe('0s, 0s');
        element.disabled = true;
        await element.updateComplete;
        const box = getComputedStyle(part(element, 'box'));

        expect(box.borderTopColor).toBe(
            computed('border-top-color', 'color-mix(in srgb, rgb(7, 8, 9) 50%, transparent)'),
        );
        expect(box.backgroundColor).toBe(
            computed('background-color', 'color-mix(in srgb, rgb(10, 11, 12) 50%, transparent)'),
        );
        expect([box.boxShadow, box.opacity], 'faded by its colours, not veiled').toEqual([
            'none',
            '1',
        ]);
        expect([
            getComputedStyle(control(element)).opacity,
            getComputedStyle(control(element)).cursor,
        ]).toEqual(['0.5', 'not-allowed']);
        expect(getComputedStyle(part(element, 'label')).color, 'its label').toBe('rgb(4, 5, 6)');
        expect(getComputedStyle(part(element, 'files')).color, 'its files').toBe('rgb(4, 5, 6)');
        expect(
            element.renderRoot.querySelector('[part="drop"]'),
            'and nothing of a drop it would refuse',
        ).toBeNull();
    });

    it('draws the line about dropping, the files and their buttons from the tokens', async () => {
        const form = await mountTuned(fixture);
        const element = field(form);

        await choose(element, file('one.pdf'));

        const line = getComputedStyle(part(element, 'drop'));
        const list = getComputedStyle(part(element, 'files'));
        const row = getComputedStyle(part(element, 'file'));
        const remover = removers(element)[0];

        if (remover === undefined) {
            throw new Error('no button to take the file out');
        }

        const drawn = getComputedStyle(remover);
        const glyph = getComputedStyle(inside(element, '[part="remove"] svg'));

        expect([line.color, line.fontSize]).toEqual(['rgb(4, 5, 6)', '11px']);
        expect([list.color, list.fontSize, row.columnGap]).toEqual([
            'rgb(1, 2, 3)',
            '11px',
            '10px',
        ]);
        expect([drawn.color, drawn.borderTopLeftRadius]).toEqual(['rgb(4, 5, 6)', '7px']);
        expect([drawn.transitionDuration, drawn.transitionTimingFunction]).toEqual([
            '0.4s',
            'linear',
        ]);
        expect(
            remover.getBoundingClientRect().height,
            'a target WCAG 2.5.8 takes',
        ).toBeGreaterThanOrEqual(24);
        expect(remover.getBoundingClientRect().width).toBeGreaterThanOrEqual(24);
        expect([glyph.width, glyph.strokeWidth]).toEqual(['19px', '3px']);
        expect(
            [...inside(element, '[part="remove"] svg').querySelectorAll('path')].map((path) =>
                path.getAttribute('d'),
            ),
            'a cross',
        ).toEqual(['M18 6 6 18', 'm6 6 12 12']);
        expect(inside(element, '[part="remove"] svg').getAttribute('aria-hidden')).toBe('true');
    });

    it('lights a file’s button under the pointer, and rings it for the keys', async () => {
        const form = await mountTuned(fixture);
        const element = field(form);
        element.style.setProperty('--ui-duration-state', '0s');

        await choose(element, file('one.pdf'));
        const remover = removers(element)[0];

        if (remover === undefined) {
            throw new Error('no button to take the file out');
        }

        await userEvent.hover(remover);

        expect(getComputedStyle(remover).backgroundColor).toBe('rgb(22, 23, 24)');

        remover.focus();
        await userEvent.keyboard('{ArrowRight}');

        expect(remover.matches(':focus-visible')).toBe(true);
        expect([
            getComputedStyle(remover).outlineStyle,
            getComputedStyle(remover).outlineColor,
        ]).toEqual(['solid', 'rgb(37, 38, 39)']);
    });

    it('draws the help and the message from the tokens', async () => {
        const form = await mountTuned(
            '<ui-file label="Proof" name="proof" help="A bill." error="Needed."></ui-file>',
        );
        const element = field(form);
        const help = getComputedStyle(part(element, 'help'));
        const error = getComputedStyle(part(element, 'error'));

        expect([help.color, help.fontSize]).toEqual(['rgb(1, 2, 3)', '11px']);
        expect([error.color, error.fontSize]).toEqual(['rgb(19, 20, 21)', '11px']);
    });

    it('edges the box in the mode’s highlight while files are over it, and its grey where it cannot be used, under forced colours', async () => {
        await emulate('forced-colors', 'active');
        const form = await mount(
            `${fixture}<ui-file label="Statement" name="statement" disabled></ui-file>`,
        );
        const [plain, disabled] = [...form.querySelectorAll('ui-file')];

        if (plain === undefined || disabled === undefined) {
            throw new Error('two fields in the fixture');
        }

        plain.style.setProperty('--ui-duration-state', '0s');
        await drag(plain, ['dragenter'], carrying(file('one.pdf')));

        expect(getComputedStyle(part(plain, 'box')).borderTopColor).toBe(
            computed('border-top-color', 'Highlight'),
        );
        expect(getComputedStyle(part(disabled, 'box')).borderTopColor).toBe(
            computed('border-top-color', 'GrayText'),
        );
        expect(getComputedStyle(part(disabled, 'box')).opacity, 'drawn rather than veiled').toBe(
            '1',
        );
    });
});

/**
 * The stories are the playground, and mounting them here is what puts it behind the gate, each
 * state under axe, since each is different markup and can fail on its own.
 */
describe('accessibility', () => {
    it('has no violations as a labelled field', async () => {
        await expectAccessible(await mountStory(FileStory, meta, 'File'));
    });

    it('has no violations in a form, with its buttons', async () => {
        await expectAccessible(await mountStory(InAForm, meta, 'InAForm'));
    });

    it('has no violations for one file, disabled, or in error', async () => {
        await expectAccessible(await mountStory(States, meta, 'States'));
    });

    it('has no violations right to left', async () => {
        await expectAccessible(await mountStory(RightToLeft, meta, 'RightToLeft'));
    });

    it('has no violations holding files, with a file’s button focused', async () => {
        const form = await mount(fixture);
        const element = field(form);

        await choose(element, [file('one.pdf'), file('two.png')]);
        removers(element)[0]?.focus();

        await expectAccessible(form);
    });
});
