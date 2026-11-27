/**
 * Accordion (WAI-ARIA disclosure group)
 *   <div class="accordion" x-data="accordion({ multiple: false, open: ['leave'] })">
 *     <div class="accordion-item">
 *       <h3><button class="accordion-trigger" x-bind="trigger('leave')">…</button></h3>
 *       <div x-bind="panel('leave')"><div class="accordion-panel">…</div></div>
 *     </div>
 *   </div>
 * multiple: false → opening one closes the others (Bootstrap default). Uses @alpinejs/collapse.
 */
let uid = 0

export default ({ multiple = false, open = [] } = {}) => ({
  openItems: [...open],
  multiple,
  aid: '',

  init() {
    this.aid = `acc-${++uid}`
  },

  isOpen(id) {
    return this.openItems.includes(id)
  },

  toggle(id) {
    if (this.isOpen(id)) this.openItems = this.openItems.filter((x) => x !== id)
    else this.openItems = this.multiple ? [...this.openItems, id] : [id]
  },

  trigger(id) {
    return {
      type: 'button',
      ':id'() {
        return `${this.aid}-t-${id}`
      },
      ':aria-expanded'() {
        return String(this.isOpen(id))
      },
      ':aria-controls'() {
        return `${this.aid}-p-${id}`
      },
      '@click'() {
        this.toggle(id)
      },
    }
  },

  panel(id) {
    return {
      role: 'region',
      ':id'() {
        return `${this.aid}-p-${id}`
      },
      ':aria-labelledby'() {
        return `${this.aid}-t-${id}`
      },
      'x-show'() {
        return this.isOpen(id)
      },
      'x-collapse': '',
    }
  },
})
