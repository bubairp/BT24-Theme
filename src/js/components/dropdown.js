/**
 * Dropdown menu
 *   <div class="relative" x-data="dropdown">
 *     <button class="btn btn-secondary" x-bind="trigger">Actions</button>
 *     <div class="menu" x-bind="menu" x-cloak>
 *       <button class="menu-item" role="menuitem">Edit</button>
 *     </div>
 *   </div>
 * Keyboard: Enter/Space/Down opens, Up/Down moves, Home/End jump, Esc closes and returns focus.
 * Items may be role="menuitem", "menuitemcheckbox" or "menuitemradio" (with aria-checked).
 */
export default () => ({
  open: false,

  toggle() {
    this.open ? this.close() : this.show()
  },

  show(focusFirst = false) {
    this.open = true
    if (focusFirst) this.focusWhenVisible(() => this.items()[0])
  },

  // x-show reveals the menu a frame after `open` flips (transition start), so
  // wait until the target can actually take focus. Gives up after ~10 frames.
  focusWhenVisible(getEl, tries = 10) {
    const el = getEl()
    if (el && el.offsetParent !== null) return el.focus()
    if (tries > 0) requestAnimationFrame(() => this.focusWhenVisible(getEl, tries - 1))
  },

  close(returnFocus = false) {
    if (!this.open) return
    this.open = false
    if (returnFocus) this.$refs.trigger?.focus()
  },

  items() {
    return [...(this.$refs.menu?.querySelectorAll('[role^="menuitem"]:not([disabled]):not([aria-disabled="true"])') ?? [])]
  },

  move(step) {
    const items = this.items()
    if (!items.length) return
    const i = items.indexOf(document.activeElement)
    items[(i + step + items.length) % items.length].focus()
  },

  trigger: {
    'x-ref': 'trigger',
    type: 'button',
    'aria-haspopup': 'menu',
    ':aria-expanded'() {
      return String(this.open)
    },
    '@click'() {
      this.toggle()
    },
    '@keydown.down.prevent'() {
      this.show(true)
    },
    '@keydown.up.prevent'() {
      this.open = true
      this.focusWhenVisible(() => this.items().at(-1))
    },
    '@keydown.escape'() {
      this.close()
    },
  },

  menu: {
    'x-ref': 'menu',
    role: 'menu',
    'x-show'() {
      return this.open
    },
    'x-transition:enter': 'ds-enter-fast',
    'x-transition:enter-start': 'ds-pop',
    'x-transition:enter-end': 'ds-shown',
    'x-transition:leave': 'ds-leave-fast',
    'x-transition:leave-start': 'ds-shown',
    'x-transition:leave-end': 'ds-fade',
    '@click.outside'() {
      this.close()
    },
    // Choosing an item closes the menu (checkbox items stay open for several picks)
    '@click'(e) {
      const item = e.target.closest('[role="menuitem"], [role="menuitemradio"]')
      if (item && !item.disabled) this.close()
    },
    '@keydown.escape.prevent.stop'() {
      this.close(true)
    },
    '@keydown.down.prevent'() {
      this.move(1)
    },
    '@keydown.up.prevent'() {
      this.move(-1)
    },
    '@keydown.home.prevent'() {
      this.items()[0]?.focus()
    },
    '@keydown.end.prevent'() {
      this.items().at(-1)?.focus()
    },
    '@keydown.tab'() {
      this.close()
    },
  },
})
