/**
 * Styleguide-only helpers (pages/styleguide.html).
 * Loaded before main.js, so these register on `alpine:init` before Alpine starts.
 *
 * Every swatch value and contrast ratio on the page is measured from the
 * browser's computed colours, so the numbers stay true when the theme,
 * module or tokens change.
 */
import '../styles/styleguide.css'
import { initCodePanels } from './code-panels'

/* ── Colour maths ───────────────────────────────────────────────────────── */
const clamp01 = (v) => Math.min(1, Math.max(0, v))
const toLinear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
const toGamma = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)

function oklchToSrgb(L, C, H) {
  const h = (H * Math.PI) / 180
  const a = C * Math.cos(h)
  const b = C * Math.sin(h)
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((v) => clamp01(toGamma(clamp01(v))))
}

/** Parse a computed CSS colour into gamma-encoded sRGB [0..1]. */
function parseColor(str) {
  const nums = (s) => s.match(/-?[\d.]+%?|none/g).map((n) => (n === 'none' ? 0 : n.endsWith('%') ? parseFloat(n) / 100 : parseFloat(n)))
  let m
  if ((m = str.match(/^rgba?\(([^)]+)\)/))) return nums(m[1]).slice(0, 3).map((v) => v / 255)
  if ((m = str.match(/^color\(srgb ([^)]+)\)/))) return nums(m[1]).slice(0, 3)
  if ((m = str.match(/^oklch\(([^)]+)\)/))) {
    const [L, C, H] = nums(m[1])
    return oklchToSrgb(L, C, H)
  }
  return null
}

const luminance = (rgb) => {
  const [r, g, b] = rgb.map(toLinear)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const ratio = (a, b) => {
  const x = luminance(a)
  const y = luminance(b)
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}
const toHex = (rgb) => '#' + rgb.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase()

/** Resolve a CSS custom property to sRGB in the context of `el` (so data-module wrappers apply). */
function resolveVar(el, name) {
  const probe = document.createElement('span')
  probe.style.cssText = `position:absolute;visibility:hidden;color:var(${name})`
  el.appendChild(probe)
  const rgb = parseColor(getComputedStyle(probe).color)
  probe.remove()
  return rgb
}

const onThemeChange = (fn) => {
  window.addEventListener('ds:apply', fn)
  return () => window.removeEventListener('ds:apply', fn)
}

/* ── Alpine components ──────────────────────────────────────────────────── */
document.addEventListener('alpine:init', () => {
  const Alpine = window.Alpine

  /** Live hex of a token: <code x-data="token('--ds-accent')" x-text="hex"></code> */
  Alpine.data('token', (name) => ({
    hex: '',
    init() {
      const update = () => {
        const rgb = resolveVar(this.$el.parentElement ?? this.$el, name)
        this.hex = rgb ? toHex(rgb) : '?'
      }
      this.$nextTick(update)
      this._off = onThemeChange(() => this.$nextTick(update))
    },
    destroy() {
      this._off?.()
    },
  }))

  /** Live WCAG contrast: <span x-data="contrast('--ds-ink','--ds-surface')">…</span> */
  Alpine.data('contrast', (fg, bg, min = 4.5) => ({
    value: 0,
    min,
    get pass() {
      return this.value >= this.min
    },
    get text() {
      return this.value ? `${this.value.toFixed(2)}:1` : '…'
    },
    init() {
      const update = () => {
        const a = resolveVar(this.$el, fg)
        const b = resolveVar(this.$el, bg)
        this.value = a && b ? ratio(a, b) : 0
      }
      this.$nextTick(update)
      this._off = onThemeChange(() => this.$nextTick(update))
    },
    destroy() {
      this._off?.()
    },
  }))

  /** Current breakpoint name and viewport width */
  Alpine.data('breakpoint', () => ({
    width: 0,
    get name() {
      const w = this.width
      if (w >= 1536) return '2xl'
      if (w >= 1280) return 'xl'
      if (w >= 1024) return 'lg'
      if (w >= 768) return 'md'
      if (w >= 640) return 'sm'
      return 'base'
    },
    init() {
      const set = () => (this.width = window.innerWidth)
      set()
      window.addEventListener('resize', set, { passive: true })
    },
  }))

  /** Replay a CSS transition: toggles `on` to move a marker along a track */
  Alpine.data('motionDemo', () => ({
    on: false,
    play() {
      this.on = !this.on
    },
  }))

  /** Replay the revision-mark draw-in inside this element */
  Alpine.data('revReplay', () => ({
    replay() {
      this.$root.querySelectorAll('.rev-mark').forEach((m) => {
        m.classList.remove('is-new')
        void m.offsetWidth // restart the animation
        m.classList.add('is-new')
      })
    },
  }))

  /** Highlight the rail link for the section in view */
  /* Docs sidebar: collapsible groups (the current page's group opens), the link for the section in view is
     highlighted and kept in view, and a finder filters every link ("/" focuses it, Enter opens the first match). */
  Alpine.data('scrollSpy', () => ({
    active: '',
    q: '',
    matches: true,
    open: {},
    hits: {},
    page: location.pathname.split('/').pop() || 'index.html',

    init() {
      const nav = this.$refs.nav
      const KEY = 'bt24-docs-groups'
      let saved = {}
      try { saved = JSON.parse(sessionStorage.getItem(KEY)) || {} } catch { /* storage blocked */ }
      // The sidebar as it was when a link was clicked on the previous page: open groups and scroll position.
      let kept = null
      try { kept = JSON.parse(sessionStorage.getItem('bt24-docs-nav')); sessionStorage.removeItem('bt24-docs-nav') } catch { /* ignore */ }
      const open = {}
      for (const sec of nav.querySelectorAll('.sg-nav-sect')) {
        const g = sec.dataset.group
        const here = [...sec.querySelectorAll('a')].some((a) => this.onPage(a))
        if (here) sec.dataset.here = ''
        open[g] = here || (kept?.open?.[g] ?? saved[g] ?? false)
      }
      this.open = open
      this.kept = kept
      // Remember the sidebar when a link in it is clicked, so the next page opens it in the same place.
      nav.addEventListener('click', (e) => {
        const a = e.target.closest('a[href]')
        if (!a) return
        const g = a.closest('.sg-nav-sect')?.dataset.group
        try { sessionStorage.setItem('bt24-docs-nav', JSON.stringify({ top: nav.scrollTop, open: { ...this.open, ...(g ? { [g]: true } : {}) } })) } catch { /* ignore */ }
      })
      this.save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(this.open)) } catch { /* ignore */ } }

      // The section in view: start from the URL hash (or the first linked section), then follow scrolling.
      const linked = [...nav.querySelectorAll('a[href*="#"]')].filter((a) => this.onPage(a)).map((a) => a.hash.slice(1))
      const fromHash = decodeURIComponent(location.hash.slice(1))
      this.active = linked.includes(fromHash) ? fromHash : linked[0] ?? ''
      const sections = linked.map((id) => document.getElementById(id)).filter(Boolean)
      const io = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && (this.active = e.target.id)), { rootMargin: '-20% 0px -70% 0px' })
      sections.forEach((s) => io.observe(s))
      window.addEventListener('scroll', () => {
        const el = document.documentElement
        if (sections.length && el.scrollTop + el.clientHeight >= el.scrollHeight - 2) this.active = sections.at(-1).id
      }, { passive: true })
      window.addEventListener('hashchange', () => {
        const id = decodeURIComponent(location.hash.slice(1))
        if (linked.includes(id)) this.active = id
      })

      this.$watch('active', () => this.reveal())
      const place = () => {
        if (this.kept && Number.isFinite(this.kept.top)) nav.scrollTop = this.kept.top
        this.reveal(this.kept ? 'nearest' : 'center')
      }
      this.$nextTick(() => requestAnimationFrame(place))
      // fonts and icons can shift the list after first paint: place it again once everything has loaded
      if (document.readyState !== 'complete') window.addEventListener('load', place, { once: true })

      // "/" focuses the finder (and opens the sidebar on small screens)
      window.addEventListener('keydown', (e) => {
        if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input, textarea, select, [contenteditable]')) return
        e.preventDefault()
        this.$store.ui.sidebarOpen = true
        this.$nextTick(() => this.$refs.find.focus())
      })
    },

    onPage(a) {
      return a.pathname.split('/').pop() === this.page
    },
    isActive(a) {
      return this.onPage(a) && a.hash.slice(1) === this.active ? 'true' : null
    },
    isOpen(g) {
      return this.q ? !!this.hits[g] : !!this.open[g]
    },
    toggle(g) {
      if (this.q) return
      this.open = { ...this.open, [g]: !this.open[g] }
      this.save()
    },

    /** Keep the active link visible in the sidebar (only the sidebar scrolls, never the page). */
    reveal(mode = 'nearest') {
      const nav = this.$refs.nav
      const link = [...nav.querySelectorAll('a')].find((a) => this.onPage(a) && a.hash.slice(1) === this.active)
      if (!link) return
      const g = link.closest('.sg-nav-sect')?.dataset.group
      if (g && !this.open[g] && !this.q) this.open = { ...this.open, [g]: true }
      requestAnimationFrame(() => {
        const n = nav.getBoundingClientRect()
        const r = link.getBoundingClientRect()
        const pad = 40
        const inView = r.top >= n.top + pad && r.bottom <= n.bottom - pad
        if (inView) return // already visible: leave the sidebar where the user put it
        // nearest: the smallest scroll that brings it into view · center: a fresh visit puts it in the middle
        const top = mode === 'center'
          ? nav.scrollTop + (r.top - n.top) - n.height / 2 + r.height / 2
          : r.top < n.top + pad ? nav.scrollTop - (n.top + pad - r.top) : nav.scrollTop + (r.bottom - (n.bottom - pad))
        nav.scrollTop = Math.max(0, top) // instant: a smooth scroll gets cut short when the section changes quickly
      })
    },

    /** Finder: every word must appear in the link text or its group name. */
    filter() {
      const words = this.q.toLowerCase().trim().split(/\s+/).filter(Boolean)
      const nav = this.$refs.nav
      const hits = {}
      let any = false
      for (const a of nav.querySelectorAll('a, .is-soon')) {
        const sec = a.closest('.sg-nav-sect')
        const text = `${a.textContent} ${sec?.querySelector('.sg-nav-group')?.textContent ?? ''}`.toLowerCase()
        const ok = !words.length || words.every((w) => text.includes(w))
        a.hidden = !ok
        if (ok && sec) hits[sec.dataset.group] = true
        if (ok) any = true
      }
      for (const sec of nav.querySelectorAll('.sg-nav-sect')) sec.hidden = !!words.length && !hits[sec.dataset.group]
      this.hits = hits
      this.matches = any
      if (!words.length) this.$nextTick(() => this.reveal())
      else nav.scrollTop = 0
    },
    go() {
      const first = [...this.$refs.nav.querySelectorAll('a')].find((a) => !a.hidden && !a.closest('[hidden]'))
      if (first) location.href = first.href
    },
  }))

  Alpine.store('sg', { grid: false })
})

// Code panels under every example: built now, before Alpine changes the markup.
initCodePanels()

// Tell main.js this page's components are registered (it waits for this on pages with a page script).
window.__bt24PageReady = true
window.dispatchEvent(new Event('bt24:page-ready'))
