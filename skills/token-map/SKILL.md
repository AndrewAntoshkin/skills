---
name: token-map
description: Use when code has hardcoded colors, spacing, font sizes, or radii that should use design tokens.
---

# Replace hardcoded values

Replace raw UI values with the project's existing tokens.

## Steps
1. Find the token file (`tokens.css`, `tokens.json`, or `DESIGN.md`). If there is none, stop and say so.
2. Scan the files you changed. Skip the token file itself and generated files:
```bash
npx @andrewaitken/ds-lint src/ --tokens tokens.css
```
3. For each finding, pick the token by meaning first (e.g. "primary action"), then by value. A red used for an error must map to an error token, not to the nearest hex.
4. Replace only clear matches. Never invent a token.
5. If a raw value is intentional, keep it and add a `ds-lint-ignore` comment with the reason.
6. Run the scan again until the changed files are clean.

## Done when
- `ds-lint` reports no fixable findings in the changed files
- No new tokens were added
- Values without a match are listed with a reason
