/**
 * Time picker, powered by flatpickr's time-only mode (https://flatpickr.js.org).
 *   x-data="timepicker({ value: '09:00', step: 15, min: '06:00', max: '22:00', hour12: false })"
 * Up/Down (or the mouse wheel) change hours and minutes; the field also accepts a typed time.
 * Always submits 24-hour "HH:MM". Emits `time-change` with { value }.
 */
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

  async init() {
    const { default: flatpickr } = await import('flatpickr')
    // Inside a modal or drawer the page around it is inert, so the calendar must live inside the dialog.
    const host = this.$root.closest('.modal, .drawer, .popover')
    this.fp = flatpickr(this.$refs.input, {
      enableTime: true,
      noCalendar: true,
      dateFormat: 'H:i',
      altInput: true,
      altFormat: cfg.hour12 ? 'h:i K' : 'H:i',
      altInputClass: 'input',
      allowInput: true,
      disableMobile: true,
      ...(host && { appendTo: host }),
      time_24hr: !cfg.hour12,
      minuteIncrement: cfg.step ?? 15,
      defaultDate: this.value || null,
      minTime: cfg.min || null,
      maxTime: cfg.max || null,
      onOpen: (_, __, fp) => host && pinToViewport(fp),
      onReady: (_, __, fp) => {
        fp.calendarContainer.classList.add('bt-picker', 'bt-picker-time')
        const id = this.$refs.input.id
        this.$refs.input.removeAttribute('id')
        fp.altInput.id = id
        for (const a of ['aria-describedby', 'aria-invalid', 'required', 'placeholder']) {
          if (this.$refs.input.hasAttribute(a)) fp.altInput.setAttribute(a, this.$refs.input.getAttribute(a))
        }
      },
      onChange: (_, str) => {
        this.value = str
        this.$dispatch('time-change', { value: str })
      },
    })
  },

  destroy() {
    this.fp?.destroy()
  },
})
