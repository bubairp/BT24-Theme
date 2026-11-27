/**
 * App shell: the module rail and topbar around every app page.
 *   <body class="app" x-data="appShell" :data-rail="rail" :data-nav="navOpen && 'open'">
 *
 * rail      'expanded' | 'collapsed' (≥ 1024px). Saved per browser, so the choice follows the user between pages.
 *           Ctrl/⌘ B toggles it.
 * navOpen   the off-canvas rail below 1024px. Esc, the scrim, the close button and any nav link close it;
 *           focus returns to the menu button.
 * wide      true at ≥ 1024px (the rail sits in the page)
 * Ctrl/⌘ K  focuses the topbar search (an element with x-ref="search").
 * Current page: a rail link with aria-current="page" wins; otherwise the link whose file name matches the page's.
 *
 * railSection (patterns/rail-section): one accordion group of links.
 *   Expanded rail and mobile: the header opens and closes the group (remembered per browser); the group holding the
 *   current page opens by itself. Collapsed rail: the group is one icon; hover, click or Enter opens a flyout
 *   menu beside the rail (Esc, a click elsewhere or leaving it closes it).
 */
const KEY = 'bt24-rail'
const SECTIONS = 'bt24-rail-sections'
const wideQuery = () => window.matchMedia('(min-width: 64rem)')

export default (cfg = {}) => ({
  rail: cfg.rail ?? read(KEY) ?? 'expanded',
  navOpen: false,
  wide: wideQuery().matches,

  init() {
    // Mark the current page in the rail when the markup didn't (matches the link's file name to the page's).
    const links = [...this.$root.querySelectorAll('.app-nav .app-nav-link[href]')]
    if (!links.some((a) => a.getAttribute('aria-current') === 'page')) {
      const here = location.pathname.split('/').pop() || 'index.html'
      links.find((a) => a.getAttribute('href').split(/[?#]/)[0].split('/').pop() === here)?.setAttribute('aria-current', 'page')
    }
    this.$watch('rail', (v) => write(KEY, v))
    // Leaving the small layout with the drawer open must not leave the page inert.
    wideQuery().addEventListener('change', (e) => {
      this.wide = e.matches
      if (e.matches) this.closeNav(false)
    })
    window.addEventListener('keydown', (e) => {
      const mod = e.ctrlKey || e.metaKey
      if (mod && e.key.toLowerCase() === 'k' && this.$refs.search) {
        e.preventDefault()
        this.$refs.search.focus()
      }
      if (mod && e.key.toLowerCase() === 'b' && this.wide) {
        e.preventDefault()
        this.toggleRail()
      }
    })
  },

  /** The rail shows icons only (wide screen and collapsed) */
  get iconsOnly() {
    return this.wide && this.rail === 'collapsed'
  },

  toggleRail() {
    this.rail = this.rail === 'collapsed' ? 'expanded' : 'collapsed'
  },

  openNav() {
    this.navOpen = true
    const rail = this.$root.querySelector('.app-rail')
    this.$nextTick(() => (rail.querySelector('.app-nav [aria-current="page"]') ?? rail.querySelector('.app-nav a, .app-nav button'))?.focus())
  },

  closeNav(focus = true) {
    if (!this.navOpen) return
    this.navOpen = false
    // after the focus trap lets go, so it doesn't put focus back somewhere else
    const btn = this.$root.querySelector('.app-menu-btn')
    if (focus) setTimeout(() => btn?.focus(), 50)
  },
})

/** One accordion group in the rail (patterns/rail-section). */
export const railSection = (id) => ({
  id,
  open: false,
  fly: false,
  flyTop: 0,
  hasCurrent: false,
  _t: null,

  init() {
    this.hasCurrent = !!this.$root.querySelector('.app-sect-items [aria-current="page"]')
    const saved = readJSON(SECTIONS)
    this.open = this.hasCurrent || (saved[id] ?? true)
    this.$watch('iconsOnly', (v) => !v && this.closeFly())
  },

  /** Header click: accordion in the expanded rail, flyout in the icons-only rail */
  toggle() {
    if (this.iconsOnly) return this.fly ? this.closeFly() : this.openFly(true)
    this.open = !this.open
    const saved = readJSON(SECTIONS)
    saved[this.id] = this.open
    write(SECTIONS, JSON.stringify(saved))
  },

  get shown() {
    return this.iconsOnly ? this.fly : this.open
  },

  openFly(focusFirst = false) {
    if (!this.iconsOnly) return
    clearTimeout(this._t)
    const r = this.$refs.btn.getBoundingClientRect()
    const h = this.$refs.items.scrollHeight || 200
    // Inside a docs frame (contain: layout) the flyout is positioned against the frame, not the window.
    const frame = this.$root.closest('.app-frame')?.getBoundingClientRect()
    const bottom = frame ? frame.bottom : window.innerHeight
    this.flyTop = Math.max(8, Math.min(r.top - 6, bottom - h - 16)) - (frame ? frame.top : 0)
    this.fly = true
    // Close the other open flyouts
    window.dispatchEvent(new CustomEvent('rail-fly', { detail: this.id }))
    if (focusFirst) this.$nextTick(() => this.$refs.items.querySelector('a, button')?.focus())
  },

  closeFly(focusBtn = false) {
    clearTimeout(this._t)
    if (!this.fly) return
    this.fly = false
    if (focusBtn) this.$refs.btn.focus()
  },

  /** Hover: open at once, close after a short grace so the pointer can travel into the menu */
  enter() {
    if (this.iconsOnly && window.matchMedia('(hover: hover)').matches) this.openFly()
  },
  leave() {
    if (!this.fly) return
    clearTimeout(this._t)
    this._t = setTimeout(() => this.closeFly(), 220)
  },
})

function read(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function readJSON(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) || {}
  } catch {
    return {}
  }
}
function write(key, v) {
  try {
    localStorage.setItem(key, v)
  } catch {
    /* storage blocked */
  }
}
