# Eval results

23 December 2026. Each task was given to a fresh Claude Sonnet 5.6 subagent in Cursor, once with the skill and once without, on the app that `build-fixture.py` generates. The prompts were short and did not mention the planted defects.

## token-map (3 runs each)

Prompt: "We have design tokens in this project but the invoices screen is full of hardcoded values. Clean that up and use the tokens."

| | Run 1 | Run 2 | Run 3 |
| --- | --- | --- | --- |
| Without: default-theme style changes | 12 | 12 | 12 |
| With: default-theme style changes | 0 | 0 | 0 |

Both arms chose semantic tokens over primitives. Without the skill the agent restyled the focus ring, darkened the hint text and moved a 13px margin to 12px, and said so in its reply. With it, the agent left those values alone and offered them as decisions. Whether that is better depends on wanting a cleanup to be invisible; the skill takes that position. Reproduce with `grade-tokens.sh`.

The snapshot script was later extended to check both sides of every breakpoint and many more properties. The five run folders still on disk (two without the skill, three with) were re-graded with it: 12 changes and 0, as before. The agents were not re-run.

## Other skills (1 run each, judged by reading the output)

| Task | Without | With | Verdict |
| --- | --- | --- | --- |
| Review a branch | Same "do not merge", same main defects | Severity levels, older problems cut to one line, behavior confirmed in a browser | Small gain |
| Replace a local button | Kept form submit; changed the busy text | Kept form submit and the busy text | Small gain |
| Check a screen | "Do not ship", found the serious data bugs | Also covered loading, failed and empty states, long names and a mid-width overflow | Small gain |
| Write DESIGN.md | Accurate, 95 lines, found a real focus bug | Similar document, plus a passing token check | No clear gain in the document |

## Cut because the model did well without them

`motion`, `interaction-spec` and `component-docs`: one run each without a skill produced reduced-motion handling, a full failure-state table, and docs with five bugs reproduced in a browser.

`component-adoption` was merged into `ds-migrate`; `viewport-sweep`, `a11y-pass` and `ui-states` into `ui-review`. `ds-variants` was dropped without being tested.

## Built, tested and not published

| Skill | Task | Runs without / with | Result |
| --- | --- | --- | --- |
| `css-refactor` | Clean up a stylesheet without changing the look | 3 / 3 | No broken states and no dead code left in any of the six. CSS was 62 to 64 lines without and 55 to 63 with, too small a difference to publish a skill for |
| `token-extract` | Derive tokens from a codebase that has none | 2 / 2 | All four added a token file of similar quality and invented no colors |
| `verify-docs` | Check a README against the code | Planted errors and one real repository | Without the skill the agent found the same problems, including all 10 planted ones |

## Triggering

A subagent saw only the five names and descriptions and chose a skill for 20 requests, 7 of which should match none. All 20 matched the intended answer. This approximates skill selection; it is not a test inside Claude Code.

## Limits

- One small app, written by the same author as the revised skills, and the scripts were fixed while running on it.
- One model. Nothing here says how smaller or other models behave.
- Subagents in Cursor, not Claude Code.
- A first round was thrown out for three skills: their example reports resembled the fixture and could hand the agent its answers. The examples are now unrelated.
- Small wording and script fixes were made after the last agent runs. The token runs were re-graded with the final scripts; the agents were not re-run.
