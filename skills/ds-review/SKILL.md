---
name: ds-review
description: Use to review a branch, pull request, or uncommitted change for design-system violations it introduced.
---

# Review a change

Review the diff, not the whole codebase. Report only what this change introduced or made worse.

## Steps
1. Get the scope: a branch, a PR number, or `git diff` for uncommitted work. Say what you are reviewing.
2. List the UI files in the diff. Add the screens that render the changed components.
3. Read both sides of each hunk. Skip untouched code, even if it is bad.
4. Check the added lines against the design system: raw colors, spacing, font sizes, and radii instead of tokens; a new local copy of a component the system already has; missing states (loading, empty, error, disabled, long text); keyboard and focus (visible focus, names on icon buttons, Escape in overlays); motion without a reduced-motion fallback.
5. If `ds-lint` is available, run it on the changed files and use its output as evidence:
```bash
npx @andrewaitken/ds-lint <changed files> --tokens tokens.css
```
6. Group findings as `blocking` (breaks a user path or the system contract), `should-fix`, and `note`. Worst first, at most 10. Merge repeats into one finding with a list of places.
7. Correctness, tests, and security belong to the normal code review. Name such a problem once and move on.

## Each finding has
- the file and line
- the rule it breaks: a token, a component, or a state
- the fix in one line

## Done when
- Every finding points to a line in the diff
- Nothing outside the diff is reported
- The verdict is one line: ship, fix first, or needs a decision
