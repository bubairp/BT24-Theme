/**
 * Widget board: a personal dashboard the viewer arranges (after OpenProject's "My page").
 * Every widget the page offers is in the markup once (patterns/widget); the board decides which are on the page,
 * in what order, how wide, and under what title, and remembers it in this browser.
 *   {{#> patterns/widget-board id="my" store="works.my-page" layout="assigned:12;projects:4;time:4"}}
 *     {{#> patterns/widget id="assigned" title="Assigned to me" icon="user-check" desc="…" configure="tasks"}}…{{/patterns/widget}}
 *   {{/patterns/widget-board}}
 *
 * Layout   [{ id, span (3–12 of 12 columns), title? (renamed), view? (task-table settings) }]; default from `layout`
 * Add      the "Add widget" dialog lists the catalogue (every widget in the markup); adding inserts at `addAt`
 * Move     drag a widget by its handle; or its menu: Move earlier / Move later (keyboard and touch)
 * Resize   drag the corner grip (snaps to columns); or its menu: Small ⅓ · Medium ½ · Large ⅔ · Full width
 * Rename   menu → Rename (Enter saves, Esc cancels; empty restores the default title)
 * Configure view…  task-table widgets: group by, sort, show finished tasks, columns (sent to patterns/task-list)
 * Remove   menu → Remove widget (a toast offers Undo)
 * Storage  localStorage[`bt24.${store}`]; unavailable storage just means the layout resets on reload.
 *
 * Designer (designer: true): "Edit design" opens an inspector. Click a widget to select it; click a table heading to
 * select that column; drag a heading's right edge to resize the column.
 *   Page    accent hue · corner radius · row density · widget gap                     (saved as `${store}:theme`)
 *   Widget  width · height · style (plain/card/tinted/raised) · accent colour · header and content alignment ·
 *           title size · padding · caption · table: row height, header tint, stripes, and per column
 *           show/hide · width · alignment                                              (saved on the layout item)
 *   Export / Import the whole design as JSON.
 */
const COLS = [
  { key: 'type', label: 'Type', hide: 'type', w: 5 },
  { key: 'key', label: 'ID', w: 6 },
  { key: 'title', label: 'Subject', fill: true },
  { key: 'project', label: 'Project', hide: 'project', w: 11 },
  { key: 'status', label: 'Status', w: 7.75 },
  { key: 'assignee', label: 'Assignee', hide: 'assignee', w: 10.75 },
  { key: 'prio', label: 'Priority', hide: 'priority', w: 6.75 },
  { key: 'left', label: 'Hours left', hide: 'left', w: 5.5, align: 'right' },
]
const HUES = [
  { h: 282, label: 'Indigo' }, { h: 250, label: 'Blue' }, { h: 200, label: 'Teal' },
  { h: 150, label: 'Green' }, { h: 70, label: 'Amber' }, { h: 25, label: 'Red' }, { h: 340, label: 'Rose' },
]
const THEME = { hue: null, radius: null, density: '', gap: null }
const SIZES = [
  { span: 4, label: 'Small', note: '⅓ width' },
  { span: 6, label: 'Medium', note: '½ width' },
  { span: 8, label: 'Large', note: '⅔ width' },
  { span: 12, label: 'Full width', note: '' },
]
const parse = (s = '') =>
  s.split(';').map((x) => x.trim()).filter(Boolean).map((x) => {
    const [id, span] = x.split(':')
    return { id: id.trim(), span: Number(span) || 12 }
  })

export default (cfg = {}) => {
  let root = null
  const key = cfg.store ? `bt24.${cfg.store}` : null
  const fallback = parse(cfg.layout)
  return {
    layout: [],
    catalogue: [],
    sizes: SIZES,
    addAt: null,
    query: '',
    dragId: null,
    grab: null,
    drop: null, // { id, side: 'before' | 'after' }
    resizing: null, // { id, span }
    renaming: null,
    draft: '',
    configuring: null,
    view: { group: '', sort: '', showDone: false, cols: [] },
    boardId: '',
    // Designer
    designer: !!cfg.designer,
    editing: false,
    selected: null,
    selCol: null,
    tab: 'page',
    theme: { ...THEME },
    cols: COLS,
    hues: HUES,
    tones: [1, 2, 3, 4, 5, 6],
    io: '',
    ioError: '',

    init() {
      root = this.$root
      this.boardId = root.id
      this.catalogue = [...root.querySelectorAll('[data-widget]')].map((el) => ({
        id: el.dataset.widget,
        title: el.dataset.title,
        desc: el.dataset.desc ?? '',
        icon: el.querySelector('.widget-catalogue-icon')?.innerHTML ?? '',
        span: Number(el.dataset.span) || 6,
        configure: el.dataset.configure ?? '',
        defaults: el.dataset.view ? JSON.parse(el.dataset.view) : {},
      }))
      const ids = new Set(this.catalogue.map((w) => w.id))
      let saved = null
      try {
        saved = key && JSON.parse(localStorage.getItem(key) ?? 'null')
      } catch {
        saved = null
      }
      this.layout = (Array.isArray(saved) ? saved : fallback).filter((w) => ids.has(w.id))
      if (this.designer) {
        try {
          this.theme = { ...THEME, ...(JSON.parse(localStorage.getItem(`${key}:theme`) ?? 'null') ?? {}) }
        } catch {
          this.theme = { ...THEME }
        }
        this.applyTheme()
      }
      // Task widgets pick up their saved view once they have started
      this.$nextTick(() => this.layout.forEach((w) => w.view && this.sendView(w.id, w.view)))
    },

    /* ── State ──────────────────────────────────────────────────────── */
    save() {
      try {
        if (key) localStorage.setItem(key, JSON.stringify(this.layout))
      } catch {
        /* private mode or blocked storage: the layout lives for this visit only */
      }
    },
    item(id) {
      return this.layout.find((w) => w.id === id)
    },
    meta(id) {
      return this.catalogue.find((w) => w.id === id) ?? {}
    },
    has(id) {
      return !!this.item(id)
    },
    index(id) {
      return this.layout.findIndex((w) => w.id === id)
    },
    titleOf(id) {
      return this.item(id)?.title || this.meta(id).title
    },
    spanOf(id) {
      return this.resizing?.id === id ? this.resizing.span : (this.item(id)?.span ?? 12)
    },
    // An object, not a string: a string :style replaces the whole attribute and wipes x-show's display: none
    place(id) {
      const d = this.item(id)?.design ?? {}
      const st = {
        order: this.index(id),
        '--span': this.spanOf(id),
        '--w-h': d.height ? `${d.height}rem` : '',
        '--w-tone': d.tone ? `var(--ds-chart-${d.tone})` : '',
        '--ds-row-h': d.rowH ? `${d.rowH}rem` : '',
      }
      // every key always present ('' removes it), so clearing a setting really clears it
      COLS.forEach((c) => {
        const cd = d.cols?.[c.key] ?? {}
        st[`--col-${c.key}`] = cd.w && !c.fill ? `${cd.w}rem` : ''
        st[`--al-${c.key}`] = cd.align ?? ''
      })
      return st
    },
    say(title, extra = {}) {
      window.toast?.({ title, tone: 'success', ...extra })
    },

    /* ── Add ────────────────────────────────────────────────────────── */
    openAdd(at = null) {
      this.addAt = at
      this.query = ''
      this.$dispatch('dialog:open', `${root.id}-add`)
    },
    get choices() {
      const q = this.query.trim().toLowerCase()
      return this.catalogue.filter((w) => !q || `${w.title} ${w.desc}`.toLowerCase().includes(q))
    },
    add(id) {
      if (this.has(id)) return
      const at = this.addAt ?? this.layout.length
      this.layout.splice(at, 0, { id, span: this.meta(id).span })
      this.addAt = null
      this.save()
      this.$dispatch('dialog:close', `${root.id}-add`)
      this.say(`${this.meta(id).title} added`)
      this.$nextTick(() => {
        const el = root.querySelector(`[data-widget="${id}"]`)
        el?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
        el?.querySelector('.widget-title')?.focus({ preventScroll: true })
      })
    },

    /* ── Remove (with a real Undo) ──────────────────────────────────── */
    remove(id) {
      const at = this.index(id)
      if (at < 0) return
      const [w] = this.layout.splice(at, 1)
      this.save()
      this.say(`${this.titleOf(id) || this.meta(id).title} removed`, {
        tone: 'info',
        message: 'Add it again any time from “Add widget”.',
        action: { label: 'Undo', run: () => this.restore(w, at) },
      })
    },
    restore(w, at) {
      if (this.has(w.id)) return
      this.layout.splice(Math.min(at, this.layout.length), 0, w)
      this.save()
    },
    reset() {
      this.layout = fallback.map((w) => ({ ...w }))
      this.save()
      this.catalogue.forEach((w) => w.configure && this.sendView(w.id, {}))
      this.say('My page reset to the default widgets')
    },

    /* ── Move ───────────────────────────────────────────────────────── */
    moveWidget(id, delta) {
      const from = this.index(id)
      const to = Math.max(0, Math.min(this.layout.length - 1, from + delta))
      if (from === to) return
      const [w] = this.layout.splice(from, 1)
      this.layout.splice(to, 0, w)
      this.save()
      this.$nextTick(() => root.querySelector(`[data-widget="${id}"] .widget-menu-btn`)?.focus())
    },
    dragStart(id, e) {
      if (this.grab !== id) return e.preventDefault()
      this.dragId = id
      e.dataTransfer.effectAllowed = 'move'
      e.dataTransfer.setData('text/plain', id)
    },
    dragOver(id, e) {
      if (!this.dragId || id === this.dragId) return
      e.preventDefault()
      const r = e.currentTarget.getBoundingClientRect()
      // Side by side: left/right half decides; a full-width widget: top/bottom half
      const after = this.spanOf(id) >= 12 ? e.clientY > r.top + r.height / 2 : e.clientX > r.left + r.width / 2
      this.drop = { id, side: after ? 'after' : 'before' }
    },
    dropOn() {
      if (!this.dragId || !this.drop) return this.dragEnd()
      const [w] = this.layout.splice(this.index(this.dragId), 1)
      const at = this.index(this.drop.id) + (this.drop.side === 'after' ? 1 : 0)
      this.layout.splice(at, 0, w)
      this.save()
      this.dragEnd()
    },
    dragEnd() {
      Object.assign(this, { dragId: null, grab: null, drop: null })
    },

    /* ── Resize ─────────────────────────────────────────────────────── */
    setSpan(id, span) {
      const w = this.item(id)
      if (!w || w.span === span) return
      w.span = span
      this.save()
    },
    startResize(id, e) {
      if (e.button !== 0) return
      e.preventDefault()
      const grid = root.querySelector('.widgets')
      const el = e.currentTarget.closest('[data-widget]')
      const g = grid.getBoundingClientRect()
      const gap = parseFloat(getComputedStyle(grid).columnGap) || 0
      const col = (g.width + gap) / 12
      const left = el.getBoundingClientRect().left
      this.resizing = { id, span: this.spanOf(id) }
      const moveTo = (ev) => {
        const span = Math.round((ev.clientX - left + gap) / col)
        this.resizing.span = Math.max(3, Math.min(12, span))
      }
      const up = () => {
        window.removeEventListener('pointermove', moveTo)
        window.removeEventListener('pointerup', up)
        this.setSpan(id, this.resizing.span)
        this.resizing = null
      }
      window.addEventListener('pointermove', moveTo)
      window.addEventListener('pointerup', up)
    },

    /* ── Rename ─────────────────────────────────────────────────────── */
    startRename(id) {
      this.renaming = id
      this.draft = this.titleOf(id)
      this.$nextTick(() => {
        const input = root.querySelector(`[data-widget="${id}"] .widget-rename`)
        input?.focus()
        input?.select()
      })
    },
    commitRename() {
      const w = this.item(this.renaming)
      if (w) {
        const t = this.draft.trim()
        if (t && t !== this.meta(w.id).title) w.title = t
        else delete w.title
        this.save()
      }
      this.cancelRename()
    },
    cancelRename() {
      const id = this.renaming
      this.renaming = null
      this.$nextTick(() => root.querySelector(`[data-widget="${id}"] .widget-title`)?.focus())
    },

    /* ── Configure view… (task-table widgets) ───────────────────────── */
    columns: [
      { value: 'type', label: 'Type' },
      { value: 'project', label: 'Project' },
      { value: 'assignee', label: 'Assignee' },
      { value: 'priority', label: 'Priority' },
      { value: 'left', label: 'Hours left' },
    ],
    viewOf(id) {
      return { ...this.meta(id).defaults, ...(this.item(id)?.view ?? {}) }
    },
    openConfigure(id) {
      const v = this.viewOf(id)
      const hidden = (v.hide ?? '').split(' ').filter(Boolean)
      this.configuring = id
      this.view = {
        group: v.groupBy?.[0] ?? '',
        sort: v.sort ?? '',
        showDone: !!v.showDone,
        cols: this.columns.map((c) => c.value).filter((c) => !hidden.includes(c)),
      }
      this.$dispatch('dialog:open', `${root.id}-configure`)
    },
    applyView() {
      const id = this.configuring
      const view = {
        groupBy: this.view.group ? [this.view.group] : [],
        sort: this.view.sort,
        showDone: this.view.showDone,
        hide: this.columns.map((c) => c.value).filter((c) => !this.view.cols.includes(c)).join(' '),
      }
      const w = this.item(id)
      if (w) w.view = view
      this.save()
      this.sendView(id, view)
      this.$dispatch('dialog:close', `${root.id}-configure`)
      this.say(`${this.titleOf(id)} updated`)
    },
    /* ── Designer ───────────────────────────────────────────────────── */
    toggleEdit() {
      this.editing = !this.editing
      if (!this.editing) Object.assign(this, { selected: null, selCol: null, tab: 'page' })
    },
    design(id) {
      return this.item(id)?.design ?? {}
    },
    setDesign(id, patch) {
      const w = this.item(id)
      if (!w) return
      const d = { ...(w.design ?? {}), ...patch }
      Object.keys(d).forEach((k) => (d[k] === '' || d[k] === null || d[k] === undefined) && delete d[k])
      w.design = d
      this.save()
    },
    colOf(id, col) {
      const c = COLS.find((x) => x.key === col) ?? {}
      const d = this.design(id).cols?.[col] ?? {}
      return { w: d.w ?? c.w, align: d.align ?? c.align ?? 'left', custom: !!(d.w || d.align) }
    },
    setCol(id, col, patch) {
      const cols = { ...(this.design(id).cols ?? {}) }
      const next = { ...(cols[col] ?? {}), ...patch }
      Object.keys(next).forEach((k) => next[k] == null && delete next[k])
      if (Object.keys(next).length) cols[col] = next
      else delete cols[col]
      this.setDesign(id, { cols: Object.keys(cols).length ? cols : null })
    },
    colVisible(id, col) {
      const c = COLS.find((x) => x.key === col)
      if (!c?.hide) return true
      return !(this.viewOf(id).hide ?? '').split(' ').includes(c.hide)
    },
    toggleColVisible(id, col) {
      const c = COLS.find((x) => x.key === col)
      if (!c?.hide) return
      const v = this.viewOf(id)
      const hidden = new Set((v.hide ?? '').split(' ').filter(Boolean))
      hidden.has(c.hide) ? hidden.delete(c.hide) : hidden.add(c.hide)
      const view = { ...v, hide: [...hidden].join(' ') }
      const w = this.item(id)
      if (w) w.view = view
      this.save()
      this.sendView(id, view)
    },
    hasTable(id) {
      return !!root.querySelector(`[data-widget="${id}"] .tasks-table`)
    },
    selectWidget(id, col = null) {
      this.selected = id
      this.selCol = col
      this.tab = 'widget'
      if (col) this.$nextTick(() => document.getElementById(`${root.id}-col-${col}`)?.scrollIntoView({ block: 'nearest' }))
    },
    /** In edit mode a click selects instead of acting (heading menu, grips and handles still work). */
    editClick(id, e) {
      if (!this.editing) return
      if (e.target.closest('.widget-head .dropdown, .widget-resize, .widget-grip, .col-resize, .widget-rename')) return
      const th = e.target.closest('thead th[data-col]')
      this.selectWidget(id, th?.dataset.col ?? null)
      e.preventDefault()
      e.stopPropagation()
    },
    /** Drag a table heading's right edge (edit mode) to set the column width, in rem. */
    colPointer(id, e) {
      const h = e.target.closest('.col-resize')
      if (!this.editing || !h || e.button !== 0) return
      e.preventDefault()
      e.stopPropagation()
      const th = h.closest('th')
      const col = th.dataset.col
      if (COLS.find((c) => c.key === col)?.fill) return
      const x0 = e.clientX
      const w0 = th.getBoundingClientRect().width
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
      this.selectWidget(id, col)
      const move = (ev) => {
        const w = Math.max(2.5, Math.min(30, Math.round(((w0 + ev.clientX - x0) / rem) * 4) / 4))
        this.setCol(id, col, { w })
      }
      const up = () => {
        window.removeEventListener('pointermove', move)
        window.removeEventListener('pointerup', up)
      }
      window.addEventListener('pointermove', move)
      window.addEventListener('pointerup', up)
    },

    /* Page theme: applied to the whole document so dialogs and menus match */
    setTheme(patch) {
      this.theme = { ...this.theme, ...patch }
      this.applyTheme()
      try {
        localStorage.setItem(`${key}:theme`, JSON.stringify(this.theme))
      } catch {
        /* storage unavailable */
      }
    },
    applyTheme() {
      const s = document.documentElement.style
      const t = this.theme
      const set = (k, v) => (v === null || v === '' || v === undefined ? s.removeProperty(k) : s.setProperty(k, v))
      set('--module-h', t.hue)
      if (t.radius === null) ['--ds-radius-xs', '--ds-radius-sm', '--ds-radius-md', '--ds-radius-lg'].forEach((k) => s.removeProperty(k))
      else {
        // keep the kit's ratios (2 · 4 · 6 · 8 px at the default 6)
        set('--ds-radius-xs', `${Math.round(t.radius / 3)}px`)
        set('--ds-radius-sm', `${Math.round((t.radius * 2) / 3)}px`)
        set('--ds-radius-md', `${t.radius}px`)
        set('--ds-radius-lg', `${Math.round((t.radius * 4) / 3)}px`)
      }
      if (t.density) document.documentElement.dataset.density = t.density
      else delete document.documentElement.dataset.density
      if (t.gap === null) root.style.removeProperty('--w-gap')
      else root.style.setProperty('--w-gap', `${t.gap}rem`)
    },
    resetTheme() {
      this.theme = { ...THEME }
      this.applyTheme()
      try {
        localStorage.removeItem(`${key}:theme`)
      } catch {
        /* storage unavailable */
      }
    },
    setTitle(id, t) {
      const w = this.item(id)
      if (!w) return
      t = t.trim()
      if (t && t !== this.meta(id).title) w.title = t
      else delete w.title
      this.save()
    },
    resetDesign(id) {
      const w = this.item(id)
      if (!w) return
      delete w.design
      this.save()
      this.say(`${this.titleOf(id)}: design reset`)
    },

    /* Export / import: the whole design as JSON */
    openExport() {
      this.io = JSON.stringify({ theme: this.theme, layout: this.layout }, null, 2)
      this.ioError = ''
      this.$dispatch('dialog:open', `${root.id}-io`)
    },
    async copyIo() {
      try {
        await navigator.clipboard.writeText(this.io)
        this.say('Design copied as JSON')
      } catch {
        this.ioError = 'Copy is blocked here. Select the text and copy it yourself.'
      }
    },
    importIo() {
      try {
        const data = JSON.parse(this.io)
        const ids = new Set(this.catalogue.map((w) => w.id))
        if (!Array.isArray(data.layout)) throw new Error('there is no "layout" list')
        this.layout = data.layout.filter((w) => w && ids.has(w.id))
        this.save()
        this.layout.forEach((w) => w.view && this.sendView(w.id, w.view))
        if (data.theme) this.setTheme({ ...THEME, ...data.theme })
        this.$dispatch('dialog:close', `${root.id}-io`)
        this.say('Design imported')
      } catch (err) {
        this.ioError = `That isn't a design export: ${err.message}.`
      }
    },

    sendView(id, view) {
      const v = { ...this.meta(id).defaults, ...view }
      const list = root.querySelector(`[data-widget="${id}"] .tasks`)
      if (list) window.dispatchEvent(new CustomEvent('tasks:configure', { detail: { target: list.id, ...v } }))
    },
  }
}
