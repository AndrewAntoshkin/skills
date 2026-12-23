#!/usr/bin/env node
// Measure the things on a screen that are easy to guess wrong from code.
//
//   node audit.mjs <url> [--width 320]... [--theme data-theme=dark]... [--wait 500] [--out shots/]
//
// Checks sideways scroll, clipped text, control names, text contrast, target size and
// keyboard focus, and saves a screenshot per width. Needs the `playwright` package:
// resolved from the current project, or from PLAYWRIGHT_DIR.

import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'

function loadPlaywright() {
  for (const root of [process.env.PLAYWRIGHT_DIR, process.cwd()].filter(Boolean)) {
    try {
      return createRequire(join(resolve(root), 'noop.js'))('playwright')
    } catch {}
  }
  console.error(
    'playwright not found. Install it outside the project so package.json stays untouched:\n' +
      '  npm install --prefix /tmp/pw playwright && /tmp/pw/node_modules/.bin/playwright install chromium\n' +
      '  PLAYWRIGHT_DIR=/tmp/pw node audit.mjs ...',
  )
  process.exit(2)
}

const argv = process.argv.slice(2)
const opts = { url: null, width: [], theme: [], wait: 500, out: null }
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === '--width') opts.width.push(Number(argv[++i]))
  else if (argv[i] === '--theme') opts.theme.push(argv[++i])
  else if (argv[i] === '--wait') opts.wait = Number(argv[++i])
  else if (argv[i] === '--out') opts.out = argv[++i]
  else opts.url = argv[i]
}
if (!opts.url) {
  console.error('usage: audit.mjs <url> [--width N]... [--theme attr=value]... [--wait ms] [--out dir]')
  process.exit(2)
}
if (!opts.width.length) opts.width = [320, 390, 768, 1280, 1920]

// Runs in the page.
function inspect() {
  const describe = (el) => {
    const cls = typeof el.className === 'string' && el.className.trim() ? `.${el.className.trim().split(/\s+/).join('.')}` : ''
    const text = (el.innerText || el.value || '').trim().replace(/\s+/g, ' ')
    return `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${cls}${text ? ` "${text.slice(0, 30)}"` : ''}`
  }
  const visible = (el) => {
    const r = el.getBoundingClientRect()
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'
  }
  const all = [...document.body.querySelectorAll('*')].filter(visible)
  const found = { overflow: [], clipped: [], names: [], contrast: [], targets: [], pointer: [], unverified: [] }
  const vw = document.documentElement.clientWidth

  if (document.documentElement.scrollWidth > vw) {
    const scrolls = (el) => {
      for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
        if (getComputedStyle(n).overflowX !== 'visible') return true
      }
      return false
    }
    const wide = all.filter((el) => el.getBoundingClientRect().right > vw + 0.5 && !scrolls(el))
    const outer = wide.filter((el) => !wide.includes(el.parentElement))
    found.overflow.push(`page scrolls sideways: it is ${document.documentElement.scrollWidth}px wide`)
    for (const el of outer.slice(0, 5)) found.overflow.push(`${describe(el)} ends at ${Math.round(el.getBoundingClientRect().right)}px`)
  }

  // Content that sticks out of its card does not always make the page scroll.
  const boxed = (el) => {
    const cs = getComputedStyle(el)
    return cs.borderRightStyle !== 'none' && parseFloat(cs.borderRightWidth) > 0 && cs.overflowX === 'visible'
  }
  for (const card of all.filter(boxed)) {
    const edge = card.getBoundingClientRect().right
    const out = [...card.children].find((c) => visible(c) && getComputedStyle(c).position === 'static' && c.getBoundingClientRect().right > edge + 1)
    if (out) found.overflow.push(`${describe(out).split(' "')[0]} sticks out of ${describe(card).split(' "')[0]}`)
  }

  const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  const rgba = (color) => {
    canvas.clearRect(0, 0, 1, 1)
    canvas.fillStyle = color
    canvas.fillRect(0, 0, 1, 1)
    const [r, g, b, a] = canvas.getImageData(0, 0, 1, 1).data
    return [r, g, b, a / 255]
  }
  const over = (top, bottom) => [0, 1, 2].map((i) => top[i] * top[3] + bottom[i] * (1 - top[3]))
  const luminance = (c) => {
    const [r, g, b] = c.map((v) => {
      const s = v / 255
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const background = (el) => {
    const layers = []
    for (let n = el; n; n = n.parentElement) {
      const cs = getComputedStyle(n)
      if (cs.backgroundImage !== 'none') return null
      const c = rgba(cs.backgroundColor)
      if (c[3] > 0) layers.push(c)
      if (c[3] === 1) break
    }
    return layers.reduceRight((below, layer) => over(layer, below), [255, 255, 255])
  }

  for (const el of all) {
    const cs = getComputedStyle(el)
    const ownText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())
    if (ownText && !el.closest(':disabled, [aria-disabled="true"], [aria-hidden="true"], option')) {
      const bg = background(el)
      if (!bg) found.unverified.push(`contrast of ${describe(el)}: sits on an image or gradient`)
      else {
        const fg = over(rgba(cs.color), bg)
        const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a)
        const ratio = (hi + 0.05) / (lo + 0.05)
        const size = parseFloat(cs.fontSize)
        const need = size >= 24 || (size >= 18.66 && Number(cs.fontWeight) >= 700) ? 3 : 4.5
        if (ratio < need) found.contrast.push(`${describe(el)}: ${ratio.toFixed(2)}:1, needs ${need}:1`)
      }
    }
    if (ownText && cs.overflow !== 'visible' && el.scrollWidth > el.clientWidth + 1) found.clipped.push(describe(el))
    if (cs.cursor === 'pointer' && !el.closest('a[href], button, input, select, textarea, label, summary, [tabindex], [role="button"]')) {
      if (getComputedStyle(el.parentElement).cursor !== 'pointer') found.pointer.push(describe(el))
    }
  }

  const controls = all.filter((el) => el.matches('a[href], button, input:not([type="hidden"]), select, textarea, [role="button"]'))
  for (const el of controls) {
    const byId = (el.getAttribute('aria-labelledby') || '').split(/\s+/).map((id) => document.getElementById(id)?.textContent || '').join(' ')
    const content = el.cloneNode(true)
    content.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove())
    const isField = el.matches('input, select, textarea') && !el.matches('[type="submit"], [type="button"]')
    const name = [
      byId,
      el.getAttribute('aria-label'),
      el.labels ? [...el.labels].map((l) => l.textContent).join(' ') : '',
      isField ? '' : content.textContent || el.value,
      el.querySelector('img[alt]')?.alt,
      el.querySelector('svg title')?.textContent,
      el.title,
    ].map((v) => (v || '').trim()).find(Boolean)
    if (!name) found.names.push(`${describe(el)}: no accessible name${el.placeholder ? ' (placeholder only)' : ''}`)
    else if (!/[\p{L}\p{N}]/u.test(name)) found.names.push(`${describe(el)}: name is only the symbol "${name}"`)

    const r = el.getBoundingClientRect()
    const inline = el.matches('a') && getComputedStyle(el).display === 'inline'
    if (!inline && (r.width < 24 || r.height < 24)) found.targets.push(`${describe(el)}: ${Math.round(r.width)}x${Math.round(r.height)}px, under 24x24`)
  }
  return found
}

function focusStyle() {
  const el = document.activeElement
  if (!el || el === document.body) return null
  const read = () => {
    const cs = getComputedStyle(el)
    return {
      outline: cs.outlineStyle === 'none' || parseFloat(cs.outlineWidth) === 0 ? 'none' : `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor}`,
      shadow: cs.boxShadow,
      border: `${cs.borderColor} ${cs.borderWidth}`,
      background: cs.backgroundColor,
      color: `${cs.color} ${cs.textDecorationLine}`,
    }
  }
  if (!el.dataset.auditId) el.dataset.auditId = String(document.querySelectorAll('[data-audit-id]').length + 1)
  const focused = read()
  el.blur()
  const resting = read()
  el.focus()
  const changed = Object.keys(focused).filter((k) => focused[k] !== resting[k])
  const label = `${el.tagName.toLowerCase()} "${(el.getAttribute('aria-label') || el.innerText || el.labels?.[0]?.innerText || '').trim().slice(0, 30)}"`
  return { id: el.dataset.auditId, label, changed, shadow: focused.shadow }
}

const { chromium } = loadPlaywright()
const browser = await chromium.launch()
const report = new Map() // line -> views
const add = (check, line, view) => {
  const key = `${check}\t${line}`
  if (!report.has(key)) report.set(key, [])
  if (!report.get(key).includes(view)) report.get(key).push(view)
}
const views = []
if (opts.out) mkdirSync(opts.out, { recursive: true })

try {
  for (const theme of [null, ...opts.theme]) {
    for (const width of opts.width) {
      const view = `${theme ? `${theme} ` : ''}${width}`
      views.push(view)
      const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' })
      page.on('pageerror', (e) => add('page error', e.message, view))
      page.on('console', (m) => m.type() === 'error' && add('console error', m.text().slice(0, 200), view))
      await page.goto(opts.url, { waitUntil: 'networkidle' })
      await page.waitForTimeout(opts.wait)
      await page.addStyleTag({ content: '*,*::before,*::after{transition:none!important;animation:none!important}' })
      if (theme) {
        const [attr, value = ''] = theme.split('=')
        await page.evaluate(([a, v]) => document.documentElement.setAttribute(a, v), [attr, value])
      }
      if (opts.out) await page.screenshot({ path: join(opts.out, `${view.replace(/[^\w-]+/g, '-')}.png`), fullPage: true })
      for (const [check, lines] of Object.entries(await page.evaluate(inspect))) {
        for (const line of lines) add(check, line, view)
      }
      const seen = new Set()
      for (let i = 0; i < 150; i++) {
        await page.keyboard.press('Tab')
        const f = await page.evaluate(focusStyle)
        if (!f) continue
        if (seen.has(f.id)) break
        seen.add(f.id)
        if (!f.changed.length) add('focus', `${f.label}: nothing changes on keyboard focus`, view)
        else if (f.changed.join() === 'shadow' && /rgba\([^)]*,\s*0?\.[0-2]\d*\)/.test(f.shadow)) {
          add('focus', `${f.label}: only a faint shadow (${f.shadow})`, view)
        }
      }
      await page.close()
    }
  }
} catch (error) {
  console.error(String(error.message ?? error).split('\n')[0])
  process.exitCode = 2
} finally {
  await browser.close()
}
if (process.exitCode === 2) process.exit(2)

const titles = {
  'page error': 'Script errors', 'console error': 'Console errors', overflow: 'Overflow', clipped: 'Clipped text',
  names: 'Control names', contrast: 'Text contrast', targets: 'Target size (spaced targets may be exempt)',
  focus: 'Keyboard focus', pointer: 'Looks clickable but cannot be focused', unverified: 'Could not measure',
}
for (const [check, title] of Object.entries(titles)) {
  const lines = [...report].filter(([k]) => k.startsWith(`${check}\t`))
  if (!lines.length) continue
  console.log(`\n${title}`)
  for (const [k, seenAt] of lines.slice(0, 20)) {
    console.log(`  ${k.split('\t')[1]}  [${seenAt.length === views.length ? 'all views' : seenAt.join(', ')}]`)
  }
  if (lines.length > 20) console.log(`  ... ${lines.length - 20} more`)
}
console.log(`\nViews checked: ${views.join(', ')}. ${report.size} finding(s).`)
console.log('Not covered: anything closed or not loaded (dialogs, menus, empty, error and loading states), contrast of borders, icons and focus rings, screen reader output, motion.')
if (opts.out) console.log(`Screenshots: ${opts.out}`)
