/**
 * What a press throws — RFC 0004's: sparks, beams, confetti or fragments, a flock of particles that
 * leave the button as the press lands, each its own way, and fade.
 *
 * **The flock is in the top layer**, as a popover nothing else opens or closes, so the page is never
 * made wider to hold it and nothing clips it: a button at the viewport's edge adds no scroll, and
 * one in a scroller throws past it. It is laid beside the button, in the button's own tree, where
 * the sheet reaches it, and the sheet holds it on the button's middle, which each particle counts
 * from. No pointer finds it, and no reader hears it.
 *
 * **The sheet draws a particle, and this flies it.** Its colour, its shape and its glow are the
 * sheet's, by its place in the flock, and only what is each one's own is handed over: its size, and
 * the outline of a fragment. How it flies is nothing a sheet can say, since each goes its own way at
 * random and slows in the air as it goes.
 *
 * **The sheet decides, and this only reads.** A component declares `--ui-fx-throw` and
 * `--ui-fx-throw-time` on its control, under the query of the four, while it can be used. So it
 * throws exactly what the sheet chose, and nothing in an engine without style queries; under reduced
 * motion the time is the collapse's 0.01ms, and nothing is thrown.
 *
 * Internal — it is not re-exported from `src/index.ts`.
 */

import { kinds, milliseconds } from './motion.js';

/** What a flock leaves: a control this big, in pixels, and the time its sheet gives, in seconds. */
interface Source {
    readonly width: number;
    readonly height: number;
    readonly time: number;
}

/** One particle's flight: how long it lasts, in seconds, and what it hands its sheet. */
interface Flight {
    readonly handed: Readonly<Record<string, string>>;
    readonly lasts: number;
    readonly keyframes: Keyframe[];
    readonly easing: string;
}

/** How many leave together, and how each flies, given the angle it leaves at. */
interface Flock {
    readonly count: number;
    readonly fly: (source: Source, angle: number) => Flight;
}

/** The time under which the collapse took the throw: reduced motion's 0.01ms, or none. */
const collapsed = 0.01;

/** A whole turn, in radians. */
const turn = 2 * Math.PI;

/** A number anywhere between the two. */
const between = (from: number, to: number): number => from + Math.random() * (to - from);

/**
 * Where a particle is once it has gone `out` pixels past the edge, straight on its way out from the
 * middle. The edge is the ellipse the control's box holds, so none starts from the middle itself.
 */
const past = ({ width, height }: Source, angle: number, out: number): string =>
    `translate(${String(Math.cos(angle) * (width / 2 + out))}px, ${String(Math.sin(angle) * (height / 2 + out))}px)`;

/**
 * How far a thing thrown at `speed` has gone after so many seconds, in pixels, through air that
 * slows it toward the speed it `settles` to — falling, the one its weight holds it at. The speed is
 * v∞ + (v₀ − v∞)e^(−3t), so the way gone is v∞t + (v₀ − v∞)(1 − e^(−3t))/3.
 */
const gone = (speed: number, settles: number, after: number): number =>
    settles * after + ((speed - settles) * (1 - Math.exp(-3 * after))) / 3;

/** A flight through the air, drawn at so many steps `at` that many seconds, and faded over its end. */
const flown = (
    steps: number,
    lasts: number,
    fades: number,
    at: (after: number) => string,
): Keyframe[] =>
    Array.from({ length: steps + 1 }, (_, step) => ({
        transform: at((step / steps) * lasts),
        opacity: Math.min((1 - step / steps) / fades, 1),
    }));

/** A fragment's outline: three to six corners round its middle, each its own way and distance off. */
const jagged = (): string => {
    const corners = 3 + Math.floor(between(0, 4));
    const start = between(0, turn);
    const points = Array.from({ length: corners }, (_, corner) => {
        const angle = start + ((corner + between(-0.3, 0.3)) / corners) * turn;
        const far = between(28, 50);

        return `${String(50 + far * Math.cos(angle))}% ${String(50 + far * Math.sin(angle))}%`;
    });

    return `polygon(${points.join(', ')})`;
};

/** What a press can throw, by the name it is chosen by. */
const flocks: ReadonlyMap<string, Flock> = new Map<string, Flock>([
    // Points of light, shrinking as they go. Lit for the first half of the way: fading from the
    // start, one was a speck by the time it had left the edge.
    [
        'sparks',
        {
            count: 16,
            fly: (source, angle) => ({
                handed: { size: `${String(between(4, 8))}px` },
                lasts: source.time * between(0.875, 1.25),
                keyframes: [
                    { transform: `${past(source, angle, 0)} scale(1)`, opacity: 1 },
                    { opacity: 1, offset: 0.5 },
                    {
                        transform: `${past(source, angle, between(20, 56))} scale(0.3)`,
                        opacity: 0,
                    },
                ],
                easing: 'cubic-bezier(0.15, 0.6, 0.3, 1)',
            }),
        },
    ],
    // Rays, farther than the sparks go: each runs out at once to its full length, its tail still on
    // the edge, and then its tail runs after its head and it is gone.
    [
        'beams',
        {
            count: 12,
            fly: (source, angle) => {
                const reach = between(50, 90);
                const ray = (tail: number, length: number): string =>
                    `${past(source, angle, tail)} rotate(${String(angle)}rad) scaleX(${String(length)})`;

                return {
                    handed: { size: `${String(reach)}px` },
                    lasts: source.time * between(0.7, 0.9),
                    keyframes: [
                        { transform: ray(0, 0), opacity: 1 },
                        { transform: ray(0, 1), offset: 0.3 },
                        { opacity: 1, offset: 0.5 },
                        { transform: ray(reach, 0), opacity: 0 },
                    ],
                    easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)',
                };
            },
        },
    ],
    // Scraps thrown up from the top of the button, within half a right angle of straight up, which
    // slow in the air and flutter down past it, turning and flipping over. The flutter grows as a
    // scrap slows.
    [
        'confetti',
        {
            count: 24,
            fly: ({ width, height, time }) => {
                const lasts = time * between(2, 2.8);
                const left = width * between(-0.4, 0.4);
                const top = height * between(-0.5, -0.2);
                const lean = between(-0.8, 0.8);
                const speed = between(260, 420);
                const sway = between(4, 9);
                const sways = between(2, 3.5) * turn;
                const phase = between(0, turn);
                const spin = between(-540, 540);
                const flips = between(540, 1260);

                return {
                    handed: { size: `${String(between(5, 8))}px` },
                    lasts,
                    keyframes: flown(12, lasts, 0.25, (after) => {
                        const flutter =
                            sway * Math.sin(sways * after + phase) * Math.min(after * 4, 1);
                        const across = left + gone(Math.sin(lean) * speed, 0, after) + flutter;
                        const down = top + gone(-Math.cos(lean) * speed, 200, after);

                        return `translate(${String(across)}px, ${String(down)}px) rotate(${String(spin * after)}deg) rotateX(${String(flips * after)}deg)`;
                    }),
                    easing: 'linear',
                };
            },
        },
    ],
    // Chips of every shape and size, spinning, each straight on its way with nothing to pull it down.
    [
        'fragments',
        {
            count: 18,
            fly: (source, angle) => {
                const lasts = source.time * between(1.2, 1.7);
                const speed = between(140, 300);
                const spin = between(-720, 720);

                return {
                    handed: { size: `${String(between(4, 12))}px`, outline: jagged() },
                    lasts,
                    keyframes: flown(
                        10,
                        lasts,
                        0.4,
                        (after) =>
                            `${past(source, angle, gone(speed, 0, after))} rotate(${String(spin * after)}deg)`,
                    ),
                    easing: 'linear',
                };
            },
        },
    ],
]);

/**
 * Throws from the control what its sheet chose, once, whatever the press does after it. Another
 * thrown while the last is still flying leaves it to its own end.
 */
export function scatter(control: HTMLElement): void {
    const style = getComputedStyle(control);
    const name = style.getPropertyValue(`${kinds.animated}throw`);
    const time = milliseconds(style.getPropertyValue(`${kinds.animated}throw-time`));
    const thrown = flocks.get(name);

    if (thrown === undefined || !(time > collapsed)) {
        return;
    }

    const { count, fly } = thrown;
    const source = { width: control.offsetWidth, height: control.offsetHeight, time: time / 1000 };
    const flock = document.createElement('div');

    flock.className = 'flock';
    flock.dataset['thrown'] = name;
    flock.popover = 'manual';
    flock.setAttribute('aria-hidden', 'true');
    control.before(flock);
    flock.showPopover();

    const flights = Array.from({ length: count }, (_, index) => {
        // Its own share of the turn, so they leave all round, and its own place in that share.
        const angle = ((index + between(0, 0.6)) / count) * turn;
        const { handed, lasts, keyframes, easing } = fly(source, angle);
        const particle = document.createElement('span');

        for (const [property, value] of Object.entries(handed)) {
            particle.style.setProperty(`${kinds.animated}${property}`, value);
        }

        flock.append(particle);

        return particle.animate(keyframes, { duration: lasts * 1000, easing });
    });

    // Over when each has ended, or was cancelled, as a control taken off the page cancels its own.
    void Promise.allSettled(flights.map(({ finished }) => finished)).then(() => {
        flock.remove();
    });
}
