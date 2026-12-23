---
name: ds-migrate
description: Replaces local or hand-rolled UI (custom buttons, inputs, dialogs) with design-system components without breaking behavior, by comparing both contracts first (defaults, props, events, text and styles). Use when asked to adopt or migrate to the design system, delete duplicate components, or find places that reimplement system components. To swap raw values for tokens use token-map.
license: MIT
compatibility: The optional style diff needs Node 18+, Playwright with Chromium and a running app.
---

# Migrate to design-system components

Two components that look alike rarely behave alike, and the differences live in defaults nobody wrote down. A local button that submits a form by default, replaced by a system button that defaults to `type="button"`, typechecks, renders and silently stops submitting.

## 1. Find candidates

Read the system's export list first. Then search for local components with the same role (names often differ: `ActionButton`, `Popup`, `TextField`) and for raw `<button>`, `<input>`, `<select>`, `role="dialog"` outside the system folder. If the request is only to find them, report and stop.

## 2. Compare contracts before editing

Read both implementations and every call site. Write down each row that differs:

| Contract | Local | System | What to do |
| --- | --- | --- | --- |
| default `type` | `submit` | `button` | pass `type="submit"` in forms |
| change event | `onChange(value)` | `onChange(event)` | adapt each handler |
| `icon` | prop | none | pass it as a child, if the layout allows |

Also check: default variant and size, event signatures (`onChange(value)` vs `onChange(event)`), ref forwarding, spread props, `className` and which element receives it, disabled logic, keyboard and focus behavior.

Small gaps, such as custom busy text, can often be kept through the public props (`disabled` plus your own children); say what that loses. When the system component cannot express something the product needs, leave that call site and report the missing prop. Do not edit the system component or override its internals unless asked; that moves the duplicate somewhere harder to find.

## 3. Migrate one component at a time

Snapshot first if the app runs. The scripts need the `playwright` package. If the project does not have it, install it outside the project (`npm i --prefix <tmp>/pw playwright`, then `<tmp>/pw/node_modules/.bin/playwright install chromium`) and set `PLAYWRIGHT_DIR=<tmp>/pw`. Add `--theme attr=value` if there are themes.

```bash
node <skill>/scripts/style-snapshot.mjs capture http://localhost:5173 --out <tmp>/before.json
```

Change the call sites, run typecheck and build, and delete the local files only once nothing imports them.

## 4. Verify behavior, then looks

Exercise every path that used the component: submit the form, click while busy, use Enter and Escape. A passing build does not cover any of these. If an action finishes too fast to observe, delay it in a scratch script (Playwright `page.route`, or a temporary timeout you revert).

Capture again and run `style-snapshot.mjs diff`. Differences are expected, because the system component looks like the system. Read them and name the visible ones. The snapshot covers rest, hover and focus, so compare disabled and busy looks yourself.

## Report

The shape, from an unrelated project:

```
Migrated TextField -> Input (6 call sites), deleted 2 files.
Behavior kept: validation messages, Enter to submit.
Changed, please confirm: the label now sits above the field.
Not migrated: the search box (system Input has no leading icon).
Verified: typecheck, build, and both forms in the browser.
```
