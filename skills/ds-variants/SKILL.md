---
name: ds-variants
description: Use to try several different versions of one component or section before choosing one.
---

# Compare variants

Build a few different answers to one design question, put them in the real page, and let the user pick.

## Steps
1. Name one component and the question. For example: the empty state of the orders list.
2. Read the real page and the design system first. Every variant must use existing tokens and components.
3. Build three variants that differ in structure, not in color. For example: one line of text, a card with an action, a guided first step.
4. Show every variant with the same real data, including the longest and the empty case.
5. Put them behind a temporary switch on the real page, so the user can flip between them in context.
6. Do not rank them. Write one line per variant: what it optimizes and what it costs.
7. After the user picks one, delete the other two and the switch. Then run `ui-states` on the one that is left.

## Done when
- Only the chosen variant is left in the code
- No new tokens or components were added for the experiment
- The temporary switch is removed
