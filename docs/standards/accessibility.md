---
id: accessibility
title: Accessibility
summary: Interfaces meet WCAG 2.2 AA, so they work with a keyboard, a screen reader and high zoom.
prefix: AX
labels: [frontend, code]
skills: [build-accessible-interface]
status: draft
---

# Accessibility

## Decision

Every Famiglio interface aims for [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
level AA. It is built from native HTML elements, with ARIA only where HTML
cannot express a role or a name. It works with the keyboard alone, names
every control and image, meets the contrast ratios, and respects reduced
motion. Accessibility is checked in every change, automatically and by hand,
not in an audit at the end.

## Why

About one person in six lives with a disability, and everyone is sometimes
limited: a broken trackpad, bright sunlight, a slow connection. Native
elements give keyboard access, focus and the right role for free; a
clickable `<div>` gets none of them and must rebuild all three. Fixing
accessibility in a finished interface means redesigning it, while building it
in costs almost nothing. In many places it is also the law.

## Requirements

### Structure

- **AX-1** (must) Use native elements, such as `<button>`, `<a href>`,
  `<input>`, `<select>`, `<main>` and `<nav>`. Never make a `<div>` or
  `<span>` clickable.
- **AX-2** (must) Add ARIA only when HTML cannot express the role, name, state,
  or relationship, such as `aria-describedby`.
- **AX-3** (must) Use one `<h1>` for each page, keep the heading levels in
  order, put the main content in `<main>`, and add a link that skips to it.

### Keyboard

- **AX-4** (must) Make every control work with the keyboard, with a visible
  focus of at least 3:1 contrast.
- **AX-5** (must) In a dialog, keep the focus inside, close on `Escape`, and
  return the focus to the control that opened it.

### Names and visuals

- **AX-6** (must) Give each input a `<label>`, each icon-only button a name,
  and each meaningful image an `alt` text. Use `alt=""` for decorative
  images. A placeholder is not a label.
- **AX-7** (must) Keep text contrast at 4.5:1, and 3:1 for large text and
  controls.
- **AX-8** (must not) Show an error or a status with color alone. Link each
  error to its control.
- **AX-9** (must) Reduce non-essential animation under
  `@media (prefers-reduced-motion: reduce)`.
- **AX-10** (must) Make targets at least 24 by 24 CSS pixels, and 44 by 44
  for interfaces made for touch.

## Adopt it

- Run automated checks, such as axe with Playwright, in the end-to-end
  tests, as the [testing](./testing.md) standard says. They find about a
  third of the problems: test with the keyboard and a screen reader too.
- Agents follow the same steps as people, with the
  `build-accessible-interface` skill.

## Examples

```html
<label for="email">Email</label>
<input id="email" type="email" aria-describedby="email-error" />
<p id="email-error">Enter an address such as ada@example.com.</p>

<button type="button" aria-label="Close">×</button>
```

```css
@media (prefers-reduced-motion: reduce) {
  * {
    animation: none;
    transition: none;
  }
}
```

Breaks the standard: `<div onclick="save()">Save</div>` (AX-1),
`outline: none` with no replacement (AX-4), and a red border as the only sign
of an error (AX-8).

## Exceptions

Content that cannot be made accessible, such as a map from another company,
offers the same information in another accessible form.

## Related

- [Testing](./testing.md): the end-to-end tests that run the checks, and
  locators by role (TT-10).
