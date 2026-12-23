---
name: ui-review
description: Checks a running screen before release. A bundled Playwright script measures sideways scroll at 320 to 1920 px, control names, text contrast, target size and keyboard focus; then you exercise the main actions and the loading, empty, error and long-content states. Use for "check this screen", mobile or responsive checks, accessibility passes and pre-ship QA. To review a code diff use ds-review.
license: MIT
compatibility: Node 18+, Playwright with Chromium, and a running app. Falls back to reading code.
---

# Review a screen before release

Guessing layout and contrast from source is unreliable, and checking them by hand is where steps get skipped. Measure what can be measured, then spend your attention on what a script cannot judge.

## 1. Measure

The script needs the `playwright` package. If the project does not have it, install it outside the project (`npm i --prefix <tmp>/pw playwright`, then `<tmp>/pw/node_modules/.bin/playwright install chromium`) and set `PLAYWRIGHT_DIR=<tmp>/pw`.

```bash
node <skill>/scripts/audit.mjs http://localhost:5173/<route> --out <tmp>/shots
```

Add `--theme data-theme=dark` when there are themes. Open the screenshots: overlaps, awkward wrapping, broken alignment and a theme that did not apply are visible there and in no number. Treat each script line as a measurement to confirm and locate in code, not as a finished finding.

## 2. Use the screen

This is where the serious bugs usually are, so do not stop at the script's list.

- Do each main action (create, save, delete) with normal, empty and nonsense input. Do it twice in a row.
- Open every dialog and menu: focus moves in, Escape closes, focus returns.
- Force the states the happy path never shows: slow, failed and empty responses (Playwright `page.route`; if the data is stubbed in code, change the served module in the test browser), zero and very many items, a long unbroken name, a huge number.
- Look for meaning carried by color alone.

Do this in a scratch script or temporary story. Leave the app's source as you found it.

## Without a browser

Read the markup and styles and report what the code proves: missing labels, `outline: none`, fixed widths, absent error handling. Head the report "Code only" and list layout, contrast and focus visibility as not verified.

## Report

`blocking`: a user cannot finish a task, or data is wrong. `should-fix`: it works, but some people will struggle. `note`: polish. Give evidence for each, worst first, repeats merged.

The shape, from an unrelated screen:

```
Verdict: do not ship.
Checked: 320-1920 px, keyboard, sign-up, slow and failed requests.

blocking
- A failed sign-up shows the success message (SignupForm.tsx:40: status is never checked).

should-fix
- The plan picker cannot be reached with Tab (PlanCard.tsx:12: clickable div). Use a radio group.

Not checked: screen reader, Safari.
```
