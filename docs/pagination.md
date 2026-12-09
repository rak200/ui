# UiPagination

[← Reference](README.md)

The pages of a list too long for one, the one the reader is on marked, each page a button or a
link.

```js
import '@rak200/ui';
```

## Contents

- [`<ui-pagination>`](#ui-pagination)
- [Links, or buttons](#links-or-buttons)
- [`ui-page`](#ui-page)
- [The pages shown](#the-pages-shown)
- [What a reader hears](#what-a-reader-hears)
- [In the page's language](#in-the-pages-language)
- [The focus](#the-focus)
- [Styling](#styling)
- [Motion](#motion)

## `<ui-pagination>`

```html
<ui-pagination pages="20" current="7" href="/invoices?page={page}"></ui-pagination>
```

A pagination. It draws a navigation round a list of the pages: a page back, the pages shown with
their gaps, and a page on. The class is exported as `UiPagination` for a host that needs the type;
importing the package registers the element, so nothing has to be called.

| Attribute        | Type   | Default       | Means                                              |
| ---------------- | ------ | ------------- | -------------------------------------------------- |
| `pages`          | number | `1`           | how many pages there are                           |
| `current`        | number | `1`           | the page the reader is on, counted from one        |
| `href`           | string | none          | a page's address, `{page}` where its number goes   |
| `label`          | string | `Pagination`  | what the pages are of, which names the navigation  |
| `page-label`     | string | `Page {page}` | a page's name to a reader, `{page}` for its number |
| `previous-label` | string | `Previous`    | the page back's label                              |
| `next-label`     | string | `Next`        | the page on's label                                |

Every attribute is reflected. `pages` is read whole and at least one, so what is no number is one
page, and `current` is drawn within the pages there are: one past the last is drawn as the last,
and none, or no number, as the first. What was written stays as it was.

## Links, or buttons

**Every page is a [`<ui-button>`](button.md)**, the current one a primary and every other a
secondary, the page back and the page on among them, so a page takes the button's look, its effects
and every theme's taste.

**Given an address, each page within reach is a link to it**, `{page}` written wherever it stands,
for a list a page is served for by its address: `href="/invoices?page={page}"` makes the seventh
page `/invoices?page=7`. A link opens in a new tab as any link does. **Given none, or an empty one,
each page is a button**, for a list a script fills, which hears `ui-page`. A page out of reach, the
page back on the first page and the page on on the last, is a disabled button, since a link has no
state for it.

## `ui-page`

**Asking for a page announces `ui-page`**, which bubbles out of every shadow root, with the page in
its `detail`, the current one too:

```js
pagination.addEventListener('ui-page', (event) => {
  load(event.detail.page);
});
```

**Unless a listener cancels it, the pagination moves to the page a task later, and a link is
followed.** Cancelled, the pagination stays where it is, and a link is not followed, for a page that
moves by script: a router cancels it and writes `current` itself once it has moved. A click that
opens a link in a new tab or a window asks this page for nothing, and a listener that cancels the
click itself cancels the move too. The move is a task after the click, as a button acts on its form,
so the platform follows the link the page was drawn on before the list moves round the new page.

## The pages shown

**Up to six pages, every page.** From seven, the first and the last, the current one and its two
neighbours, and a gap where pages are left out, seven in all: near either end the neighbours stop
three from it, so the list keeps its length as the current page moves, and a gap always leaves out
two pages or more.

| `pages` | `current` | Shown                  |
| ------- | --------- | ---------------------- |
| 5       | 3         | 1 2 **3** 4 5          |
| 20      | 1         | **1** 2 3 4 5 … 20     |
| 20      | 7         | 1 … 6 **7** 8 … 20     |
| 20      | 18        | 1 … 16 17 **18** 19 20 |

**Every number and every gap is as wide as the widest number**, laid unseen in each, a gap with a
button's room round it, in figures of one width, so the page back and the page on stay under the
pointer as the current page moves. The pages wrap onto another line where the line is narrow.

## What a reader hears

A navigation named by `label`, a list of the pages, and each page by `page-label` — _Page 7_ — its
number drawn and hidden from the tree. **The current page is marked `aria-current="page"`** on the
link or the button it renders, which a reader hears as the current page. The page back and the page
on are heard by their labels, and the gaps are hidden from the tree.

## In the page's language

The words a reader hears are attributes with an English default, so a page in another language
writes its own, `{page}` where its language puts the number:

```html
<ui-pagination
  label="Faturas"
  pages="20"
  current="7"
  page-label="Página {page}"
  previous-label="Anterior"
  next-label="Próxima"
></ui-pagination>
```

Right to left, the page back is on the right and the list runs the other way.

## The focus

**The focus stays where the reader is.** A page back or on that a move leaves in place keeps the
focus it has, so it can be pressed again; where the number pressed shows another once the list has
moved, or the page back or on pressed is out of reach on the last page, the focus goes to the
current page. Moving the focus to what the new page shows is the page's to decide, from `ui-page`.

## Styling

Every colour is a [token](tokens.md); nothing here is hardcoded.

| Part          | Token                                               |
| ------------- | --------------------------------------------------- |
| a page        | a [`<ui-button>`](button.md#styling)'s, every one   |
| the gap       | `--ui-color-text-muted`, `--ui-space` ÷ 2 each side |
| between pages | `--ui-space` ÷ 2                                    |
| the names     | `--ui-color-text`, in `--ui-font`                   |

The pages are buttons of the library's own, rendered in the pagination's shadow root, so what a
host writes for `<ui-button>` in its own sheet does not reach them; the tokens do.

## Motion

A page is a `<ui-button>`, which brings the button's effects with it, and every theme's taste. The
pagination moves nothing of its own.
