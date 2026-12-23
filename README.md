# Design-system skills

[![skills.sh](https://skills.sh/b/AndrewAntoshkin/skills)](https://skills.sh/AndrewAntoshkin/skills)

Five [Agent Skills](https://agentskills.io) for working inside an existing design system. A strong model already knows the general advice, so these carry what it does not do by default: scripts that measure, and a few rules about what not to change.

## Install

```bash
npx skills add AndrewAntoshkin/skills
```

In Claude Code:

```
/plugin marketplace add AndrewAntoshkin/skills
/plugin install design-system-skills@antoshkin-ds-skills
```

## Which skill when

| You want to | Skill | What it brings |
| --- | --- | --- |
| Replace hardcoded values with tokens | [`token-map`](skills/token-map/SKILL.md) | finds raw values, then diffs computed styles to prove nothing changed |
| Check a branch or PR before merge | [`ds-review`](skills/ds-review/SKILL.md) | reviews only what the diff introduced |
| Swap local components for system ones | [`ds-migrate`](skills/ds-migrate/SKILL.md) | compares defaults and behavior before editing |
| Check a screen before release | [`ui-review`](skills/ui-review/SKILL.md) | measures overflow, contrast, names, targets and focus, then uses the screen |
| Give agents a DESIGN.md | [`design-md`](skills/design-md/SKILL.md) | typed tables from source, checked against the token file |

## Does it help?

The clearest result: asked to "use the tokens" on a test screen, Claude Sonnet 5.6 without the skill changed the look in 3 of 3 runs (12 style changes each). With `token-map` it changed nothing in 3 of 3 runs.

The other skills showed smaller gains or none, on one run each. Method, numbers and limits are in [evals/RESULTS.md](evals/RESULTS.md).

## Requirements

Node 18 or newer. `token-map`, `ds-migrate` and `ui-review` can drive a browser through [Playwright](https://playwright.dev); install it outside your project if you do not want it in `package.json`. The scripts have no other dependencies and send nothing anywhere. They load the URL you give them and write only the output files you name.

## Credits

The ideas behind `ds-review`, and the width sweep and stress cases in `ui-review`, come from [jakubkrehel/skills](https://github.com/jakubkrehel/skills) (MIT), rewritten for design-system work.

## License

MIT
