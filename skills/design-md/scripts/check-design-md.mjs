#!/usr/bin/env node
// Fail when DESIGN.md names a token that does not exist or quotes a wrong value.
//
//   node check-design-md.mjs DESIGN.md --tokens tokens.css
//
// Values are checked in table rows that start with a single token, the layout used
// in references/design-md-template.md: each colour or length in the row must be the
// token's value in some theme. A name counts as a token only if its first segment
// (--color, --space) is used in the token file. No dependencies.

import { readFileSync } from 'node:fs'

const argv = process.argv.slice(2)
const at = argv.indexOf('--tokens')
const tokenFile = at >= 0 ? argv[at + 1] : null
const docFile = argv.find((a, i) => !a.startsWith('--') && i !== at + 1)
if (!tokenFile || !docFile) {
  console.error('usage: check-design-md.mjs DESIGN.md --tokens tokens.css')
  process.exit(2)
}

const css = readFileSync(tokenFile, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const defs = new Map() // name -> every value given to it, base theme first
for (const m of css.matchAll(/(--[\w-]+)\s*:\s*([^;}]+)/g)) defs.set(m[1], [...(defs.get(m[1]) ?? []), m[2].trim()])
const families = new Set([...defs.keys()].map((n) => n.split('-')[2]))

const resolveAll = (v, depth = 0) => {
  const ref = v.match(/^var\(\s*(--[\w-]+)\s*\)$/)?.[1]
  return ref && defs.has(ref) && depth < 10 ? defs.get(ref).flatMap((x) => resolveAll(x, depth + 1)) : [v]
}
const canon = (v) => v.toLowerCase().replace(/\s+/g, '').replace(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/, '#$1$1$2$2$3$3')

const problems = []
let named = 0
let compared = 0
readFileSync(docFile, 'utf8').split('\n').forEach((line, i) => {
  // `--color-*` and `ds-button--primary` are not token references.
  for (const m of line.matchAll(/(?<![\w-])--[a-zA-Z][\w-]*(?<!-)(?![\w*-])/g)) {
    if (!families.has(m[0].split('-')[2]) || /\b(no|not)\s+`?$/i.test(line.slice(0, m.index))) continue
    named++
    if (!defs.has(m[0])) problems.push(`${docFile}:${i + 1}  ${m[0]} is not defined in ${tokenFile}`)
  }
  const row = line.match(/^\|\s*`(--[\w-]+)`\s*\|(.*)/)
  if (row && defs.has(row[1])) {
    const real = defs.get(row[1]).flatMap((v) => resolveAll(v))
    for (const [value] of row[2].matchAll(/#[0-9a-fA-F]{3,8}\b|(?<![\w.-])-?\d*\.?\d+(?:px|rem)\b/g)) {
      // A length in a colour token's row is prose ("2px outline"), and the reverse.
      if (!real.some((r) => r.startsWith('#') === value.startsWith('#'))) continue
      compared++
      if (!real.some((r) => canon(r) === canon(value))) problems.push(`${docFile}:${i + 1}  ${row[1]} is ${real.join(' / ')}, the file says ${value}`)
    }
  }
})

console.log(problems.join('\n') || 'No problems.')
console.log(`Checked ${named} token reference(s) and ${compared} value(s).`)
process.exit(problems.length ? 1 : 0)
