---
name: motion
description: Use when adding or reviewing animation and transitions in a UI.
---

# Add animation

Animate only when it explains a change.

## Steps
1. Skip it if the action happens all the time or comes from a keyboard shortcut.
2. Say what the motion explains: where something came from, what changed, or that an action worked.
3. Use CSS transitions first. Animate only `transform` and `opacity`. Never use `transition: all` and never animate `width`, `height`, `top`, or `left`.
4. Keep it under 300 ms, and 100 to 200 ms for small controls. Use an ease-out curve: `cubic-bezier(0.23, 1, 0.32, 1)`.
5. Never scale from `0`. Start at `0.95`. For popups, set `transform-origin` to the trigger.
6. Use transitions for anything the user can reverse mid-way. Use keyframes only for one-time sequences.
7. Add the fallback. Keep the fade, remove the movement and scale:
```css
@media (prefers-reduced-motion: reduce) {
  .toast { transform: none; transition: opacity 0.15s linear; }
}
```

## Done when
- Fast repeated clicks do not break it
- It works with reduced motion on
- Nothing animates layout properties
