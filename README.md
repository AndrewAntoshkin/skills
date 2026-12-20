# Skills

Agent skills for design-system and design-engineering work: tokens, components, states, review.

```bash
npx skills add AndrewAntoshkin/skills
```

One skill: `npx skills add AndrewAntoshkin/skills --skill token-map`.

Docs and examples: https://antoshkin.tech/skills/ (English: https://antoshkin.tech/en/skills/)

## System
- `design-md`: build a short DESIGN.md that agents can follow
- `token-map`: replace hardcoded colors, spacing, and radii with tokens
- `component-adoption`: find local copies of design-system components
- `component-docs`: document a component from its real code and usage
- `ds-migrate`: move one screen to design-system components

## Build
- `ds-variants`: build three different versions of one component in the real page
- `ui-states`: render every state of a component, then stress it
- `motion`: add animation only where it helps
- `interaction-spec`: write down what happens on click, error, and cancel
- `antoshkin-reanimate`: clone a motion from a site, video, or gif into the antoshkin.tech house style and verify it frame by frame (needs Bun, instructions in Russian)

## Review
- `ds-review`: review a branch, PR, or uncommitted change for design-system violations
- `ui-review`: check a screen at 390 and 1280 px
- `viewport-sweep`: check key routes at five widths and fix what breaks
- `a11y-pass`: check contrast, focus, names, and readable type

## Credits

The ideas behind `ds-review`, `viewport-sweep`, `ds-variants`, and the stress cases in `ui-states` come from the skills in [jakubkrehel/skills](https://github.com/jakubkrehel/skills) (MIT), rewritten here for design-system work. `antoshkin-reanimate` is an adaptation of [reanimate](https://github.com/NiazMorshed2007/reanimate) by Niaz Morshed (MIT, license in the skill folder).

## License

MIT
