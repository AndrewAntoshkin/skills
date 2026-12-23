#!/usr/bin/env node
// List hardcoded design values and the tokens that have exactly the same value.
//
//   node find-hardcoded.mjs --tokens tokens.css src/           scan files or folders
//   node find-hardcoded.mjs --tokens tokens.css --diff main    only lines added since `main`
//
// Not listed: zero values, border widths, lengths inside shadows, durations, easing.
// It reports candidates and never edits. Which token is right depends on the role of
// the value, which a script cannot know. No dependencies.

import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { extname, join, relative, resolve } from 'node:path'

const EXTS = new Set(['.css', '.scss', '.less', '.js', '.jsx', '.ts', '.tsx', '.vue', '.svelte', '.astro', '.html'])
const SKIP = new Set(['node_modules', '.git', 'dist', 'build', '.next', '.nuxt', 'coverage', '.turbo', 'out'])
const IGNORE = /ds-lint-(ignore|disable)/
const NAMED = 'black|white|red|green|blue|yellow|orange|purple|pink|gr[ae]y|cyan|magenta|brown|navy|teal|coral|salmon|tomato|gold|silver|crimson|indigo|violet'
const COLOR_PROP = /color|background|border|outline|fill|stroke|shadow|caret|accent/i
const LENGTH_PROP = /^(padding|margin|gap|row-?gap|column-?gap|inset|top|right|bottom|left|width|height|min-?width|min-?height|max-?width|max-?height|font-?size|line-?height|letter-?spacing|border-?radius|border-\w+-\w+-radius)(-?(top|right|bottom|left|block|inline)(-?(start|end))?)?$/i
const UNITLESS_OK = /^(padding|margin|gap|row-?gap|column-?gap|inset|top|right|bottom|left|width|height|min-?width|min-?height|max-?width|max-?height|font-?size|border-?radius)/i

function files(path) {
  if (!existsSync(path)) {
    console.error(`Path not found: ${path}`)
    process.exit(2)
  }
  if (statSync(path).isFile()) return EXTS.has(extname(path)) ? [path] : []
  return readdirSync(path, { withFileTypes: true }).flatMap((e) => {
    if (e.isDirectory()) return SKIP.has(e.name) ? [] : files(join(path, e.name))
    return EXTS.has(extname(e.name)) ? [join(path, e.name)] : []
  })
}

// Canonical form, so #FFF, #ffffff and rgb(255, 255, 255) compare equal.
function canon(value) {
  const v = value.trim().toLowerCase()
  let m = v.match(/^#([0-9a-f]{3,8})$/)
  if (m) {
    let h = m[1]
    if (h.length < 6) h = [...h].map((c) => c + c).join('')
    const [r, g, b, a = 255] = h.match(/../g).map((x) => parseInt(x, 16))
    return `rgba(${r},${g},${b},${+(a / 255).toFixed(2)})`
  }
  m = v.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/)
  if (m) {
    const a = m[4] === undefined ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : Number(m[4])
    return `rgba(${m[1]},${m[2]},${m[3]},${+a.toFixed(2)})`
  }
  if (v === 'white') return 'rgba(255,255,255,1)'
  if (v === 'black') return 'rgba(0,0,0,1)'
  return v
}

function loadTokens(path) {
  const text = readFileSync(path, 'utf8')
  const defs = new Map()
  if (path.endsWith('.json')) {
    const walk = (node, trail) => {
      if (!node || typeof node !== 'object') return
      const v = node.$value ?? node.value
      if (typeof v === 'string' || typeof v === 'number') defs.set(trail.join('.'), String(v))
      else for (const [k, child] of Object.entries(node)) walk(child, [...trail, k])
    }
    walk(JSON.parse(text), [])
  } else {
    // First definition wins: the base theme, not the dark override further down.
    for (const m of text.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(--[\w-]+|\$[\w-]+)\s*:\s*([^;}]+)/g)) {
      if (!defs.has(m[1])) defs.set(m[1], m[2].trim())
    }
  }
  const refOf = (v) => v.match(/^var\(\s*(--[\w-]+)\s*\)$/)?.[1] ?? v.match(/^\{(.+)\}$/)?.[1] ?? (v.startsWith('$') ? v : null)
  const resolveValue = (v, depth = 0) => {
    const ref = refOf(v)
    return ref && defs.has(ref) && depth < 10 ? resolveValue(defs.get(ref), depth + 1) : v
  }
  const byValue = new Map()
  for (const [name, raw] of defs) {
    const value = canon(resolveValue(raw))
    if (!byValue.has(value)) byValue.set(value, [])
    byValue.get(value).push({ name, alias: refOf(raw) !== null })
  }
  return byValue
}

// Keep only tokens whose name fits the kind of property, when at least one does.
function candidates(byValue, prop, value) {
  let found = byValue.get(canon(value)) ?? []
  const p = prop.toLowerCase()
  const family = /radius/.test(p) ? /radi|round|corner/i
    : /font-?size|^text$/.test(p) ? /font|text|size|type/i
    : COLOR_PROP.test(p) ? /colou?r|--(gray|grey|blue|red|green)|palette/i
    : /padding|margin|gap|inset|^(top|left|right|bottom)$/.test(p) ? /spac|gap|pad|margin/i
    : /width|height/.test(p) ? /^(?!.*(font|text)).*(spac|size|width|height)/i
    : null
  if (family) found = found.filter((t) => family.test(t.name))
  // Order by how well the name fits the role. It is a hint; the reader still chooses.
  const role = /^(background|bg)/.test(p) ? /surface|background|(^|-)bg|page|fill/i
    : /^(color|text)$/.test(p) ? /text|(^|-)fg|foreground|(^|-)on-/i
    : /^border(?!.*radius)/.test(p) ? /border|stroke|divider/i
    : /^outline/.test(p) ? /focus|ring|outline/i
    : null
  const rank = (t) => (role?.test(t.name) ? 2 : 0) + (t.alias ? 1 : 0)
  return [...found].sort((a, b) => rank(b) - rank(a))
}

// Every `property: value` pair on a line, in CSS, JSX style objects, attributes and Tailwind.
function declarations(line, isStyleSheet) {
  const out = []
  if (isStyleSheet) {
    for (const m of line.matchAll(/(?:^|[;{])\s*([a-zA-Z-]+|--[\w-]+|\$[\w-]+)\s*:\s*([^;{}]+)(?=;|}|$)/g)) out.push([m[1], m[2]])
    return out
  }
  // CSS inside a template literal (styled-components, css``) sits on its own line.
  const css = line.match(/^\s*([a-z][a-z-]+)\s*:\s*([^'"`{}]+);\s*$/)
  if (css) return [[css[1], css[2]]]
  for (const m of line.matchAll(/\b([a-zA-Z]+)\s*[:=]\s*\{?\s*(['"`])((?:(?!\2).)*)\2/g)) {
    if (m[1] !== 'className' && m[1] !== 'class') out.push([m[1], m[3]])
  }
  for (const m of line.matchAll(/\b([a-zA-Z]+)\s*:\s*(-?\d+(?:\.\d+)?)(?=\s*[,}])/g)) {
    if (UNITLESS_OK.test(m[1]) && Number(m[2]) !== 0) out.push([m[1], `${m[2]}px`])
  }
  for (const m of line.matchAll(/(?<![\w-])([a-z][a-z-]*)-\[([^\]]+)\]/g)) {
    const u = m[1]
    const prop = /^(p|px|py|pt|pr|pb|pl)$/.test(u) ? 'padding' : /^(m|mx|my|mt|mr|mb|ml)$/.test(u) ? 'margin'
      : u.startsWith('gap') ? 'gap' : u.startsWith('rounded') ? 'border-radius' : u === 'w' ? 'width' : u === 'h' ? 'height'
      : u === 'text' && /^\d/.test(m[2]) ? 'font-size' : u === 'bg' ? 'background' : u === 'text' ? 'color' : u
    out.push([prop, m[2].replaceAll('_', ' ')])
  }
  return out
}

function rawValues(prop, value) {
  const found = []
  const bare = value.replace(/var\(\s*--[\w-]+\s*\)/g, ' ').replace(/url\([^)]*\)/g, ' ')
  if (COLOR_PROP.test(prop) || /^--|^\$/.test(prop)) {
    for (const m of bare.matchAll(/#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b|(?:rgb|hsl|oklch|oklab)a?\([^)]*\)/g)) found.push(m[0])
    for (const m of bare.matchAll(new RegExp(`(?<![\\w-])(${NAMED})(?![\\w-])`, 'gi'))) found.push(m[0])
  }
  if (LENGTH_PROP.test(prop)) {
    for (const m of bare.matchAll(/(?<![\w.#-])-?\d*\.?\d+(px|rem)\b/g)) if (parseFloat(m[0]) !== 0) found.push(m[0])
  }
  return found
}

function addedLines(base) {
  const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 26 })
  const root = git('rev-parse', '--show-toplevel').trim()
  const from = git('merge-base', base, 'HEAD').trim()
  const added = new Map()
  let file = null
  for (const line of git('-C', root, 'diff', '-U0', '--no-color', '--no-ext-diff', from).split('\n')) {
    if (line.startsWith('+++ ')) file = line === '+++ /dev/null' ? null : join(root, line.slice(6))
    const hunk = line.match(/^@@ .* \+(\d+)(?:,(\d+))? @@/)
    if (hunk && file && EXTS.has(extname(file))) {
      if (!added.has(file)) added.set(file, new Set())
      for (let i = 0; i < Number(hunk[2] ?? 1); i++) added.get(file).add(Number(hunk[1]) + i)
    }
  }
  for (const f of git('-C', root, 'ls-files', '--others', '--exclude-standard').split('\n').filter(Boolean)) {
    if (EXTS.has(extname(f))) added.set(join(root, f), null)
  }
  return added
}

const argv = process.argv.slice(2)
const tokenFiles = []
const paths = []
let base = null
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === '--tokens') tokenFiles.push(resolve(argv[++i] ?? ''))
  else if (argv[i] === '--diff') base = argv[++i]
  else paths.push(resolve(argv[i]))
}
if (!tokenFiles.length || (!paths.length && !base) || tokenFiles.some((f) => !existsSync(f))) {
  console.error('usage: find-hardcoded.mjs --tokens <tokens.css|tokens.json> (<path>... | --diff <base-branch>)')
  process.exit(2)
}

const byValue = new Map()
for (const f of tokenFiles) for (const [v, t] of loadTokens(f)) byValue.set(v, [...(byValue.get(v) ?? []), ...t])

const scope = base ? addedLines(base) : new Map(paths.flatMap(files).map((f) => [f, null]))
const LIMIT = 200
const perFile = new Map()
let minified = 0
let count = 0
const hit = new Set()
let scanned = 0
for (const [file, onlyLines] of scope) {
  if (tokenFiles.includes(file) || !existsSync(file)) continue
  scanned++
  const isStyleSheet = ['.css', '.scss', '.less'].includes(extname(file))
  // Blank out block comments but keep line numbers and ignore markers.
  const lines = readFileSync(file, 'utf8').split('\n')
  // Build output is not something anyone tokenizes by hand.
  if (lines.some((l) => l.length > 5000)) {
    minified++
    continue
  }
  let inComment = false
  lines.forEach((original, i) => {
    let line = ''
    for (let rest = original; rest; ) {
      const at = rest.indexOf(inComment ? '*/' : '/*')
      if (at === -1) {
        if (!inComment) line += rest
        break
      }
      if (!inComment) line += rest.slice(0, at)
      rest = rest.slice(at + 2)
      inComment = !inComment
    }
    if (onlyLines && !onlyLines.has(i + 1)) return
    if (IGNORE.test(original) || (/^\s*(\/\*|\/\/|\{\/\*|<!--)/.test(lines[i - 1] ?? '') && IGNORE.test(lines[i - 1]))) return
    if (/^\s*\/\//.test(line)) return
    for (const [prop, value] of declarations(line, isStyleSheet)) {
      for (const raw of rawValues(prop, value)) {
        const found = candidates(byValue, prop, raw)
        const hint = found.length
          ? found.map((t) => `${t.name}${t.alias ? ' (alias)' : ''}`).join(', ')
          : 'no token with this value'
        const name = relative(process.cwd(), file)
        if (count < LIMIT) console.log(`${name}:${i + 1}  ${prop}: ${raw}  ->  ${hint}`)
        perFile.set(name, (perFile.get(name) ?? 0) + 1)
        count++
        hit.add(file)
      }
    }
  })
}
console.log(`\n${count} hardcoded value(s) in ${hit.size} of ${scanned} file(s) scanned.`)
if (minified) console.log(`Skipped ${minified} minified file(s).`)
if (count > LIMIT) {
  console.log(`Only the first ${LIMIT} are listed. Scan a narrower path. Files with the most:`)
  for (const [name, n] of [...perFile].sort((a, b) => b[1] - a[1]).slice(0, 10)) console.log(`  ${n}  ${name}`)
}
