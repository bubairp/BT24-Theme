/**
 * Calendar, powered by FullCalendar 6 (loaded on demand). Our own toolbar (title, previous/next, Today, view
 * switch) sits above FullCalendar; events come from JSON, a URL or a function.
 *
 *   {{#> components/calendar id="leave" title="Team leave" opts="view: 'month', date: '2026-11-26'"}}
 *     <script type="application/json">{ "types": {…}, "holidays": […], "events": […] }</script>
 *   {{/components/calendar}}
 *
 * Config (opts, or the JSON):
 *   view      month | week | day | list (default month) · views: which switch buttons to show (default month, week, list)
 *   date      the date to open on (default today) · weekStart 0–6 (0 = Sunday, default) · weekend [5, 6] (shaded)
 *   types     { leave: { label: 'Annual leave', slot: 1 } } → colour from the chart palette (slot 1–6), or
 *             { tone: 'accent' | 'success' | 'warning' | 'danger' | 'neutral' }. Shown as the legend.
 *   events    [{ id, title, start, end, allDay, type, … }]  (FullCalendar event objects; extra fields stay in extendedProps)
 *   holidays  [{ date: '2026-12-16', title: 'Victory Day' }] → hatched all-day background
 *   offDays   ['2026-11-14', …] single days off that aren't weekly (2nd/4th Saturdays): shaded like the weekend
 *   statuses  { pending: 'Pending', partial: 'Partly approved', approved: 'Approved' }: an event's `status` draws it
 *             outlined (pending), half-filled (partial) or filled (approved, and events without a status); shown in the legend
 *   url       a JSON feed (GET ?start=…&end=…) · fetch: 'fnName' → window[fnName]({ start, end }) returns events
 *   editable  drag and resize events · selectable  drag across days or times to create
 *   hours     ['07:00', '21:00'] visible hours in week and day views
 *   mobileView view used below 640px (default 'list'; false keeps the chosen view)
 *   fc        raw FullCalendar options, merged last
 * Events: event-open { event } · calendar-select { start, end, allDay } · event-change { event, oldEvent, revert() } ·
 *         dates-change { start, end, view }
 * The FullCalendar API is on the element: Alpine.$data(el).api()
 */
const VIEWS = { month: 'dayGridMonth', week: 'timeGridWeek', day: 'timeGridDay', list: 'listWeek' }
const NAMES = Object.fromEntries(Object.entries(VIEWS).map(([k, v]) => [v, k]))

export default (cfg = {}) => {
  let cal = null
  let root = null

  return {
    title: '',
    view: cfg.view ?? 'month',
    views: cfg.views ?? ['month', 'week', 'list'],
    loading: true,
    error: '',
    legend: [],
    hasHolidays: false,
    statusLegend: [],
    hasOffDays: false,
    isToday: true,

    api: () => cal,

    async init() {
      root = this.$root
      const json = (() => {
        const el = root.querySelector('script[type="application/json"]')
        return el ? JSON.parse(el.textContent) : {}
      })()
      const types = cfg.types ?? json.types ?? {}
      this.legend = Object.entries(types).map(([key, t]) => ({ key, label: t.label ?? key, cls: classFor(t) }))
      const weekend = cfg.weekend ?? json.weekend ?? [5, 6]
      const holidays = cfg.holidays ?? json.holidays ?? []
      this.hasHolidays = holidays.length > 0
      const statuses = cfg.statuses ?? json.statuses ?? {}
      this.statusLegend = Object.entries(statuses).map(([key, label]) => ({ key, label }))
      const hours = cfg.hours ?? ['07:00', '21:00']

      const { Calendar } = await import('../vendor/fullcalendar.js')

      const small = window.matchMedia('(max-width: 39.99rem)').matches
      if (small && cfg.mobileView !== false) this.view = cfg.mobileView ?? 'list'

      const sources = []
      const events = cfg.events ?? json.events
      if (events) sources.push({ id: 'events', events })
      if (cfg.url) sources.push({ id: 'url', url: cfg.url, failure: () => this.fail() })
      if (cfg.fetch) {
        sources.push({
          id: 'fetch',
          events: (info, ok, bad) => Promise.resolve(window[cfg.fetch]({ start: info.startStr, end: info.endStr })).then(ok, (e) => { this.fail(); bad(e) }),
        })
      }
      const offDays = cfg.offDays ?? json.offDays ?? []
      this.hasOffDays = offDays.length > 0
      if (offDays.length) {
        sources.push({ id: 'offdays', events: offDays.map((d) => ({ start: d, allDay: true, display: 'background', classNames: ['cal-offday'] })) })
      }
      if (holidays.length) {
        sources.push({
          id: 'holidays',
          events: holidays.map((h) => ({ start: h.date, end: h.end, title: h.title, allDay: true, display: 'background', classNames: ['cal-holiday'], extendedProps: { holiday: true } })),
        })
      }

      cal = new Calendar(this.$refs.cal, {
        initialView: VIEWS[this.view] ?? this.view,
        initialDate: cfg.date,
        firstDay: cfg.weekStart ?? 0,
        headerToolbar: false,
        slotMinTime: `${hours[0]}:00`,
        slotMaxTime: `${hours[1]}:00`,
        editable: !!cfg.editable,
        selectable: !!cfg.selectable,
        selectMirror: true,
        eventSources: sources,
        eventClassNames: (arg) => {
          if (arg.event.display === 'background') return []
          const t = types[arg.event.extendedProps.type]
          const st = arg.event.extendedProps.status
          return ['cal-ev', t ? classFor(t) : 'cal-tone-accent', ...(st ? [`cal-st-${st}`] : [])]
        },
        dayCellClassNames: (arg) => (weekend.includes(arg.date.getDay()) ? ['cal-weekend'] : []),
        dayHeaderClassNames: (arg) => (weekend.includes(arg.date.getDay()) ? ['cal-weekend'] : []),
        eventDidMount: (arg) => {
          // A readable name for screen readers: title, time, and the type's label
          const t = types[arg.event.extendedProps.type]
          const st = statuses[arg.event.extendedProps.status]
          if (t && arg.event.display !== 'background') arg.el.setAttribute('aria-label', `${arg.event.title}, ${t.label ?? arg.event.extendedProps.type}${st ? `, ${st}` : ''}, ${when(arg.event)}`)
        },
        datesSet: (arg) => {
          this.title = arg.view.title
          this.view = NAMES[arg.view.type] ?? arg.view.type
          const now = new Date()
          this.isToday = now >= arg.view.currentStart && now < arg.view.currentEnd
          emit('dates-change', { start: arg.start, end: arg.end, view: this.view })
        },
        loading: (busy) => {
          this.loading = busy
          if (busy) this.error = ''
        },
        eventClick: (arg) => {
          if (arg.event.display === 'background') return
          arg.jsEvent.preventDefault()
          emit('event-open', { event: plain(arg.event) })
        },
        select: (arg) => emit('calendar-select', { start: arg.startStr, end: arg.endStr, allDay: arg.allDay }),
        eventChange: (arg) => emit('event-change', { event: plain(arg.event), oldEvent: plain(arg.oldEvent), revert: arg.revert }),
        ...cfg.fc,
      })
      cal.render()
      this.loading = false

      // The calendar follows its container (rail collapse, panels opening), not just the window.
      this._ro = new ResizeObserver(() => cal?.updateSize())
      this._ro.observe(root)
    },

    prev() {
      cal?.prev()
    },
    next() {
      cal?.next()
    },
    today() {
      cal?.today()
    },
    setView(v) {
      cal?.changeView(VIEWS[v] ?? v)
    },
    fail() {
      this.error = cfg.errorText ?? "Couldn't load the calendar. Check your connection and try again."
    },
    retry() {
      this.error = ''
      cal?.refetchEvents()
    },
    label(v) {
      return { month: 'Month', week: 'Week', day: 'Day', list: 'List' }[v] ?? v
    },

    destroy() {
      this._ro?.disconnect()
      cal?.destroy()
    },
  }

  function emit(name, detail) {
    root?.dispatchEvent(new CustomEvent(name, { detail, bubbles: true }))
  }
}

function classFor(t) {
  if (t.slot) return `cal-slot-${t.slot}`
  return `cal-tone-${t.tone ?? 'accent'}`
}

function plain(e) {
  if (!e) return null
  return { id: e.id, title: e.title, start: e.startStr, end: e.endStr, allDay: e.allDay, ...e.extendedProps }
}

function when(e) {
  const d = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
  const t = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })
  if (e.allDay) {
    const end = e.end ? new Date(e.end.getTime() - 864e5) : null
    return end && end > e.start ? `${d.format(e.start)} to ${d.format(end)}` : d.format(e.start)
  }
  return `${d.format(e.start)}, ${t.format(e.start)}${e.end ? `–${t.format(e.end)}` : ''}`
}
