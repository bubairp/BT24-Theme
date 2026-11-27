/**
 * Daily scrum: what each person works on for a day, one table grouped by person (same look as patterns/task-list),
 * plus the work log (every time entry) behind the hours.
 *   <section x-data="scrum">
 *     <script type="application/json" data-scrum>{ "target": 8, "team": ["AM", …], "days": [ … ] }</script>
 *     {{> works/tasks-data}}   ← people, projects and tasks: titles, projects, statuses, estimates
 *   </section>
 * days (newest first): [{ date, label, submitted (time, or null = draft), entries: [{ person, key, plan, note, left? }],
 *                         log: [{ person, key, at, spent, note }] }]
 *   plan   hours planned for the task that day (the estimate given when it was added)
 *   spent  sum of that person's log entries for the task that day
 *   left   fixed on past days; otherwise the task's estimate − spent
 *
 * Two screens for today:
 *   Draft (not submitted): a planning sheet: every open sprint task by person with a checkbox (yesterday's unfinished
 *     ones tagged and first). Ticking asks for the estimate and a note (both required). Save checks the estimates, then
 *     submits; Cancel discards unsaved ticks (Undo). No separate "Add task" here.
 *   Submitted: the read view (status menu, spent from the log, left, work log); "Add task" adds more; "Edit plan"
 *     reopens the sheet (Cancel there returns unchanged).
 * Past days are read-only. "Add task" is a checklist of open sprint tasks by person; ticking one asks for the
 * estimate for today and a note (both required).
 * Share copies a link to the day on screen (?day=YYYY-MM-DD); if the clipboard is blocked, a dialog shows it.
 * Events: scrum-change { action, entry | day } for a backend to save.
 */
const STATUS = {
  todo: { label: 'To-do', tone: 'neutral' },
  inprogress: { label: 'In progress', tone: 'accent' },
  ongoing: { label: 'Ongoing', tone: 'accent' },
  paused: { label: 'Paused', tone: 'warning' },
  qa: { label: 'QA', tone: 'info' },
  done: { label: 'Done', tone: 'success' },
}
const PRIORITY = { highest: 'Highest', high: 'High', medium: 'Medium', low: 'Low' }
const noteOk = (v) => typeof v === 'string' && v.trim().length > 0
const hoursOk = (v) => {
  const n = Number(v)
  return v !== '' && v !== null && Number.isFinite(n) && n > 0 && n <= 24
}

export default () => {
  let root = null
  return {
    people: {},
    projects: {},
    tasks: [],
    team: [],
    target: 8,
    days: [],
    at: 0,
    noteFor: null,
    draft: '',
    logOpen: false, // work log starts collapsed (the header shows entries and hours)
    tried: false, // Submit pressed with gaps: show the errors
    // Add task picker: key → { plan, note }
    q: '',
    picks: {},
    pickTried: false,
    folded: {},
    shareUrl: '',
    // Planning sheet (draft): key → { person, plan, note }
    sheet: {},
    sheetSaved: '{}',
    sheetTried: false,
    sheetQ: '',
    onlyTicked: false,
    sheetFolded: {},
    projFolded: {}, // `${person}:${project}` → true when that project is collapsed (open by default)
    reopenedFrom: null,
    groupBy: 'person', // planning sheet: by person, then by project inside each person
    flash: null, // a reassigned row flashes in its new place
    touched: [], // tasks changed on the sheet stay listed even if they leave the filter (e.g. moved to Done)
    statusOptions: Object.entries(STATUS).map(([value, s]) => ({ value, ...s })),

    init() {
      root = this.$root
      const scrum = JSON.parse(root.querySelector('script[data-scrum]')?.textContent ?? '{}')
      const data = JSON.parse(root.querySelector('script[type="application/json"]:not([data-scrum])')?.textContent ?? '{}')
      this.people = data.people ?? {}
      this.projects = data.projects ?? {}
      Object.keys(this.projects).forEach((k, i) => (this.projects[k].slot = this.projects[k].color ?? (i < 6 ? i + 1 : 'other')))
      // status0: the status at load; the sheet sorts by it so rows stay put when a status changes
      this.tasks = (data.tasks ?? []).map((t) => ({ ...t, status0: t.status }))
      this.team = scrum.team ?? Object.keys(this.people)
      this.target = scrum.target ?? 8
      this.days = (scrum.days ?? []).map((d) => ({ log: [], submitted: null, ...d }))
      const params = new URLSearchParams(location.search)
      // A shared link opens its day: ?day=2026-11-26
      const i = this.days.findIndex((d) => d.date === params.get('day'))
      if (i > 0) this.at = i
      // Preview the submitted screen: ?state=submitted
      if (params.get('state') === 'submitted' && this.days[0] && !this.days[0].submitted) this.days[0].submitted = '10:23 AM'
      this.loadSheet()
    },

    /* ── Lookups ────────────────────────────────────────────────────── */
    task(key) {
      return this.tasks.find((t) => t.key === key) ?? { key, title: key, project: key.split('-')[0], status: 'todo' }
    },
    person(k) {
      return this.people[k]?.name ?? 'Unassigned'
    },
    first(k) {
      return this.person(k).split(' ')[0]
    },
    initials(k) {
      return (this.people[k]?.name ?? '').split(' ').map((w) => w[0]).join('').slice(0, 2)
    },
    projectName(k) {
      return this.projects[k]?.name ?? k
    },
    slot(k) {
      return this.projects[k]?.slot ?? 'other'
    },
    status(key) {
      return STATUS[this.task(key).status] ?? STATUS.todo
    },
    priorityLabel: (p) => PRIORITY[p] ?? p,
    taskLeft(t) {
      return Math.round(((t.estimate ?? 0) - (t.spent ?? 0)) * 100) / 100
    },
    left(e) {
      return e.left !== undefined ? e.left : this.taskLeft(this.task(e.key))
    },
    spentOf(e) {
      return this.day.log.filter((l) => l.person === e.person && l.key === e.key).reduce((s, l) => s + (l.spent ?? 0), 0)
    },
    planOf(e) {
      return hoursOk(e.plan) ? Number(e.plan) : 0
    },
    h: (n) => (Math.round((n ?? 0) * 100) / 100).toFixed(2),

    /* ── The day on screen ──────────────────────────────────────────── */
    get day() {
      return this.days[this.at] ?? { entries: [], log: [] }
    },
    get isToday() {
      return this.at === 0
    },
    get isDraft() {
      return this.isToday && !this.day.submitted
    },
    older() {
      if (this.at < this.days.length - 1) Object.assign(this, { at: this.at + 1, noteFor: null })
    },
    newer() {
      if (this.at > 0) Object.assign(this, { at: this.at - 1, noteFor: null })
    },
    order(list) {
      return [...new Set([...this.team, ...list])]
    },
    /** People on the scrum, in team order, each with their entries, planned and spent hours. */
    get groups() {
      return this.order(this.day.entries.map((e) => e.person))
        .map((p) => {
          const entries = this.day.entries.filter((e) => e.person === p)
          return {
            person: p,
            entries,
            plan: entries.reduce((s, e) => s + this.planOf(e), 0),
            spent: entries.reduce((s, e) => s + this.spentOf(e), 0),
          }
        })
        .filter((g) => g.entries.length)
    },
    get missing() {
      return this.team.filter((p) => !this.day.entries.some((e) => e.person === p))
    },
    get totals() {
      const e = this.day.entries
      return {
        plan: e.reduce((s, x) => s + this.planOf(x), 0),
        spent: e.reduce((s, x) => s + this.spentOf(x), 0),
        tasks: e.length,
        people: this.groups.length,
        team: this.team.length,
        overbooked: this.groups.filter((g) => g.plan > this.target).length,
      }
    },
    /** Hours per team member: planned (draft) or logged (submitted), including people with nothing yet. */
    get load() {
      return this.team.map((p) => {
        const hours = this.isDraft
          ? this.day.entries.filter((e) => e.person === p).reduce((s, e) => s + this.planOf(e), 0)
          : this.day.log.filter((l) => l.person === p).reduce((s, l) => s + (l.spent ?? 0), 0)
        return { person: p, hours, pct: Math.min(100, (hours / this.target) * 100) }
      })
    },
    /** Work log: every time entry of the day, per person, earliest first. */
    get logGroups() {
      return this.order(this.day.log.map((l) => l.person))
        .map((p) => {
          const items = this.day.log.filter((l) => l.person === p).sort((a, b) => (a.at ?? '').localeCompare(b.at ?? ''))
          return { person: p, items, spent: items.reduce((s, l) => s + (l.spent ?? 0), 0) }
        })
        .filter((g) => g.items.length)
    },

    /* ── Planning sheet (draft): tick tasks, give each an estimate and a note, Save ── */
    loadSheet() {
      const sheet = {}
      ;(this.days[0]?.entries ?? []).forEach((e) => (sheet[e.key] = { person: e.person, plan: e.plan ?? '', note: e.note ?? '' }))
      this.sheet = sheet
      this.sheetSaved = JSON.stringify(sheet)
      this.sheetTried = false
    },
    get sheetDirty() {
      return JSON.stringify(this.sheet) !== this.sheetSaved
    },
    ticked(key) {
      return key in this.sheet
    },
    /** Yesterday's unfinished tasks: tagged and listed first. */
    get yesterday() {
      const prev = this.days[1]
      return new Set((prev?.entries ?? []).filter((e) => this.task(e.key).status !== 'done').map((e) => e.key))
    },
    /** Every open sprint task, grouped by project (or person): yesterday's first, then in progress, QA, to-do, paused
     *  (by the status at load, so a row doesn't jump when its status changes). */
    get sheetGroups() {
      const q = this.sheetQ.trim().toLowerCase()
      const rank = { inprogress: 1, ongoing: 1, qa: 2, todo: 3, paused: 4, done: 5 }
      const keep = (t) => t.sprint && t.assignee && (t.status !== 'done' || this.ticked(t.key) || this.touched.includes(t.key))
      const byProject = this.groupBy === 'project'
      const keys = byProject ? Object.keys(this.projects) : this.team
      return keys
        .map((k) => {
          const all = this.tasks
            .filter((t) => keep(t) && (byProject ? t.project === k : t.assignee === k))
            .sort((a, b) => this.yesterday.has(b.key) - this.yesterday.has(a.key) || (rank[a.status0] ?? 9) - (rank[b.status0] ?? 9))
          const tasks = all.filter((t) => (!q || `${t.key} ${t.title} ${t.epic ?? ''}`.toLowerCase().includes(q)) && (!this.onlyTicked || this.ticked(t.key)))
          const mine = all.filter((t) => this.ticked(t.key))
          return {
            id: k,
            kind: byProject ? 'project' : 'person',
            label: byProject ? this.projectName(k) : this.person(k),
            tasks,
            total: all.length,
            picked: mine.length,
            plan: mine.reduce((s, t) => s + (Number(this.sheet[t.key].plan) || 0), 0),
            people: [...new Set(mine.map((t) => t.assignee))],
            // inside a person: one section per project, in the projects' order
            sections: byProject
              ? []
              : Object.keys(this.projects)
                  .map((pk) => {
                    const ts = tasks.filter((t) => t.project === pk)
                    const ticked = all.filter((t) => t.project === pk && this.ticked(t.key))
                    return {
                      project: pk,
                      tasks: ts,
                      total: all.filter((t) => t.project === pk).length,
                      picked: ticked.length,
                      plan: ticked.reduce((sum, t) => sum + (Number(this.sheet[t.key].plan) || 0), 0),
                    }
                  })
                  .filter((sec) => sec.tasks.length),
            carry: all.filter((t) => this.yesterday.has(t.key) && !this.ticked(t.key)),
          }
        })
        .filter((g) => g.total)
    },
    /** Spent against the task's estimate, for the progress bar. */
    progress(t) {
      const est = t.estimate ?? 0
      const spent = t.spent ?? 0
      return { est, spent, pct: est ? Math.min(100, (spent / est) * 100) : 0, over: est > 0 && spent > est }
    },
    /** Hours planned on the sheet for one person. */
    personPlan(p) {
      return Object.values(this.sheet).filter((r) => r.person === p).reduce((s, r) => s + (Number(r.plan) || 0), 0)
    },
    /** Change a task's status from the sheet (Undo in the toast). */
    setTaskStatus(t, value) {
      if (t.status === value) return
      const from = t.status
      t.status = value
      if (!this.touched.includes(t.key)) this.touched.push(t.key)
      this.emit('status', { key: t.key, status: value })
      window.toast?.({ title: `${t.key} moved to ${STATUS[value].label}`, tone: 'success', action: { label: 'Undo', run: () => (t.status = from) } })
    },
    /** Reassign a task; a ticked task's plan moves with it. */
    setAssignee(t, p) {
      if (t.assignee === p) return
      const from = t.assignee
      const move = (to) => {
        t.assignee = to
        if (this.ticked(t.key)) this.sheet = { ...this.sheet, [t.key]: { ...this.sheet[t.key], person: to } }
      }
      move(p)
      if (!this.touched.includes(t.key)) this.touched.push(t.key)
      this.sheetFolded[p] = false
      this.projFolded[`${p}:${t.project}`] = false
      this.flash = t.key
      this.$nextTick(() => document.getElementById(`sheet-row-${t.key}`)?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }))
      setTimeout(() => this.flash === t.key && (this.flash = null), 1800)
      this.emit('assign', { key: t.key, assignee: p })
      window.toast?.({ title: `${t.key} moved to ${this.first(p)}'s list`, message: t.title, tone: 'success', action: { label: 'Undo', run: () => move(from) } })
    },
    get sheetTotals() {
      const rows = Object.values(this.sheet)
      const people = new Set(rows.map((r) => r.person))
      const per = this.team.map((p) => rows.filter((r) => r.person === p).reduce((s, r) => s + (Number(r.plan) || 0), 0))
      return {
        tasks: rows.length,
        plan: rows.reduce((s, r) => s + (Number(r.plan) || 0), 0),
        people: people.size,
        team: this.team.length,
        over: per.filter((h) => h > this.target).length,
        waiting: this.team.filter((p) => !people.has(p)),
        missing: Object.entries(this.sheet)
          .filter(([, r]) => !hoursOk(r.plan) || !noteOk(r.note))
          .map(([k, r]) => ({ key: k, person: r.person, what: [!hoursOk(r.plan) && 'estimate', !noteOk(r.note) && 'note'].filter(Boolean).join(' and ') })),
      }
    },
    sheetHas(key) {
      return key in this.sheet
    },
    sheetBadH(key) {
      return this.sheetTried && this.ticked(key) && !hoursOk(this.sheet[key].plan)
    },
    sheetBadN(key) {
      return this.sheetTried && this.ticked(key) && !noteOk(this.sheet[key].note)
    },
    toggleTick(t) {
      if (this.ticked(t.key)) {
        const next = { ...this.sheet }
        delete next[t.key]
        this.sheet = next
        return
      }
      this.sheet = { ...this.sheet, [t.key]: { person: t.assignee, plan: '', note: '' } }
      this.$nextTick(() => document.getElementById(`sheet-plan-${t.key}`)?.focus())
    },
    tickCarry(g) {
      const next = { ...this.sheet }
      g.carry.forEach((t) => (next[t.key] = { person: t.assignee, plan: '', note: '' }))
      this.sheet = next
      this.$nextTick(() => document.getElementById(`sheet-plan-${g.carry[0]?.key}`)?.focus())
    },
    saveSheet() {
      const t = this.sheetTotals
      if (!t.tasks) return window.toast?.({ title: 'Tick at least one task first', tone: 'warning' })
      if (t.missing.length) {
        this.sheetTried = true
        const first = t.missing[0]
        this.sheetFolded[this.groupBy === 'project' ? this.task(first.key).project : first.person] = false
        this.projFolded[`${first.person}:${this.task(first.key).project}`] = false
        this.onlyTicked = false
        const field = hoursOk(this.sheet[first.key].plan) ? 'note' : 'plan'
        this.$nextTick(() => document.getElementById(`sheet-${field}-${first.key}`)?.focus())
        return
      }
      const before = this.days[0].entries
      this.days[0].entries = Object.entries(this.sheet).map(([key, r]) => {
        const old = before.find((e) => e.key === key)
        return { ...(old ?? {}), person: r.person, key, plan: Math.round(Number(r.plan) * 4) / 4, note: r.note.trim() }
      })
      const now = new Date().toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase()
      this.days[0].submitted = now
      this.reopenedFrom = null
      this.loadSheet()
      this.emit('submit', this.days[0])
      window.toast?.({ title: 'Scrum saved and shared', message: `${t.tasks} tasks · ${this.h(t.plan)} h planned`, tone: 'success' })
      window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    },
    cancelSheet() {
      // Editing a submitted scrum: leave without changes
      if (this.reopenedFrom) {
        this.days[0].submitted = this.reopenedFrom
        this.reopenedFrom = null
        this.loadSheet()
        return
      }
      if (!this.sheetDirty) return
      const keep = this.sheet
      this.sheet = JSON.parse(this.sheetSaved)
      this.sheetTried = false
      window.toast?.({ title: 'Changes discarded', tone: 'info', action: { label: 'Undo', run: () => (this.sheet = keep) } })
    },
    editPlan() {
      this.reopenedFrom = this.days[0].submitted
      this.days[0].submitted = null
      this.loadSheet()
    },

    /* ── Editing rows ───────────────────────────────────────────────── */
    emit(action, entry) {
      root.dispatchEvent(new CustomEvent('scrum-change', { detail: { action, entry }, bubbles: true }))
    },
    setStatus(e, value) {
      const t = this.tasks.find((x) => x.key === e.key)
      if (!t || t.status === value) return
      const from = t.status
      t.status = value
      this.emit('status', e)
      window.toast?.({ title: `${e.key} moved to ${STATUS[value].label}`, tone: 'success', action: { label: 'Undo', run: () => (t.status = from) } })
    },
    editNote(e) {
      this.noteFor = e
      this.draft = e.note ?? ''
      this.$nextTick(() => root.querySelector('.scrum-note-edit textarea')?.focus())
    },
    saveNote() {
      if (!this.noteFor) return
      this.noteFor.note = this.draft.trim()
      this.emit('note', this.noteFor)
      this.noteFor = null
    },
    remove(e) {
      const list = this.day.entries
      const i = list.indexOf(e)
      if (i < 0) return
      list.splice(i, 1)
      this.emit('remove', e)
      window.toast?.({ title: `${e.key} removed from today`, tone: 'info', action: { label: 'Undo', run: () => list.splice(i, 0, e) } })
    },

    /* ── Add task: open sprint tasks by person; ticking asks for the estimate and a note ── */
    onList(t) {
      return this.days[0]?.entries.some((e) => e.key === t.key && e.person === t.assignee)
    },
    get picked() {
      return Object.keys(this.picks)
    },
    isPicked(key) {
      return key in this.picks
    },
    picksHas(key) {
      return key in this.picks
    },
    pickBadH(key) {
      return this.pickTried && this.isPicked(key) && !hoursOk(this.picks[key]?.plan)
    },
    pickBadN(key) {
      return this.pickTried && this.isPicked(key) && !noteOk(this.picks[key]?.note)
    },
    get pickGroups() {
      const q = this.q.trim().toLowerCase()
      return this.team
        .map((p) => ({
          person: p,
          tasks: this.tasks.filter(
            (t) => t.sprint && t.status !== 'done' && t.assignee === p && (!q || `${t.key} ${t.title}`.toLowerCase().includes(q)),
          ),
        }))
        .filter((g) => g.tasks.length)
    },
    pickPlan(p) {
      return this.tasks.filter((t) => t.assignee === p && this.isPicked(t.key)).reduce((s, t) => s + (Number(this.picks[t.key].plan) || 0), 0)
    },
    openAdd(p = '') {
      Object.assign(this, { q: '', picks: {}, folded: {}, pickTried: false })
      if (p) this.team.forEach((x) => (this.folded[x] = x !== p))
      this.$dispatch('dialog:open', 'scrum-add')
    },
    togglePick(t) {
      if (this.isPicked(t.key)) {
        const next = { ...this.picks }
        delete next[t.key]
        this.picks = next
        return
      }
      this.picks = { ...this.picks, [t.key]: { plan: '', note: '' } }
      this.$nextTick(() => document.getElementById(`pick-plan-${t.key}`)?.focus())
    },
    addPicked() {
      const bad = this.picked.filter((k) => !hoursOk(this.picks[k].plan) || !noteOk(this.picks[k].note))
      if (bad.length) {
        this.pickTried = true
        const field = hoursOk(this.picks[bad[0]].plan) ? 'note' : 'plan'
        document.getElementById(`pick-${field}-${bad[0]}`)?.focus()
        return
      }
      const list = this.days[0].entries
      const added = this.tasks.filter((t) => this.isPicked(t.key) && !this.onList(t))
      added.forEach((t) => {
        const entry = { person: t.assignee, key: t.key, plan: Math.round(Number(this.picks[t.key].plan) * 4) / 4, note: this.picks[t.key].note.trim() }
        list.push(entry)
        this.emit('add', entry)
      })
      this.at = 0
      this.$dispatch('dialog:close', 'scrum-add')
      if (added.length)
        window.toast?.({
          title: `${added.length} ${added.length === 1 ? 'task' : 'tasks'} added to today`,
          message: this.isDraft ? 'Submit the scrum when everyone is planned.' : 'Hours fill in as work is logged.',
          tone: 'success',
          action: { label: 'Undo', run: () => added.forEach((t) => list.splice(list.findIndex((e) => e.key === t.key && e.person === t.assignee), 1)) },
        })
    },

    /* ── Share: copy a link to the day on screen ────────────────────── */
    get link() {
      const u = new URL(location.href)
      u.hash = ''
      u.searchParams.delete('state')
      if (this.isToday) u.searchParams.delete('day')
      else u.searchParams.set('day', this.day.date)
      return u.toString()
    },
    async share() {
      this.shareUrl = this.link
      try {
        await navigator.clipboard.writeText(this.shareUrl)
        window.toast?.({ title: 'Link copied', message: `Daily scrum · ${this.day.label}. Paste it in Talk or an email.`, tone: 'success' })
      } catch {
        // Clipboard blocked (http, permissions): show the link to copy by hand
        this.$dispatch('dialog:open', 'scrum-share')
        setTimeout(() => document.getElementById('scrum-share-url')?.select(), 250)
      }
    },
    async copyShare() {
      try {
        await navigator.clipboard.writeText(this.shareUrl)
        window.toast?.({ title: 'Link copied', tone: 'success' })
        this.$dispatch('dialog:close', 'scrum-share')
      } catch {
        document.getElementById('scrum-share-url')?.select()
        window.toast?.({ title: 'Press Ctrl+C to copy', message: 'The link is selected.', tone: 'info' })
      }
    },
  }
}
