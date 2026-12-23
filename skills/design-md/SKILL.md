---
name: design-md
description: Writes or updates a short DESIGN.md that tells coding agents which tokens and components to use, with exact prop names and variants read from source, and checks every token it names against the token file. Use when asked for a DESIGN.md, UI rules for AI agents, or why agents keep ignoring the design system. Not for documenting how to use a single component.
license: MIT
compatibility: The bundled check needs Node 18+.
---

# Write DESIGN.md

An agent copies what it reads. "Buttons come in several styles" invites an invented `variant="outline"`; a table with the three real values does not. Every token, prop and default in the file must come from source you opened.

## 1. Read the sources

- Token files, including theme overrides
- The system's export list, then the source of each core component: types, defaults, behavior
- A few product screens, to see what agents would copy and should not
- Existing `AGENTS.md`, `CLAUDE.md`, `.cursor/rules`

If the system lives only in Figma, get the token values first. Use whichever is available: a variables export (JSON) from the developer, or the Figma MCP server's `get_variable_defs` for a selected frame. Figma's REST API serves variables only to Enterprise organizations, so do not count on a script to fetch them.

To list the components in a Figma file, when `FIGMA_TOKEN` is already set in the environment:

```bash
npx figma-to-design-md@0.1.0 extract --file <key> --mode components --out ./figma-export
```

Never pass the token as a flag, print it, or write it to a file: flags end up in shell history, process lists and agent logs. If the variable is not set, ask the developer to set it themselves.

## 2. Write

Follow [references/design-md-template.md](references/design-md-template.md). Aim for under 150 lines, because the file is loaded into every UI task. Document the components agents reach for most and point to source for the rest.

Spend the lines on what an agent would get wrong by guessing: defaults that surprise, what the system does not have, legacy code that must not be copied. Separate what the code shows from rules you are proposing, and ask the developer to confirm the latter.

## 3. Check

```bash
node <skill>/scripts/check-design-md.mjs DESIGN.md --tokens src/styles/tokens.css
```

It fails on tokens that do not exist and on values that disagree with the token file. It does not check props, so compare each table row with the component's types yourself. To catch drift in CI, copy the script into the repository and run it there.

## 4. Connect it

Add one line to the project's agent instructions (`AGENTS.md`, `CLAUDE.md` or `.cursor/rules`): read `DESIGN.md` before UI work. A file nothing loads changes nothing.
