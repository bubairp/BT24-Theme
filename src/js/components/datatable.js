/**
 * Data table, powered by DataTables 2 (https://datatables.net), loaded on demand.
 * The component builds a DataTables config from a simple column list, adds BT24 extras
 * (filter selects, bulk bar, row menu, compact rows, error state), and hands everything else
 * to DataTables. Old code that calls $('#t').DataTable({...}) directly gets the same look.
 *
 *   {{#> components/datatable id="people" title="Employees" opts="selectable: true, pageSize: 10"}}
 *     <script type="application/json">{ "columns": [...], "rows": [...] }</script>
 *   {{/components/datatable}}
 *
 * Columns: { key, label, type, sortable (true), filter (true → a select above the table), options,
 *            statuses ({ value: { label, tone } }), sub (person: second line), href (link: '/x/{id}'),
 *            format ({ unit, currency, decimals }), align, hidden, detail (only in the expanded row), priority }
 * Types:   text · id · person · link · number · currency · percent · date · datetime · status · progress · tags
 *
 * Data sources (pick one)
 *   rows               inline (JSON or `rows: [...]`); search, sort and paging in the browser
 *   fetch: 'fnName'    window[fnName]({ q, sort, dir, page, size, filters }) → { rows, total }
 *   url: '/api/…'      DataTables server-side protocol (Yajra and friends): GET → { draw, recordsTotal, recordsFiltered, data }
 * Other config: selectable · pageSize · sizes · sort · dir · compact · rowKey · bulk · actions · exports
 *               (['csv', 'excel', 'print'] or false) · noun · dt ({ … } raw DataTables options, merged last)
 * Revisions:  changed: true (or { field: '_changed', since: '24 Nov' }). A row's `_changed` lists what changed since the
 *             viewer's last visit: { status: 'On leave', team: null } (key → old value, or null) or ['status', 'team'].
 *             Changed rows get a revision mark, changed cells are tinted (hover shows the old value), and the toolbar
 *             gets "Changed" (show only those rows) and "Mark as seen". The "Changed" filter needs local rows.
 * Opening:    rowClick: 'view' → clicking a row sends row-action { action: 'view' } (pair with patterns/detail-panel).
 * Events: row-action { action, row } · bulk-action { action, rows, all } · selection-change { count } · revisions-seen { count }
 * The DataTables API is on the element: Alpine.$data(el).api()
 */
const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })

export default (cfg = {}) => {
  let api = null
  let DT = null

  return {
    state: 'loading',
    error: '',
    compact: !!cfg.compact,
    selectedCount: 0,
    pageAllSelected: false,
    allMatching: false,
    matchCount: 0,
    filtering: false,
    menu: { open: false, row: null, x: 0, y: 0, up: false, trigger: null },
    bulkActions: cfg.bulk ?? [],
    rowActions: cfg.actions ?? [],
    noun: cfg.noun ?? ['row', 'rows'],
    columns: [],
    changedOnly: false,
    changedCount: 0,

    api: () => api,

    async init() {
      const mod = await import('../vendor/datatables.js')
      DT = mod.default
      const { icons } = mod
      const json = (() => {
        const el = this.$root.querySelector('script[type="application/json"]')
        return el ? JSON.parse(el.textContent) : {}
      })()
      this.columns = cfg.columns ?? json.columns ?? []
      const rows = cfg.rows ?? json.rows ?? []
      const R = DT.render.bt24

      /* Revisions: which rows changed since the viewer's last visit */
      const rev = cfg.changed ? { field: '_changed', ...(typeof cfg.changed === 'object' ? cfg.changed : {}) } : null
      const changesOf = (row) => (rev ? changedKeys(row?.[rev.field]) : [])
      const withRevMark = (render, columns) => (d, type, row, meta) => {
        const out = render ? render(d, type, row, meta) : type === 'display' ? esc(d) : d
        const keys = changesOf(row)
        if (type !== 'display' || !keys.length) return out
        const names = keys.map((k) => columns.find((c) => c.key === k)?.label ?? k).join(', ')
        return `<span class="dt-rev">${revMark(keys.length, `Changed since your last visit: ${names}`)}${out}</span>`
      }

      /* Columns → DataTables columns */
      const cols = []
      if (cfg.selectable) cols.push({ data: null, title: '', orderable: false, searchable: false, className: 'dt-cell-check all', render: DT.render.select(), width: '1%' })
      const hasDetail = this.columns.some((c) => c.detail)
      if (hasDetail) cols.push({ data: null, title: '', orderable: false, searchable: false, className: 'dtr-control dt-cell-expand all', defaultContent: '', width: '1%' })
      const controlIndex = hasDetail ? cols.length - 1 : null
      const first = cols.length
      this.columns.forEach((c, i) => {
        const fmt = c.format ?? {}
        const render = {
          id: R.id(), person: R.person(c.sub), link: R.link(c.href), date: R.date(), datetime: R.datetime(), status: R.status(c.statuses),
          number: R.number(fmt), currency: R.currency(fmt.currency ?? 'BDT', fmt.decimals ?? 0), percent: R.percent(),
          progress: R.progress(), tags: R.tags(),
        }[c.type]
        const num = ['number', 'currency', 'percent'].includes(c.type)
        cols.push({
          data: c.key,
          title: c.label,
          name: c.key,
          render: rev && i === 0 ? withRevMark(render, this.columns) : render,
          type: num || c.type === 'progress' ? 'num' : c.type === 'date' ? 'date' : undefined,
          orderable: c.sortable !== false,
          visible: !c.hidden,
          // Detail columns live in the expanded row; the first column and the menu never collapse.
          className: [c.align ?? (num ? 'num' : ''), c.detail ? 'none' : i === 0 ? 'all' : '', c.type === 'person' || c.type === 'link' ? 'dt-col-main' : '', c.type === 'date' || c.type === 'datetime' || c.type === 'id' || num ? 'dt-nowrap' : ''].filter(Boolean).join(' '),
          responsivePriority: c.priority ?? (i === 0 ? 1 : 10 + i),
        })
      })
      if (this.rowActions.length) {
        cols.push({ data: null, title: '<span class="sr-only">Actions</span>', orderable: false, searchable: false, className: 'dt-cell-actions all noVis', render: R.actions(), width: '1%' })
      }
      const colIndex = (key) => cols.findIndex((c) => c.data === key)

      /* Toolbar: search + filter selects on the left, compact / columns / export on the right */
      const filters = this.columns.map((c) => ({ ...c, index: colIndex(c.key) })).filter((c) => c.filter)
      const filterBar = () => {
        const wrap = document.createElement('div')
        wrap.className = 'dt-filters'
        for (const c of filters) {
          const sel = document.createElement('select')
          sel.className = 'select dt-filter'
          sel.setAttribute('aria-label', `Filter by ${c.label.toLowerCase()}`)
          sel.dataset.key = c.key
          const all = new Option(c.filterLabel ?? `All ${pluralize(c.label.toLowerCase())}`, '')
          sel.append(all)
          const opts = c.options ?? (c.statuses ? Object.entries(c.statuses).map(([value, s]) => ({ value, label: s.label })) : [...new Set(rows.map((r) => r[c.key]).filter((v) => v != null && v !== ''))].sort(collator.compare).map((v) => ({ value: String(v), label: String(v) })))
          for (const o of opts) sel.append(new Option(o.label, o.value))
          sel.addEventListener('change', () => this.setFilter(c, sel.value))
          wrap.append(sel)
        }
        const clear = document.createElement('button')
        clear.type = 'button'
        clear.className = 'btn btn-ghost btn-sm dt-clear'
        clear.hidden = true
        clear.textContent = 'Clear filters'
        clear.addEventListener('click', () => this.clearFilters())
        wrap.append(clear)
        return wrap
      }

      const exportCols = { columns: ':visible:not(.noVis):not(.dt-cell-check):not(.dt-cell-expand)', orthogonal: 'export' }
      const exportsWanted = cfg.exports === false ? [] : cfg.exports ?? ['csv', 'excel']
      const local = !cfg.fetch && !cfg.url
      this.changedCount = rev ? rows.filter((r) => changesOf(r).length).length : 0
      const revButtons = rev ? [
        ...(local ? [{
          text: `${revMark(0, '')}<span>Changed</span><span class="num dt-changed-n">${this.changedCount}</span>`, className: 'btn btn-secondary btn-sm dt-changed',
          titleAttr: 'Show only rows changed since your last visit', attr: { 'aria-pressed': 'false' },
          action: (e, dt, node) => { this.changedOnly = !this.changedOnly; node.attr('aria-pressed', String(this.changedOnly)); api.draw() },
        }] : []),
        { text: 'Mark as seen', className: 'btn btn-ghost btn-sm dt-seen', titleAttr: 'Clear the revision marks', action: () => this.markSeen() },
      ] : []
      const buttons = [
        ...revButtons,
        { text: icons.density, className: 'btn btn-ghost btn-icon dt-compact', titleAttr: 'Compact rows', attr: { 'aria-label': 'Compact rows', 'aria-pressed': String(this.compact) }, action: (e, dt, node) => { this.compact = !this.compact; node.attr('aria-pressed', String(this.compact)) } },
        { extend: 'colvis', className: 'btn btn-ghost btn-icon dt-colvis', text: icons.columns, titleAttr: 'Columns', attr: { 'aria-label': 'Show or hide columns' }, columns: ':not(.noVis):not(.dt-cell-check):not(.dt-cell-expand):not(.none)', postfixButtons: [] },
        ...exportsWanted.map((x) => ({
          extend: { csv: 'csvHtml5', excel: 'excelHtml5', print: 'print' }[x], className: 'btn btn-secondary btn-sm',
          text: `${x === 'print' ? icons.print : icons.download}<span>${{ csv: 'CSV', excel: 'Excel', print: 'Print' }[x]}</span>`,
          exportOptions: exportCols, filename: (cfg.filename ?? this.$root.querySelector('.dt-title')?.textContent ?? 'table').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          title: null,
        })),
      ]

      const [one, many] = this.noun
      const order = cfg.sort ? [[colIndex(cfg.sort), cfg.dir ?? 'asc']] : []
      const options = {
        columns: cols,
        order,
        pageLength: cfg.pageSize ?? 10,
        lengthMenu: cfg.sizes ?? [10, 25, 50, 100],
        rowId: cfg.rowKey ?? 'id',
        layout: {
          topStart: filters.length ? ['search', filterBar] : 'search',
          topEnd: { buttons },
          bottomStart: 'info',
          bottomEnd: ['pageLength', 'paging'],
        },
        language: {
          info: `_START_–_END_ of _TOTAL_ ${many}`,
          infoEmpty: `No ${many}`,
          searchPlaceholder: cfg.searchLabel ?? `Search ${many}`,
          ...(cfg.emptyTitle && { emptyTable: `<div class="dt-state">${icons.empty}<p class="dt-state-title">${esc(cfg.emptyTitle)}</p><p>${esc(cfg.emptyText ?? '')}</p></div>` }),
          zeroRecords: `<div class="dt-state">${icons.noMatch}<p class="dt-state-title">No ${esc(many)} match</p><p>Check the spelling, or clear the search and filters to see everything.</p></div>`,
        },
        select: cfg.selectable ? { style: 'multi+shift', selector: 'td.dt-cell-check', headerCheckbox: 'select-page', info: false } : false,
        responsive: {
          details: {
            type: hasDetail ? 'column' : 'inline',
            target: hasDetail ? controlIndex : 0,
            renderer: (dtApi, rowIdx, columns) => {
              const hidden = columns.filter((c) => c.hidden && c.title && !/sr-only/.test(c.title))
              if (!hidden.length) return false
              const dl = document.createElement('dl')
              dl.className = 'dt-detail-list'
              for (const c of hidden) {
                const div = document.createElement('div')
                const dt = document.createElement('dt')
                dt.className = 'type-label'
                dt.textContent = c.title
                const dd = document.createElement('dd')
                dd.innerHTML = c.data // already rendered (escaped) by the column renderer
                div.append(dt, dd)
                dl.append(div)
              }
              return dl
            },
          },
        },
        ...(rev && {
          infoCallback: (settings, start, end, max, total, pre) => (this.changedCount ? `${pre} · ${this.changedCount} changed${rev.since ? ` since ${rev.since}` : ''}` : pre),
        }),
        createdRow: (tr, data, dataIndex, cells) => {
          if (rev) {
            const was = data[rev.field]
            for (const key of changesOf(data)) {
              const td = cells?.[colIndex(key)]
              if (!td) continue
              td.classList.add('is-changed')
              const old = was && !Array.isArray(was) ? was[key] : null
              const sr = document.createElement('span')
              sr.className = 'sr-only dt-was'
              sr.textContent = old != null && old !== '' ? ` (changed, was ${old})` : ' (changed)'
              td.append(sr)
              if (old != null && old !== '') td.dataset.was = String(old)
            }
          }
          const name = String(data[this.columns[0]?.key] ?? '')
          tr.querySelector('.dt-select-checkbox')?.setAttribute('aria-label', `Select ${name}`)
          tr.querySelector('.dt-row-menu')?.setAttribute('aria-label', `Actions for ${name}`)
        },
      }

      if (cfg.fetch) {
        Object.assign(options, { serverSide: true, processing: true, ajax: (req, callback) => this.fetchPage(req, callback, cols) })
      } else if (cfg.url) {
        Object.assign(options, { serverSide: true, processing: true, ajax: { url: cfg.url, type: 'GET' } })
      } else {
        options.data = rows
      }
      if (cfg.dt) Object.assign(options, cfg.dt)

      const table = this.$refs.table
      if (rev && local) {
        DT.ext.search.push((settings, searchData, index, row) => settings.nTable !== table || !this.changedOnly || changesOf(row).length > 0)
      }
      api = new DT(table, options)
      this.state = 'ready'
      this._rev = rev
      this.syncRevButtons()

      if (cfg.rowClick) {
        table.classList.add('dt-row-click')
        table.addEventListener('click', (e) => {
          const td = e.target.closest('tbody td')
          if (!td || e.target.closest('a, button, input, select, label, .dt-cell-check, .dt-cell-actions, .dtr-control, .dt-state')) return
          if (td.cellIndex === 0 && table.classList.contains('collapsed') && !hasDetail) return // responsive "show more" toggle
          const row = api.row(td.closest('tr')).data()
          if (row) this.$dispatch('row-action', { action: cfg.rowClick, row })
        })
      }
      const id = this.$root.id
      window.addEventListener('detail:shown', (e) => {
        if (e.detail.list !== id) return
        table.querySelectorAll('tr.is-open').forEach((tr) => tr.classList.remove('is-open'))
        api.row(`#${CSS.escape(String(e.detail.id))}`).node()?.classList.add('is-open')
      })
      window.addEventListener('detail:closed', (e) => {
        if (e.detail.list === id) table.querySelectorAll('tr.is-open').forEach((tr) => tr.classList.remove('is-open'))
      })

      /* Wiring */
      const sync = () => {
        this.selectedCount = cfg.selectable ? api.rows({ selected: true }).count() : 0
        this.matchCount = api.page.info().recordsDisplay
        const page = api.rows({ page: 'current' })
        this.pageAllSelected = this.selectedCount > 0 && page.count() > 0 && api.rows({ page: 'current', selected: true }).count() === page.count()
        if (!this.selectedCount) this.allMatching = false
        this.filtering = !!api.search() || filters.some((c) => this.filterValue(c))
        this.$root.querySelector('.dt-clear')?.toggleAttribute('hidden', !this.filtering)
      }
      api.on('select deselect draw', () => {
        sync()
        this.$dispatch('selection-change', { count: this.selectedCount })
      })
      api.on('error', (e, settings, techNote, message) => this.fail(message))
      api.on('xhr', (e, settings, json) => { if (json) this.error = '' })
      sync()

      table.addEventListener('click', (e) => {
        const btn = e.target.closest('.dt-row-menu')
        if (btn) this.openMenu(api.row(btn.closest('tr')).data(), btn)
      })
      this.$watch('compact', (v) => table.classList.toggle('table-compact', v))
      table.classList.toggle('table-compact', this.compact)
    },

    /* ── Server: adapt a DataTables request to a { q, sort, dir, page, size, filters } call ── */
    async fetchPage(req, callback, cols) {
      const o = req.order?.[0]
      const filters = Object.fromEntries(this.columns.filter((c) => c.filter).map((c) => [c.key, req.columns[cols.findIndex((x) => x.data === c.key)]?.search?.value ?? '']))
      try {
        const res = await window[cfg.fetch]({
          q: req.search?.value ?? '',
          sort: o ? cols[o.column]?.data : null,
          dir: o?.dir ?? 'asc',
          page: Math.floor(req.start / req.length) + 1,
          size: req.length,
          filters,
        })
        this.error = ''
        callback({ draw: req.draw, recordsTotal: res.total, recordsFiltered: res.total, data: res.rows })
      } catch (e) {
        this.fail(e.message)
        callback({ draw: req.draw, recordsTotal: 0, recordsFiltered: 0, data: [] })
      }
    },

    fail(message) {
      console.error('[BT24 datatable]', message)
      this.error = cfg.errorText ?? `Couldn't load the ${this.noun[1]}. Check your connection and try again.`
    },

    retry() {
      this.error = ''
      api?.ajax?.reload(null, false)
    },

    reload() {
      if (cfg.fetch || cfg.url) api.ajax.reload(null, false)
      else api.draw(false)
    },

    /* ── Revisions ────────────────────────────────────────────────────── */
    markSeen() {
      const rev = this._rev
      if (!rev) return
      const count = this.changedCount
      api.rows().every(function () {
        const d = this.data()
        if (d[rev.field]) {
          delete d[rev.field]
          this.invalidate()
        }
      })
      this.$refs.table.querySelectorAll('td.is-changed').forEach((td) => {
        td.classList.remove('is-changed')
        delete td.dataset.was
        td.querySelector('.dt-was')?.remove()
      })
      this.changedCount = 0
      this.changedOnly = false
      api.draw(false)
      this.syncRevButtons()
      this.$dispatch('revisions-seen', { count })
    },
    syncRevButtons() {
      const root = this.$root
      root.querySelector('.dt-changed-n')?.replaceChildren(String(this.changedCount))
      root.querySelectorAll('.dt-changed, .dt-seen').forEach((b) => (b.hidden = !this.changedCount))
      root.querySelector('.dt-changed')?.setAttribute('aria-pressed', String(this.changedOnly))
    },

    /* ── Filters ──────────────────────────────────────────────────────── */
    setFilter(c, value) {
      const col = api.column(`${c.key}:name`)
      // Server tables send the raw value; in the browser, match the raw value exactly (not the label).
      if (cfg.fetch || cfg.url) col.search(value)
      else col.search(value ? (_, row) => String(row[c.key]) === value : '')
      this.$root.querySelector(`.dt-filter[data-key="${c.key}"]`)?.classList.toggle('is-set', !!value)
      api.draw()
    },
    filterValue(c) {
      return this.$root.querySelector(`.dt-filter[data-key="${c.key}"]`)?.value ?? ''
    },
    clearFilters() {
      this.$root.querySelectorAll('.dt-filter').forEach((s) => { s.value = ''; s.classList.remove('is-set') })
      api.search('')
      api.columns().search('')
      const box = this.$root.querySelector('.dt-search input')
      if (box) box.value = ''
      api.draw()
    },

    /* ── Selection and bulk actions ───────────────────────────────────── */
    selectAllMatching() {
      if (cfg.fetch || cfg.url) {
        this.allMatching = true // server tables: "all matching" is sent to your bulk handler as all: true
        this.selectedCount = this.matchCount
        return
      }
      api.rows({ search: 'applied' }).select()
      this.allMatching = true
    },
    clearSelection() {
      this.allMatching = false
      api.rows().deselect()
    },
    bulk(action) {
      const rows = api.rows({ selected: true }).data().toArray()
      this.$dispatch('bulk-action', { action, rows, all: this.allMatching, query: { q: api.search() } })
    },
    plural(n) {
      return `${new Intl.NumberFormat('en').format(n)} ${n === 1 ? this.noun[0] : this.noun[1]}`
    },

    /* ── Row action menu (one shared menu, fixed so the scroller can't clip it) ── */
    openMenu(row, trigger) {
      const b = trigger.getBoundingClientRect()
      const up = b.bottom + 220 > window.innerHeight
      this.menu = { open: true, row, x: window.innerWidth - b.right, y: up ? window.innerHeight - b.top + 4 : b.bottom + 4, up, trigger }
      trigger.setAttribute('aria-expanded', 'true')
      const focusFirst = (tries = 10) => {
        const item = this.$refs.rowMenu?.querySelector('[role="menuitem"]')
        if (item && item.offsetParent !== null) return item.focus()
        if (tries > 0) requestAnimationFrame(() => focusFirst(tries - 1))
      }
      this.$nextTick(() => focusFirst())
    },
    closeMenu(focus = true) {
      if (!this.menu.open) return
      const t = this.menu.trigger
      t?.setAttribute('aria-expanded', 'false')
      this.menu = { ...this.menu, open: false }
      if (focus) t?.focus()
    },
    menuKey(ev) {
      const items = [...this.$refs.rowMenu.querySelectorAll('[role="menuitem"]:not([disabled])')]
      const i = items.indexOf(document.activeElement)
      const go = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: items.length - 1 }[ev.key]
      if (go !== undefined) {
        ev.preventDefault()
        items[(go + items.length) % items.length]?.focus()
      } else if (ev.key === 'Escape' || ev.key === 'Tab') {
        if (ev.key === 'Escape') ev.preventDefault()
        this.closeMenu(ev.key === 'Escape')
      }
    },
    rowLabel(row) {
      return row ? String(row[this.columns[0]?.key] ?? '') : ''
    },
    act(action) {
      const row = this.menu.row
      this.closeMenu()
      this.$dispatch('row-action', { action, row })
    },

    destroy() {
      api?.destroy()
    },
  }
}

/** The keys a row's revision field names: { status: 'old', … } or ['status', …] */
function changedKeys(v) {
  if (!v) return []
  return Array.isArray(v) ? v : Object.keys(v)
}

/** Revision mark markup (as in ui-kit/components/revision-mark.hbs). An empty label makes it decorative. */
function revMark(n, label) {
  const a11y = label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'
  return `<span class="rev-mark" ${a11y}><svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 1.75 14.75 14H1.25Z" pathLength="60" /></svg>${n > 1 ? `<span aria-hidden="true">${n}</span>` : ''}</span>`
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

/** "status" → "statuses", "category" → "categories", "site" → "sites" (filter defaults: "All sites") */
function pluralize(word) {
  if (/(s|x|ch|sh)$/.test(word)) return `${word}es`
  if (/[^aeiou]y$/.test(word)) return `${word.slice(0, -1)}ies`
  return `${word}s`
}
