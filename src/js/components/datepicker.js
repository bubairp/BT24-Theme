/**
 * Date picker and date range picker, powered by flatpickr (https://flatpickr.js.org).
 * The library is loaded only on pages that use a date or time picker.
 *
 *   x-data="datepicker({ value: '2026-11-28', min: '2026-11-01', disabledWeekdays: [5, 6] })"
 *   x-data="datepicker({ mode: 'range', start: '2026-12-14', end: '2026-12-18', months: 2, presets: true })"
 *
 * Config
 *   mode              'single' | 'range'
 *   value / start / end   ISO dates; submitted as name (single) or name_start + name_end (range)
 *   min / max         ISO limits
 *   disabledWeekdays  [0–6] (0 = Sunday), e.g. [5, 6] for a Friday–Saturday weekend
 *   disabledDates     ['2026-12-16', …] public holidays
 *   weekStart         0 = Sunday … 6 = Saturday
 *   months            calendars side by side (collapses to 1 below 640px)
 *   presets           true → range shortcuts (Today, Last 7 days, This month…, Custom range);
 *                     the matching shortcut shows as pressed, otherwise Custom range does
 * People can type a date ("28 Nov 2026" or "2026-11-28"); it shows as "28 Nov 2026".
 * Emits `date-change` with { value } or { start, end }. Resetting the form restores the starting dates.
 */
const pad = (n) => String(n).padStart(2, '0')
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)

const PRESETS = [
  ['Today', (t) => [t, t]],
  ['Yesterday', (t) => [addDays(t, -1), addDays(t, -1)]],
  ['Last 7 days', (t) => [addDays(t, -6), t]],
  ['Last 30 days', (t) => [addDays(t, -29), t]],
  ['This month', (t) => [new Date(t.getFullYear(), t.getMonth(), 1), new Date(t.getFullYear(), t.getMonth() + 1, 0)]],
  ['Last month', (t) => [new Date(t.getFullYear(), t.getMonth() - 1, 1), new Date(t.getFullYear(), t.getMonth(), 0)]],
]

/** flatpickr positions in page coordinates; inside a dialog the calendar is fixed, so convert. */
function pinToViewport(fp) {
  const c = fp.calendarContainer
  c.style.position = 'fixed'
  c.style.top = `${parseFloat(c.style.top) - window.scrollY}px`
  if (c.style.left && c.style.left !== 'auto') c.style.left = `${parseFloat(c.style.left) - window.scrollX}px`
}

export default (cfg = {}) => ({
  fp: null,
  value: cfg.value ?? '',
  start: cfg.start ?? '',
  end: cfg.end ?? '',
  workingDays: 0,
  blocked: () => false,

  /** Days from a to b inclusive that are not weekends or holidays */
  countWorkingDays(a, b) {
    if (!a || !b) return 0
    let n = 0
    for (let d = new Date(a); d <= b; d = addDays(d, 1)) if (!this.blocked(d)) n++
    return n
  },

  async init() {
    const { default: flatpickr } = await import('flatpickr')
    // Inside a modal or drawer the page around it is inert, so the calendar must live inside the dialog.
    const host = this.$root.closest('.modal, .drawer, .popover')
    const range = cfg.mode === 'range'
    const narrow = window.matchMedia('(max-width: 39.99rem)').matches
    const weekdays = cfg.disabledWeekdays ?? []
    const holidays = cfg.disabledDates ?? []
    const blocked = (d) => weekdays.includes(d.getDay()) || holidays.includes(iso(d))
    this.blocked = blocked

    // Single date: weekends/holidays are disabled outright.
    // Range: flatpickr won't let a range cross a disabled date, which would trap a leave
    // request inside one week. So in range mode they are only marked (struck through, not
    // choosable as the first or last day), the range may span them, and workingDays
    // counts the days that are not blocked.

    this.fp = flatpickr(this.$refs.input, {
      mode: range ? 'range' : 'single',
      dateFormat: 'Y-m-d',
      altInput: true,
      altFormat: 'j M Y',
      altInputClass: 'input',
      allowInput: true,
      disableMobile: true,
      ...(host && { appendTo: host }),
      defaultDate: range ? [this.start, this.end].filter(Boolean) : this.value || null,
      minDate: cfg.min || null,
      maxDate: cfg.max || null,
      showMonths: narrow ? 1 : (cfg.months ?? 1),
      locale: { firstDayOfWeek: cfg.weekStart ?? 0, rangeSeparator: ' – ' },
      monthSelectorType: 'static',
      prevArrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>',
      nextArrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
      disable: !range && (weekdays.length || holidays.length) ? [blocked] : [],
      onDayCreate: range
        ? (_, __, fp, day) => {
            if (!blocked(day.dateObj)) return
            day.classList.add('is-blocked')
            day.setAttribute('aria-disabled', 'true')
            day.setAttribute('aria-label', `${day.getAttribute('aria-label')}, not a working day`)
          }
        : undefined,
      onOpen: (_, __, fp) => {
        if (host) pinToViewport(fp)
        if (range && cfg.presets) requestAnimationFrame(() => this.markPreset(fp.selectedDates))
      },
      onReady: (_, __, fp) => {
        fp.calendarContainer.classList.add('bt-picker')
        // The visible (alt) input carries the field's id, so <label for> keeps working.
        const id = this.$refs.input.id
        this.$refs.input.removeAttribute('id')
        fp.altInput.id = id
        for (const a of ['aria-describedby', 'aria-invalid', 'required', 'placeholder']) {
          if (this.$refs.input.hasAttribute(a)) fp.altInput.setAttribute(a, this.$refs.input.getAttribute(a))
        }
        if (range && cfg.presets) this.addPresets(fp)
        if (range) this.workingDays = this.countWorkingDays(fp.selectedDates[0], fp.selectedDates[1])
      },
      onChange: (dates, _, fp) => {
        if (range) {
          // A blocked day can sit inside the range but can't be its first or last day.
          if (dates.some(blocked)) {
            const keep = dates.filter((d) => !blocked(d))
            fp.setDate(keep, false)
            dates = keep
          }
          this.start = dates[0] ? iso(dates[0]) : ''
          this.end = dates[1] ? iso(dates[1]) : ''
          this.workingDays = this.countWorkingDays(dates[0], dates[1])
          this.markPreset(dates)
          if (!dates.length || dates.length === 2) this.$dispatch('date-change', { start: this.start, end: this.end, workingDays: this.workingDays })
        } else {
          this.value = dates[0] ? iso(dates[0]) : ''
          this.$dispatch('date-change', { value: this.value })
        }
      },
    })
    // A form reset puts the picker back to the dates it started with (the hidden input alone would not).
    const initial = range ? [cfg.start, cfg.end].filter(Boolean) : cfg.value || null
    this.$refs.input.form?.addEventListener('reset', () => requestAnimationFrame(() => this.fp?.setDate(initial, true)))
  },

  addPresets(fp) {
    const box = document.createElement('div')
    box.className = 'bt-picker-presets'
    box.setAttribute('role', 'group')
    box.setAttribute('aria-label', 'Quick ranges')
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const buttons = []
    const add = (label, onClick, cls) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.textContent = label
      b.setAttribute('aria-pressed', 'false')
      if (cls) b.className = cls
      b.addEventListener('click', onClick)
      box.append(b)
      buttons.push(b)
      return b
    }
    for (const [label, make] of PRESETS) {
      add(label, () => {
        fp.setDate(make(today), true)
        fp.close()
      }).dataset.range = make(today).map(iso).join('/')
    }
    // "Custom range" is pressed whenever the dates don't match a preset; choosing it hands focus to the calendar.
    add('Custom range', () => {
      const day = fp.calendarContainer.querySelector('.flatpickr-day.selected, .flatpickr-day.today, .flatpickr-day:not(.hidden)')
      day?.focus()
    }, 'bt-picker-custom')

    this.markPreset = (dates) => {
      const key = dates.length === 2 ? dates.map(iso).join('/') : ''
      const match = buttons.find((b) => b.dataset.range && b.dataset.range === key)
      for (const b of buttons) b.setAttribute('aria-pressed', String(match ? b === match : b.classList.contains('bt-picker-custom') && dates.length > 0))
      // On phones the presets are one scrolling row: keep the pressed one in view.
      const on = box.querySelector('[aria-pressed="true"]')
      if (on && box.scrollWidth > box.clientWidth) box.scrollLeft = on.offsetLeft - 8
    }
    this.markPreset(fp.selectedDates)
    fp.calendarContainer.prepend(box)
    fp.calendarContainer.classList.add('has-presets')
  },

  markPreset: () => {},

  clear() {
    this.fp?.clear()
  },

  destroy() {
    this.fp?.destroy()
  },
})
