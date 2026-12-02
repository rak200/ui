# UiAvatar

[← Reference](README.md)

The host's picture in a circle, and the initials of a name where there is no picture or it fails.

```js
import '@rak200/ui';
```

## Contents

- [`<ui-avatar>`](#ui-avatar)
- [What a reader hears](#what-a-reader-hears)
- [The initials](#the-initials)
- [Sizes](#sizes)
- [Forced colours](#forced-colours)
- [Styling](#styling)
- [Motion](#motion)

## `<ui-avatar>`

```html
<ui-avatar src="/people/ana.jpg" name="Ana Souza"></ui-avatar>
```

An avatar. It renders the platform's `<img>` with the alternative text it is given into its shadow
root, or, where there is no picture or it fails to load, the initials of `name`. The class is
exported as `UiAvatar` for a host that needs the type; importing the package registers the element,
so nothing has to be called.

| Attribute | Type                           | Default  | Means                                                   |
| --------- | ------------------------------ | -------- | ------------------------------------------------------- |
| `src`     | string                         | `''`     | the picture's address; empty draws the initials         |
| `name`    | string                         | `''`     | the name the initials are drawn from, and what is heard |
| `alt`     | string                         | none     | what is heard in place of the name; empty says nothing  |
| `size`    | `small` \| `medium` \| `large` | `medium` | how big the circle is                                   |

`AvatarSize` is the type `size` takes. Every attribute is reflected. A picture written again is
tried again, after one that failed.

## What a reader hears

**The name, as a picture and as the initials alike**: the picture is an `<img>` whose alternative
text is the name, and the initials are an image named by it. A page that wants something else heard
writes `alt` — _Ana, at the office_ — which both take in its place.

**Beside its name, write `alt=""`**, as on an `<img>`: the avatar then says nothing, so a reader
does not hear the name twice.

```html
<p>
  <ui-avatar name="Ana Souza" alt=""></ui-avatar>
  Ana Souza replied to your invoice.
</p>
```

An avatar given no name and no `alt` says nothing either.

## The initials

The first character of the name's first word and of its last — _Ana Maria Souza_ is _AS_ — or of
its only word. A character is what a reader sees as one: a letter and its accent written apart, or
an emoji, are taken whole. They are drawn in the accent's label on the accent, upper case by the
page's own language, and two fifths of the circle high, whatever its size.

## Sizes

| `size`   | Wide and high                 |
| -------- | ----------------------------- |
| `small`  | `--ui-space` × 3.5            |
| `medium` | `--ui-space` × 5, the default |
| `large`  | `--ui-space` × 8              |

Each size is a number of spaces, so an avatar follows the density a region chooses, as a skeleton's
circle does. **A page that wants another size writes `inline-size` on the tag**, as it sizes any
box: the circle keeps its round, and the initials stay two fifths of it, read off the circle itself.

## Forced colours

That mode takes the accent to the page's canvas, where the circle round the initials would vanish,
so it is edged in `CanvasText` there, inside its box. A picture is never forced.

## Styling

Every colour is a [token](tokens.md); nothing here is hardcoded.

| Part     | Token                                               |
| -------- | --------------------------------------------------- |
| initials | `--ui-color-accent-contrast` on `--ui-color-accent` |
| picture  | on `--ui-color-surface-muted` while it loads        |
| size     | `--ui-space`, as the table above says               |
| text     | `--ui-font`                                         |

**The initials' pair is held by the floors**: the accent's label on the accent clears the 4.5:1 text
asks in every palette and scheme, as a checked control's mark does, which `tests/tokens.test.ts`
measures for both.

**Two parts are exposed**: `::part(picture)`, the `<img>`, and `::part(initials)`.

## Motion

Nothing moves yet. An avatar's entrance is RFC 0013's, and reaches it in a pull request of its own.
