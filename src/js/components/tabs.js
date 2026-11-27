/**
 * Select from outside the tabs: $dispatch('tabs:select', 'overview')
 * Tabs: WAI-ARIA tabs pattern with roving focus (Left/Right/Home/End; Up/Down when
 * the tablist has aria-orientation="vertical"). Disabled tabs are skipped.
 *   <div x-data="tabs('overview')">
 *     <div class="tabs" role="tablist" @keydown="onKey">
 *       <button class="tab" role="tab" x-bind="tab('overview')">Overview</button>
 *     </div>
 *     <div x-bind="panel('overview')">…</div>
 *   </div>
 */
export default (initial = null) => ({
  active: initial,

  init() {
    if (!this.active) this.active = this.$root.querySelector('[role="tab"]')?.dataset.tab ?? null
    // Select a tab from anywhere on the page: $dispatch('tabs:select', 'settings')
    window.addEventListener('tabs:select', (e) => {
      if (this.$root.querySelector(`[role="tab"][data-tab="${CSS.escape(String(e.detail))}"]`)) this.select(e.detail)
    })
  },

  select(id) {
    this.active = id
  },

  tab(id) {
    return {
      'data-tab': id,
      type: 'button',
      ':id'() {
        return `${this.$id('tabs')}-tab-${id}`
      },
      ':aria-selected'() {
        return String(this.active === id)
      },
      ':aria-controls'() {
        return `${this.$id('tabs')}-panel-${id}`
      },
      ':tabindex'() {
        return this.active === id ? 0 : -1
      },
      '@click'() {
        this.select(id)
      },
    }
  },

  panel(id) {
    return {
      role: 'tabpanel',
      tabindex: 0,
      'x-show'() {
        return this.active === id
      },
      ':id'() {
        return `${this.$id('tabs')}-panel-${id}`
      },
      ':aria-labelledby'() {
        return `${this.$id('tabs')}-tab-${id}`
      },
    }
  },

  onKey(e) {
    const tabs = [...e.currentTarget.querySelectorAll('[role="tab"]')]
    const i = tabs.indexOf(document.activeElement)
    const vertical = e.currentTarget.getAttribute('aria-orientation') === 'vertical'
    const keys = vertical ? { ArrowDown: i + 1, ArrowUp: i - 1 } : { ArrowRight: i + 1, ArrowLeft: i - 1 }
    const target = { ...keys, Home: 0, End: tabs.length - 1 }[e.key]
    if (target === undefined || i === -1) return
    e.preventDefault()
    let next = tabs[(target + tabs.length) % tabs.length]
    if (next.disabled) next = tabs[(target + (target > i ? 1 : -1) + tabs.length) % tabs.length]
    next.focus()
    this.select(next.dataset.tab)
  },
})
