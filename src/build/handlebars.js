/**
 * Handlebars setup shared by the UI kit examples and every site: helpers and partial folders.
 *   {{icon "search"}}  inlines a Tabler icon at build time (throws on an unknown name)
 *   {{eq a b}} {{or …}} {{and …}} {{not v}} {{pct value max}} {{json v}} {{replace text "{app}" "hr"}} {{list "A|/a|icon;B|/b"}}
 * Register them in your Handlebars setup: Object.entries(helpers).forEach(([n, f]) => Handlebars.registerHelper(n, f))
 */
import Handlebars from 'handlebars'
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { dirname, resolve, relative } from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const iconsDir = resolve(dirname(require.resolve('@tabler/icons/package.json')), 'icons')

const iconCache = new Map()
function readIcon(name, filled) {
  const key = `${filled ? 'filled' : 'outline'}/${name}`
  if (iconCache.has(key)) return iconCache.get(key)
  const file = resolve(iconsDir, `${key}.svg`)
  if (!existsSync(file)) throw new Error(`[icon] Tabler icon not found: "${key}". Browse https://tabler.io/icons`)
  const inner = readFileSync(file, 'utf8')
    .replace(/^[\s\S]*?<svg[^>]*>/, '')
    .replace(/<\/svg>\s*$/, '')
    .replace(/<path stroke="none" d="M0 0h24v24H0z" fill="none"\s*\/>/, '')
    .replace(/\s*\n\s*/g, '')
  iconCache.set(key, inner)
  return inner
}

export const helpers = {
  icon(name, options) {
    const { class: cls = '', filled = false, label } = options.hash
    const paint = filled
      ? 'fill="currentColor" stroke="none"'
      : 'fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"'
    const a11y = label ? `role="img" aria-label="${Handlebars.escapeExpression(label)}"` : 'aria-hidden="true" focusable="false"'
    const classes = ['ti', `ti-${name}`, cls].filter(Boolean).join(' ')
    return new Handlebars.SafeString(
      `<svg class="${classes}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" ${paint} ${a11y}>${readIcon(name, filled)}</svg>`,
    )
  },
  eq: (a, b) => a === b,
  or: (...args) => args.slice(0, -1).some(Boolean),
  and: (...args) => args.slice(0, -1).every(Boolean),
  not: (v) => !v,
  // {{pct 30 120}} → 25 (percentage, rounded to 1 decimal)
  pct: (value, max) => Math.round((Number(value) / (typeof max === 'number' || typeof max === 'string' ? Number(max) || 100 : 100)) * 1000) / 10,
  json: (v) => new Handlebars.SafeString(JSON.stringify(v)),
  // {{replace "/{app}/" "{app}" "hr"}} → /hr/ (every occurrence)
  replace: (text, find, value) => String(text ?? '').split(find).join(value),
  // {{#each (list "Account|/account|user-circle;Works|/works|briefcase")}} {{label}} {{href}} {{icon}} {{/each}}
  // Items split on ";", fields on "|": label, href, icon (all optional after label).
  list: (text) => String(text ?? '').split(';').map((s) => s.trim()).filter(Boolean).map((s) => {
    const [label, href = '#', icon = ''] = s.split('|').map((x) => x.trim())
    return { label, href, icon }
  }),
}

/**
 * Registers every .hbs file in the given folders as a partial, named "prefix + path inside the folder":
 *   ui-kit/components/button.hbs        → components/button
 *   ui-kit/layouts/head.hbs             → layouts/head
 *   ui-kit/_docs/partials/docs/rail.hbs → docs/rail
 *   sites/hr/partials/payslip.hbs       → hr/payslip
 * Returns the files it registered (for reloading in the dev server).
 */
export function registerPartials(folders) {
  const files = []
  const walk = (dir) => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true }) : []).flatMap((e) => (e.isDirectory() ? walk(resolve(dir, e.name)) : [resolve(dir, e.name)]))
  for (const { dir, prefix = '' } of folders) {
    for (const file of walk(dir).filter((f) => f.endsWith('.hbs'))) {
      const name = prefix + relative(dir, file).replace(/\\/g, '/').replace(/\.hbs$/, '')
      Handlebars.registerPartial(name, readFileSync(file, 'utf8'))
      files.push(file)
    }
  }
  return files
}
