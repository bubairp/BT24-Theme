/**
 * Task detail page (OpenProject-style): properties on the left, a side panel with tabs on the right.
 *   <div x-data="taskDetail">
 *     <script type="application/json" data-task>{ "key": "WEB-2", "values": { "status": "todo", … },
 *       "options": { "status": [{ "value", "label", "tone"?, "initials"? }], … }, "labels": { … },
 *       "activity": [{ "kind": "comment" | "change", "who", "initials", "when", "text" }],
 *       "logs": [{ "date", "who", "initials", "hours", "note" }], "files": [{ "name", "size", "who", "when" }],
 *       "docs": [{ "title", "href" }], "estimate": 40, "overruns": [] }</script>
 *   </div>
 * set(field, value) changes a property, adds an activity line and toasts with Undo. Events: task-change { field, from, to }.
 * Tabs: activity (patterns/activity: comments + grouped changes, filter, order, editor with @mentions) · files ·
 *   log · relations · watchers (watch / unwatch, add or remove a watcher).
 */
import { activityMixin, withMixin } from '../lib/activity'
import { richEditorMixin, sanitizeHtml } from '../lib/richEditor'

const fmtSize = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`)

export default () => {
  let root = null
  return withMixin(withMixin({
    me: { name: 'Arjun Mitra', initials: 'AM' },
    people: [],
    watchers: [],
    key: '',
    title: '',
    titleEditing: false,
    titleDraft: '',
    v: {},
    options: {},
    labels: {},
    activity: [],
    logs: [],
    files: [],
    docs: [],
    estimate: 0,
    overruns: [],
    tab: 'activity',
    dragging: false,
    // Split: the right panel's width in px (null = the default), remembered in this browser
    panelW: null,
    defaultPanelW: 480,
    minPanelW: 320,
    resizing: false,
    panelOpen: false, // tablet / phone: the side panel is a sliding sidebar
    // Overrun (as in the live app): say how many hours are left to finish, with a justification; the difference
    // from the current remaining time is added to the estimate. History rows: { date, who, initials, hours, remaining, reason }
    over: { remaining: '', reason: '', tried: false },
    overOpen: false, // the Overrun row's history list

    init() {
      root = this.$root
      const d = JSON.parse(root.querySelector('script[data-task]')?.textContent ?? '{}')
      Object.assign(this, {
        key: d.key ?? '',
        title: d.title ?? '',
        v: d.values ?? {},
        options: d.options ?? {},
        labels: d.labels ?? {},
        activity: d.activity ?? [],
        logs: d.logs ?? [],
        files: d.files ?? [],
        docs: d.docs ?? [],
        estimate: d.estimate ?? 0,
        overruns: d.overruns ?? [],
        watchers: d.watchers ?? [],
      })
      this.descHtml = sanitizeHtml(d.description ?? '')
      this.people = (this.options.assignee ?? []).filter((o) => o.value).map((o) => ({ name: o.label, initials: o.initials }))
      try {
        const w = Number(localStorage.getItem('bt24.works.task-panel-w'))
        if (w >= this.minPanelW) this.panelW = w
      } catch {
        /* storage unavailable */
      }
      const t = new URLSearchParams(location.search).get('tab')
      if (['activity', 'files', 'log', 'relations', 'watchers'].includes(t)) this.tab = t
    },

    /* ── Side panel as a sidebar on tablet / phone ─────────────────────── */
    get docked() {
      return matchMedia('(min-width: 72rem)').matches
    },
    openPanel(t) {
      if (t) this.tab = t
      if (this.docked) return
      this.panelOpen = true
      document.documentElement.style.overflow = 'hidden'
      this.$nextTick(() => this.$refs.panel?.focus())
    },
    closePanel() {
      if (!this.panelOpen) return
      this.panelOpen = false
      document.documentElement.style.overflow = ''
      this.$nextTick(() => this.$refs.toggle?.focus())
    },

    /* ── Split between the two sides ─────────────────────────────────── */
    maxPanelW() {
      const w = root?.getBoundingClientRect().width ?? 1200
      // the left side keeps at least ~34rem so its title row and details never squeeze
      return Math.max(this.minPanelW, Math.min(w * 0.6, w - 556))
    },
    setPanel(w) {
      this.panelW = Math.round(Math.min(this.maxPanelW(), Math.max(this.minPanelW, w)))
      try {
        localStorage.setItem('bt24.works.task-panel-w', String(this.panelW))
      } catch {
        /* storage unavailable */
      }
    },
    startSplit(e) {
      if (e.button !== 0) return
      e.preventDefault()
      const right = root.getBoundingClientRect().right
      this.resizing = true
      const move = (ev) => this.setPanel(right - ev.clientX)
      const up = () => {
        this.resizing = false
        window.removeEventListener('pointermove', move)
        window.removeEventListener('pointerup', up)
      }
      window.addEventListener('pointermove', move)
      window.addEventListener('pointerup', up)
    },
    nudgePanel(dx) {
      this.setPanel((this.panelW ?? this.defaultPanelW) + dx)
    },
    resetPanel() {
      this.panelW = null
      try {
        localStorage.removeItem('bt24.works.task-panel-w')
      } catch {
        /* storage unavailable */
      }
    },

    /* ── Properties ─────────────────────────────────────────────────── */
    opt(field, value = this.v[field]) {
      return (this.options[field] ?? []).find((o) => o.value === value) ?? { value, label: value || 'None' }
    },
    label(field, value) {
      return this.opt(field, value).label
    },
    set(field, value) {
      const from = this.v[field]
      if (from === value) return
      this.v[field] = value
      const name = this.labels[field] ?? field
      const line = this.logChange(name, from ? this.label(field, from) : null, this.label(field, value))
      root.dispatchEvent(new CustomEvent('task-change', { detail: { field, from, to: value }, bubbles: true }))
      window.toast?.({
        title: `${name}: ${this.label(field, value)}`,
        message: this.key,
        tone: 'success',
        action: {
          label: 'Undo',
          run: () => {
            this.v[field] = from
            this.unlogChange(line)
          },
        },
      })
    },
    selfAssign() {
      this.set('assignee', 'AM')
    },

    /* ── Inline title (subject) edit: click the title, Enter or blur saves, Esc cancels ── */
    startTitle() {
      this.titleDraft = this.title
      this.titleEditing = true
      this.$nextTick(() => {
        const el = this.$refs.titleInput
        el?.focus()
        el?.select()
      })
    },
    saveTitle() {
      if (!this.titleEditing) return
      const from = this.title
      const next = this.titleDraft.trim()
      this.titleEditing = false
      if (!next || next === from) return
      this.title = next
      const line = this.logChange('Subject', from, next)
      root.dispatchEvent(new CustomEvent('task-change', { detail: { field: 'title', from, to: next }, bubbles: true }))
      window.toast?.({
        title: 'Subject updated',
        message: this.key,
        tone: 'success',
        action: {
          label: 'Undo',
          run: () => {
            this.title = from
            this.unlogChange(line)
          },
        },
      })
    },
    cancelTitle() {
      this.titleEditing = false
      this.titleDraft = this.title
    },

    /* ── Watchers ───────────────────────────────────────────────────── */
    get watching() {
      return this.watchers.some((w) => w.name === this.me.name)
    },
    toggleWatch() {
      if (this.watching) this.watchers = this.watchers.filter((w) => w.name !== this.me.name)
      else this.watchers.push({ ...this.me })
      window.toast?.({ title: this.watching ? `You're watching ${this.key}` : `You stopped watching ${this.key}`, message: this.watching ? 'You get a notification when it changes' : '', tone: 'success' })
    },
    get notWatching() {
      return this.people.filter((p) => !this.watchers.some((w) => w.name === p.name))
    },
    addWatcher(p) {
      this.watchers.push({ ...p })
      this.logChange('Watcher', null, p.name)
    },
    removeWatcher(w) {
      this.watchers = this.watchers.filter((x) => x !== w)
    },

    /* ── Time ───────────────────────────────────────────────────────── */
    h: (n) => (Math.round((n ?? 0) * 100) / 100).toFixed(2),
    get spent() {
      return this.logs.reduce((s, l) => s + (l.hours ?? 0), 0)
    },
    get overrun() {
      return this.overruns.reduce((s, o) => s + o.hours, 0)
    },
    get justified() {
      return this.overruns.filter((o) => o.justified).reduce((s, o) => s + o.hours, 0)
    },
    get total() {
      return this.estimate + this.overrun
    },
    get remaining() {
      return Math.round((this.total - this.spent) * 100) / 100
    },
    get pct() {
      return this.total ? Math.min(100, (this.spent / this.total) * 100) : 0
    },
    openOverrun() {
      this.over = { remaining: this.h(this.remaining), reason: '', tried: false }
      this.$dispatch('dialog:open', 'add-overrun')
    },
    get overExtra() {
      const n = Number(this.over.remaining)
      return Number.isFinite(n) ? Math.round((n - this.remaining) * 100) / 100 : 0
    },
    get overRemainingBad() {
      const n = Number(this.over.remaining)
      return this.over.tried && (!(n > 0) || n > 999 || this.overExtra <= 0)
    },
    get overReasonBad() {
      return this.over.tried && !this.over.reason.trim()
    },
    addOverrun() {
      this.over.tried = true
      if (this.overRemainingBad || this.overReasonBad) return
      const extra = this.overExtra
      const remaining = Math.round(Number(this.over.remaining) * 100) / 100
      const date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
      this.overruns.unshift({ date, who: this.me.name, initials: this.me.initials, hours: extra, remaining, reason: this.over.reason.trim(), justified: true })
      this.logChange('Overrun', null, `+${this.h(extra)} h (remaining ${this.h(remaining)} h): ${this.over.reason.trim()}`)
      this.overOpen = true
      this.$dispatch('dialog:close', 'add-overrun')
      window.toast?.({ title: `${this.h(extra)} h overrun added`, message: `Total estimate is now ${this.h(this.total)} h`, tone: 'success' })
    },

    /* ── Files ──────────────────────────────────────────────────────── */
    addFiles(list) {
      const added = [...(list ?? [])].map((f) => ({ name: f.name, size: fmtSize(f.size), who: 'Arjun Mitra', when: 'Just now', fresh: true }))
      if (!added.length) return
      this.files.unshift(...added)
      added.forEach((f) => this.logChange('Attachment', null, f.name))
      window.toast?.({ title: `${added.length} ${added.length === 1 ? 'file' : 'files'} attached`, message: this.key, tone: 'success' })
    },
    drop(e) {
      this.dragging = false
      this.addFiles(e.dataTransfer?.files)
    },
    removeFile(f) {
      const i = this.files.indexOf(f)
      if (i < 0) return
      this.files.splice(i, 1)
      window.toast?.({ title: `${f.name} removed`, tone: 'info', action: { label: 'Undo', run: () => this.files.splice(i, 0, f) } })
    },

    /* ── Work log ───────────────────────────────────────────────────── */
    addLog(data) {
      const hours = Number(data.hours)
      const d = data.date ? new Date(data.date) : new Date()
      const date = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
      this.logs.unshift({ date, who: 'Arjun Mitra', initials: 'AM', hours, note: data.note })
      this.logChange('Spent time', null, `${this.h(hours)} h logged: ${data.note}`)
      this.tab = 'log'
    },

    async copyLink() {
      try {
        await navigator.clipboard.writeText(location.href)
        window.toast?.({ title: 'Link copied', message: this.key, tone: 'success' })
      } catch {
        window.toast?.({ title: 'Copy the link from the address bar', message: 'Your browser blocked copying.', tone: 'warning' })
      }
    },
  }, activityMixin()), richEditorMixin())
}
