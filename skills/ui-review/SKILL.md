---
name: ui-review
description: Use before shipping a screen or flow to check layout, states, and keyboard access.
---

# Review a screen

Review one screen the way a user would use it.

## Steps
1. Open the screen at 390 px and at 1280 px. If anything wraps oddly at 390 px, check 320 px too.
2. Use real data: the longest name, a number with many digits, an empty list.
3. Use it with the keyboard only: Tab order, visible focus, Escape closes overlays.
4. Check the states: loading, empty, error, long text.
5. Compare spacing, type, and color with the design system. Run `ds-lint` if the project has it.
6. Write findings in three groups: `blocking`, `should-fix`, `note`.

## Each finding has
- the element
- what is wrong
- the fix
- how to check it

## Done when
- No `blocking` items remain
- Both widths were checked after the fixes
