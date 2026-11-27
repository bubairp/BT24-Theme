/**
 * Pagination
 *   <nav class="pagination" x-data="pagination({ total: 248, pageSize: 10 })" …>
 * Emits `page-change` with { page, pageSize, from, to } whenever the page or page size changes,
 * so a table (or a server fetch) can listen: @page-change="load($event.detail)".
 */
export default ({ total = 0, pageSize = 10, page = 1, sizes = [10, 25, 50, 100] } = {}) => ({
  total,
  pageSize,
  page,
  sizes,

  get pages() {
    return Math.max(1, Math.ceil(this.total / this.pageSize))
  },
  get from() {
    return this.total ? (this.page - 1) * this.pageSize + 1 : 0
  },
  get to() {
    return Math.min(this.total, this.page * this.pageSize)
  },
  get summary() {
    const f = new Intl.NumberFormat('en')
    return this.total ? `${f.format(this.from)}–${f.format(this.to)} of ${f.format(this.total)}` : 'No results'
  },

  /** Page numbers with gaps: 1 … 4 5 6 … 25 */
  get items() {
    const p = this.page
    const n = this.pages
    const keep = new Set([1, n, p - 1, p, p + 1])
    if (p <= 3) [2, 3, 4].forEach((x) => keep.add(x))
    if (p >= n - 2) [n - 1, n - 2, n - 3].forEach((x) => keep.add(x))
    const list = [...keep].filter((x) => x >= 1 && x <= n).sort((a, b) => a - b)
    const out = []
    list.forEach((x, i) => {
      if (i && x - list[i - 1] > 1) out.push({ gap: true, key: `gap-${x}` })
      out.push({ n: x, key: `p-${x}` })
    })
    return out
  },

  go(n) {
    const next = Math.min(this.pages, Math.max(1, n))
    if (next === this.page) return
    this.page = next
    this.emit()
  },

  setSize(size) {
    this.pageSize = Number(size)
    this.page = 1
    this.emit()
  },

  emit() {
    this.$dispatch('page-change', { page: this.page, pageSize: this.pageSize, from: this.from, to: this.to })
  },
})
