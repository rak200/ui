import { afterEach, describe, expect, it } from 'vitest';
import { landed, play, stay } from '../src/play.js';

/**
 * A control 100px by 40px whose sheet starts an effect at each moment, as a component's hands it
 * over: a turn on the control for a press, longer on its `::after` and longest under it on the
 * `.wave`, a shorter one for the click, one under it for the pointer's arrival and another for the
 * focus's, one on the control and one on its layer for as long as the focus stays, and a loop that
 * never ends, which no moment started. Each far longer than a test takes, which ends every one itself.
 */
function mount(time = '240ms'): HTMLButtonElement {
    const style = document.createElement('style');
    style.textContent = `
        @keyframes turned { from { rotate: 90deg; } }
        @keyframes swept { from { opacity: 0; } }
        @keyframes thrown { from { scale: 0; } }
        @keyframes let-go { from { translate: 10px; } }
        @keyframes come-in { from { filter: blur(1px); } }
        @keyframes seen { from { opacity: 0.5; } }
        @keyframes grown { from { zoom: 2; } }
        @keyframes lit { from { outline-width: 9px; } }
        @keyframes busy { to { color: red; } }
        button { animation: busy 1s infinite; }
        button::before { content: ''; animation: busy 1s infinite; }
        button::after { content: ''; }
        button[data-press] { animation: busy 1s infinite, turned 20s; }
        button[data-press]::after { animation: swept 30s; }
        .wave[data-press] { position: absolute; animation: thrown 40s; }
        button[data-click] { animation: busy 1s infinite, let-go 10s; }
        button[data-stay] { animation: busy 1s infinite, grown 12s; }
        button[data-stay]::after { animation: lit 14s; }
        .wave[data-enter] { position: absolute; animation: come-in 25s; }
        .wave[data-focus] { position: absolute; animation: seen 15s; }
    `;

    const control = document.createElement('button');
    control.textContent = 'Plays';
    control.style.cssText = 'box-sizing: border-box; width: 100px; height: 40px';
    control.style.setProperty('--ui-fx-play-enter', time);
    control.style.setProperty('--ui-fx-play-focus', time);
    control.style.setProperty('--ui-fx-play-press', time);
    control.style.setProperty('--ui-fx-play-click', time);
    control.style.setProperty('--ui-fx-play-stay', time);

    const round = document.createElement('div');
    round.append(control);
    document.body.append(style, round);

    return control;
}

/** The moments the control is marked with, in the order a reader brings them. */
function marks(control: HTMLElement): readonly string[] {
    return ['enter', 'focus', 'press', 'click', 'stay'].filter((moment) =>
        control.hasAttribute(`data-${moment}`),
    );
}

/** Everything playing on the control and on what was laid round it, by name. */
function playing(control: HTMLElement): readonly string[] {
    return (control.parentElement?.getAnimations({ subtree: true }) ?? [])
        .map((animation) => (animation as CSSAnimation).animationName)
        .filter((name) => name !== 'busy');
}

/** The one animation of that name playing on the control or on what was laid round it. */
function named(control: HTMLElement, name: string): CSSAnimation {
    const found = (control.parentElement?.getAnimations({ subtree: true }) ?? []).filter(
        (animation): animation is CSSAnimation =>
            (animation as CSSAnimation).animationName === name,
    );

    if (found.length !== 1 || found[0] === undefined) {
        throw new Error(`${String(found.length)} animations named ${name}, where one plays`);
    }

    return found[0];
}

/** Ends an animation at once, and waits until whoever was waiting for it has heard. */
async function end(animation: Animation): Promise<void> {
    animation.finish();
    await animation.finished;
    // What waits for several hears each a microtask later, and answers in one after that.
    await new Promise((done) => setTimeout(done));
}

/** The spans laid under the control. */
function waves(control: HTMLElement): readonly Element[] {
    return [...(control.parentElement?.querySelectorAll('.wave') ?? [])];
}

afterEach(() => {
    document.body.replaceChildren();
});

describe('landed', () => {
    it.each([
        ["the pointer's primary button", new PointerEvent('pointerdown', { button: 0 }), true],
        ["the pointer's secondary button", new PointerEvent('pointerdown', { button: 2 }), false],
        ['Space', new KeyboardEvent('keydown', { key: ' ' }), true],
        ['Enter', new KeyboardEvent('keydown', { key: 'Enter' }), true],
        ['Space held', new KeyboardEvent('keydown', { key: ' ', repeat: true }), false],
        ['Enter held', new KeyboardEvent('keydown', { key: 'Enter', repeat: true }), false],
        ['another key', new KeyboardEvent('keydown', { key: 'a' }), false],
    ])('reads %s', (_what, event, lands) => {
        expect(landed(event)).toBe(lands);
    });
});

describe('play', () => {
    it.each([
        ['enter', ['come-in']],
        ['focus', ['seen']],
        ['press', ['turned', 'swept', 'thrown']],
        ['click', ['let-go']],
    ] as const)('starts what the sheet declares under %s, and nothing else', (moment, names) => {
        const control = mount();

        play(control, moment);

        expect(marks(control)).toEqual([moment]);
        expect(new Set(playing(control))).toEqual(new Set(names));
    });

    it('keeps the mark until the last effect it started is over, and takes no other for one', async () => {
        const control = mount();

        play(control, 'press');
        await end(named(control, 'turned'));

        expect(control.hasAttribute('data-press'), "the control's own is over").toBe(true);

        await end(named(control, 'swept'));

        expect(control.hasAttribute('data-press'), "and its layer's").toBe(true);

        await end(named(control, 'thrown'));

        // The loop, on the control and on its layer, goes on: it was playing before.
        expect(control.hasAttribute('data-press'), "and the wave's, the last").toBe(false);
        expect(waves(control), 'nothing left under it').toEqual([]);
    });

    it('waits for the effect on a layer of the control where that is the last', async () => {
        const control = mount();

        play(control, 'press');
        await end(named(control, 'turned'));
        await end(named(control, 'thrown'));

        expect(control.hasAttribute('data-press')).toBe(true);
        expect(waves(control)).toHaveLength(1);
    });

    it("hands the sheet the control's size, on the control and on what is laid under it", () => {
        const control = mount();
        control.style.scale = '0.5';

        play(control, 'press');

        const [wave] = waves(control);

        // Its own size, whatever it is drawn at.
        for (const element of [control, wave as HTMLElement]) {
            expect(element.style.getPropertyValue('--ui-fx-width')).toBe('100px');
            expect(element.style.getPropertyValue('--ui-fx-height')).toBe('40px');
        }

        expect(wave?.nextElementSibling, 'laid before it').toBe(control);
    });

    it('starts it all over where the moment comes again, and leaves the mark to the last', async () => {
        const control = mount();

        play(control, 'press');

        const first = named(control, 'turned');
        const thrown = named(control, 'thrown');
        first.currentTime = 15_000;

        play(control, 'press');

        const second = named(control, 'turned');

        expect(second, 'another').not.toBe(first);
        expect(first.playState, 'the first given up').toBe('idle');
        expect(second.currentTime, 'from its start').toBe(0);

        // The first circle runs out on its own, and takes nothing of the second's with it.
        await end(thrown);

        expect(waves(control)).toHaveLength(1);
        expect(control.hasAttribute('data-press')).toBe(true);

        await end(second);
        await end(named(control, 'swept'));
        await end(named(control, 'thrown'));

        expect(control.hasAttribute('data-press')).toBe(false);
    });

    it('holds the four moments apart, each over on its own', async () => {
        const control = mount();

        play(control, 'enter');
        play(control, 'focus');
        play(control, 'press');
        play(control, 'click');

        expect(marks(control)).toEqual(['enter', 'focus', 'press', 'click']);

        await end(named(control, 'let-go'));

        expect(marks(control), 'the click').toEqual(['enter', 'focus', 'press']);

        await end(named(control, 'come-in'));

        expect(marks(control), 'the arrival').toEqual(['focus', 'press']);

        await end(named(control, 'seen'));

        expect(marks(control), "the focus's").toEqual(['press']);
        expect(waves(control), 'their spans with them, and no other').toHaveLength(1);
    });

    it('gives the mark up where the control leaves the page partway', async () => {
        const control = mount();

        play(control, 'press');
        control.parentElement?.remove();
        // What it played is cancelled, which the platform says as the next frame is drawn.
        await expect.poll(() => control.hasAttribute('data-press')).toBe(false);

        expect(waves(control)).toEqual([]);
    });

    it.each([
        ['the sheet chose nothing', ''],
        ['the collapse took the time', '0.01ms'],
        ['a host took it', '0s'],
    ])('plays nothing where %s', (_why, time) => {
        const control = mount(time);

        play(control, 'enter');
        play(control, 'focus');
        play(control, 'press');
        play(control, 'click');
        stay(control);

        expect(marks(control)).toEqual([]);
        expect(waves(control)).toEqual([]);
        expect(control.style.getPropertyValue('--ui-fx-width')).toBe('');
    });

    it('plays where a sheet writes the time in seconds', () => {
        const control = mount('0.24s');

        play(control, 'press');

        expect(control.hasAttribute('data-press')).toBe(true);
    });
});

describe('stay', () => {
    it('begins what the sheet keeps going while the focus stays, and nothing else', () => {
        const control = mount();

        stay(control);

        expect(marks(control)).toEqual(['stay']);
        expect(new Set(playing(control))).toEqual(new Set(['grown', 'lit']));
        expect(waves(control), 'nothing laid under it').toEqual([]);
    });

    it('begins it again from its start at the next arrival, on the control and on its layer', () => {
        const control = mount();

        stay(control);

        const first = [named(control, 'grown'), named(control, 'lit')];

        for (const animation of first) {
            animation.currentTime = 5000;
        }

        stay(control);

        for (const [at, name] of ['grown', 'lit'].entries()) {
            const again = named(control, name);

            expect(again, `another ${name}`).not.toBe(first[at]);
            expect(again.currentTime, `${name} from its start`).toBe(0);
            expect(first[at]?.playState, `the first ${name} given up`).toBe('idle');
        }
    });

    it('leaves the mark once it has settled, and begins it again from there too', async () => {
        const control = mount();

        stay(control);
        await end(named(control, 'grown'));
        await end(named(control, 'lit'));

        expect(playing(control), 'settled').toEqual([]);
        expect(marks(control)).toEqual(['stay']);

        stay(control);

        expect(new Set(playing(control)), 'and again').toEqual(new Set(['grown', 'lit']));
    });

    it('goes on with it while a moment that plays once comes and goes', async () => {
        const control = mount();

        stay(control);

        const lit = named(control, 'lit');

        play(control, 'focus');
        await end(named(control, 'seen'));

        expect(marks(control)).toEqual(['stay']);
        expect(named(control, 'lit'), 'the same one').toBe(lit);
    });
});
