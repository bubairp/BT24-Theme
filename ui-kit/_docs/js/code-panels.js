/**
 * Docs only: a code panel under every example, with tabs for
 *   HTML        the markup the server sends, captured before Alpine or any library touches it (opens by default)
 *   Handlebars  the exact partial call(s), recorded at build time (src/build/hbs-source.js)
 *   Reference   the hand-written cheat sheet, when the example had one
 * plus syntax highlighting, Copy, and "Show all" for long snippets.
 * Standalone code blocks (.sg-code) get highlighting and Copy too.
 *
 * Must run before Alpine starts (styleguide.js calls it at load), so the HTML is untouched.
 * Pages without component examples opt out of the automatic panels with <body data-auto-code="off">.
 */
import hljs from 'highlight.js/lib/core'
import xml from 'highlight.js/lib/languages/xml'
import handlebars from 'highlight.js/lib/languages/handlebars'
import javascript from 'highlight.js/lib/languages/javascript'
import json from 'highlight.js/lib/languages/json'
import bash from 'highlight.js/lib/languages/bash'
import css from 'highlight.js/lib/languages/css'

hljs.registerLanguage('xml', xml)
hljs.registerLanguage('handlebars', handlebars)
hljs.registerLanguage('javascript', javascript)
hljs.registerLanguage('json', json)
hljs.registerLanguage('bash', bash)
hljs.registerLanguage('css', css)

const COLLAPSED_LINES = 12
const decoder = new TextDecoder()
const fromB64 = (s) => decoder.decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)))

/* ── Text helpers ──────────────────────────────────────────────────────── */
function dedent(text) {
  const lines = text.replace(/\r/g, '').replace(/\t/g, '  ').split('\n')
  while (lines.length && !lines[0].trim()) lines.shift()
  while (lines.length && !lines.at(-1).trim()) lines.pop()
  const pad = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length))
  return lines.map((l) => l.slice(Number.isFinite(pad) ? pad : 0)).join('\n').replace(/\n{3,}/g, '\n\n')
}

/** Characters that fit on one line of the panel being built (set per example from its width). */
let WRAP = 96
const fitTo = (el) => (WRAP = Math.max(44, Math.min(110, Math.floor(((el?.clientWidth || 900) - 40) / 7.9))))

/** JSON laid out for reading: short arrays and objects on one line, the rest one entry per line. */
function prettyJson(v, depth = 0) {
  const pad = '  '.repeat(depth)
  const flat = JSON.stringify(v)
  if (v === null || typeof v !== 'object' || flat.length + pad.length <= WRAP) return flat.replace(/,(?=["{[\d-])/g, ', ').replace(/":/g, '": ').replace(/\{(?=")/g, '{ ').replace(/(?<=["\d\]el])\}/g, ' }')
  const inner = Array.isArray(v)
    ? v.map((x) => `${pad}  ${prettyJson(x, depth + 1)}`)
    : Object.entries(v).map(([k, x]) => `${pad}  ${JSON.stringify(k)}: ${prettyJson(x, depth + 1)}`)
  return `${Array.isArray(v) ? '[' : '{'}\n${inner.join(',\n')}\n${pad}${Array.isArray(v) ? ']' : '}'}`
}
/** Re-lay JSON data scripts inside a snippet, keeping the script tag's indentation. */
const prettyJsonScripts = (text) =>
  text.replace(/^([ \t]*)(<script type="application\/json">)([\s\S]*?)(<\/script>)/gm, (all, indent, open, body, close) => {
    try {
      const pretty = prettyJson(JSON.parse(body), 0).split('\n').map((l, i) => (i ? indent + l : l)).join('\n')
      return `${indent}${open}${pretty}${close}`
    } catch {
      return all
    }
  })

/** A long {{> components/x a="…" b=true}} becomes one parameter per line. */
function wrapHbsCall(line) {
  if (line.length <= WRAP) return line
  const m = line.match(/^(\s*)(\{\{#?>\s*[\w/-]+)((?:\s+[\w-]+=(?:"[^"]*"|'[^']*'|[^\s}]+))+)\s*(\}\})(.*)$/)
  if (!m) return line
  const [, indent, head, params, close, rest] = m
  const parts = [...params.matchAll(/\s+([\w-]+=(?:"[^"]*"|'[^']*'|[^\s}]+))/g)].map((p) => p[1])
  const oneLine = `${indent}${head} ${parts.join(' ')}${close}`
  const opening = oneLine.length <= WRAP ? oneLine : `${indent}${head}\n${parts.map((p) => `${indent}    ${p}`).join('\n')}${close}`
  // A block written on one line: its content and closing tag go on their own lines.
  const block = rest.match(/^(.*?)(\{\{\/[\w/-]+\}\})\s*$/)
  if (block && block[1].trim()) return `${opening}\n${wrapHbsCall(`${indent}  ${block[1].trim()}`)}\n${indent}${block[2]}`
  return opening + rest
}

/** Opening tags written across several lines are joined first, then laid out one parameter per line. */
const joinCalls = (text) => text.replace(/\{\{#?>(?:"[^"]*"|'[^']*'|[^}"'])*\}\}/g, (m) => m.replace(/\s*\n\s*/g, ' '))
const tidyHbs = (raw) => prettyJsonScripts(dedent(joinCalls(raw)).split('\n').map(wrapHbsCall).join('\n'))

function guessLanguage(text) {
  if (/\{\{[#>/]|\{\{\w/.test(text)) return 'handlebars'
  if (/^\s*</.test(text)) return 'xml'
  if (/^\s*(npm|npx|cd|git|pnpm|yarn)\b/m.test(text)) return 'bash'
  if (/^\s*[{[]/.test(text) && /":/.test(text)) return 'json'
  if (/=>|\bconst\b|\bfunction\b|\$\(|\bnew \w+\(/.test(text)) return 'javascript'
  return 'plaintext'
}

/* ── Capture ───────────────────────────────────────────────────────────── */
function hbsMarkers(root) {
  const out = []
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_COMMENT)
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.data.startsWith('hbs:')) out.push(n)
  }
  return out
}

const nextElement = (node) => {
  let n = node.nextSibling
  while (n && n.nodeType !== 1) n = n.nextSibling
  return n
}

/* ── HTML formatter: re-indents by nesting, whatever the source indentation was ── */
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'])
const RAW = new Set(['script', 'style', 'pre', 'textarea'])
const escAttr = (v) => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
const escText = (v) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function openTag(el) {
  const attrs = [...el.attributes].map((a) => (a.value === '' ? a.name : `${a.name}="${escAttr(a.value)}"`))
  return { tag: el.localName, attrs }
}
const kids = (el) => [...(el.localName === 'template' ? el.content.childNodes : el.childNodes)].filter((n) => n.nodeType === 1 || (n.nodeType === 3 && n.data.trim()))

/** One-line form of a node (whitespace collapsed). */
function inline(n) {
  if (n.nodeType === 3) return escText(n.data.replace(/\s+/g, ' '))
  const { tag, attrs } = openTag(n)
  const head = `<${tag}${attrs.length ? ' ' + attrs.join(' ') : ''}>`
  if (VOID.has(tag)) return head
  if (RAW.has(tag)) return `${head}${n.textContent}</${tag}>`
  return `${head}${kids(n).map(inline).join('').trim()}</${tag}>`
}

function format(n, depth) {
  const pad = '  '.repeat(depth)
  if (n.nodeType === 3) return pad + escText(n.data.trim().replace(/\s+/g, ' '))
  const one = inline(n)
  const { tag, attrs } = openTag(n)
  // Short elements, icons and inline text stay on one line.
  if (foldIcons(one).length + pad.length <= WRAP || n.localName === 'svg') return pad + one
  const head = attrs.length && `<${tag} ${attrs.join(' ')}>`.length + pad.length > WRAP
    ? `${pad}<${tag}\n${attrs.map((a) => `${pad}    ${a}`).join('\n')}\n${pad}>`
    : `${pad}<${tag}${attrs.length ? ' ' + attrs.join(' ') : ''}>`
  if (VOID.has(tag)) return head
  if (RAW.has(tag)) {
    let text = dedent(n.textContent)
    if (n.getAttribute('type') === 'application/json') {
      try { text = prettyJson(JSON.parse(text), 0) } catch { /* keep as written */ }
    }
    return `${head}\n${text.split('\n').map((l) => pad + '  ' + l).join('\n')}\n${pad}</${tag}>`
  }
  const body = kids(n).map((k) => format(k, depth + 1)).join('\n')
  return `${head}\n${body}\n${pad}</${tag}>`
}

/** A copy of the example as rendered, without docs-only parts (taken before Alpine runs). */
function snapshot(node) {
  const clone = node.cloneNode(true)
  clone.querySelectorAll('code.sg-code, .sg-dock').forEach((el) => el.remove())
  return clone
}
/** The snapshot as re-indented HTML. */
const formatSnap = (clone, inner) => (inner ? kids(clone) : [clone]).map((r) => format(r, 0)).join('\n')
const htmlTab = (clone, inner) => ({
  label: 'HTML',
  lang: 'xml',
  build: () => {
    const text = formatSnap(clone, inner)
    return { text, display: foldIcons(text) }
  },
})

/** Inline icons are long; show them folded (the copy keeps them whole). */
const foldIcons = (html) => html.replace(/(<svg class="ti[^"]*"[^>]*>)[\s\S]*?(<\/svg>)/g, (_, open, close) => `${open.replace(/ xmlns="[^"]*"| viewBox="[^"]*"| fill="[^"]*"| stroke(-[\w-]+)?="[^"]*"| focusable="[^"]*"/g, '')}…${close}`)

/* ── UI ────────────────────────────────────────────────────────────────── */
let uid = 0

/** Tab order: HTML first (it opens by default), then Handlebars, then Reference. */
const TAB_ORDER = ['HTML', 'Handlebars', 'Reference']
const rank = (t) => (TAB_ORDER.includes(t.label) ? TAB_ORDER.indexOf(t.label) : TAB_ORDER.length)

function dock(tabs, { standalone = false } = {}) {
  tabs = [...tabs].sort((a, b) => rank(a) - rank(b))
  const id = `sg-code-${++uid}`
  const el = document.createElement('div')
  el.className = `sg-dock${standalone ? ' is-standalone' : ''}`

  const bar = document.createElement('div')
  bar.className = 'sg-dock-bar'
  const list = document.createElement('div')
  list.className = 'sg-dock-tabs'
  list.setAttribute('role', 'tablist')
  list.setAttribute('aria-label', 'Code')
  const copy = document.createElement('button')
  copy.type = 'button'
  copy.className = 'sg-dock-copy'
  copy.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 8m0 2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2zM16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg><span>Copy</span>'
  bar.append(list, copy)

  const body = document.createElement('div')
  body.className = 'sg-dock-body'
  body.id = `${id}-panel`
  body.setAttribute('role', 'tabpanel')
  body.tabIndex = -1
  const pre = document.createElement('pre')
  const code = document.createElement('code')
  pre.append(code)
  body.append(pre)

  const more = document.createElement('button')
  more.type = 'button'
  more.className = 'sg-dock-more'
  more.setAttribute('aria-controls', body.id)

  let active = 0
  const buttons = tabs.map((t, i) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 'sg-dock-tab'
    b.id = `${id}-tab-${i}`
    b.setAttribute('role', 'tab')
    b.setAttribute('aria-controls', body.id)
    b.textContent = t.label
    b.addEventListener('click', () => show(i))
    b.addEventListener('keydown', (e) => {
      const go = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key]
      if (go === undefined) return
      e.preventDefault()
      const n = (go + tabs.length) % tabs.length
      show(n)
      buttons[n].focus()
    })
    list.append(b)
    return b
  })
  if (tabs.length === 1 && standalone) list.classList.add('is-single')

  // Formatting waits for the page layout (in dev the CSS arrives after this script), then follows the panel width.
  const render = (t) => {
    fitTo(el)
    if (t.cache?.wrap !== WRAP) t.cache = { wrap: WRAP, ...t.build() }
    return t.cache
  }

  function show(i) {
    active = i
    const t = tabs[i]
    const r = render(t)
    buttons.forEach((b, j) => {
      b.setAttribute('aria-selected', String(j === i))
      b.tabIndex = j === i ? 0 : -1
    })
    body.setAttribute('aria-labelledby', buttons[i].id)
    code.className = `language-${t.lang}`
    code.textContent = r.display ?? r.text
    delete code.dataset.highlighted
    if (t.lang !== 'plaintext') hljs.highlightElement(code)
    const lines = (r.display ?? r.text).split('\n').length
    const long = lines > COLLAPSED_LINES + 2
    el.classList.toggle('is-long', long)
    el.classList.remove('is-open')
    more.hidden = !long
    more.setAttribute('aria-expanded', 'false')
    more.textContent = `Show all ${lines} lines`
    more.dataset.lines = lines
  }

  more.addEventListener('click', () => {
    const open = el.classList.toggle('is-open')
    more.setAttribute('aria-expanded', String(open))
    more.textContent = open ? 'Show less' : `Show all ${more.dataset.lines} lines`
  })

  copy.addEventListener('click', async () => {
    const text = render(tabs[active]).text
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const ta = Object.assign(document.createElement('textarea'), { value: text })
      document.body.append(ta)
      ta.select()
      document.execCommand('copy')
      ta.remove()
    }
    copy.querySelector('span').textContent = 'Copied'
    copy.classList.add('is-done')
    setTimeout(() => {
      copy.querySelector('span').textContent = 'Copy'
      copy.classList.remove('is-done')
    }, 1600)
  })

  el.append(bar, body, more)
  const start = () => show(0)
  if (document.readyState === 'complete') requestAnimationFrame(start)
  else window.addEventListener('load', start, { once: true })
  return el
}

/* ── Finding the examples ──────────────────────────────────────────────── */
function tabsFor(node, { inner, snippet }) {
  const tabs = []
  const hbs = hbsMarkers(node).map((c) => fromB64(c.data.slice(4)))
  if (hbs.length) tabs.push({ label: 'Handlebars', lang: 'handlebars', build: () => ({ text: hbs.map(tidyHbs).join('\n\n') }) })
  const clone = snapshot(node)
  if (clone.textContent.trim() || clone.querySelector('*')) tabs.push(htmlTab(clone, inner))
  if (snippet) tabs.push({ label: 'Reference', lang: guessLanguage(snippet), build: () => ({ text: snippet }) })
  return tabs
}

export function initCodePanels() {
  const jobs = []

  if (document.body.dataset.autoCode !== 'off') {
    for (const section of document.querySelectorAll('main .sg-section')) {
      for (const child of [...section.children]) {
        if (child.matches('header, script, code.sg-code, .sg-dock')) continue

        if (child.matches('.sg-panel')) {
          // A panel's own cheat sheet moves into its code panel as the "Reference" tab.
          const own = child.querySelector(':scope > code.sg-code')
          const snippet = own ? dedent(own.textContent) : null
          const demos = child.querySelectorAll(':scope > .sg-demo')
          if (demos.length > 1) {
            demos.forEach((d, i) => jobs.push({ node: d, inner: true, place: (el) => d.after(el), snippet: i === demos.length - 1 ? snippet : null }))
          } else {
            jobs.push({ node: child, inner: true, place: (el) => (own ? own.replaceWith(el) : child.append(el)), snippet })
          }
          if (own && demos.length > 1) own.remove()
          continue
        }

        const markers = hbsMarkers(child)
        if (!markers.length) continue
        // Charts are cards of their own: one code panel inside each.
        const roots = markers.map(nextElement)
        if (roots.every((r) => r?.matches('figure.chart'))) {
          roots.forEach((fig) => jobs.push({ node: fig, inner: false, place: (el) => fig.append(el), markerOf: fig }))
        } else {
          jobs.push({ node: child, inner: false, place: (el) => child.after(el) })
        }
      }
    }
  }

  // Capture everything first (before any panel is inserted), then insert.
  const built = jobs.map((j) => {
    let tabs
    if (j.markerOf) {
      // A single chart: its own marker sits just before it.
      const marker = [...hbsMarkers(j.markerOf.parentElement)].find((c) => nextElement(c) === j.markerOf)
      const hbs = marker ? fromB64(marker.data.slice(4)) : null
      tabs = [...(hbs ? [{ label: 'Handlebars', lang: 'handlebars', build: () => ({ text: tidyHbs(hbs) }) }] : []), htmlTab(snapshot(j.node), false)]
    } else {
      tabs = tabsFor(j.node, j)
    }
    return { j, tabs }
  })
  for (const { j, tabs } of built) if (tabs.length) j.place(dock(tabs))

  // Remaining stand-alone code blocks: highlighting and Copy.
  for (const code of document.querySelectorAll('main code.sg-code')) {
    const text = dedent(code.textContent)
    const lang = guessLanguage(text)
    const d = dock([{ label: lang === 'handlebars' ? 'Handlebars' : lang === 'xml' ? 'HTML' : 'Code', lang, build: () => ({ text }) }], { standalone: true })
    d.className += ` ${[...code.classList].filter((c) => c !== 'sg-code').join(' ')}`
    code.replaceWith(d)
  }
}
