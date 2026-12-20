---
name: design-md
description: Use when a project needs a DESIGN.md so coding agents follow the design system.
---

# Write DESIGN.md

Write a short file that tells a coding agent which colors, type, spacing, and components to use.

## Steps
1. If the system lives in Figma, ask for the file key and a Figma access token if you do not have them. Never write the token into a file. Then extract it:
```bash
npx figma-to-design-md extract --file <key> --token <token>
```
2. Otherwise read the token files and 3 to 5 core components.
3. Write `DESIGN.md` with these sections: colors, type, spacing, radii, components, rules.
4. Every value must come from a token or a component in the code. Mark guesses as `unverified`.
5. Keep it under 150 lines.
6. Put the file in the repo root and point the agent rules at it (`AGENTS.md`, `CLAUDE.md`, or `.cursor/rules`).

## Done when
- Each rule points to a token or file
- No section is empty or copied from another project
- The agent rules mention `DESIGN.md`
