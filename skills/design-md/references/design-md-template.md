# DESIGN.md template

Keep the order. Delete any row or section that has nothing real in it. The angle brackets and sample rows show the shape only.

```markdown
# <Product> design system

Sources of truth: `<token file>` (values) and `<components folder>` (components).
If this file disagrees with them, the code wins.

## Components

Import from `<path>`. Use these instead of raw elements.

### <Component>
| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `<prop>` | `'<a>' \| '<b>'` | `'<a>'` | what each value is for, from the code |

Traps: <defaults or behavior a reader would guess wrong>.

## Not in the system
No table, select or toast. Use semantic HTML with tokens and say so in your summary.

## Tokens
| Token | Value | Use for |
| --- | --- | --- |
| `--<semantic-token>` | `<value>` | <role> |

Use semantic tokens, never primitives. Literals are fine for: <list>.

## Rules
- <rule the code already shows, tied to a token, component or file>

## Proposed rules (confirm with the team)
- <rule you are suggesting>

## Do not copy
| Where | Problem | Instead |
| --- | --- | --- |

## Before finishing
- <the project's real typecheck, build and lint commands>
```

## Why tables

Prose hides which values are allowed. A typed row is something an agent can copy exactly and a script or reviewer can compare with source.

## Anti-patterns

- "Use consistent spacing" with no token names
- Pasting whole prop type files; document what people choose, link the rest
- Listing components or states the system does not have
- A rule the code contradicts, with no note saying which one is right
