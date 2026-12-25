/**
 * The state itself, as `src/state.ts` writes it and reads it back.
 *
 * **Each field's own tests stand in for the browser**: the suite cannot reload its own page, and
 * Chromium, which it runs in, restores no form as a page reloads. So they call
 * `formStateRestoreCallback` themselves, with a state another element would have saved among them,
 * and read what the field saved off a spy on `ElementInternals.prototype.setFormValue`.
 */

import { describe, expect, it } from 'vitest';
import { kept, keptFiles, restored, restoredFiles } from '../src/state.js';

/** A field as the state knows it: its tag and its name. */
const amount = { localName: 'ui-input', name: 'amount' };

describe('the state a field saves', () => {
    it('brings the field back to what it held', () => {
        expect(restored(amount, kept(amount, '12'))).toBe('12');
    });

    it('brings back an empty value as empty, which is a value and not a refusal', () => {
        expect(restored(amount, kept(amount, ''))).toBe('');
    });

    it('keeps whatever the value holds, a mark like its own included', () => {
        const held = '["ui-input","amount"]\n12';

        expect(restored(amount, kept(amount, held))).toBe(held);
    });
});

describe('a state another element saved', () => {
    it('is refused by another kind of field under the same name', () => {
        expect(restored({ localName: 'ui-textarea', name: 'amount' }, kept(amount, '12'))).toBe(
            undefined,
        );
    });

    it('is refused by a field of the same kind under another name', () => {
        expect(restored({ localName: 'ui-input', name: 'total' }, kept(amount, '12'))).toBe(
            undefined,
        );
    });

    // The quote that closes a name in JSON is what keeps one mark from opening another's.
    it("is refused where one name opens the other's", () => {
        expect(restored({ localName: 'ui-input', name: 'amounts' }, kept(amount, '12'))).toBe(
            undefined,
        );
        expect(restored(amount, kept({ localName: 'ui-input', name: 'amounts' }, '12'))).toBe(
            undefined,
        );
        expect(restored(amount, kept({ localName: 'ui-input', name: 'amount"' }, '12'))).toBe(
            undefined,
        );
    });

    it('is refused where it is the bare value an older version saved', () => {
        expect(restored(amount, '12')).toBe(undefined);
        expect(restored(amount, 'on')).toBe(undefined);
        expect(restored(amount, '')).toBe(undefined);
    });

    it('is refused where it is no text at all, which some other element may save', () => {
        expect(restored(amount, new FormData())).toBe(undefined);
        expect(restored(amount, new File([], 'saved.txt'))).toBe(undefined);
        expect(restored(amount, null)).toBe(undefined);
    });
});

/** A field of files as the state knows it. */
const receipts = { localName: 'ui-file', name: 'receipts' };

describe('the state a field of files saves', () => {
    const first = new File(['one'], 'one.pdf', { type: 'application/pdf' });
    const second = new File(['two'], 'two.png', { type: 'image/png' });

    it('brings the field back to the files it held, in their order', () => {
        expect(restoredFiles(receipts, keptFiles(receipts, [first, second]))).toEqual([
            first,
            second,
        ]);
    });

    it('brings back no files as none, which is a state and not a refusal', () => {
        expect(restoredFiles(receipts, keptFiles(receipts, []))).toEqual([]);
    });

    it('writes its mark first and each file under one name, which Firefox hands back as it is', () => {
        const state = keptFiles(receipts, [first, second]);

        expect([...state.keys()]).toEqual(['mark', 'file', 'file']);
        expect(state.get('mark')).toBe('["ui-file","receipts"]');
    });

    it('brings back what WebKit hands over, the mark without the files, as none', () => {
        const state = new FormData();
        state.append('mark', '["ui-file","receipts"]');

        expect(restoredFiles(receipts, state)).toEqual([]);
    });

    it('takes only the files, and no text written under their name', () => {
        const state = keptFiles(receipts, [first]);
        state.append('file', 'not a file');

        expect(restoredFiles(receipts, state)).toEqual([first]);
    });
});

describe('a state of files another element saved', () => {
    const file = new File(['one'], 'one.pdf');

    it('is refused by another kind of field, or one of another name', () => {
        expect(
            restoredFiles({ localName: 'ui-input', name: 'receipts' }, keptFiles(receipts, [file])),
        ).toBe(undefined);
        expect(
            restoredFiles({ localName: 'ui-file', name: 'invoices' }, keptFiles(receipts, [file])),
        ).toBe(undefined);
    });

    it('is refused where it carries no mark', () => {
        const state = new FormData();
        state.append('file', file);

        expect(restoredFiles(receipts, state)).toBe(undefined);
    });

    it('is refused where it is no FormData, the text a value saves included', () => {
        expect(restoredFiles(receipts, kept(receipts, 'one.pdf'))).toBe(undefined);
        expect(restoredFiles(receipts, file)).toBe(undefined);
        expect(restoredFiles(receipts, null)).toBe(undefined);
    });
});
