/**
 * Inline rich text (description fields): click to edit, a small toolbar, Save / Cancel. Mixed into a component with
 * withMixin(): richEditorMixin('desc') gives descHtml, descEditing, startDesc(), saveDesc(), cancelDesc(), fmtDesc().
 * Editing uses contenteditable; saving keeps only safe markup (p, h3, h4, ul, ol, li, b/strong, i/em, u, s, code,
 * pre, blockquote, br, a[href]) and drops every attribute except a safe href.
 */
const ALLOWED = new Set(['P', 'H3', 'H4', 'UL', 'OL', 'LI', 'B', 'STRONG', 'I', 'EM', 'U', 'S', 'CODE', 'PRE', 'BLOCKQUOTE', 'BR', 'A'])
const RENAME = { DIV: 'P', H1: 'H3', H2: 'H3', H5: 'H4', H6: 'H4', SPAN: null, FONT: null }
const safeHref = (h) => /^(https?:|mailto:|\/|#|[\w.-]+\.html)/i.test(h ?? '') && !/^javascript:/i.test(h ?? '')

export function sanitizeHtml(html) {
  const doc = new DOMParser().parseFromString(`<div>${html ?? ''}</div>`, 'text/html')
  const clean = (node, out) => {
    node.childNodes.forEach((n) => {
      if (n.nodeType === Node.TEXT_NODE) return out.appendChild(document.createTextNode(n.textContent))
      if (n.nodeType !== Node.ELEMENT_NODE) return
      let tag = n.tagName
      if (tag in RENAME) tag = RENAME[tag]
      if (tag === null || !ALLOWED.has(tag ?? '')) {
        if (['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT'].includes(n.tagName)) return
        return clean(n, out) // unwrap, keep the text
      }
      const el = document.createElement(tag)
      if (tag === 'A') {
        const href = n.getAttribute('href')
        if (safeHref(href)) {
          el.setAttribute('href', href)
          el.className = 'link'
          if (/^https?:/i.test(href)) el.setAttribute('rel', 'noopener')
        }
      }
      clean(n, el)
      out.appendChild(el)
    })
  }
  const box = document.createElement('div')
  clean(doc.body.firstChild, box)
  // drop empty paragraphs at the ends
  ;[box.firstChild, box.lastChild].forEach((n) => n && n.nodeType === 1 && n.tagName === 'P' && !n.textContent.trim() && !n.querySelector('br') && n.remove())
  return box.innerHTML.trim()
}

export const richEditorMixin = () => ({
  descHtml: '',
  descEditing: false,
  descEmpty: false,
  linkOpen: false,
  linkUrl: '',
  fmtState: {},
  savedRange: null,

  startDesc(e) {
    if (e?.target?.closest?.('a')) return // reading: links open normally
    this.descEditing = true
    this.$nextTick(() => {
      const ed = this.$refs.descEditor
      if (!ed) return
      ed.innerHTML = this.descHtml || '<p><br></p>'
      ed.focus()
      const r = document.createRange()
      r.selectNodeContents(ed)
      r.collapse(false)
      const sel = getSelection()
      sel.removeAllRanges()
      sel.addRange(r)
      this.syncFmt()
    })
  },
  cancelDesc() {
    this.descEditing = false
    this.linkOpen = false
    this.$nextTick(() => this.$refs.descView?.focus())
  },
  saveDesc() {
    const ed = this.$refs.descEditor
    if (!ed) return
    const html = sanitizeHtml(ed.innerHTML)
    const changed = html !== this.descHtml
    this.descHtml = html
    this.descEditing = false
    this.linkOpen = false
    if (changed) {
      this.logChange?.('Description', null, 'updated')
      window.toast?.({ title: 'Description saved', tone: 'success' })
    }
    this.$nextTick(() => this.$refs.descView?.focus())
  },
  /** Toolbar commands (contenteditable). Buttons use @mousedown.prevent so the selection stays put. */
  fmtDesc(cmd) {
    const ed = this.$refs.descEditor
    if (!ed) return
    ed.focus()
    const blocks = { h3: 'H3', p: 'P', quote: 'BLOCKQUOTE', pre: 'PRE' }
    if (cmd in blocks) {
      const cur = document.queryCommandValue('formatBlock')?.toUpperCase()
      document.execCommand('formatBlock', false, cur === blocks[cmd] ? 'P' : blocks[cmd])
    } else if (cmd === 'link') {
      const sel = getSelection()
      this.savedRange = sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null
      this.linkUrl = 'https://'
      this.linkOpen = true
      this.$nextTick(() => this.$refs.linkInput?.select())
      return
    } else {
      document.execCommand(cmd, false, null)
    }
    this.syncFmt()
  },
  applyLink() {
    const ed = this.$refs.descEditor
    this.linkOpen = false
    if (!ed || !this.linkUrl.trim() || !safeHref(this.linkUrl.trim())) return
    ed.focus()
    if (this.savedRange) {
      const sel = getSelection()
      sel.removeAllRanges()
      sel.addRange(this.savedRange)
    }
    if (getSelection().isCollapsed) document.execCommand('insertHTML', false, `<a href="${this.linkUrl.trim().replace(/"/g, '&quot;')}">${this.linkUrl.trim().replace(/</g, '&lt;')}</a>`)
    else document.execCommand('createLink', false, this.linkUrl.trim())
  },
  /** Paste: only clean markup goes in (scripts, handlers and styles from other pages are dropped). */
  pasteDesc(e) {
    const html = e.clipboardData?.getData('text/html')
    const text = e.clipboardData?.getData('text/plain') ?? ''
    e.preventDefault()
    if (html) document.execCommand('insertHTML', false, sanitizeHtml(html))
    else document.execCommand('insertText', false, text)
  },
  syncFmt() {
    const q = (c) => {
      try {
        return document.queryCommandState(c)
      } catch {
        return false
      }
    }
    const block = (document.queryCommandValue('formatBlock') || '').toUpperCase()
    this.fmtState = { bold: q('bold'), italic: q('italic'), underline: q('underline'), ul: q('insertUnorderedList'), ol: q('insertOrderedList'), h3: block === 'H3', quote: block === 'BLOCKQUOTE', pre: block === 'PRE' }
  },
})
