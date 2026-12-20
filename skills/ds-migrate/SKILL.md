---
name: ds-migrate
description: Use when a screen with custom or raw controls should move to design-system components.
---

# Move a screen to the design system

Migrate one screen at a time.

## Steps
1. Take a screenshot of the screen before you change anything.
2. List the controls on the screen: buttons, inputs, selects, modals.
3. Match each one to a system component. List gaps. Do not invent props.
4. Replace the controls one by one.
5. After each replacement, check the states, events, and keyboard behavior.
6. Run the token scan:
```bash
npx @andrewaitken/ds-lint src/<screen> --tokens tokens.css
```
7. Take a screenshot after and compare it with the first one.

## Done when
- The screen behaves exactly as before
- No raw controls or hardcoded values are left
- Missing system features are reported separately
