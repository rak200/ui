/**
 * Where the focus starts in a surface that takes it in. #492
 *
 * Read straight off the walk, on a surface of the test's own: what a dialog and a popover do with it
 * is in their suites. Each case is where Tab stops in Chromium 153, Firefox 155 and WebKit 26.5,
 * measured, but for the box that scrolls, which WebKit's passes by and the other two's does not.
 */

import { afterEach, describe, expect, it } from 'vitest';
import { enter, start } from '../src/start.js';

/** Defines a component that draws `markup` in a root of its own. */
function component(name: string, markup: string): void {
    customElements.define(
        name,
        class extends HTMLElement {
            constructor() {
                super();
                this.attachShadow({ mode: 'open', delegatesFocus: true }).innerHTML = markup;
            }
        },
    );
}

component('test-start-draws', '<p>Drawn</p><button type="button" id="here">Drawn</button>');
component('test-start-radio', '<input type="radio" name="r" id="here" />');
component(
    'test-start-chosen',
    '<input type="radio" name="r" /><input type="radio" name="r" id="here" checked />',
);
component(
    'test-start-slots',
    '<slot name="first"></slot><slot><button type="button" id="here">Fallback</button></slot>',
);
component('test-start-late', '');

/**
 * A surface that holds `markup` and has just taken the focus, as a dialog has once the platform has
 * opened it. In each fixture what the focus starts on is `#here`.
 */
function surface(markup: string): HTMLElement {
    const host = document.createElement('div');

    host.id = 'surface';
    host.tabIndex = -1;
    host.innerHTML = markup;
    document.body.append(host);
    host.focus();

    return host;
}

/** The `id` of what has the focus, in whatever shadow root it is. */
function active(): string | undefined {
    let at = document.activeElement;

    while (at?.shadowRoot?.activeElement instanceof Element) {
        at = at.shadowRoot.activeElement;
    }

    return at?.id;
}

/** Lets the frame a deferred move waits for go by. */
async function frame(): Promise<void> {
    await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
            resolve();
        });
    });
}

afterEach(() => {
    document.body.replaceChildren();
});

describe('the first of some elements Tab would stop at', () => {
    it.each([
        ['a control, past text', '<p>Text</p><button id="here">A</button><button>B</button>'],
        [
            'a control held deeper',
            '<section><p><input id="here" /></p></section><button>B</button>',
        ],
        [
            'a field of a form with one named children, which the form hands out as its own',
            '<form><input id="here" /><input name="children" /></form><button>B</button>',
        ],
        [
            'a control past a disabled one',
            '<button disabled>A</button><button id="here">B</button>',
        ],
        [
            'a link with an address, past one with none',
            '<a>No address</a><a id="here" href="#x">Link</a>',
        ],
        ['a control past one out of sight', '<p hidden><button>A</button></p><input id="here" />'],
        ['an editable', '<div id="here" contenteditable>Text</div><button>B</button>'],
        ['a frame', '<iframe id="here" title="Frame"></iframe><button>B</button>'],
        [
            'a control past a box that scrolls',
            `<div style="overflow: auto; block-size: 2rem"><p style="block-size: 9rem">Tall</p></div>
            <button id="here">B</button>`,
        ],
        [
            'what a box out of the tab order holds',
            '<div tabindex="-1">Box <button id="here">A</button></div><button>B</button>',
        ],
        [
            'a control past an editable out of the tab order',
            '<div contenteditable tabindex="-1">Text</div><button id="here">B</button>',
        ],
        ['a control a component draws', '<test-start-draws></test-start-draws><button>B</button>'],
        [
            'the stop a component draws, and not where the platform delegates its focus',
            '<test-start-chosen></test-start-chosen><button>B</button>',
        ],
        [
            'a control in the order a component draws it, and not as it was written',
            '<test-start-slots><button>A</button><button slot="first" id="here">B</button></test-start-slots>',
        ],
        ['a control a slot falls back to', '<test-start-slots></test-start-slots>'],
        [
            'a control past a component out of the tab order, with what it was given',
            '<test-start-slots tabindex="-1"><button>A</button></test-start-slots><button id="here">B</button>',
        ],
        [
            'the radio checked in its group',
            '<input type="radio" name="r" /><input type="radio" name="r" id="here" checked />',
        ],
        [
            'the first radio of a group with none checked',
            '<input type="radio" name="r" id="here" /><input type="radio" name="r" />',
        ],
        [
            'a radio with no name, which is in no group',
            '<input type="radio" id="here" /><input type="radio" checked />',
        ],
        [
            'a radio of another name than the checked one',
            '<input type="radio" name="r" id="here" /><input type="radio" name="s" checked />',
        ],
        [
            'a radio of another form than the checked one',
            `<form><input type="radio" name="r" id="here" /></form>
            <form><input type="radio" name="r" checked /></form>`,
        ],
        [
            'a radio of another tree than the checked one',
            '<test-start-radio></test-start-radio><input type="radio" name="r" checked />',
        ],
    ])('is %s', (_, markup) => {
        expect([enter(surface(markup).children), active()]).toEqual([true, 'here']);
    });

    it('is none of them where none takes the focus, which stays where it was', () => {
        const host = surface('<p>Text</p><button disabled>A</button><a>No address</a>');

        expect([enter(host.children), active()]).toEqual([false, 'surface']);
    });
});

describe('where the focus starts in a surface', () => {
    it.each([
        ['the first control', '<p>Text</p><button id="here">A</button><button>B</button>'],
        [
            'the element marked autofocus, over the first control',
            '<button>A</button><p><button id="here" autofocus>B</button></p>',
        ],
        [
            'a heading marked, though out of the tab order, and not the link in it',
            '<h2 id="here" tabindex="-1" autofocus>Title <a href="#x">?</a></h2><button>B</button>',
        ],
        [
            'the first stop of a component marked, and not where the platform delegates its focus',
            '<button>A</button><test-start-chosen autofocus></test-start-chosen>',
        ],
        [
            'the next marked, where the first takes no focus',
            '<button>A</button><button autofocus disabled>B</button><button id="here" autofocus>C</button>',
        ],
        [
            'the first control, where nothing marked takes the focus',
            '<button id="here">A</button><p autofocus>Text <a href="#x">Link</a></p>',
        ],
    ])('is %s', (_, markup) => {
        start(surface(markup));

        expect(active()).toBe('here');
    });

    it('is the surface itself where nothing in it takes the focus', () => {
        start(surface('<p>Text</p><button disabled>A</button>'));

        expect(active()).toBe('surface');
    });

    it('is where the page put it, where that is not on the surface', () => {
        const host = surface('<button autofocus>A</button><button>B</button>');
        const elsewhere = document.createElement('button');

        elsewhere.id = 'elsewhere';
        document.body.append(elsewhere);
        elsewhere.focus();
        start(host);

        expect(active()).toBe('elsewhere');
    });

    it('waits a frame for a component that has yet to draw, on the surface meanwhile', async () => {
        const host = surface('<test-start-late></test-start-late><button id="next">B</button>');

        start(host);

        expect(active(), 'and not on the control after it').toBe('surface');

        for (const late of host.querySelectorAll('test-start-late')) {
            late.shadowRoot?.append(
                Object.assign(document.createElement('button'), { id: 'here' }),
            );
        }

        await frame();

        expect(active()).toBe('here');
    });

    it('leaves it where the page moved it while a component was drawing', async () => {
        const host = surface('<test-start-late></test-start-late><button id="next">B</button>');

        start(host);
        host.querySelector<HTMLElement>('#next')?.focus();
        await frame();

        expect(active()).toBe('next');
    });
});
