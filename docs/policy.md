# Content security policy

[← Reference](README.md)

What a page that sends a content security policy has to allow for these components to be drawn whole.

| Directive   | Allow   | Without it                                                                                           |
| ----------- | ------- | ---------------------------------------------------------------------------------------------------- |
| `style-src` | nothing | nothing is missing                                                                                   |
| `img-src`   | `data:` | no tick: a checked `<ui-checkbox>` is only filled, and a checked `<ui-menu>` item reads as any other |
| `img-src`   | `blob:` | no code rains behind a `<ui-dialog>` under [Matrix](theme.md#matrix)                                 |

This one, with whatever your own page needs beside it, refuses nothing the package draws:

```
Content-Security-Policy: default-src 'none'; script-src 'self'; img-src data: blob:
```

**No `'unsafe-inline'` and no `'unsafe-eval'`.** The components' stylesheets are constructed by
script, and an inline style one writes goes through the element's `style` property. A policy refuses
neither: what it ignores is a `<style>` in the markup and a `style` attribute, and no component
writes one.

## The tokens and a theme

[`tokenStyleSheet()`](tokens.md#tokenstylesheet) and
[`themeStyleSheet()`](theme.md#themestylesheet) return text, and a `<style>` your script makes of it
is one such a policy ignores. Hand it to a stylesheet your script constructs, as the components do,
or serve it as a file:

```js
import { matrix, themeStyleSheet, tokenStyleSheet } from '@rak200/ui';

const sheet = new CSSStyleSheet();
sheet.replaceSync(tokenStyleSheet() + themeStyleSheet(matrix));
document.adoptedStyleSheets.push(sheet);
```
