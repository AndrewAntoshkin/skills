---
name: token-map
description: Replaces hardcoded colors, spacing, radii and font sizes with the project's design tokens without changing how the UI looks, and proves it with a before/after computed-style diff. Use whenever asked to tokenize styles, remove hex codes or magic numbers, adopt design tokens, or prepare a screen for theming or dark mode, even if tokens are not mentioned. To review a branch use ds-review; to swap components use ds-migrate.
license: MIT
compatibility: Node 18+. The style diff needs Playwright with Chromium and a running app.
---

# Replace hardcoded values with tokens

This is a refactor: in the default theme the screen must look exactly the same afterwards. Snapping `13px` to `12px`, darkening a faint grey or restyling a focus ring are design changes. They are often good ideas, so propose them in the report instead of folding them into a cleanup the reader expects to be invisible.

Both scripts are in this skill's `scripts/` folder. Run them from the project root. The snapshot script needs the `playwright` package. If the project does not have it, install it outside the project (`npm i --prefix <tmp>/pw playwright`, then `<tmp>/pw/node_modules/.bin/playwright install chromium`) and set `PLAYWRIGHT_DIR=<tmp>/pw`. `<tmp>` is a fresh temporary folder (`mktemp -d`).

## 1. Snapshot before editing

Start the app, then:

```bash
node <skill>/scripts/style-snapshot.mjs capture http://localhost:5173 --out <tmp>/before.json
```

Add `--theme data-theme=dark` (attribute on `<html>`) if the project has themes, and one capture per affected route. The script records every element at 390 and 1280 px, including hover and keyboard focus. If the app cannot run, continue, and report that visual parity is unverified.

## 2. Find the values

```bash
node <skill>/scripts/find-hardcoded.mjs --tokens src/styles/tokens.css src/
```

It lists each raw value with the tokens that have the same value, semantic aliases first. It never edits. It cannot see values computed in JavaScript or held in theme objects, so read those too.

## 3. Choose by role, not by value

Several tokens often share a value today and diverge in another theme. A white label on a filled button and a white panel may both equal `#fff`, but one is "text on the accent" and the other is "surface". Swapping them looks fine until another theme makes the text invisible.

| Case | Do |
| --- | --- |
| A semantic and a primitive token both match | Use the semantic one |
| No token fits the role, or only a primitive matches | Keep the literal and list it. Do not add tokens unasked |
| No token has the exact value | Keep the literal, name the nearest token, let the developer decide |
| Translucent color (`rgba(…, .12)`) | Use an existing alpha token or the project's `color-mix()` pattern; otherwise keep it |
| Inside `calc()` | Replace the operand only |
| Hover, focus, disabled | Use the state token if one exists; do not derive a new shade |
| `0`, `1px` borders, layout widths | Keep literal unless the system has tokens for them |
| Logos and illustrations | Keep. Add `ds-lint-ignore` with a reason if the team uses it |

```diff
-.tooltip { background: #1a1a1a; color: #fff; padding: 4px 8px; }
+.tooltip { background: var(--color-inverse-surface); color: var(--color-inverse-text); padding: var(--space-1) var(--space-2); }
```

## 4. Verify

```bash
node <skill>/scripts/style-snapshot.mjs capture http://localhost:5173 --out <tmp>/after.json
node <skill>/scripts/style-snapshot.mjs diff <tmp>/before.json <tmp>/after.json
```

- `diff` exits 1 when the default theme differs.
- Default theme: expect no differences. Each line is either a wrong token, to fix, or a deliberate change, to report.
- Other themes: differences are listed separately and are the point. Then look at the screen in each theme: an element that should flip but did not never appears in a diff.

Then run the project's build or typecheck. Dialogs, error messages and other states that were not on screen are not in the snapshot; say which ones you only checked by reading.

## Report

The shape, from an unrelated project:

```
Replaced <n> values in <n> files.
Parity: no computed-style differences in the default theme (390, 1280; rest, hover, focus).
Not covered by the snapshot: the upload error banner.

Left as literals
- #7c3aed in the avatar gradient: no token for this role

Your call (each one changes the look)
- .caption color #a3a3a3 -> --color-text-muted: improves contrast
- .chip padding 5px -> --space-1 (4px)
```
