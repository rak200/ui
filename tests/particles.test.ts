import { afterEach, describe, expect, it, vi } from 'vitest';
import { scatter } from '../src/particles.js';

/** What a press can throw, and how many leave together. */
const flocks = [
    ['sparks', 16],
    ['beams', 12],
    ['confetti', 24],
    ['fragments', 18],
] as const;

/**
 * A control 100px by 40px in a shadow root, with what a component's sheet hands it: the choice, and
 * a time of 400ms, which each flight counts from.
 */
function mount(thrown: string, time = '400ms'): HTMLButtonElement {
    const host = document.createElement('div');
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `
        <style>
            button {
                box-sizing: border-box;
                width: 100px;
                height: 40px;
                --ui-fx-throw: ${thrown};
                --ui-fx-throw-time: ${time};
            }
        </style>
        <button>B</button>`;
    document.body.append(host);

    const control = root.querySelector('button');

    if (control === null) {
        throw new Error('no control in the fixture');
    }

    return control;
}

/** The flocks that left the control and are not over, the first thrown first. */
function flying(control: HTMLElement): readonly HTMLElement[] {
    return [...(control.parentNode?.querySelectorAll<HTMLElement>('.flock') ?? [])];
}

/** Throws `name` with every chance come out at `chance`, from 0 to 1, and returns the flock. */
function thrown(name: string, chance: number): HTMLElement {
    vi.spyOn(Math, 'random').mockReturnValue(chance);
    const control = mount(name);

    scatter(control);

    const [flock] = flying(control);

    if (flock === undefined) {
        throw new Error(`no ${name} left the control`);
    }

    return flock;
}

/** The numbers in a value, in the order they are written. */
function numbers(value: unknown): readonly number[] {
    return [...String(value).matchAll(/-?\d+(?:\.\d+)?(?:e-?\d+)?/g)].map(([figure]) =>
        Number(figure),
    );
}

/** One particle's flight: how long, on which curve, and what it does at each keyframe. */
function flight(flock: HTMLElement, index: number) {
    const particle = flock.children[index] as HTMLElement;
    const [animation] = particle.getAnimations();
    const effect = animation?.effect as KeyframeEffect;
    const { duration, easing } = effect.getTiming();

    return {
        size: numbers(particle.style.getPropertyValue('--ui-fx-size')),
        lasts: Number(duration),
        easing,
        frames: effect.getKeyframes().map(({ computedOffset, transform, opacity }) => ({
            at: computedOffset,
            transform: transform === undefined ? undefined : numbers(transform),
            opacity: opacity === undefined ? undefined : Number(opacity),
        })),
    };
}

/** Holds one list of numbers to another, each to a hundredth. */
function close(found: readonly number[] | undefined, wanted: readonly number[], what = ''): void {
    expect(found, what).toHaveLength(wanted.length);

    for (const [index, value] of wanted.entries()) {
        expect(found?.[index], what).toBeCloseTo(value, 2);
    }
}

/** A turn of the event loop, by which what waited on a flight has heard it end. */
const turn = (): Promise<void> => new Promise((resolve) => setTimeout(resolve));

afterEach(() => {
    vi.restoreAllMocks();
    document.body.replaceChildren();
});

describe('the flock a press throws', () => {
    it.each(flocks)(
        'throws %s, %i together, from the top layer, where no reader is told of them',
        (name, count) => {
            const control = mount(name);

            scatter(control);

            const [flock, ...more] = flying(control);

            expect(more).toEqual([]);
            expect(flock?.children).toHaveLength(count);
            expect(flock?.dataset['thrown']).toBe(name);
            expect(flock?.popover, 'nothing else closes it').toBe('manual');
            expect(flock?.matches(':popover-open'), 'in the top layer').toBe(true);
            expect(flock?.getAttribute('aria-hidden')).toBe('true');
            expect(flock?.nextElementSibling, 'beside the control').toBe(control);
        },
    );

    it('is over once the last of them has landed, and not before', async () => {
        const control = mount('sparks');

        scatter(control);

        const flights = flying(control)[0]?.getAnimations({ subtree: true }) ?? [];
        const [last, ...others] = flights;

        for (const one of flights) {
            one.pause();
        }

        for (const one of others) {
            one.finish();
        }

        await turn();

        expect(flying(control), 'one still flying').toHaveLength(1);

        last?.finish();
        await last?.finished;
        await turn();

        expect(flying(control)).toEqual([]);
    });

    it('is over too once its flights are cancelled, as a control taken off the page cancels them', async () => {
        const control = mount('sparks');

        scatter(control);

        for (const one of flying(control)[0]?.getAnimations({ subtree: true }) ?? []) {
            one.cancel();
        }

        await turn();

        expect(flying(control)).toEqual([]);
    });

    it('leaves the last one flying as another is thrown', () => {
        const control = mount('beams');

        scatter(control);

        const [first] = flying(control);

        scatter(control);

        expect(flying(control)).toHaveLength(2);
        expect(flying(control)[0]).toBe(first);
        expect(first?.getAnimations({ subtree: true })).toHaveLength(12);
    });

    it.each([
        ['a sheet that chose nothing to throw', 'none', '400ms'],
        ['a name nothing is thrown by', 'glitter', '400ms'],
        ['the collapse, which took the time to 0.01ms', 'sparks', '0.01ms'],
        ['a host who took the time to nothing', 'sparks', '0s'],
        ['a sheet that handed no time', 'sparks', ''],
    ])('throws nothing under %s', (_where, name, time) => {
        const control = mount(name, time);

        scatter(control);

        expect(flying(control)).toEqual([]);
    });
});

/*
 * Where each is on its way, from a control 100px by 40px: 50px across and 20px down from its middle
 * to its edge. Every number was worked out apart from the code, with chance at one end of what it
 * can come out at and half-way, so each formula is held at two points.
 */
describe('how each of them flies', () => {
    it.each([
        // The first leaves to the right, and the fifth of sixteen straight down.
        [0, 0, 4, 350, [50, 0], [70, 0]],
        [0, 4, 4, 350, [0, 20], [0, 40]],
        // Three tenths of its share of the turn further round.
        [0.5, 0, 6, 425, [49.653, 2.351], [87.39, 6.817]],
        [0.5, 4, 6, 425, [-5.877, 19.861], [-10.343, 57.598]],
    ] as const)(
        'shrinks a spark as it leaves the edge, lit for the first half — chance %f, the spark at %i',
        (chance, index, size, lasts, from, to) => {
            const spark = flight(thrown('sparks', chance), index);

            close(spark.size, [size]);
            expect(spark.lasts).toBeCloseTo(lasts, 3);
            expect(spark.easing).toBe('cubic-bezier(0.15, 0.6, 0.3, 1)');
            expect(spark.frames.map(({ at, opacity }) => [at, opacity])).toEqual([
                [0, 1],
                [0.5, 1],
                [1, 0],
            ]);
            close(spark.frames[0]?.transform, [...from, 1]);
            expect(spark.frames[1]?.transform).toBeUndefined();
            close(spark.frames[2]?.transform, [...to, 0.3]);
        },
    );

    it.each([
        [0, 0, 50, 280, [50, 0], 0, [100, 0]],
        [0, 3, 50, 280, [0, 20], 1.571, [0, 70]],
        [0.5, 0, 70, 320, [49.384, 3.129], 0.157, [118.523, 14.079]],
        [0.5, 3, 70, 320, [-7.822, 19.754], 1.728, [-18.772, 88.892]],
    ] as const)(
        'runs a beam out to its length, and its tail after its head — chance %f, the beam at %i',
        (chance, index, size, lasts, from, angle, to) => {
            const beam = flight(thrown('beams', chance), index);

            close(beam.size, [size]);
            expect(beam.lasts).toBeCloseTo(lasts, 3);
            expect(beam.easing).toBe('cubic-bezier(0.2, 0.8, 0.3, 1)');
            expect(beam.frames.map(({ at, opacity }) => [at, opacity])).toEqual([
                [0, 1],
                [0.3, undefined],
                [0.5, 1],
                [1, 0],
            ]);
            close(beam.frames[0]?.transform, [...from, angle, 0], 'nothing of it yet');
            close(beam.frames[1]?.transform, [...from, angle, 1], 'its whole length');
            expect(beam.frames[2]?.transform).toBeUndefined();
            close(beam.frames[3]?.transform, [...to, angle, 0], 'gone where its head was');
        },
    );

    it.each([
        [
            0,
            0,
            4,
            480,
            [
                [0, 50, 0, 0, 1],
                [5, 73.952, 0, -172.8, 1],
                [7, 79.636, 0, -241.92, 0.75],
                [10, 85.61, 0, -345.6, 0],
            ],
        ],
        [
            0,
            5,
            4,
            480,
            [
                [0, -8.682, 19.696, 0, 1],
                [5, -12.842, 43.284, -172.8, 1],
                [7, -13.829, 48.882, -241.92, 0.75],
                [10, -14.866, 54.765, -345.6, 0],
            ],
        ],
        [
            0.5,
            5,
            8,
            580,
            [
                [0, -13.782, 19.225, 0, 1],
                [5, -25.527, 60.185, 0, 1],
                [7, -28.016, 68.865, 0, 0.75],
                [10, -30.447, 77.345, 0, 0],
            ],
        ],
    ] as const)(
        'slows a fragment on its way, straight and spinning — chance %f, the fragment at %i',
        (chance, index, size, lasts, places) => {
            const fragment = flight(thrown('fragments', chance), index);

            close(fragment.size, [size]);
            expect(fragment.lasts).toBeCloseTo(lasts, 3);
            expect(fragment.easing, 'its air is in its keyframes').toBe('linear');
            expect(fragment.frames).toHaveLength(11);

            for (const [step, across, down, spun, opacity] of places) {
                const frame = fragment.frames[step];

                expect(frame?.at).toBeCloseTo(step / 10, 5);
                close(frame?.transform, [across, down, spun], `step ${String(step)}`);
                expect(frame?.opacity).toBeCloseTo(opacity, 5);
            }
        },
    );

    it.each([
        [
            0,
            5,
            800,
            [
                [0, -40, -20, 0, 0, 1],
                [1, -50.477, -29.697, -36, 36, 1],
                [6, -87.25, -28.782, -216, 216, 1],
                [10, -90.293, 3.479, -360, 360, 0.667],
                [12, -98.882, 24.478, -432, 432, 0],
            ],
        ],
        [
            0.5,
            6.5,
            960,
            [
                [0, 0, -14, 0, 0, 1],
                [1, -2.043, -36.407, 0, 72, 1],
                [6, -5.881, -55.353, 0, 432, 1],
                [10, -6.182, -17.671, 0, 720, 0.667],
                [12, 5.008, 8.104, 0, 864, 0],
            ],
        ],
        // A quarter too: at the other two its flutter starts on a node, where either way is one.
        [
            0.25,
            5.75,
            880,
            [
                [0, -20, -17, 0, 0, 1],
                [1, -26.984, -33.688, -19.8, 52.8, 1],
                [6, -43.498, -45.359, -118.8, 316.8, 1],
                [10, -54.902, -11.514, -198, 528, 0.667],
                [12, -51.73, 11.557, -237.6, 633.6, 0],
            ],
        ],
    ] as const)(
        'throws a scrap of confetti up from the top, and lets it flutter down — chance %f',
        (chance, size, lasts, places) => {
            const scrap = flight(thrown('confetti', chance), 0);

            close(scrap.size, [size]);
            expect(scrap.lasts).toBeCloseTo(lasts, 3);
            expect(scrap.easing, 'its air is in its keyframes').toBe('linear');
            expect(scrap.frames).toHaveLength(13);

            for (const [step, across, down, spun, flipped, opacity] of places) {
                const frame = scrap.frames[step];

                expect(frame?.at).toBeCloseTo(step / 12, 5);
                close(frame?.transform, [across, down, spun, flipped], `step ${String(step)}`);
                expect(frame?.opacity).toBeCloseTo(opacity, 3);
            }
        },
    );

    it('cuts a fragment to three to six corners round its middle, and nothing else', () => {
        const outline = (name: string, chance: number): string =>
            (thrown(name, chance).children[0] as HTMLElement).style.getPropertyValue(
                '--ui-fx-outline',
            );

        close(numbers(outline('fragments', 0)), [72.652, 33.542, 52.927, 77.847, 24.421, 38.611]);
        close(
            numbers(outline('fragments', 0.5)),
            [11, 50, 37.948, 12.909, 81.552, 27.076, 81.552, 72.924, 37.948, 87.091],
        );
        expect(numbers(outline('fragments', 0.99))).toHaveLength(2 * 6);
        expect(CSS.supports('clip-path', outline('fragments', 0.5)), 'a shape').toBe(true);

        for (const name of ['sparks', 'beams', 'confetti']) {
            expect(outline(name, 0.5), name).toBe('');
        }
    });

    it('sends each its own way: no two of a flock land together', () => {
        for (const [name] of flocks) {
            const control = mount(name);

            scatter(control);

            const places = [...(flying(control)[0]?.children ?? [])].map((particle) =>
                String(
                    (particle.getAnimations()[0]?.effect as KeyframeEffect).getKeyframes().at(-1)?.[
                        'transform'
                    ],
                ),
            );

            expect(new Set(places).size, name).toBe(places.length);
        }
    });
});
