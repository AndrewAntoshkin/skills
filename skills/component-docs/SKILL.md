---
name: component-docs
description: Use when a shared component needs documentation or a new variant.
---

# Document a component

Document what the component does today, not what it should do.

## Steps
1. Read the component, its types, tests, and 3 real call sites.
2. Write: purpose, props table (name, type, default, required), states, keyboard behavior.
3. Add up to 2 pairs of "Do" and "Don't" taken from real usage. If the code has no bad example, skip the "Don't". Do not invent one.
4. Add a "Do not use for" line.
5. Mark anything you could not verify as `unknown`.
6. Save the doc next to the component, in the place the project already uses for docs.

## Done when
- Every prop and variant in the doc exists in the code
- Every example comes from real code
- No invented props
