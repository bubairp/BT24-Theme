/**
 * Popover: a small non-modal panel anchored to a trigger (click to open).
 *   <div class="popover-wrap" x-data="popover"> <button x-bind="trigger">…</button>
 *     <div class="popover" x-bind="panel">…</div> </div>
 * Esc or a click outside closes it and returns focus to the trigger.
 * Also the base for the date, time and colour pickers.
 */
let uid = 0

export default () => ({
  open: false,
  pid: '',

  init() {
    this.pid = `popover-${++uid}`
  },

  toggle() {
    this.open ? this.close() : this.show()
  },

  show() {
    this.open = true
  },

  close(returnFocus = false) {
    if (!this.open) return
    this.open = false
    if (returnFocus) this.$refs.trigger?.focus()
  },

  trigger: {
    'x-ref': 'trigger',
    type: 'button',
    'aria-haspopup': 'dialog',
    ':aria-expanded'() {
      return String(this.open)
    },
    ':aria-controls'() {
      return this.pid
    },
    '@click'() {
      this.toggle()
    },
  },

  panel: {
    role: 'dialog',
    ':id'() {
      return this.pid
    },
    'x-show'() {
      return this.open
    },
    '@click.outside'(e) {
      if (!this.$refs.trigger?.contains(e.target)) this.close()
    },
    '@keydown.escape.prevent.stop'() {
      this.close(true)
    },
    'x-transition:enter': 'ds-enter-fast',
    'x-transition:enter-start': 'ds-pop',
    'x-transition:enter-end': 'ds-shown',
    'x-transition:leave': 'ds-leave-fast',
    'x-transition:leave-start': 'ds-shown',
    'x-transition:leave-end': 'ds-fade',
  },
})
