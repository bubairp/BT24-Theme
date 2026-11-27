/**
 * Docs only: records the Handlebars source of every top-level component call on a page,
 * so the code panel under each example can show exactly how it was written.
 *
 * Runs before vite-plugin-handlebars. Each call such as
 *   {{> components/button label="Save"}}            or
 *   {{#> components/modal title="…"}} … {{/components/modal}}
 * is wrapped in   <!--hbs:BASE64(source)--> … <!--/hbs-->   so it survives rendering as comments.
 * Escaped examples (\{{ … }}) and calls nested inside another call are left alone.
 * Pages opt out with  data-hbs-source="off"  anywhere in the file.
 */
const OPEN = /\{\{(#?)>\s*((?:components|patterns)\/[\w/-]+)/y

/** Index just past the "}}" that closes a mustache starting at i, skipping quoted strings. */
function mustacheEnd(src, i) {
  let q = null
  for (let j = i + 2; j < src.length - 1; j++) {
    const c = src[j]
    if (q) {
      if (c === q) q = null
    } else if (c === '"' || c === "'") {
      q = c
    } else if (c === '}' && src[j + 1] === '}') {
      return j + 2
    }
  }
  return -1
}

/** Index just past the matching {{/name}} for a block call opened before `from`. */
function blockEnd(src, from, name) {
  let depth = 1
  let i = from
  while (i < src.length) {
    const next = src.indexOf('{{', i)
    if (next < 0) return -1
    if (src[next - 1] === '\\') { i = next + 2; continue }
    if (src.startsWith(`{{/${name}}}`, next)) {
      depth--
      if (!depth) return next + `{{/${name}}}`.length
      i = next + 2
      continue
    }
    OPEN.lastIndex = next
    const m = OPEN.exec(src)
    if (m && m[1] === '#' && m[2] === name) depth++
    i = next + 2
  }
  return -1
}

export function markHbsSource(html) {
  if (html.includes('data-hbs-source="off"')) return html
  let out = ''
  let i = 0
  while (i < html.length) {
    const next = html.indexOf('{{', i)
    if (next < 0) break
    OPEN.lastIndex = next
    const m = html[next - 1] === '\\' ? null : OPEN.exec(html)
    if (!m) {
      out += html.slice(i, next + 2)
      i = next + 2
      continue
    }
    const headEnd = mustacheEnd(html, next)
    const end = m[1] === '#' ? blockEnd(html, headEnd, m[2]) : headEnd
    if (headEnd < 0 || end < 0) {
      out += html.slice(i, next + 2)
      i = next + 2
      continue
    }
    const source = html.slice(next, end)
    // Indentation of the line the call starts on, so the code panel can dedent it.
    const lineStart = html.lastIndexOf('\n', next) + 1
    const indent = html.slice(lineStart, next).match(/^[ \t]*/)[0]
    const b64 = Buffer.from(indent + source, 'utf8').toString('base64')
    out += html.slice(i, next) + `<!--hbs:${b64}-->` + source + '<!--/hbs-->'
    i = end
  }
  return out + html.slice(i)
}

export default function hbsSource() {
  return {
    name: 'bt24-hbs-source',
    // Only the UI kit example pages show code panels; site pages are left untouched.
    transformIndexHtml: { order: 'pre', handler: (html, ctx) => (/[\\/]ui-kit[\\/]/.test(ctx.filename) ? markHbsSource(html) : html) },
  }
}
