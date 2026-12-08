# RFC 0009 — prototypes

[← RFC 0009](../0009-new-components.md)

One page for each step of the [proposed design](../0009-new-components.md#proposed-design), each
drawing the new component as the proposal describes it, from the token layer, beside the package's
own components. They are a sketch to judge the design against, not a product: nothing here is
published, tested or imported by the package.

```sh
npx vite docs/proposals/0009-new-components
```

Then open the address Vite prints. The dev server compiles `src/` directly, so no build runs first.

| Page              | Step                                                                                 |
| ----------------- | ------------------------------------------------------------------------------------ |
| `progress.html`   | 1 — a progress with a value and without, round where a spinner is asked for; a meter |
| `accordion.html`  | 2 — the APG's accordion, several open or one, its panels opened by the page's find   |
| `alert.html`      | 3 — an alert in each variant, with a heading and with actions; badges                |
| `tabs.html`       | 4 — three tabs over three panels, the arrows mirrored right to left                  |
| `breadcrumb.html` | 5 — a breadcrumb of four levels, and a long one named in the page's language         |
| `popover.html`    | 6 — a popover read as a disclosure, and as a dialog that is not modal                |
| `slider.html`     | 7 — two sliders in a form, which sends and resets their values                       |
| `file.html`       | 8 — a file field taking several files, chosen or dropped, and taking them out        |
| `skeleton.html`   | 9 — a card and a list while they load, in a region that says it is busy              |
| `avatar.html`     | 10 — a picture, a picture that fails, initials, three sizes                          |
| `stepper.html`    | 11 — the third of four steps, and a stepper in the page's language                   |
| `pagination.html` | 12 — pages as links the host's address builds, and as buttons that announce the page |

**Every page has the same controls** — the scheme, the theme, the density and the direction —
which write `color-scheme`, `data-ui-theme`, `data-ui-density` and `dir` on the root element, as a
host writes them, and are remembered from page to page. **Motion** writes the token sheet's
collapse, read out of the sheet as the playground's control reads it, since a page cannot set the
reader's setting.

**Where the proposal leaves a question to a step's pull request, the page draws every answer**: the
popover as a disclosure and as a dialog that is not modal.

**A change a step asks of a component that exists is drawn by a stand-in until the library makes
it**, since a tag is defined once a page: the pagination's pages took the `href` and the `current`
they ask of `<ui-button>` from the library's button subclassed, its sheets written for a link as
well, until the button took both ahead of the pagination.

**Each component is one module beside its page**, a Lit element named as the package would name
it, drawn with `reference()` from the token layer, so its states read the tokens a host sets and
follow the theme, the scheme and the density as the package's own do.

**Their motion is [RFC 0013](../0013-new-components-motion.md)'s, drawn page by page.** A page whose
components draw their moments offers each in a second row of the frame: `taste` writes nothing, so
the theme's taste runs, and each effect is written on the root as a consumer choosing for the page
writes it, under the property each component's query reads. The tastes are RFC 0013's table, in a
block for each theme. The progress and the meter draw theirs so far: a value that moves, and the
indeterminate loop three times slower under the collapse.
