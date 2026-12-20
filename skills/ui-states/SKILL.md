---
name: ui-states
description: Use when a component looks finished but only the happy path has been tested.
---

# Check every state

Make every state visible, then try to break it.

## Steps
1. Make a temporary page or story for the component.
2. Render these states: default, hover, keyboard focus, pressed, disabled, loading, empty, error, success. Add selected and read-only if the component has them.
3. Add content stress cases: a very long name with no spaces, text twice as long as the design, no image, 0 items, 1 item, 1000 items.
4. Add environment stress cases: 320 px width, 200% zoom, and a long translation such as German.
5. Fix what breaks.
6. Keep the page as a story or delete it. Do not leave it in production routes.

## Done when
- Every state renders without overflow or layout jumps
- Nothing is cut off at 320 px or at 200% zoom
- Error and loading states tell the user what to do next
