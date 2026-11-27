/**
 * Navbar: below 1024px the links collapse behind a menu button.
 *   <nav class="navbar" x-data="navbar"> … <button class="btn btn-ghost btn-icon navbar-toggle" x-bind="toggle">
 *     <div class="navbar-collapse" x-bind="collapse"> … </div>
 * Esc closes the menu and returns focus to the button.
 */
let uid = 0

export default () => ({
  open: false,
  nid: '',

  init() {
    this.nid = `navbar-${++uid}`
  },

  toggle: {
    type: 'button',
    'x-ref': 'toggle',
    ':aria-expanded'() {
      return String(this.open)
    },
    ':aria-controls'() {
      return this.nid
    },
    ':aria-label'() {
      return this.open ? 'Close menu' : 'Open menu'
    },
    '@click'() {
      this.open = !this.open
    },
  },

  collapse: {
    ':id'() {
      return this.nid
    },
    ':class'() {
      return this.open && 'is-open'
    },
    '@keydown.escape'() {
      this.open = false
      this.$refs.toggle?.focus()
    },
  },
})
