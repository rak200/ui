# @rak200/ui

[![CI](https://github.com/rak200/ui/actions/workflows/ci.yml/badge.svg)](https://github.com/rak200/ui/actions/workflows/ci.yml)
[![Latest tag](https://img.shields.io/github/v/tag/rak200/ui?sort=semver)](https://github.com/rak200/ui/tags)
[![node](https://img.shields.io/badge/node-%3E%3D22-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![ESLint](https://img.shields.io/badge/ESLint-strictTypeChecked-4B32C3?logo=eslint&logoColor=white)](eslint.config.js)
[![Mutation testing](https://img.shields.io/badge/Stryker-MSI%20100%25-brightgreen)](stryker.config.js)
[![Code style](https://img.shields.io/badge/code%20style-Prettier-blue?logo=prettier&logoColor=white)](prettier.config.js)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![SemVer](https://img.shields.io/badge/semver-2.0.0-blue)](https://semver.org/spec/v2.0.0.html)

Host-agnostic custom-element UI components for the rak200 ecosystem.

They are **custom elements**, so they work in any page and any framework — or none. That is the
whole point: a component welded to one framework is not reusable outside it, and this kit exists to
be reused. Built with [Lit](https://lit.dev) for a thin runtime with no build step required of the
host. See [ARCHITECTURE.md](ARCHITECTURE.md) for how that was decided and what was rejected.

## Install

```bash
npm install @rak200/ui
```

## Browser support

Chrome and Edge 144, Firefox 148 and Safari 26.2, on iOS as well — where every component renders as
it was measured. [ARCHITECTURE.md](ARCHITECTURE.md#the-browser-floor) says which features set it,
what happens below it and how it moves.

## Use

```html
<script type="module">
  import '@rak200/ui';
</script>

<ui-input label="Amount" help="In BRL, two decimals." type="number" name="amount"></ui-input>

<ui-select label="Currency" name="currency">
  <ui-option value="brl">Real</ui-option>
  <ui-option value="usd">Dollar</ui-option>
</ui-select>

<ui-switch label="Email notifications" name="notify" checked></ui-switch>

<ui-button><ui-icon name="check"></ui-icon> Save</ui-button>
<ui-button variant="secondary">Cancel</ui-button>
<ui-button disabled>Unavailable</ui-button>

<ui-dialog>
  <h2 slot="title">Delete account</h2>
  <p>This cannot be undone.</p>
  <ui-button slot="actions" variant="secondary">Cancel</ui-button>
  <ui-button slot="actions">Delete</ui-button>
</ui-dialog>
```

Every visual decision is a CSS custom property, so a host restyles the kit without forking it:

```css
:root {
  --ui-color-accent: rebeccapurple;
  --ui-radius: 0;
}
```

## Playground

**[rak200.github.io/ui](https://rak200.github.io/ui/)** — every component, rendered, with its
variants and states side by side and an accessibility panel over each one.

It follows `master` rather than the latest release, so it can show a component a published version
does not contain. The commit it was built from is stamped in the sidebar, so you can always tell
which one you are looking at.

## Documentation

The reference lives in [docs/](docs/README.md) — one page per unit. The playground shows the
components; `docs/` is what describes them. It renders under the token sheet a host inserts, and
its toolbar switches the colour scheme, the shipped theme and reduced motion — so what the site
shows is what a page gets, in both schemes, under each theme, and for a reader who asked for less
motion.

## Status

**v0.** Thirty-four components — `<ui-button>`, `<ui-button-group>`, `<ui-card>`, `<ui-dialog>`,
`<ui-input>`, `<ui-textarea>`, `<ui-checkbox>`, `<ui-switch>`, `<ui-select>`, `<ui-option>`,
`<ui-optgroup>`, `<ui-radio-group>`, `<ui-radio>`, `<ui-slider>`, `<ui-file>`, `<ui-tooltip>`,
`<ui-toaster>`, `<ui-toast>`, `<ui-menu>`, `<ui-popover>`, `<ui-table>`, `<ui-progress>`,
`<ui-meter>`, `<ui-skeleton>`, `<ui-accordion>`, `<ui-accordion-item>`, `<ui-tabs>`, `<ui-stepper>`,
`<ui-breadcrumb>`, `<ui-pagination>`, `<ui-alert>`, `<ui-badge>`, `<ui-avatar>` and `<ui-icon>` —
the token layer under them, and an adopted glyph set, built to the ecosystem's full quality bar
rather than sketched: type-checked at the strictest available setting, formatted, tested in a real
browser and **asserted against axe** for WCAG A/AA, 100% coverage and **100% mutation score**,
scanned, and every public symbol documented. The v0 surface in RFC 0016 grows from here — see
[ROADMAP.md](ROADMAP.md).
