---
name: viewport-sweep
description: Use to check key routes at phone, tablet, and desktop widths and fix layouts that break.
---

# Sweep widths

Look at every route at several widths and fix what breaks. Seen at a width, not guessed.

## Steps
1. List the routes: the home page and every route the change touched. If there are more than 10, ask which to check.
2. Open each route at 320, 390, 768, 1280, and 1920 px.
3. At each width look for sideways scroll, cut-off or overlapping text, tap targets under 44 px, sticky bars that cover content, and images that overflow. To test sideways scroll, run this in the page:
```js
document.documentElement.scrollWidth > document.documentElement.clientWidth
```
4. When a width fails, find the widths on both sides where it still works. The break is between them.
5. Fix the cause in the layout, not with a patch for one width. Prefer fluid sizes, `min-width: 0`, and wrapping. Fix what is broken. Do not change the design.
6. Save a before and after screenshot for each fix.
7. Report one line per fix: route, width, problem, fix.

## Done when
- No route scrolls sideways at any of the five widths
- Every fix has a before and after screenshot
- The report lists the routes you did not check
