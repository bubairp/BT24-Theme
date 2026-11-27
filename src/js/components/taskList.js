/**
 * Task list: a work-package table. Every row names its project and status in its own column, so a task reads on
 * its own even far from a group header. Filters, status chips with counts, a "Group by" switch, sortable columns,
 * optional selection and per-row actions. Used by sprint boards, backlogs, "all tasks" and My page widgets.
 *   {{#> patterns/task-list id="sprint" opts="groupBy: ['project'], scope: 'sprint'"}}
 *     <script type="application/json">{ "people": {…}, "projects": {…}, "tasks": [ … ] }</script>
 *   {{/patterns/task-list}}
 *
 * Data: people { AM: { name } } · projects { WEB: { name, color? (1–6, chart slot) } } · tasks [{ key, title, project,
 *       epic, type (task | bug | story | subtask), status (todo | inprogress | ongoing | paused | qa | done), priority
 *       (highest | high | medium | low), assignee (people key), sprint (true = current sprint), estimate, spent (hours) }]
 * Config: groupBy  [] | one or more of 'project' | 'status' | 'assignee' | 'priority' | 'epic', outermost first
 *                  (default ['project']); the "Group by" switch sets one level
 *         scope    'sprint' (current sprint only) | 'backlog' (not in a sprint) | 'all' (default)
 *         mine     a people key: only tasks assigned to them (My page widgets)
 *         project  a project key, or '$url' to read ?key= from the address (projectFallback when it's missing)
 *         open     true: hide done tasks · over  true: only tasks over their estimate · limit  show at most n rows
 *         category start filtered to a status category (todo | inprogress | qa | done) · sort  start sorted by a column
 *         taskHref link pattern, {key} is replaced (default 'task.html?key={key}')
 * Project colours: projects[k].color, else the chart slots in the order projects are listed (a 7th and later use "other").
 * Remaining hours = estimate − spent; negative means over the estimate (shown in red).
 * Runtime: window event 'tasks:configure' { target: section id, groupBy, sort, showDone, hide } (widget "Configure view…")
 * Inline edits: click a row's status or assignee to change it; selected rows change together from the bulk bar.
 *         Each change toasts with Undo and emits task-change { task, field, from, to } (other lists on the page follow).
 * Events: task-action { action, task } · bulk-action { action, tasks }
 */
const STATUS = {
  todo: { label: 'To-do', cat: 'todo', tone: 'neutral' },
  inprogress: { label: 'In progress', cat: 'inprogress', tone: 'accent' },
  ongoing: { label: 'Ongoing', cat: 'inprogress', tone: 'accent' },
  paused: { label: 'Paused', cat: 'inprogress', tone: 'warning' },
  qa: { label: 'QA', cat: 'qa', tone: 'info' },
  done: { label: 'Done', cat: 'done', tone: 'success' },
}
const CATEGORY = { inprogress: 'In progress', todo: 'To-do', qa: 'QA', done: 'Done' }
const CAT_TONE = { inprogress: 'accent', todo: 'neutral', qa: 'info', done: 'success' }
const CAT_ORDER = ['inprogress', 'todo', 'qa', 'done']
const PRIORITY = { highest: 'Highest', high: 'High', medium: 'Medium', low: 'Low' }
const PRIO_ORDER = ['highest', 'high', 'medium', 'low']
const GROUPS = { '': 'No grouping', project: 'Project', status: 'Status', assignee: 'Assignee', priority: 'Priority', epic: 'Epic' }

export default (cfg = {}) => {
  let root = null
  return {
    people: {},
    projects: {},
    all: [],
    onlyProject: '',
    showDone: true,
    q: '',
    project: '',
    assignee: '',
    priority: '',
    category: cfg.category ?? '',
    type: '',
    collapsed: {},
    selected: [],
    groupBy: cfg.groupBy ?? ['project'],
    sortBy: cfg.sort ?? '',
    sortDir: 1,
    cols: 9,
    groupOptions: Object.entries(GROUPS).map(([value, label]) => ({ value, label })),
    categories: CAT_ORDER.map((value) => ({ value, label: CATEGORY[value], tone: CAT_TONE[value] })),

    init() {
      root = this.$root
      const el = root.querySelector('script[type="application/json"]')
      const data = el ? JSON.parse(el.textContent) : {}
      this.people = data.people ?? {}
      this.projects = data.projects ?? {}
      Object.keys(this.projects).forEach((k, i) => {
        this.projects[k].slot = this.projects[k].color ?? (i < 6 ? i + 1 : 'other')
      })
      this.all = data.tasks ?? []
      // project: 'WEB' shows one project; project: '$url' takes it from ?key= (else projectFallback)
      // ?project=KEY presets the Project filter (e.g. All tasks opened from a project page)
      const preset = new URLSearchParams(location.search).get('project')
      if (preset && !cfg.project) this.project = preset
      this.onlyProject = cfg.project === '$url' ? new URLSearchParams(location.search).get('key') || cfg.projectFallback || '' : cfg.project || ''
      this.showDone = !cfg.open
      // A widget board's "Configure view…" sends { target: <this list's id>, groupBy, sort, showDone, hide }
      // Another list on the page changed a task: keep this copy in step
      window.addEventListener('task-change', (e) => {
        if (e.detail?.source === root) return
        const t = this.all.find((x) => x.key === e.detail?.task?.key)
        if (t) t[e.detail.field] = e.detail.to
      })
      window.addEventListener('tasks:configure', (e) => e.detail?.target === root.id && this.configure(e.detail))
      // Group headings span every visible column (hidden ones drop out of the table grid)
      this.$nextTick(() => this.countCols())
    },

    countCols() {
      this.cols = [...root.querySelectorAll('thead th')].filter((th) => getComputedStyle(th).display !== 'none').length || 9
    },
    /** The scoped task set: sprint/backlog scope, "mine", "over estimate", and (unless showDone) open tasks only. */
    get tasks() {
      const scope = cfg.scope ?? 'all'
      return this.all.filter(
        (t) =>
          (scope === 'all' || (scope === 'sprint' ? t.sprint : !t.sprint)) &&
          (!cfg.mine || t.assignee === cfg.mine) &&
          (!this.onlyProject || t.project === this.onlyProject) &&
          (!cfg.over || (t.spent ?? 0) > (t.estimate ?? 0)) &&
          (this.showDone || t.status !== 'done'),
      )
    },
    configure({ groupBy, sort, showDone, hide } = {}) {
      if (groupBy) this.setGrouping(groupBy[0] ?? '')
      if (sort !== undefined) Object.assign(this, { sortBy: sort, sortDir: 1 })
      if (showDone !== undefined) this.showDone = showDone
      if (hide !== undefined) {
        if (hide) root.dataset.hide = hide
        else delete root.dataset.hide
        this.$nextTick(() => this.countCols())
      }
    },

    /* ── Labels ─────────────────────────────────────────────────────── */
    status: (t) => STATUS[t.status] ?? { label: t.status, cat: 'todo', tone: 'neutral' },
    priorityLabel: (t) => PRIORITY[t.priority] ?? t.priority,
    projectName(k) {
      return this.projects[k]?.name ?? k
    },
    projectSlot(k) {
      return this.projects[k]?.slot ?? 'other'
    },
    person(k) {
      return this.people[k]?.name ?? 'Unassigned'
    },
    initials(k) {
      return (this.people[k]?.name ?? '').split(' ').map((w) => w[0]).join('').slice(0, 2)
    },
    left: (t) => Math.round(((t.estimate ?? 0) - (t.spent ?? 0)) * 100) / 100,
    hours: (n) => (Math.round(n * 100) / 100).toFixed(2),
    href(t) {
      return (cfg.taskHref ?? 'task.html?key={key}').split('{key}').join(t.key)
    },
    get grouping() {
      return this.groupBy[0] ?? ''
    },
    setGrouping(v) {
      this.groupBy = v ? [v] : []
      this.collapsed = {}
    },

    /* ── Filtering ──────────────────────────────────────────────────── */
    get options() {
      const uniq = (f) => [...new Set(this.tasks.map(f).filter(Boolean))]
      return {
        projects: uniq((t) => t.project).map((k) => ({ value: k, label: this.projectName(k) })),
        people: uniq((t) => t.assignee).map((k) => ({ value: k, label: this.person(k) })).sort((a, b) => a.label.localeCompare(b.label)),
        types: uniq((t) => t.type),
      }
    },
    get filtering() {
      return !!(this.q.trim() || this.project || this.assignee || this.priority || this.category || this.type)
    },
    clear() {
      Object.assign(this, { q: '', project: '', assignee: '', priority: '', category: '', type: '' })
    },
    matches(t, skipCategory = false) {
      const q = this.q.trim().toLowerCase()
      if (q && !`${t.key} ${t.title} ${t.epic ?? ''}`.toLowerCase().includes(q)) return false
      if (this.project && t.project !== this.project) return false
      if (this.assignee && t.assignee !== this.assignee) return false
      if (this.priority && t.priority !== this.priority) return false
      if (!skipCategory && this.category && this.status(t).cat !== this.category) return false
      if (this.type && t.type !== this.type) return false
      return true
    },
    /** Counts per status category under the other filters: the numbers on the status chips. */
    get catCounts() {
      const c = { all: 0, inprogress: 0, todo: 0, qa: 0, done: 0 }
      for (const t of this.tasks) {
        if (!this.matches(t, true)) continue
        c.all++
        c[this.status(t).cat]++
      }
      return c
    },
    get shown() {
      const list = this.tasks.filter((t) => this.matches(t))
      if (!this.sortBy) return list
      const v = this.sortValue.bind(this)
      return [...list].sort((a, b) => {
        const x = v(a)
        const y = v(b)
        return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true })) * this.sortDir
      })
    },

    /* ── Sorting: click a column header; again to reverse; a third time to clear ── */
    sortValue(t) {
      switch (this.sortBy) {
        case 'project': return this.projectName(t.project)
        case 'status': return CAT_ORDER.indexOf(this.status(t).cat) * 10 + Object.keys(STATUS).indexOf(t.status)
        case 'assignee': return t.assignee ? this.person(t.assignee) : '￿'
        case 'priority': return PRIO_ORDER.indexOf(t.priority) + 1 || 9
        case 'left': return this.left(t)
        case 'type': return t.type ?? ''
        default: return t[this.sortBy] ?? ''
      }
    },
    sort(by) {
      if (this.sortBy !== by) Object.assign(this, { sortBy: by, sortDir: 1 })
      else if (this.sortDir === 1) this.sortDir = -1
      else Object.assign(this, { sortBy: '', sortDir: 1 })
    },
    ariaSort(by) {
      return this.sortBy === by ? (this.sortDir === 1 ? 'ascending' : 'descending') : 'none'
    },

    /* ── Grouping: one flat list of headers and rows, so one x-for renders it ── */
    groupKey(t, by) {
      if (by === 'status') return this.status(t).cat
      if (by === 'epic') return t.epic ?? ''
      return t[by] ?? ''
    },
    groupLabel(by, k) {
      if (by === 'project') return this.projectName(k)
      if (by === 'status') return CATEGORY[k] ?? k
      if (by === 'assignee') return this.person(k)
      if (by === 'priority') return `${PRIORITY[k] ?? 'No'} priority`
      if (by === 'epic') return k || 'No epic'
      return k
    },
    sortGroups(by, keys) {
      const last = (a, b, f) => (a === '' ? 1 : b === '' ? -1 : f(a, b))
      if (by === 'status') return keys.sort((a, b) => CAT_ORDER.indexOf(a) - CAT_ORDER.indexOf(b))
      if (by === 'project') {
        const order = Object.keys(this.projects)
        return keys.sort((a, b) => order.indexOf(a) - order.indexOf(b))
      }
      if (by === 'priority') return keys.sort((a, b) => PRIO_ORDER.indexOf(a) - PRIO_ORDER.indexOf(b))
      if (by === 'assignee') return keys.sort((a, b) => last(a, b, (x, y) => this.person(x).localeCompare(this.person(y))))
      if (by === 'epic') return keys.sort((a, b) => last(a, b, (x, y) => x.localeCompare(y)))
      return keys
    },
    /** Done / QA / in progress / to-do counts for a group's progress bar. */
    mix(items) {
      const m = { done: 0, qa: 0, inprogress: 0, todo: 0 }
      items.forEach((t) => m[this.status(t).cat]++)
      return m
    },
    get rows() {
      const out = []
      const walk = (list, depth, path) => {
        const by = this.groupBy[depth]
        if (!by) {
          list.forEach((t) => out.push({ kind: 'task', id: t.key, t, depth }))
          return
        }
        const keys = this.sortGroups(by, [...new Set(list.map((t) => this.groupKey(t, by)))])
        for (const k of keys) {
          const items = list.filter((t) => this.groupKey(t, by) === k)
          const id = `${path}/${by}:${k}`
          out.push({ kind: 'group', id, by, key: k, depth, label: this.groupLabel(by, k), count: items.length, mix: this.mix(items), left: items.reduce((s, t) => s + this.left(t), 0) })
          if (!this.collapsed[id]) walk(items, depth + 1, id)
        }
      }
      walk(this.shown, 0, '')
      return cfg.limit ? out.slice(0, cfg.limit) : out
    },
    toggle(id) {
      this.collapsed = { ...this.collapsed, [id]: !this.collapsed[id] }
    },
    get more() {
      return cfg.limit ? Math.max(0, this.shown.length - cfg.limit) : 0
    },

    /* ── Inline edits: status and assignee (menus on each row, or the bulk bar) ── */
    statusOptions: Object.entries(STATUS).map(([value, s]) => ({ value, ...s })),
    get peopleList() {
      return Object.entries(this.people).map(([value, p]) => ({ value, label: p.name, initials: this.initials(value) }))
    },
    fieldLabel(field, v) {
      return field === 'status' ? (STATUS[v]?.label ?? v) : this.person(v)
    },
    /** Change one field; announces it (with Undo) unless quiet. Emits task-change { task, field, from, to } on the list. */
    setField(t, field, value, quiet = false) {
      const from = t[field] ?? ''
      if (from === value) return
      if (value) t[field] = value
      else delete t[field]
      root.dispatchEvent(new CustomEvent('task-change', { detail: { task: t, field, from, to: value, source: root }, bubbles: true }))
      if (!quiet)
        window.toast?.({
          title: field === 'status' ? `${t.key} moved to ${this.fieldLabel('status', value)}` : value ? `${t.key} assigned to ${this.person(value)}` : `${t.key} unassigned`,
          message: t.title,
          tone: 'success',
          action: { label: 'Undo', run: () => this.setField(t, field, from, true) },
        })
    },
    bulkSet(field, value) {
      const list = this.all.filter((t) => this.selected.includes(t.key))
      const before = list.map((t) => [t, t[field] ?? ''])
      list.forEach((t) => this.setField(t, field, value, true))
      this.selected = []
      window.toast?.({
        title: `${list.length} ${list.length === 1 ? 'task' : 'tasks'} ${field === 'status' ? `moved to ${this.fieldLabel('status', value)}` : value ? `assigned to ${this.person(value)}` : 'unassigned'}`,
        tone: 'success',
        action: { label: 'Undo', run: () => before.forEach(([t, v]) => this.setField(t, field, v, true)) },
      })
    },

    /* ── Selection and actions ──────────────────────────────────────── */
    isSelected(t) {
      return this.selected.includes(t.key)
    },
    select(t, on) {
      this.selected = on ? [...new Set([...this.selected, t.key])] : this.selected.filter((k) => k !== t.key)
    },
    get allShownSelected() {
      return this.shown.length > 0 && this.shown.every((t) => this.isSelected(t))
    },
    selectAll(on) {
      this.selected = on ? this.shown.map((t) => t.key) : []
    },
    act(action, t) {
      root.dispatchEvent(new CustomEvent('task-action', { detail: { action, task: t }, bubbles: true }))
    },
    bulk(action) {
      const tasks = this.tasks.filter((t) => this.selected.includes(t.key))
      root.dispatchEvent(new CustomEvent('bulk-action', { detail: { action, tasks }, bubbles: true }))
      this.selected = []
    },

    /* ── Totals (assignee summary, My page) ─────────────────────────── */
    totalsBy(field) {
      const map = new Map()
      for (const t of this.shown) {
        const k = t[field] ?? ''
        const r = map.get(k) ?? { key: k, estimate: 0, spent: 0, count: 0 }
        r.estimate += t.estimate ?? 0
        r.spent += t.spent ?? 0
        r.count++
        map.set(k, r)
      }
      return [...map.values()].map((r) => ({ ...r, left: r.estimate - r.spent })).sort((a, b) => b.estimate - a.estimate)
    },
  }
}
