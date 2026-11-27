/**
 * $store.ui: theme, density and module accent.
 * Persists to localStorage (key "bt24-ui"). The inline script in partials/head.hbs
 * applies the saved theme before first paint, so there is no flash.
 */
const KEY = 'bt24-ui'
const darkQuery = () => window.matchMedia('(prefers-color-scheme: dark)')

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {}
  } catch {
    return {}
  }
}

export default {
  theme: 'system', // 'light' | 'dark' | 'system'
  density: 'comfortable', // 'comfortable' | 'compact'
  module: null, // 'hr' | 'tasks' | 'telemetry' | null (brand default)
  sidebarOpen: false, // mobile nav drawer

  init() {
    const saved = load()
    const el = document.documentElement
    // Theme: the user's saved choice, else the page's data-theme-default, else follow the OS.
    this.theme = saved.theme ?? el.dataset.themeDefault ?? this.theme
    this.density = saved.density ?? el.dataset.densityDefault ?? this.density
    // Module: data-module-fixed (locked app page) > data-module written in the markup > saved choice.
    this.module = el.dataset.moduleFixed || el.dataset.module || saved.module || null
    this.apply()
    darkQuery().addEventListener('change', () => this.theme === 'system' && this.apply())
  },

  get resolvedTheme() {
    return this.theme === 'system' ? (darkQuery().matches ? 'dark' : 'light') : this.theme
  },

  setTheme(theme) {
    this.theme = theme
    this.save()
  },
  toggleTheme() {
    this.setTheme(this.resolvedTheme === 'dark' ? 'light' : 'dark')
  },
  setDensity(density) {
    this.density = density
    this.save()
  },
  setModule(module) {
    this.module = module || null
    this.save()
  },

  apply() {
    const el = document.documentElement
    el.dataset.theme = this.resolvedTheme
    el.dataset.density = this.density
    if (this.module) el.dataset.module = this.module
    else delete el.dataset.module
    // Lets anything that reads computed colours (charts, the styleguide) refresh.
    window.dispatchEvent(new CustomEvent('ds:apply', { detail: { theme: this.resolvedTheme, module: this.module, density: this.density } }))
  },

  save() {
    this.apply()
    try {
      localStorage.setItem(KEY, JSON.stringify({ theme: this.theme, density: this.density, module: this.module }))
    } catch {
      /* storage blocked: settings just won't persist */
    }
  },
}
