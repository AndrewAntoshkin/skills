#!/usr/bin/env node
// Prove that a styling change did not change the UI.
//
//   node style-snapshot.mjs capture <url> --out before.json [--width 390] [--theme data-theme=dark] [--wait 500]
//   node style-snapshot.mjs diff before.json after.json
//
// Records computed styles and boxes of every element, plus keyboard-focus and hover
// styles of interactive elements. Needs the `playwright` package: resolved from the
// current project, or from PLAYWRIGHT_DIR (a folder that has node_modules/playwright).

import { createRequire } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const PROPS = [
  'display', 'visibility', 'opacity', 'position', 'color', 'background-color', 'background-image',
  'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color',
  'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width', 'border-top-style',
  'border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius',
  'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
  'margin-top', 'margin-right', 'margin-bottom', 'margin-left', 'row-gap', 'column-gap',
  'font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing', 'text-decoration-line',
  'box-shadow', 'outline-style', 'outline-width', 'outline-color', 'outline-offset', 'fill', 'stroke', 'cursor',
]

function loadPlaywright() {
  const roots = [process.env.PLAYWRIGHT_DIR, process.cwd()].filter(Boolean)
  for (const root of roots) {
    try {
      return createRequire(join(resolve(root), 'noop.js'))('playwright')
    } catch {}
  }
  console.error(
    'playwright not found. Install it outside the project so package.json stays untouched:\n' +
      '  npm install --prefix /tmp/pw playwright && /tmp/pw/node_modules/.bin/playwright install chromium\n' +
      '  PLAYWRIGHT_DIR=/tmp/pw node style-snapshot.mjs ...',
  )
  process.exit(2)
}

function parseArgs(argv) {
  const out = { positional: [], width: [], theme: [], wait: 500, out: null }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--width') out.width.push(Number(argv[++i]))
    else if (a === '--theme') out.theme.push(argv[++i])
    else if (a === '--wait') out.wait = Number(argv[++i])
    else if (a === '--out') out.out = argv[++i]
    else out.positional.push(a)
  }
  if (!out.width.length) out.width = [390, 1280]
  return out
}

// Runs in the page. `only` limits the read to one element (used for focus and hover).
function readStyles({ props, only }) {
  const pathOf = (el) => {
    const parts = []
    for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
      const same = [...n.parentElement.children].filter((c) => c.tagName === n.tagName)
      parts.unshift(`${n.tagName.toLowerCase()}[${same.indexOf(n)}]`)
    }
    return parts.join('>') || 'html'
  }
  const read = (el, pseudo) => {
    const cs = getComputedStyle(el, pseudo)
    return Object.fromEntries(props.map((p) => [p, cs.getPropertyValue(p)]))
  }
  if (only === 'active') {
    const el = document.activeElement
    if (!el || el === document.body) return null
    return { path: pathOf(el), style: read(el) }
  }
  const result = {}
  for (const el of [document.documentElement, document.body, ...document.body.querySelectorAll('*')]) {
    if (['SCRIPT', 'STYLE', 'TEMPLATE'].includes(el.tagName)) continue
    const r = el.getBoundingClientRect()
    const box = [r.x + scrollX, r.y + scrollY, r.width, r.height].map((v) => Math.round(v * 2) / 2).join(' ')
    result[pathOf(el)] = { box, ...read(el) }
    for (const pseudo of ['::before', '::after', '::placeholder']) {
      if (pseudo === '::placeholder' ? !el.placeholder : getComputedStyle(el, pseudo).content === 'none') continue
      result[`${pathOf(el)}${pseudo}`] = read(el, pseudo)
    }
  }
  return result
}

async function capture(url, opts) {
  const { chromium } = loadPlaywright()
  const browser = await chromium.launch()
  const snapshot = {}
  try {
    for (const theme of [null, ...opts.theme]) {
      for (const width of opts.width) {
        const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' })
        await page.goto(url, { waitUntil: 'networkidle' })
        await page.waitForTimeout(opts.wait)
        await page.addStyleTag({ content: '*,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent!important}' })
        if (theme) {
          const [attr, value = ''] = theme.split('=')
          await page.evaluate(([a, v]) => document.documentElement.setAttribute(a, v), [attr, value])
        }
        const key = `${theme ?? 'default'} @${width}`
        const states = { rest: await page.evaluate(readStyles, { props: PROPS }) }

        const seen = new Set()
        for (let i = 0; i < 200; i++) {
          await page.keyboard.press('Tab')
          const active = await page.evaluate(readStyles, { props: PROPS, only: 'active' })
          if (!active) continue
          if (seen.has(active.path)) break
          seen.add(active.path)
          states[`focus ${active.path}`] = { [active.path]: active.style }
        }
        await page.evaluate(() => document.activeElement?.blur())

        const targets = await page.$$('a[href], button, input, select, textarea, [role="button"]')
        for (let i = 0; i < Math.min(targets.length, 60); i++) {
          try {
            await targets[i].hover({ timeout: 500 })
          } catch {
            continue
          }
          const all = await page.evaluate(readStyles, { props: PROPS })
          const changed = Object.fromEntries(
            Object.entries(all).filter(([p, s]) => JSON.stringify(s) !== JSON.stringify(states.rest[p])),
          )
          states[`hover #${i}`] = changed
          await page.mouse.move(0, 0)
        }
        snapshot[key] = states
        await page.close()
      }
    }
  } finally {
    await browser.close()
  }
  return snapshot
}

// A colour on a border or outline that is not drawn is not a visible change.
function invisible(prop, before, after) {
  const side = prop.match(/^border-(top|right|bottom|left)-color$/)?.[1]
  const clear = (color) => color === 'transparent' || /^rgba\(.*, 0\)$/.test(color)
  if (side) return [before, after].every((s) => parseFloat(s[`border-${side}-width`]) === 0 || clear(s[prop]))
  if (/^outline-(color|width|offset)$/.test(prop)) return [before, after].every((s) => s['outline-style'] === 'none')
  return false
}

// One line per distinct change, however many widths and states show it.
function diff(a, b, views) {
  const styles = new Map()
  const resized = new Map()
  const moved = new Set()
  const other = new Set()
  const keys = (x, y) => [...new Set([...Object.keys(x ?? {}), ...Object.keys(y ?? {})])]
  for (const view of views) {
    if (!a[view] || !b[view]) {
      other.add(`${view}: captured in only one snapshot (use the same --width and --theme flags)`)
      continue
    }
    for (const state of keys(a[view], b[view])) {
      const kind = state.split(' ')[0]
      const before = a[view][state] ?? {}
      const after = b[view][state] ?? {}
      for (const path of keys(before, after)) {
        // A hover entry lists only the elements that changed; the rest look as they do at rest.
        const x = before[path] ?? (kind === 'hover' ? a[view].rest[path] : undefined)
        const y = after[path] ?? (kind === 'hover' ? b[view].rest[path] : undefined)
        if (!x || !y) {
          other.add(`${kind} | ${path}: ${x ? 'gone' : 'new'}`)
          continue
        }
        for (const prop of keys(x, y)) {
          if (x[prop] === y[prop] || invisible(prop, x, y)) continue
          if (prop === 'box') {
            const [, , w1, h1] = x.box.split(' ')
            const [, , w2, h2] = y.box.split(' ')
            if (w1 === w2 && h1 === h2) moved.add(path)
            else {
              const change = `${w1}x${h1} -> ${w2}x${h2}`
              const at = resized.get(path) ?? new Map()
              resized.set(path, at.set(change, [...(at.get(change) ?? []), view]))
            }
            continue
          }
          // Report hover and focus only for what they add on top of the resting style.
          if (kind !== 'rest' && x[prop] === a[view].rest[path]?.[prop] && y[prop] === b[view].rest[path]?.[prop]) continue
          const key = `${kind} | ${path} | ${prop}: ${x[prop]} -> ${y[prop]}`
          if (!styles.has(key)) styles.set(key, new Set())
          styles.get(key).add(view)
        }
      }
    }
  }
  const lines = []
  // Sizes first: a long list of colour changes must not push them off the screen.
  const sizes = [...resized]
  for (const [path, at] of sizes.slice(-10)) {
    lines.push(`size | ${path}: ${[...at].map(([change, seen]) => `${change} [${seen.join(', ')}]`).join('; ')}`)
  }
  if (sizes.length > 10) lines.push(`size | ${sizes.length - 10} more element(s) resized`)
  if (moved.size) lines.push(`position | ${moved.size} element(s) moved without resizing`)
  lines.push(...other)
  for (const [k, seen] of styles) lines.push(seen.size === views.length ? k : `${k}  [${[...seen].join(', ')}]`)
  return lines
}

function print(title, lines) {
  console.log(lines.length ? `${title}: ${lines.length} difference(s)` : `${title}: no differences in computed styles or boxes.`)
  console.log(lines.slice(0, 80).join('\n'))
  if (lines.length > 80) console.log(`... ${lines.length - 80} more`)
}

const [command, ...rest] = process.argv.slice(2)
const opts = parseArgs(rest)

try {
  if (command === 'capture' && opts.positional[0] && opts.out) {
    const snapshot = await capture(opts.positional[0], opts)
    writeFileSync(opts.out, JSON.stringify(snapshot))
    const first = Object.values(snapshot)[0].rest
    console.log(`Saved ${opts.out}: ${Object.keys(snapshot).length} views, ${Object.keys(first).length} elements in the first.`)
  } else if (command === 'diff' && opts.positional.length === 2) {
    const [a, b] = opts.positional.map((f) => JSON.parse(readFileSync(f, 'utf8')))
    const views = [...new Set([...Object.keys(a), ...Object.keys(b)])]
    const base = diff(a, b, views.filter((v) => v.startsWith('default ')))
    print('Default theme', base)
    const themed = views.filter((v) => !v.startsWith('default '))
    // Show only what the default theme does not already show.
    const known = new Set(base.map((line) => line.split('  [')[0]))
    if (themed.length) {
      const extra = diff(a, b, themed).filter((line) => !known.has(line.split('  [')[0]))
      print('Other themes, beyond the above (changes are expected here; read them)', extra)
    }
    // The exit code reflects the default theme only.
    process.exitCode = base.length ? 1 : 0
  } else {
    console.error('usage: style-snapshot.mjs capture <url> --out file.json [--width N]... [--theme attr=value]... [--wait ms]\n       style-snapshot.mjs diff before.json after.json')
    process.exitCode = 2
  }
} catch (error) {
  console.error(String(error.message ?? error).split('\n')[0])
  process.exitCode = 2
}
