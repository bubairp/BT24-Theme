/**
 * DataTables 2 (https://datatables.net) with the extensions the old projects use:
 * Buttons (column visibility, CSV, Excel, print), Responsive and Select.
 * Exposed as window.DataTable and $.fn.DataTable, so existing $('#t').DataTable({…}) code keeps working
 * and picks up the BT24 look (data.css) and the defaults below automatically.
 *
 * Also adds BT24 cell renderers: DataTable.render.bt24.status(map) · person(subKey) · id() · date() ·
 * number(opts) · currency(code) · percent() · progress() · tags() · link(href) · actions().
 */
import $ from './jquery'
import JSZip from 'jszip'
import DataTable from 'datatables.net'
import 'datatables.net-buttons'
import 'datatables.net-buttons/js/buttons.html5.mjs'
import 'datatables.net-buttons/js/buttons.colVis.mjs'
import 'datatables.net-buttons/js/buttons.print.mjs'
import 'datatables.net-responsive'
import 'datatables.net-select'

DataTable.Buttons.jszip(JSZip)
window.DataTable = DataTable

/* ── Icons (Tabler, inline) ──────────────────────────────────────────── */
const svg = (d) => `<svg class="ti" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
export const icons = {
  prev: svg('<path d="m15 6-6 6 6 6"/>'),
  next: svg('<path d="m9 6 6 6-6 6"/>'),
  first: svg('<path d="m11 7-5 5 5 5M17 7l-5 5 5 5"/>'),
  last: svg('<path d="m7 7 5 5-5 5M13 7l5 5-5 5"/>'),
  search: svg('<path d="M10 10m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M21 21l-6-6"/>'),
  columns: svg('<path d="M4 4h16v16H4zM9.5 4v16M14.5 4v16"/>'),
  download: svg('<path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2M7 11l5 5 5-5M12 4v12"/>'),
  print: svg('<path d="M17 17h2a2 2 0 0 0 2-2v-4a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h2M17 9V5a2 2 0 0 0-2-2H9a2 2 0 0 0-2 2v4M7 13h10v8H7z"/>'),
  density: svg('<path d="M4 3h16M4 9h16M4 15h16M4 21h16"/>'),
  dots: svg('<path d="M12 5m-1 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0M12 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0M12 19m-1 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0"/>'),
  empty: svg('<path d="M12 3c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3M4 6v6c0 1.7 3.6 3 8 3 .8 0 1.6 0 2.3-.1M20 12V6M4 12v6c0 1.7 3.6 3 8 3 1.4 0 2.7-.1 3.8-.4M3 3l18 18"/>'),
  noMatch: svg('<path d="M10 10m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M21 21l-6-6M7 10h6"/>'),
}

/* ── Defaults: every DataTable on the page, old code included ─────────── */
const cls = DataTable.ext.classes
cls.table += ' table'
cls.search.input += ' input'
cls.length.select += ' select'

DataTable.ext.errMode = 'none' // no browser alert(); errors go to the console and the "error.dt" event

$.extend(true, DataTable.defaults, {
  autoWidth: false,
  pageLength: 10,
  lengthMenu: [10, 25, 50, 100],
  layout: {
    topStart: 'search',
    topEnd: null,
    bottomStart: 'info',
    bottomEnd: ['pageLength', 'paging'],
  },
  language: {
    search: '',
    searchPlaceholder: 'Search',
    lengthMenu: '_MENU_',
    info: '_START_–_END_ of _TOTAL_',
    infoEmpty: 'No results',
    infoFiltered: '',
    thousands: ',',
    loadingRecords: '<span class="dt-loading"><span class="spinner spinner-sm" aria-hidden="true"></span>Loading…</span>',
    processing: '<span class="spinner spinner-sm" aria-hidden="true"></span><span>Loading…</span>',
    emptyTable: `<div class="dt-state">${icons.empty}<p class="dt-state-title">Nothing here yet</p><p>Records appear here as soon as they are added.</p></div>`,
    zeroRecords: `<div class="dt-state">${icons.noMatch}<p class="dt-state-title">No matches</p><p>Check the spelling, or clear the search and filters to see everything.</p></div>`,
    paginate: { first: icons.first, previous: icons.prev, next: icons.next, last: icons.last },
    aria: { paginate: { first: 'First page', previous: 'Previous page', next: 'Next page', last: 'Last page', number: 'Page ' } },
    select: { rows: { _: '%d selected', 0: '', 1: '1 selected' } },
    buttons: { colvis: `${icons.columns}<span>Columns</span>`, csv: `${icons.download}<span>CSV</span>`, excel: `${icons.download}<span>Excel</span>`, print: `${icons.print}<span>Print</span>`, copy: 'Copy' },
  },
})

// Accessible names for the search box and page-size select (their visible labels are removed above).
$(document).on('init.dt', (e, settings) => {
  if (e.namespace !== 'dt') return
  const wrap = $(settings.nTableWrapper)
  const name = $(settings.nTable).attr('aria-label') || $(settings.nTable).find('caption').text() || 'table'
  wrap.find('.dt-search input').attr('aria-label', `Search ${name}`.trim())
  wrap.find('.dt-length select').attr('aria-label', 'Rows per page')
})
$(document).on('error.dt', (e, settings, techNote, message) => console.error('[DataTables]', message))
// Re-fit columns whenever the table's box changes width (rotation, sidebar, window resize). Responsive's own
// window listener misses some of these, which leaves a phone with a sideways-scrolling table.
$(document).on('init.dt', (e, settings) => {
  if (e.namespace !== 'dt' || !window.ResizeObserver) return
  const api = new DataTable.Api(settings)
  const wrap = settings.nTableWrapper
  let last = wrap.clientWidth
  let timer
  new ResizeObserver(() => {
    if (Math.abs(wrap.clientWidth - last) < 2) return
    last = wrap.clientWidth
    clearTimeout(timer)
    timer = setTimeout(() => {
      api.columns.adjust()
      if (api.responsive) api.responsive.recalc()
    }, 100)
  }).observe(wrap)
})

// Select's row checkboxes use the kit's checkbox style.
$(document).on('draw.dt init.dt', (e, settings) => {
  if (e.namespace !== 'dt') return
  $(settings.nTableWrapper).find('input.dt-select-checkbox:not(.checkbox)').addClass('checkbox')
})

/* ── BT24 cell renderers ────────────────────────────────────────────────── */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const SEV = { success: 'ok', warning: 'warning', danger: 'critical', info: 'info' }
/** "8 Sep 2022", read in UTC so an ISO date never shifts a day */
const fmtDateTime = (d) => {
  if (!d) return '–'
  const x = new Date(d)
  return `${x.getDate()} ${MONTHS[x.getMonth()]} ${x.getFullYear()}, ${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}`
}
const fmtDate = (d) => {
  if (!d) return '–'
  const x = new Date(d)
  return `${x.getUTCDate()} ${MONTHS[x.getUTCMonth()]} ${x.getUTCFullYear()}`
}
const initials = (n) => String(n ?? '').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase()
/** display → HTML; sort/type → raw value; filter and export (CSV, Excel, print) → plain text */
const renderer = (display, text = (d) => d) => (d, type, row) => (type === 'display' ? display(d, row) : type === 'filter' || type === 'export' ? text(d, row) : d)

DataTable.render.bt24 = {
  id: () => renderer((d) => `<span class="type-id">${esc(d)}</span>`),
  person: (subKey) => renderer(
    (d, row) => `<span class="dt-person"><span class="avatar avatar-sm" aria-hidden="true"><span>${esc(initials(d))}</span></span><span class="min-w-0"><span class="dt-person-name">${esc(d)}</span>${subKey && row[subKey] ? `<span class="dt-person-sub">${esc(row[subKey])}</span>` : ''}</span></span>`,
    (d, row) => `${d} ${subKey ? row[subKey] ?? '' : ''}`.trim(),
  ),
  link: (href = '#') => renderer((d, row) => `<a class="dt-link" href="${esc(href.replace(/\{(\w+)\}/g, (_, k) => encodeURIComponent(row[k] ?? '')))}">${esc(d)}</a>`),
  date: () => renderer(fmtDate, fmtDate),
  // 26 Nov 2026, 14:15 in the viewer's time zone (sorting uses the raw ISO value)
  datetime: () => renderer(fmtDateTime, fmtDateTime),
  number: ({ unit = '', decimals = 2 } = {}) => renderer((d) => (d == null || d === '' ? '–' : new Intl.NumberFormat('en', { maximumFractionDigits: decimals }).format(d) + (unit ? ` ${esc(unit)}` : ''))),
  currency: (code = 'BDT', decimals = 0) => renderer((d) => (d == null || d === '' ? '–' : new Intl.NumberFormat('en', { style: 'currency', currency: code, currencyDisplay: 'code', maximumFractionDigits: decimals }).format(d))),
  percent: () => renderer((d) => (d == null ? '–' : `${new Intl.NumberFormat('en', { maximumFractionDigits: 0 }).format(d)}%`)),
  status: (map = {}) => renderer(
    (d) => {
      const s = map[d] ?? { label: d, tone: 'neutral' }
      const sev = SEV[s.tone]
      return `<span class="badge badge-${esc(s.tone)}">${sev ? `<span class="sev sev-${sev}" aria-hidden="true"></span>` : ''}${esc(s.label)}</span>`
    },
    (d) => map[d]?.label ?? d,
  ),
  progress: () => renderer((d) => {
    const v = Math.max(0, Math.min(100, Number(d) || 0))
    return `<span class="dt-progress"><span class="dt-progress-track" aria-hidden="true"><span style="width:${v}%"></span></span><span class="num">${v}%</span></span>`
  }),
  tags: () => renderer((d) => `<span class="dt-tags">${(d ?? []).map((t) => `<span class="badge">${esc(t)}</span>`).join('')}</span>`, (d) => (d ?? []).join(' ')),
  /** A row menu button; the datatable component opens its shared menu from it. */
  actions: (label = 'Actions') => (d, type, row, meta) =>
    type === 'display' ? `<button type="button" class="btn btn-ghost btn-icon btn-sm dt-row-menu" aria-haspopup="menu" aria-expanded="false" data-row="${meta.row}" aria-label="${esc(label)}">${icons.dots}</button>` : '',
}

export default DataTable
