/**
 * Modal and drawer share this behaviour; only the markup differs.
 *   <div x-data="dialog({ name: 'edit-employee', static: false })">
 *     <button @click="show">Open</button>
 *     <template x-teleport="body"> … x-show="open" x-trap.inert.noscroll="open" …
 *
 * name     lets any element open or close it: $dispatch('dialog:open', 'edit-employee')
 *          (also 'dialog:close'). Use it to toggle from one modal to another.
 * static   true → Esc and the backdrop don't close it (the dialog flinches instead);
 *          only its own buttons do. Use for unsaved work and required decisions.
 * Put x-ref="initial" on the element that should get focus first, e.g. Cancel in a
 * destructive confirmation, so Enter never confirms by accident.
 */
export default (cfg = {}) => ({
  open: cfg.open ?? false,
  name: cfg.name ?? null,
  static: cfg.static ?? false,
  flinch: false,

  init() {
    this.$watch('open', (isOpen) => {
      if (isOpen && this.$refs.initial) this.focusWhenVisible(this.$refs.initial)
    })
    if (this.name) {
      window.addEventListener('dialog:open', (e) => e.detail === this.name && this.show())
      window.addEventListener('dialog:close', (e) => (e.detail === this.name || e.detail === '*') && this.hide())
    }
  },

  show() {
    this.open = true
  },

  hide() {
    this.open = false
  },

  /** Esc and backdrop clicks go through here, so a static dialog can refuse them */
  dismiss() {
    if (!this.static) return this.hide()
    this.flinch = false
    requestAnimationFrame(() => (this.flinch = true))
    setTimeout(() => (this.flinch = false), 320)
  },

  /** Close this one and open another named dialog (toggle between modals) */
  swap(target) {
    this.hide()
    setTimeout(() => window.dispatchEvent(new CustomEvent('dialog:open', { detail: target })), 180)
  },

  // The dialog becomes visible a frame after `open` flips (x-show transition).
  focusWhenVisible(el, tries = 12) {
    if (el.offsetParent !== null) return el.focus()
    if (tries > 0) requestAnimationFrame(() => this.focusWhenVisible(el, tries - 1))
  },
})
