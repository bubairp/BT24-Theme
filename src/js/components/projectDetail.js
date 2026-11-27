/**
 * Project detail (Works project.html): one project's details, hours by status and team, with an edit form.
 *   <div x-data="projectDetail({ fallback: 'INT' })">
 *     <script type="application/json" data-projects>{ "INT": { name, tool, team, type, parent, owner, scrum, lead, start,
 *       quote, ballpark, variance, archived, synced, tasksSynced, created, updated }, … }</script>
 *     {{> works/tasks-data}}   ← people + tasks (hours by status come from the project's tasks)
 *   </div>
 * The project comes from ?key=INT (else `fallback`). Status rows: To-do, In progress (incl. ongoing / paused), QA, UAT,
 * Done, with estimation, spent, left and the task count. Edit works on a draft; Save copies it back (toast).
 * Three tabs (hash #tasks / #details): Overview (current sprint, hours, milestones, team, people), Tasks, Details.
 */
const ROWS = [
  { cat: 'todo', label: 'To-do', tone: 'neutral', of: ['todo'] },
  { cat: 'inprogress', label: 'In progress', tone: 'accent', of: ['inprogress', 'ongoing', 'paused'] },
  { cat: 'qa', label: 'QA', tone: 'info', of: ['qa'] },
  { cat: 'uat', label: 'UAT', tone: 'warning', of: ['uat'] },
  { cat: 'done', label: 'Done', tone: 'success', of: ['done'] },
]

const STATUS = { todo: 'To-do', inprogress: 'In progress', ongoing: 'Ongoing', paused: 'Paused', qa: 'QA', uat: 'UAT', done: 'Done' }

export default (cfg = {}) => {
  let root = null
  return {
    key: '',
    projects: {},
    p: {},
    people: {},
    tasks: [],
    draft: {},
    tried: false,
    slotOrder: [],
    milestoneInfo: {},
    today: new Date('2026-11-27'),
    tab: 'overview',
    tabs: [{ id: 'overview', label: 'Overview' }, { id: 'tasks', label: 'Tasks' }, { id: 'details', label: 'Details' }],

    init() {
      root = this.$root
      this.projects = JSON.parse(root.querySelector('script[data-projects]')?.textContent ?? '{}')
      this.milestoneInfo = JSON.parse(root.querySelector('script[data-milestones]')?.textContent ?? '{}')
      const data = JSON.parse(root.querySelector('script[type="application/json"]:not([data-projects]):not([data-milestones])')?.textContent ?? '{}')
      this.people = data.people ?? {}
      this.slotOrder = Object.keys(data.projects ?? {})
      const want = new URLSearchParams(location.search).get('key')
      this.key = this.projects[want] ? want : cfg.fallback ?? Object.keys(this.projects)[0]
      this.p = this.projects[this.key] ?? {}
      this.tasks = (data.tasks ?? []).filter((t) => t.project === this.key)
      document.title = `${this.key} ${this.p.name} · BT24 Works`
      // #tasks / #details opens that tab; switching tabs updates the hash (no history entry per click)
      const fromHash = () => {
        const h = location.hash.slice(1)
        if (this.tabs.some((t) => t.id === h)) this.tab = h
      }
      fromHash()
      window.addEventListener('hashchange', fromHash)
      this.$watch('tab', (v) => history.replaceState(null, '', v === 'overview' ? location.pathname + location.search : `#${v}`))
    },

    /* ── Labels ── */
    person(k) {
      return this.people[k]?.name ?? ''
    },
    initials(k) {
      return (this.people[k]?.name ?? '').split(' ').map((w) => w[0]).join('').slice(0, 2)
    },
    get slot() {
      const i = this.slotOrder.indexOf(this.key)
      return i >= 0 && i < 6 ? i + 1 : 'other'
    },
    h: (n) => (Math.round((n ?? 0) * 100) / 100).toFixed(2),
    orNone(v) {
      return v === '' || v === null || v === undefined ? '—' : v
    },

    fmtDate: (d) => (d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'),
    /** "running 12 weeks" / "starts in 3 days" from the start date. */
    get running() {
      if (!this.p.start) return ''
      const days = Math.round((this.today - new Date(this.p.start)) / 86400000)
      if (days < 0) return `starts in ${-days} days`
      if (days < 14) return `running ${days} days`
      return days < 120 ? `running ${Math.round(days / 7)} weeks` : `running ${Math.round(days / 30.4)} months`
    },
    /** Hours estimated in tasks as a % of the quote. */
    get quoteUse() {
      return this.p.quote ? (this.total.est / this.p.quote) * 100 : 0
    },

    /* ── Hours ── */
    get rows() {
      return ROWS.map((r) => {
        const ts = this.tasks.filter((t) => r.of.includes(t.status))
        const est = ts.reduce((s, t) => s + (t.estimate ?? 0), 0)
        const spent = ts.reduce((s, t) => s + (t.spent ?? 0), 0)
        return { ...r, count: ts.length, est, spent, left: est - spent, pct: est ? Math.min(100, (spent / est) * 100) : spent ? 100 : 0, over: spent > est && est > 0 }
      })
    },
    get total() {
      const r = this.rows
      const est = r.reduce((s, x) => s + x.est, 0)
      const spent = r.reduce((s, x) => s + x.spent, 0)
      return { count: this.tasks.length, open: this.tasks.filter((t) => t.status !== 'done').length, est, spent, left: est - spent, pct: est ? Math.min(100, (spent / est) * 100) : 0 }
    },
    /** Spent over the estimate on finished work, against the project's variance threshold. */
    get variance() {
      const done = this.rows.find((r) => r.cat === 'done')
      const v = done.est ? ((done.spent - done.est) / done.est) * 100 : 0
      return { pct: Math.round(v), over: v > (Number(this.p.variance) || 20) }
    },
    get team() {
      const map = new Map()
      this.tasks.filter((t) => t.status !== 'done').forEach((t) => {
        const k = t.assignee ?? ''
        const r = map.get(k) ?? { key: k, count: 0, left: 0 }
        r.count++
        r.left += (t.estimate ?? 0) - (t.spent ?? 0)
        map.set(k, r)
      })
      return [...map.values()].sort((a, b) => b.left - a.left)
    },

    /** Milestones this project's tasks belong to: progress (done / all), hours left, due date and lateness. */
    get milestones() {
      const map = new Map()
      this.tasks.filter((t) => t.milestone).forEach((t) => {
        const m = map.get(t.milestone) ?? { id: t.milestone, count: 0, done: 0, left: 0 }
        m.count++
        if (t.status === 'done') m.done++
        else m.left += (t.estimate ?? 0) - (t.spent ?? 0)
        map.set(t.milestone, m)
      })
      return [...map.values()].map((m) => {
        const info = this.milestoneInfo[m.id] ?? {}
        const due = info.due ? new Date(info.due) : null
        const days = due ? Math.round((due - this.today) / 86400000) : null
        return {
          ...m,
          title: info.title ?? m.id,
          due: due ? due.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—',
          pct: m.count ? (m.done / m.count) * 100 : 0,
          late: days !== null && days < 0 && m.done < m.count,
          when: days === null ? '' : days < 0 ? `${-days} days late` : days === 0 ? 'due today' : `in ${days} days`,
        }
      }).sort((a, b) => (a.late === b.late ? 0 : a.late ? -1 : 1))
    },

    /** Arrow keys move between tabs (and focus the new one). */
    nextTab(d) {
      const i = this.tabs.findIndex((t) => t.id === this.tab)
      this.tab = this.tabs[(i + d + this.tabs.length) % this.tabs.length].id
      this.$nextTick(() => root.querySelector(`#pt-${this.tab}`)?.focus())
    },
    statusLabel: (s) => STATUS[s] ?? s,
    tone: (s) => ROWS.find((r) => r.of.includes(s))?.tone ?? 'neutral',

    /** This project's tasks in the current sprint (open first), with totals, and how many wait in the backlog. */
    get sprint() {
      const ts = this.tasks.filter((t) => t.sprint)
      const order = ['inprogress', 'ongoing', 'paused', 'qa', 'uat', 'todo', 'done']
      const est = ts.reduce((s, t) => s + (t.estimate ?? 0), 0)
      const spent = ts.reduce((s, t) => s + (t.spent ?? 0), 0)
      return {
        tasks: [...ts].sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status)),
        count: ts.length,
        done: ts.filter((t) => t.status === 'done').length,
        est,
        spent,
        left: est - spent,
        pct: ts.length ? (ts.filter((t) => t.status === 'done').length / ts.length) * 100 : 0,
        backlog: this.tasks.filter((t) => !t.sprint && t.status !== 'done').length,
      }
    },

    /* ── Edit ── */
    /** Opens the edit form on a draft; `focus` is the id of the field to start in (each Details group passes its own). */
    openEdit(focus) {
      this.draft = JSON.parse(JSON.stringify(this.p))
      this.tried = false
      this.$dispatch('dialog:open', 'edit-project')
      if (focus) setTimeout(() => document.getElementById(focus)?.focus(), 60)
    },
    get draftBad() {
      return { name: this.tried && !String(this.draft.name ?? '').trim(), variance: this.tried && !(Number(this.draft.variance) >= 0 && Number(this.draft.variance) <= 100) }
    },
    saveEdit() {
      this.tried = true
      if (this.draftBad.name || this.draftBad.variance) return
      Object.assign(this.p, this.draft, { updated: 'Just now' })
      this.$dispatch('dialog:close', 'edit-project')
      window.toast?.({ title: `${this.key} saved`, message: this.p.name, tone: 'success' })
    },
    toggleArchive() {
      this.p.archived = !this.p.archived
      window.toast?.({ title: this.p.archived ? `${this.key} archived` : `${this.key} restored`, tone: 'success', action: { label: 'Undo', run: () => (this.p.archived = !this.p.archived) } })
    },
    async copyLink() {
      const u = new URL(location.href)
      u.searchParams.set('key', this.key)
      try {
        await navigator.clipboard.writeText(u.toString())
        window.toast?.({ title: 'Link copied', message: `${this.key} ${this.p.name}`, tone: 'success' })
      } catch {
        window.toast?.({ title: 'Copy the link from the address bar', tone: 'warning' })
      }
    },
  }
}
