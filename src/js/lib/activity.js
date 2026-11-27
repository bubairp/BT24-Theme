/**
 * Activity feed (OpenProject-style), mixed into a component:  withMixin({ … }, activityMixin())
 * State it expects on the component: activity [] (newest first), people [{ name, initials }], me { name, initials }.
 *   activity item: { kind: 'comment', n, who, initials, when, text, unread?, mine?, reactions? { '👍': 2 }, mineReacted? }
 *                  { kind: 'change',  n, who, initials, when, changes: [{ field, from?, to }] }
 * Gives: a filter (all · comments · changes) and order (newest · oldest); comments with #n, an unread dot, a ⋯ menu
 * (quote, copy link, edit and delete your own), a 👍 reaction; changes grouped per person and moment; an editor with a
 * small toolbar (bold, italic, code, link, list) and @mention suggestions. Text is escaped before the light markdown
 * (**bold**, _italic_, `code`, [text](url), "- " lists, "> " quotes) and @Name highlights are applied.
 */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

export function richText(text, people = []) {
  let html = esc(text)
  html = html.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|\W)_(.+?)_(?=\W|$)/g, '$1<i>$2</i>').replace(/`(.+?)`/g, '<code>$1</code>')
  html = html.replace(/\[(.+?)\]\((https?:\/\/[^\s)]+|[\w./?=#-]+)\)/g, '<a class="link" href="$2">$1</a>')
  const names = people.map((p) => p.name).sort((a, b) => b.length - a.length)
  names.forEach((n) => {
    html = html.split(`@${esc(n)}`).join(`<span class="mention">@${esc(n)}</span>`)
  })
  const lines = html.split('\n')
  let out = ''
  let inList = false
  for (const line of lines) {
    const li = line.match(/^- (.*)/)
    if (li && !inList) (out += '<ul>'), (inList = true)
    if (!li && inList) (out += '</ul>'), (inList = false)
    if (li) out += `<li>${li[1]}</li>`
    else if (/^&gt; /.test(line)) out += `<blockquote>${line.slice(5)}</blockquote>`
    else if (line.trim()) out += `<p>${line}</p>`
  }
  if (inList) out += '</ul>'
  return out
}

/** Merge a mixin into a component object keeping getters as getters ({ ...spread } would call them too early). */
export function withMixin(target, mixin) {
  return Object.defineProperties(target, Object.getOwnPropertyDescriptors(mixin))
}

export const activityMixin = () => ({
  actFilter: 'all', // all | comments | changes
  actOrder: 'newest', // newest | oldest
  draft: '',
  mention: { open: false, q: '', start: 0, index: 0 },
  editing: null,
  editDraft: '',

  get feed() {
    const list = this.activity.filter((a) => this.actFilter === 'all' || (this.actFilter === 'comments' ? a.kind === 'comment' : a.kind === 'change'))
    return this.actOrder === 'newest' ? list : [...list].reverse()
  },
  get commentCount() {
    return this.activity.filter((a) => a.kind === 'comment').length
  },
  get unreadCount() {
    return this.activity.filter((a) => a.unread).length
  },
  nextN() {
    return this.activity.reduce((m, a) => Math.max(m, a.n ?? 0), 0) + 1
  },
  rich(text) {
    return richText(text, this.people)
  },
  /** A property change by me: merges into my latest change group if it's the newest entry (as OpenProject does). */
  logChange(field, from, to) {
    const top = this.activity[0]
    const line = { field, from, to }
    if (top && top.kind === 'change' && top.mine && top.when === 'Just now') top.changes.push(line)
    else this.activity.unshift({ kind: 'change', n: this.nextN(), who: this.me.name, initials: this.me.initials, when: 'Just now', mine: true, changes: [line] })
    return line
  },
  unlogChange(line) {
    const g = this.activity.find((a) => a.kind === 'change' && a.changes.includes(line))
    if (!g) return
    g.changes.splice(g.changes.indexOf(line), 1)
    if (!g.changes.length) this.activity.splice(this.activity.indexOf(g), 1)
  },

  /* ── Posting ── */
  postComment() {
    const text = this.draft.trim()
    if (!text) return
    this.activity.unshift({ kind: 'comment', n: this.nextN(), who: this.me.name, initials: this.me.initials, when: 'Just now', text, mine: true, reactions: {} })
    this.draft = ''
    this.mention.open = false
    this.actFilter = this.actFilter === 'changes' ? 'all' : this.actFilter
    this.actOrder = 'newest'
  },
  /** Toolbar: wrap the selection (or insert a placeholder) in the editor. */
  fmt(kind, el) {
    const ta = el ?? this.$refs.editor
    if (!ta) return
    const [a, b] = [ta.selectionStart, ta.selectionEnd]
    const sel = this.draft.slice(a, b)
    const wrap = { bold: ['**', '**', 'bold text'], italic: ['_', '_', 'italic text'], code: ['`', '`', 'code'], link: ['[', '](https://)', 'link text'] }[kind]
    let insert
    if (kind === 'list') insert = (sel || 'item').split('\n').map((l) => `- ${l}`).join('\n')
    else if (kind === 'mention') insert = '@'
    else insert = `${wrap[0]}${sel || wrap[2]}${wrap[1]}`
    this.draft = this.draft.slice(0, a) + insert + this.draft.slice(b)
    this.$nextTick(() => {
      ta.focus()
      const pos = a + insert.length
      ta.setSelectionRange(pos, pos)
      if (kind === 'mention') this.onDraftInput({ target: ta })
    })
  },

  /* ── @mentions ── */
  get mentionItems() {
    const q = this.mention.q.toLowerCase()
    return this.people.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 6)
  },
  onDraftInput(e) {
    const ta = e.target
    const before = this.draft.slice(0, ta.selectionStart)
    const m = before.match(/(^|\s)@([\w ]{0,20})$/)
    if (m && !/\s{2}/.test(m[2])) Object.assign(this.mention, { open: true, q: m[2], start: ta.selectionStart - m[2].length - 1, index: 0 })
    else this.mention.open = false
  },
  mentionKey(e) {
    if (!this.mention.open || !this.mentionItems.length) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') (e.preventDefault(), this.postComment())
      return
    }
    if (e.key === 'ArrowDown') (e.preventDefault(), (this.mention.index = (this.mention.index + 1) % this.mentionItems.length))
    else if (e.key === 'ArrowUp') (e.preventDefault(), (this.mention.index = (this.mention.index - 1 + this.mentionItems.length) % this.mentionItems.length))
    else if (e.key === 'Enter' || e.key === 'Tab') (e.preventDefault(), this.pickMention(this.mentionItems[this.mention.index]))
    else if (e.key === 'Escape') (e.preventDefault(), e.stopPropagation(), (this.mention.open = false))
  },
  pickMention(p) {
    if (!p) return
    const ta = this.$refs.editor
    const end = ta ? ta.selectionStart : this.draft.length
    const insert = `@${p.name} `
    this.draft = this.draft.slice(0, this.mention.start) + insert + this.draft.slice(end)
    this.mention.open = false
    this.$nextTick(() => {
      if (!ta) return
      ta.focus()
      const pos = this.mention.start + insert.length
      ta.setSelectionRange(pos, pos)
    })
  },

  /* ── Comment actions ── */
  react(c) {
    c.reactions ??= {}
    const n = c.reactions['👍'] ?? 0
    c.reactions['👍'] = c.mineReacted ? n - 1 : n + 1
    c.mineReacted = !c.mineReacted
    if (!c.reactions['👍']) delete c.reactions['👍']
  },
  quote(c) {
    const q = c.text.split('\n').map((l) => `> ${l}`).join('\n')
    this.draft = `${q}\n@${c.who} `
    this.$nextTick(() => this.$refs.editor?.focus())
  },
  async copyCommentLink(c) {
    const url = `${location.origin}${location.pathname}#activity-${c.n}`
    try {
      await navigator.clipboard.writeText(url)
      window.toast?.({ title: `Link to comment #${c.n} copied`, tone: 'success' })
    } catch {
      window.toast?.({ title: 'Copy blocked by the browser', message: url, tone: 'warning' })
    }
  },
  editComment(c) {
    this.editing = c
    this.editDraft = c.text
  },
  saveEdit() {
    if (this.editing && this.editDraft.trim()) this.editing.text = this.editDraft.trim()
    this.editing = null
  },
  deleteComment(c) {
    const i = this.activity.indexOf(c)
    if (i < 0) return
    this.activity.splice(i, 1)
    window.toast?.({ title: `Comment #${c.n} deleted`, tone: 'info', action: { label: 'Undo', run: () => this.activity.splice(i, 0, c) } })
  },
  markRead(c) {
    c.unread = false
  },
})
