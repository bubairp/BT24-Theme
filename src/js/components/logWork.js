/**
 * Log work (Works log-work.html): your time entries a week at a time.
 *   <div x-data="logWork">
 *     {{> works/log-data}}    ← { me, today, target, monthBase, entries: [{ id, date, key, hours, note }], extraTasks, extraProjects }
 *     {{> works/tasks-data}}  ← task titles, status and project
 *   </div>
 * Week strip (each day's hours against the daily target; click a day to show only it), quick add (task, date,
 * hours, note; all required), entries by day (newest first) with edit and delete (undo), and the week's hours by
 * project. Search and project filter apply live.
 */
const STATUS = {
  todo: ['To-do', 'neutral'], inprogress: ['In progress', 'accent'], ongoing: ['Ongoing', 'accent'], paused: ['Paused', 'warning'],
  qa: ['QA', 'info'], uat: ['UAT', 'warning'], done: ['Done', 'success'],
}
const DAY = 86400000
const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
const parse = (s) => new Date(`${s}T00:00:00`)
const blank = (date) => ({ team: '', project: '', key: '', date, hours: '', type: '', note: '' })
/** Work types for an entry (illustrative list; the live Work Entry form has a Work Type select). */
const WORK_TYPES = ['Development', 'Design', 'Testing', 'Meeting', 'Research', 'Support', 'Documentation']

export default (cfg = {}) => ({
  me: '',
  today: '',
  target: 8,
  monthBase: 0,
  entries: [],
  tasks: {},
  projects: {},
  slotOrder: [],
  week: 0, // 0 = this week, -1 = last week …
  from: cfg.from ?? '', // a picked range (date range picker); without it the page shows weeks (week / span)
  to: cfg.to ?? '',
  span: 7, // days in the report: 7 (a week) or 14 (two weeks ending with the shown week)
  view: 'summary', // summary · detailed
  openP: {}, // project rows opened to their tasks
  dayFold: {}, // Detailed: folded day / team groups
  day: '', // a date to show only that day
  q: '',
  project: '',
  add: blank(''),
  addTried: false,
  edit: {},
  editTried: false,
  nextId: 1000,
  another: false, // Work entry: "Create another" keeps the form open
  workTypes: WORK_TYPES,

  init() {
    const root = this.$root
    const log = JSON.parse(root.querySelector('script[data-log]')?.textContent ?? '{}')
    const data = JSON.parse(root.querySelector('script[type="application/json"]:not([data-log])')?.textContent ?? '{}')
    Object.assign(this, { me: log.me, today: log.today, target: log.target ?? 8, monthBase: log.monthBase ?? 0, entries: log.entries ?? [] })
    this.projects = { ...(data.projects ?? {}), ...(log.extraProjects ?? {}) }
    this.slotOrder = Object.keys(data.projects ?? {})
    ;[...(data.tasks ?? []), ...(log.extraTasks ?? [])].forEach((t) => (this.tasks[t.key] = t))
    this.add = blank(this.today)
  },

  /* ── Labels ── */
  h: (n) => (Math.round((n ?? 0) * 100) / 100).toFixed(2),
  task(k) {
    return this.tasks[k] ?? { key: k, title: k, project: '', status: 'todo' }
  },
  status(k) {
    return STATUS[this.task(k).status] ?? ['—', 'neutral']
  },
  slot(p) {
    const i = this.slotOrder.indexOf(p)
    return i >= 0 && i < 6 ? i + 1 : 'other'
  },
  projectName(p) {
    return this.projects[p]?.name ?? p
  },
  fmt(date, o = { weekday: 'short', day: 'numeric', month: 'short' }) {
    return parse(date).toLocaleDateString('en-GB', o)
  },
  /** Tasks you can log against: open tasks, grouped by project. */
  teamOf(p) {
    return this.projects[p]?.team ?? (p === 'OH' ? 'Overhead' : 'Web team')
  },
  get teams() {
    return [...new Set(Object.keys(this.projects).map((p) => this.teamOf(p)))]
  },
  /** Projects for the entry form, limited to the chosen team. */
  projectsFor(team) {
    return Object.entries(this.projects).filter(([p]) => !team || this.teamOf(p) === team).map(([p, v]) => ({ p, name: v.name }))
  },
  /** Open tasks of a project, for the entry form. */
  tasksFor(project) {
    return Object.values(this.tasks).filter((t) => t.project === project && t.status !== 'done')
  },
  /** Team or project changed: drop choices that no longer fit. */
  formChanged(f, what) {
    if (what === 'team' && f.project && f.team && this.teamOf(f.project) !== f.team) f.project = ''
    if (f.key && this.task(f.key).project !== f.project) f.key = ''
  },
  get taskGroups() {
    const g = {}
    Object.values(this.tasks).filter((t) => t.status !== 'done').forEach((t) => (g[t.project] ??= []).push(t))
    return Object.entries(g).map(([p, ts]) => ({ p, name: this.projectName(p), tasks: ts }))
  },

  /* ── Week ── */
  get weekStart() {
    const t = parse(this.today)
    const mon = new Date(t.getTime() - ((t.getDay() + 6) % 7) * DAY)
    return new Date(mon.getTime() + this.week * 7 * DAY)
  },
  get weekLabel() {
    const a = this.weekStart
    const b = new Date(a.getTime() + 6 * DAY)
    const f = (d, o) => d.toLocaleDateString('en-GB', o)
    return `${f(a, { day: 'numeric', month: 'short' })} – ${f(b, { day: 'numeric', month: 'short', year: 'numeric' })}`
  },
  get days() {
    const ranged = this.from && this.to
    const start = ranged ? parse(this.from).getTime() : this.weekStart.getTime() - (this.span - 7) * DAY
    const n = ranged ? Math.min(92, Math.round((parse(this.to) - parse(this.from)) / DAY) + 1) : this.span
    return Array.from({ length: n }, (_, i) => {
      const dt = new Date(start + i * DAY)
      const date = iso(dt)
      const total = this.entries.filter((e) => e.date === date).reduce((s, e) => s + Number(e.hours), 0)
      const wd = dt.getDay() === 0 || dt.getDay() === 6
      return { date, total, weekend: wd, future: date > this.today, isToday: date === this.today, pct: Math.min(100, (total / this.target) * 100), short: total > 0 && total < this.target && !wd && date < this.today }
    })
  },
  get rangeLabel() {
    const d = this.days
    const f = (s, o) => parse(s).toLocaleDateString('en-GB', o)
    if (this.from && this.to) return `${f(d[0].date, { day: 'numeric', month: 'short' })} – ${f(d[d.length - 1].date, { day: 'numeric', month: 'short', year: 'numeric' })} · ${d.length} ${d.length === 1 ? 'day' : 'days'}`
    const name = this.span === 7 ? (this.week === 0 ? 'This week' : this.week === -1 ? 'Last week' : '') : this.week === 0 ? 'Last 2 weeks' : ''
    const range = `${f(d[0].date, { day: 'numeric', month: 'short' })} – ${f(d[d.length - 1].date, { day: 'numeric', month: 'short', year: 'numeric' })}`
    return name ? `${name} · ${range}` : range
  },
  /* ── Report (Toggl-style summary / detailed) ── */
  /** Entries in the shown range that pass the search and project filter. */
  get rangeEntries() {
    const dates = new Set(this.days.map((d) => d.date))
    return this.entries.filter((e) => dates.has(e.date) && this.match(e))
  },
  get report() {
    const es = this.rangeEntries
    const total = es.reduce((s, e) => s + Number(e.hours), 0)
    const logged = new Set(es.map((e) => e.date)).size
    const work = this.days.filter((d) => !d.weekend && !d.future).length
    return { total, count: es.length, logged, avg: logged ? total / logged : 0, target: work * this.target }
  },
  /** Kit bar chart: hours per day, stacked by project (colours follow the project, not the rank). */
  get chartDaily() {
    const es = this.rangeEntries
    const ps = [...new Set(es.map((e) => this.task(e.key).project))]
    return {
      categories: this.days.map((d) => this.fmt(d.date, this.days.length <= 7 ? { weekday: 'short', day: 'numeric' } : { day: 'numeric', month: 'short' })),
      series: ps.map((p) => ({ name: this.projectName(p), slot: this.slot(p), data: this.days.map((d) => Math.round(es.filter((e) => e.date === d.date && this.task(e.key).project === p).reduce((s, e) => s + Number(e.hours), 0) * 100) / 100) })),
    }
  },
  get chartShare() {
    return { items: this.projectRows.map((r) => ({ name: r.name, value: Math.round(r.hours * 100) / 100, slot: r.slot })), totalLabel: 'hours', nameLabel: 'Project', valueLabel: 'Hours' }
  },
  /** Projects in the range with their tasks, biggest first. */
  get projectRows() {
    const es = this.rangeEntries
    const total = es.reduce((s, e) => s + Number(e.hours), 0)
    const m = new Map()
    es.forEach((e) => {
      const t = this.task(e.key)
      const r = m.get(t.project) ?? { p: t.project, name: this.projectName(t.project), slot: this.slot(t.project), hours: 0, tasks: new Map() }
      r.hours += Number(e.hours)
      const tk = r.tasks.get(e.key) ?? { key: e.key, title: t.title, hours: 0, count: 0 }
      tk.hours += Number(e.hours)
      tk.count++
      r.tasks.set(e.key, tk)
      m.set(t.project, r)
    })
    return [...m.values()]
      .map((r) => ({ ...r, pct: total ? (r.hours / total) * 100 : 0, tasks: [...r.tasks.values()].map((t) => ({ ...t, pct: total ? (t.hours / total) * 100 : 0 })).sort((a, b) => b.hours - a.hours) }))
      .sort((a, b) => b.hours - a.hours)
  },
  /** Detailed view: entries newest first, with a day header row when the day changes. */
  get detailRows() {
    return [...this.rangeEntries].sort((a, b) => (a.date === b.date ? b.id - a.id : a.date < b.date ? 1 : -1))
  },
  get detailGroups() {
    const m = new Map()
    this.detailRows.forEach((e) => {
      const g = m.get(e.date) ?? { date: e.date, total: 0, items: [] }
      g.total += Number(e.hours)
      g.items.push(e)
      m.set(e.date, g)
    })
    return [...m.values()]
  },
  /** Detailed summary like the live Log Work page: team › project, spent per project and the team total. */
  get teamRows() {
    const teamOf = (p) => this.projects[p]?.team ?? (p === 'OH' ? 'Overhead' : 'Web team')
    const m = new Map()
    this.projectRows.forEach((r) => {
      const t = teamOf(r.p)
      const g = m.get(t) ?? { team: t, total: 0, projects: [] }
      g.total += r.hours
      g.projects.push(r)
      m.set(t, g)
    })
    return [...m.values()].sort((a, b) => b.total - a.total)
  },
  dayTotal(date) {
    return this.rangeEntries.filter((e) => e.date === date).reduce((s, e) => s + Number(e.hours), 0)
  },
  /** From the kit date range picker (date-change). */
  setRange(start, end) {
    if (!start || !end) return
    this.from = start
    this.to = end
  },
  setSpan(n) {
    this.span = n
    this.week = Math.min(0, this.week)
  },
  openLog(date, from) {
    const t = from ? this.task(from.key) : null
    this.add = from ? { ...blank(date ?? this.today), team: this.teamOf(t.project), project: t.project, key: from.key, hours: String(from.hours), type: from.type ?? '', note: from.note } : blank(date ?? this.today)
    this.addTried = false
    this.$dispatch('dialog:open', 'log-time')
    setTimeout(() => document.getElementById(from ? 'lt-hours' : 'lt-project')?.focus(), 60)
  },
  get weekTotal() {
    return this.days.reduce((s, d) => s + d.total, 0)
  },
  /** Hours this calendar week, whichever week is shown. */
  get thisWeekTotal() {
    const t = parse(this.today)
    const mon = iso(new Date(t.getTime() - ((t.getDay() + 6) % 7) * DAY))
    return this.entries.filter((e) => e.date >= mon && e.date <= this.today).reduce((s, e) => s + Number(e.hours), 0)
  },
  get todayTotal() {
    return this.entries.filter((e) => e.date === this.today).reduce((s, e) => s + Number(e.hours), 0)
  },
  get monthTotal() {
    return this.monthBase + this.entries.filter((e) => e.id >= 1000).reduce((s, e) => s + Number(e.hours), 0)
  },
  goWeek(d) {
    this.week = Math.min(0, this.week + d * (this.span / 7))
    this.day = ''
  },
  pickDay(date) {
    this.day = this.day === date ? '' : date
    this.add.date = this.day && this.day <= this.today ? this.day : this.today
  },

  /* ── Entries ── */
  match(e) {
    const t = this.task(e.key)
    const q = this.q.trim().toLowerCase()
    return (!this.project || t.project === this.project) && (!q || `${e.key} ${t.title} ${e.note}`.toLowerCase().includes(q))
  },
  /** Days of the shown week (or the picked day) that have entries, newest first. */
  get groups() {
    return this.days
      .filter((d) => !this.day || d.date === this.day)
      .map((d) => ({ ...d, items: this.entries.filter((e) => e.date === d.date && this.match(e)) }))
      .filter((d) => d.items.length || (d.isToday && !this.q && !this.project))
      .reverse()
  },
  get filtered() {
    return !!(this.q.trim() || this.project || this.day)
  },
  clearFilters() {
    this.q = ''
    this.project = ''
    this.day = ''
  },
  /** The shown week's hours by project, biggest first. */
  get byProject() {
    const m = new Map()
    const dates = new Set(this.days.map((d) => d.date))
    this.entries.filter((e) => dates.has(e.date)).forEach((e) => {
      const p = this.task(e.key).project
      m.set(p, (m.get(p) ?? 0) + Number(e.hours))
    })
    const total = [...m.values()].reduce((s, v) => s + v, 0)
    return [...m.entries()].map(([p, v]) => ({ p, name: this.projectName(p), hours: v, pct: total ? (v / total) * 100 : 0 })).sort((a, b) => b.hours - a.hours)
  },

  /* ── Quick add ── */
  bad(f, tried) {
    const e = {}
    if (!f.project && !f.key) e.project = 'Choose a project.' // the v1 quick add has no project field
    if (!f.key) e.key = f.project ? 'Choose a task.' : 'Choose a project first.'
    if (!f.date) e.date = 'Choose a day.'
    else if (f.date > this.today) e.date = 'You can only log today or earlier.'
    const n = Number(f.hours)
    if (f.hours === '' || !(n > 0 && n <= 12)) e.hours = 'Between 0.1 and 12 h.'
    if (!String(f.note ?? '').trim()) e.note = 'Write a comment: what did you do?'
    return tried ? e : {}
  },
  get addBad() {
    return this.bad(this.add, this.addTried)
  },
  focusAdd(date) {
    if (date) this.add.date = date
    this.$nextTick(() => document.getElementById('lw-task')?.focus())
  },
  submitAdd() {
    this.addTried = true
    const e = this.addBad
    if (Object.keys(e).length) {
      const k = Object.keys(e)[0]
      const id = { project: 'project', key: 'task', date: 'date', hours: 'hours', note: 'note' }[k] ?? k
      ;(document.getElementById(`lt-${id}`) ?? document.getElementById(`lw-${id}`))?.focus()
      return
    }
    const entry = { id: this.nextId++, date: this.add.date, key: this.add.key, hours: Math.round(Number(this.add.hours) * 100) / 100, type: this.add.type, note: this.add.note.trim() }
    this.entries.push(entry)
    const t = this.task(entry.key)
    window.toast?.({ title: `${this.h(entry.hours)} h logged`, message: `${entry.key} ${t.title} · ${this.fmt(entry.date)}`, tone: 'success', action: { label: 'Undo', run: () => this.remove(entry.id, true) } })
    // stay on the week of the new entry
    const ws = this.weekStart
    const diff = Math.floor((parse(entry.date) - ws) / DAY / 7)
    if (diff) this.week += diff
    // Create another: keep team, project, date and type; clear task, hours and comment
    const keep = this.add
    this.add = { ...blank(keep.date), ...(this.another ? { team: keep.team, project: keep.project, type: keep.type } : {}) }
    this.addTried = false
    if (!this.another) this.$dispatch('dialog:close', 'log-time')
    this.$nextTick(() => {
      document.getElementById(this.another ? 'lt-task' : 'lw-task')?.focus()
      const row = document.querySelector(`[data-entry="${entry.id}"]`)
      row?.classList.add('is-new')
      setTimeout(() => row?.classList.remove('is-new'), 1600)
    })
  },

  /* ── Edit / delete ── */
  openEdit(e) {
    const p = this.task(e.key).project
    this.edit = { type: '', ...e, project: p, team: this.teamOf(p) }
    this.editTried = false
    this.$dispatch('dialog:open', 'edit-entry')
    setTimeout(() => document.getElementById('le-hours')?.focus(), 60)
  },
  get editBad() {
    return this.bad(this.edit, this.editTried)
  },
  saveEdit() {
    this.editTried = true
    if (Object.keys(this.editBad).length) return
    const i = this.entries.findIndex((x) => x.id === this.edit.id)
    if (i < 0) return
    const before = { ...this.entries[i] }
    const { team, project, ...rest } = this.edit
    this.entries[i] = { ...rest, hours: Math.round(Number(this.edit.hours) * 100) / 100, note: this.edit.note.trim() }
    this.$dispatch('dialog:close', 'edit-entry')
    window.toast?.({ title: 'Entry updated', message: `${this.edit.key} · ${this.h(this.edit.hours)} h`, tone: 'success', action: { label: 'Undo', run: () => (this.entries[this.entries.findIndex((x) => x.id === before.id)] = before) } })
  },
  remove(id, quiet) {
    const i = this.entries.findIndex((x) => x.id === id)
    if (i < 0) return
    const [gone] = this.entries.splice(i, 1)
    if (!quiet) window.toast?.({ title: 'Entry deleted', message: `${gone.key} · ${this.h(gone.hours)} h · ${this.fmt(gone.date)}`, tone: 'info', action: { label: 'Undo', run: () => this.entries.splice(i, 0, gone) } })
  },
  duplicate(e) {
    this.add = { key: e.key, date: this.today, hours: String(e.hours), note: e.note }
    this.addTried = false
    if (this.week !== 0) this.week = 0
    this.focusAdd()
  },
})
