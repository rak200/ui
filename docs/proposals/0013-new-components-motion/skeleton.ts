/**
 * RFC 0013's `busy`, for `ui-skeleton`: what the shape of something loading does while it waits —
 * a sheen swept across it, a line of the accent scanning it, its fill breathing, or nothing, as the
 * shipped component does. The table's taste is the shimmer, and Matrix's the scan.
 *
 * **A loop that waits collapses to one round**: its shape already says that something is loading,
 * so the loop is an effect and not the message, as the indeterminate progress's is. It plays for as
 * long as the wait lasts by a count of its own, `--ui-iteration-wait`, which the frame declares at
 * the value it would enter the token layer at and the collapse takes to one, with the loop's period.
 * The shape is hidden from the tree, and nothing it draws is text.
 */
import { query } from '../../../src/motion.js';
import { reference } from '../../../src/reference.js';

import { offer, propose } from './frame.js';

const is = query('skeleton');
const loop = String(reference('--ui-duration-loop'));
const muted = String(reference('--ui-color-surface-muted'));

/** The loop's timing, for as long as the wait lasts. */
const waiting = `${loop} linear var(--ui-iteration-wait, infinite)`;

propose(
    ['ui-skeleton'],
    `
    @container ${is('busy', 'shimmer')} {
        .shape {
            background-image: linear-gradient(
                100deg,
                transparent 30%,
                light-dark(rgb(255 255 255 / 0.55), rgb(255 255 255 / 0.12)) 50%,
                transparent 70%
            );
            background-size: 250% 100%;
            background-repeat: no-repeat;
            animation: ui-skeleton-shimmer ${waiting};
        }
    }

    @container ${is('busy', 'scan')} {
        .shape {
            background-image: linear-gradient(
                90deg,
                transparent calc(var(--ui-fx-scan, 0%) - 2px),
                ${String(reference('--ui-color-accent'))} var(--ui-fx-scan, 0%),
                transparent calc(var(--ui-fx-scan, 0%) + 2px)
            );
            animation: ui-skeleton-scan ${waiting};
        }
    }

    @container ${is('busy', 'pulse')} {
        .shape {
            animation: ui-skeleton-pulse calc(${loop} * 1.5) ease-in-out var(--ui-iteration-wait, infinite)
                alternate;
        }
    }

    @keyframes ui-skeleton-shimmer {
        from {
            background-position: 150% 0;
        }

        to {
            background-position: -50% 0;
        }
    }

    @keyframes ui-skeleton-scan {
        from {
            --ui-fx-scan: 0%;
        }

        to {
            --ui-fx-scan: 100%;
        }
    }

    @keyframes ui-skeleton-pulse {
        to {
            background-color: color-mix(in srgb, ${muted} 45%, transparent);
        }
    }
    `,
);

// The scan's place, registered so the line moves rather than jumps: a stand-in for the
// registration a component would make once a page, as the shimmer's angle is registered.
try {
    CSS.registerProperty({
        name: '--ui-fx-scan',
        syntax: '<length-percentage>',
        inherits: false,
        initialValue: '0%',
    });
} catch {
    // Registered already on this page.
}

offer([{ component: 'skeleton', moment: 'busy', effects: ['shimmer', 'scan', 'pulse', 'none'] }]);
