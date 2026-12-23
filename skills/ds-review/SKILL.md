---
name: ds-review
description: Reviews what a branch, pull request or uncommitted change introduced against the design system (raw values instead of tokens, hand-rolled copies of system components, lost focus or dialog behavior, missing states) and returns file and line findings with a ship or fix verdict. Use before merging UI work or when asked to review a diff. To test a whole running screen use ui-review.
license: MIT
compatibility: Needs git. The bundled scanner needs Node 18+.
---

# Review a change against the design system

The author asked about their change. Findings about code they did not touch bury the ones they can act on, so report only what this diff introduced or made worse.

## 1. Fix the scope

| Asked to review | Diff | Scanner flag |
| --- | --- | --- |
| a branch | `git diff main...HEAD` plus uncommitted work | `--diff main` |
| uncommitted work | `git diff HEAD` plus untracked files from `git status` | `--diff HEAD` |
| a pull request | check it out (`gh pr checkout <n>`), then as a branch against its base | `--diff <base>` |

State the scope in the first line.

## 2. Learn the system before judging

Read the token file and the source of every system component the diff imitates or wraps. The source tells you what a copy silently loses: a default `type`, a focus ring, Escape handling, focus return, a loading state.

## 3. Scan the added lines

```bash
node <skill>/scripts/find-hardcoded.mjs --tokens <token file> --diff <base>
```

A match is evidence, not a finding: a one-off dimension may be fine. No match is not a pass: the script does not see behavior.

## 4. Read the hunks

- A new local version of a component the system already has
- Dialogs and overlays: role, focus in and back, Escape, narrow screens
- Controls: accessible name, visible focus, disabled while a request runs
- Async work: what the user sees while it runs and when it fails
- Motion: reduced-motion fallback
- Theming: colors that will not follow another theme
- Ripple effects the diff causes elsewhere, such as a new table cell without a header cell

If you can run the app, confirm behavior there. If you cannot, say the review is from code only, and do not state contrast or layout results you did not measure.

Correctness and security bugs belong to code review, so list them under `note`. The exception: a bug that destroys data or shows success when the action failed is `should-fix` or higher.

## Report

Worst first, at most ten findings, repeats merged into one. `blocking` means a user path breaks or a system contract is violated (a dialog keyboard users cannot leave). `should-fix` means drift that will cost later (a raw color with an exact token). `note` is optional.

The shape, from an unrelated project:

```
Scope: feature/coupon-field vs main, 2 files. Code only, not run.
Verdict: fix first.

blocking
- CouponPopover.tsx:22 hand-built popover: keyboard users cannot close it.
  Fix: use the system Popover.

should-fix
- CouponField.css:4 border-color #d4d4d4 will not follow themes.
  Fix: var(--color-border).

note
- CouponField.tsx:31 the code is sent without trimming spaces.
```

Leave out problems that were already on the base branch. If one is serious enough that silence would mislead, add a single "Already on main" line after the report.
