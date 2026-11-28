# RFC 0012 — Seeing under a dialog

- **Scope**: library
- **Created**: 2026-11-28

## Motivation

A modal dialog covers what it asks about. A dialog that asks whether to delete an invoice hides the
row it names, and the reader has to close it, look, and open it again, or decide without looking.
`--ui-color-scrim` already lets a host lighten the scrim of one dialog, but the panel still covers
the middle of the page, and the page behind is inert and held still by the dialog's scroll lock.

## Study

### Measured: Escape can end a peek instead of closing

A native `<dialog>` opened with `showModal()` held a toggle, and its `cancel` listener prevented the
event while the dialog was peeking. After the toggle was pressed, by the pointer or by the space bar,
the first Escape's `cancel` was cancelable in Chromium 153, Firefox 155 and WebKit 26.5: the dialog
stayed open and stopped peeking, and a second Escape closed it. `<ui-dialog>` already prevents every
`cancel` and routes it through `open`, so a peek is one more case in a listener it has.

### Measured: the toggle stays seen while the rest fades

Fading what the dialog's slots hold and clearing its surface and scrim left a toggle drawn in its
own root at full opacity in the three engines, while the title went to nothing.

### Measured: a faded control is still pressed, unless its slot is inert

**Faded is not gone.** With the slots only faded, a click where the faded Delete button sat pressed
it in the three engines, and Tab from the toggle put the focus on it, unseen. With the slots made
`inert` while peeking, the click pressed nothing in the three. Tab from the toggle left the dialog
for the browser's own controls in Chromium and WebKit, since the page is inert, and came back to the
toggle in Firefox. So a peek makes the slots inert, and the toggle is the one control left.

### Measured: the page scrolls under a peek, by the wheel in all three

With the scroll lock lifted while peeking, the wheel over the cleared scrim scrolled the page in the
three engines, where the lock held it still before. The keys did not agree: PageDown and the arrows
with the toggle focused scrolled the page in Chromium and WebKit, and nothing in Firefox.

## Proposed design

### What enters, in this order

1. **A peek on `<ui-dialog>`**, opt-in through a `peek-label` attribute, the toggle's name, as
   `dismiss-label` is a toast's. Where it is written the dialog draws a toggle button with
   `aria-pressed`. Pressed, the panel's surface and the scrim clear, the theme's blur and rain stand
   down, the slots are faded and inert, and the scroll lock lifts; pressed again, or Escape, and the
   dialog comes back as it was. It stays modal throughout: the page is inert, and seeing is only
   seeing. A toggle rather than a press held down, since holding is not something every reader can
   do. The dialog scrolls the page by the scroll keys itself while peeking, a few lines, so Firefox
   matches the other two.
2. **A placement on `<ui-dialog>`**, `placement="end"` and its kin, a sheet against an edge for a
   dialog that is about the page beside it, with the scrim lightened. It needs a study of its own
   before it is decided: the scroll lock, the motion, and a sheet's height on a phone.

### What each brings with it

- **No effect of its own**: the peek is instant until a pull request of its own gives it a moment, as
  RFC 0010 had each feature wait for one.
- **Its tests**, axe while peeking, and a page in `tests/manual/` for a screen reader: the content is
  out of the tree while peeking, which the toggle's state says.

### Alternatives, and what retired each

- **A press held down**: excludes every reader who cannot hold one.
- **A dialog that minimises to a bar**: still modal, so the page stays inert and still, and lifting
  that is no longer a modal.
- **A dialog that is dragged aside**: the most code, poor on a phone, and the scrim still covers the
  rest.
- **Fading without `inert`**: a click on what the reader sees can press a control they do not see,
  measured.

## Decision

**Not taken yet.** The proposal is in study.

## Rollout

1. **One pull request for each step above**, in its order, each with its tests, its line in
   `docs/dialog.md` and its story.
2. **Each step enters ROADMAP.md with an issue of its own** once this proposal is accepted.
