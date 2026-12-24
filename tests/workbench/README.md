# The workbench

A page for using the components while they are built, which
[RFC 0007](../../docs/proposals/0007-workbench.md) decided. It is local: nothing publishes it, and
`test` does not run it.

```sh
npm run workbench
```

Then open the address Vite prints, on port 5180 unless another server holds it. The first run lays
the starter out in `reports/workbench/`: `index.html`, with every component on it, and
`features.html`, with each feature [RFC 0010](../../docs/proposals/0010-component-features.md) gave
them on the component it belongs to. A scratch laid out before a starter page arrived does not get
it: copy the page and its module from `starter/`.

## The scratch

`reports/workbench/` is yours. Git, Prettier, `tsc` and ESLint all leave it alone, so nothing
written there reaches the tree or a gate.

- **A page there is a page a consumer would write**: HTML that imports `@rak200/ui`, with a module
  beside it where the page needs data or state. Save, and the page reloads. Copy `index.html` to
  start another; the shell lists every page in the folder.
- **A scratch module has the package's types.** The folder carries its own `tsconfig.json`, which
  maps `@rak200/ui` to `src/`.
- **To start over**, delete the folder. The next run lays the starter out again.

## The shell

The panel in the corner is written into every page of the scratch, and what it holds survives the
reload each save causes.

| Tab           | What it does                                                                                     |
| ------------- | ------------------------------------------------------------------------------------------------ |
| Options       | the theme, the density, the scheme, the background, reduced motion, more contrast, the direction |
| Events        | what a consumer listens for, and what each submission sends                                      |
| Tokens        | a value for any token a host sets, and the CSS a consumer would write                            |
| Effects       | an effect for a moment, on the page or on one component, and its CSS                             |
| Accessibility | axe over the page, with the suite's ruleset                                                      |

- **Reduced motion and more contrast** are the sheets' own rules with the condition taken off, which
  is what the reader's setting does. A page cannot set either media feature.
- **A background takes the place of the page's own**, to see what a white page and a near-black one
  hide. Over the grey a shadow shows; over the grid and the checks a fill that blurs what is behind
  it tells itself from one that only lets it through; and the stripes show how far a blur softens an
  edge and how it lifts a colour. Each follows the theme and the scheme, and stays inside the pages
  [Glass](../../docs/theme.md#glass) holds its contrast over. A toast lands over the panel: hide the
  panel to see the toast over the background.
- **An effect for one component is written under the component's own name**, at the page:
  `--ui-motion-card-hover-fill` reaches every card and nothing a card holds, where a rule on
  `ui-card` would reach its buttons and fields too. The page's is `--ui-motion-hover-fill`.
- **A submission is held on the page**, so the log keeps what it sent. A dialog's form is let
  through, since it goes nowhere and, held, would leave its dialog open.
- **While a modal dialog is open the shell is inert**, as everything outside a modal is.

## When something does not show

- **A change in `src/` that does not appear**: restart the server. After a branch switch Vite can go
  on serving an older copy of a module, and it starts again in about a second.
- **On a phone**: `npm run workbench -- --host`, then the network address Vite prints.
