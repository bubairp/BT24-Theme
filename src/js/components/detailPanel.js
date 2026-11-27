/**
 * Detail panel: a record opened beside its list.
 *   <div class="detail-split" x-data="detailPanel({ list: 'people' })" …>
 *     list area (a data table or any list)  +  <aside class="detail-panel">…record.name…</aside>
 *   </div>
 *
 * Open it with   $dispatch('detail:open', record)   (any element), or from a data table: a row click or a
 * "view" row action opens the row when the table's id is given as `list`.
 * Docked beside the list when the split is at least `dockAt` px wide (default 896); otherwise it is a modal
 * drawer (focus trapped, Esc and the scrim close it). Up/Down arrows or the arrow buttons step through the list.
 * Events: detail:shown { id } (window) so the list can highlight the open row · detail:closed
 */
export default (cfg = {}) => ({
  open: false,
  docked: true,
  record: {},
  index: -1,
  total: 0,
  opener: null,

  init() {
    const dockAt = cfg.dockAt ?? 896
    const ro = new ResizeObserver(([e]) => (this.docked = e.contentRect.width >= dockAt))
    ro.observe(this.$root)
    this._ro = ro

    window.addEventListener('detail:open', (e) => this.show(e.detail))
    if (cfg.list) {
      this.$root.addEventListener('row-action', (e) => {
        if (e.detail.action === (cfg.action ?? 'view')) this.show(e.detail.row)
      })
    }
  },

  /** The list's rows in their current order (search, sort and filters applied), for previous / next. */
  rows() {
    if (!cfg.list) return cfg.rows ?? []
    const el = document.getElementById(cfg.list)
    const api = el && window.Alpine?.$data(el)?.api?.()
    return api ? api.rows({ search: 'applied', order: 'applied' }).data().toArray() : []
  },

  show(record) {
    if (!record) return
    if (!this.open) this.opener = document.activeElement
    this.record = record
    const rows = this.rows()
    const key = cfg.key ?? 'id'
    this.index = rows.findIndex((r) => r[key] === record[key])
    this.total = rows.length
    this.open = true
    window.dispatchEvent(new CustomEvent('detail:shown', { detail: { id: record[key], list: cfg.list } }))
    this.$nextTick(() => this.$refs.heading?.focus({ preventScroll: this.docked }))
  },

  step(by) {
    const rows = this.rows()
    const next = rows[this.index + by]
    if (next) this.show(next)
  },

  close() {
    if (!this.open) return
    this.open = false
    window.dispatchEvent(new CustomEvent('detail:closed', { detail: { list: cfg.list } }))
    const back = this.opener
    this.opener = null
    if (back?.isConnected) back.focus({ preventScroll: true })
  },

  /** Up/Down arrows step through records while focus is in the panel (not inside fields). */
  keys(e) {
    if (e.target.closest('input, textarea, select, [contenteditable]')) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      this.step(e.key === 'ArrowDown' ? 1 : -1)
    }
  },

  get position() {
    return this.index >= 0 ? `${this.index + 1} of ${this.total}` : ''
  },

  destroy() {
    this._ro?.disconnect()
  },
})
