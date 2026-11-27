/**
 * Tooltip (WCAG 1.4.13: dismissable with Esc, hoverable, persistent while hovered or focused)
 *   <span class="tooltip-wrap" x-data="tooltip" data-text="Export as CSV" data-placement="top"> <button …> </span>
 * Use {{#> components/tooltip text="…"}}…{{/components/tooltip}} for the full markup.
 * The trigger gets aria-describedby automatically. Never put essential information only in a tooltip.
 */
let uid = 0

export default () => ({
  open: false,
  text: '',
  id: '',
  showTimer: null,
  hideTimer: null,

  init() {
    this.text = this.$el.dataset.text ?? ''
    this.id = `bt-tooltip-${++uid}`
    const trigger = this.$el.querySelector('button, a[href], input, select, textarea, [tabindex]')
    if (trigger) {
      const existing = trigger.getAttribute('aria-describedby')
      trigger.setAttribute('aria-describedby', existing ? `${existing} ${this.id}` : this.id)
    }
  },

  show(immediate = false) {
    clearTimeout(this.hideTimer)
    clearTimeout(this.showTimer)
    if (immediate) this.open = true
    else this.showTimer = setTimeout(() => (this.open = true), 400)
  },

  hide(immediate = false) {
    clearTimeout(this.showTimer)
    clearTimeout(this.hideTimer)
    if (immediate) this.open = false
    else this.hideTimer = setTimeout(() => (this.open = false), 120)
  },

  wrap: {
    '@mouseenter'() {
      this.show()
    },
    '@mouseleave'() {
      this.hide()
    },
    '@focusin'() {
      this.show(true)
    },
    '@focusout'() {
      this.hide(true)
    },
    '@keydown.escape.window'() {
      this.hide(true)
    },
  },

  bubble: {
    role: 'tooltip',
    ':id'() {
      return this.id
    },
    'x-show'() {
      return this.open
    },
    'x-text'() {
      return this.text
    },
  },
})
