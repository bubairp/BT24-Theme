/**
 * Chart recipes (Chart.js): plain data in, a Chart.js config plus a table-view twin out.
 * Every recipe follows the BT24 chart rules (docs/design-system.md § 17): bars ≤ 24px with a 4px
 * rounded end, 2px lines, 8px hover markers with a surface ring, hairline grid, legend for 2+ series,
 * fixed categorical colours, ink-coloured text, one value axis, and a table view with every value.
 *
 * build(kind, data, theme, opts) → { config, table: { head, rows, num }, tip, center?, status?, legend? }
 *   tip.title(items) and tip.row(item) or tip.rows(items) → [colour, value, name] feed the HTML tooltip.
 */
import { alpha } from './theme'

/* ── Number and time formatting ─────────────────────────────────────────── */
export function makeFormat({ unit = '', format = 'number', currency = 'BDT', decimals } = {}) {
  const nf =
    format === 'percent' ? new Intl.NumberFormat('en', { style: 'percent', maximumFractionDigits: decimals ?? 0 })
    : format === 'currency' ? new Intl.NumberFormat('en', { style: 'currency', currency, currencyDisplay: 'code', maximumFractionDigits: decimals ?? 0 })
    : new Intl.NumberFormat('en', { maximumFractionDigits: decimals ?? 1 })
  const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
  const suffix = !unit ? '' : /^[%°]/.test(unit) ? unit : ` ${unit}`
  const value = (v) => (v == null || Number.isNaN(+v) ? '–' : nf.format(+v) + suffix)
  /** Axis ticks: in full under 10,000, compact on an axis that reaches it. */
  const axis = (max) => (v) => (format === 'percent' ? nf.format(v) : Math.abs(max) >= 10000 ? compact.format(v) : new Intl.NumberFormat('en').format(v))
  /** Direct labels on marks: compact from 10,000 ("41.2M"); currency drops the code (the caption names it). */
  const label = (v) => {
    if (v == null || Number.isNaN(+v)) return ''
    if (Math.abs(v) >= 10000) return compact.format(+v) + (format === 'currency' ? '' : suffix)
    return format === 'currency' ? new Intl.NumberFormat('en', { maximumFractionDigits: decimals ?? 0 }).format(+v) : value(v)
  }
  return { value, axis, label, plain: (v) => (v == null ? '–' : nf.format(+v)) }
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const pad = (n) => String(n).padStart(2, '0')
const hhmm = (t) => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}` }
const dayMonth = (t) => { const d = new Date(t); return `${d.getDate()} ${MONTHS[d.getMonth()]}` }
const stamp = (t) => `${dayMonth(t)}, ${hhmm(t)}`
const hhmmss = (t) => `${hhmm(t)}:${pad(new Date(t).getSeconds())}`
/** Time ticks without a date adapter: seconds for spans under 15 minutes, hours within a day,
 *  "25 Nov" at midnight or on spans over 3 days. */
const timeTick = (span) => (v) => {
  if (span > 3 * 864e5) return dayMonth(v)
  if (span < 15 * 6e4) return hhmmss(v)
  const d = new Date(v)
  return d.getHours() === 0 && d.getMinutes() === 0 ? dayMonth(v) : hhmm(v)
}
/** A round tick step (10 s … 1 day) that gives at most ~7 ticks over the span. */
const STEPS = [1e4, 15e3, 3e4, 6e4, 12e4, 3e5, 6e5, 9e5, 18e5, 36e5, 72e5, 108e5, 216e5, 432e5, 864e5, 1728e5, 6048e5]
const timeStep = (span) => STEPS.find((s) => span / s <= 7) ?? STEPS.at(-1)
/** Tick values at round times (whole hours, whole minutes) inside [min, max], in local time. */
const roundTicks = (min, max, step) => {
  const offset = new Date(min).getTimezoneOffset() * 6e4
  const first = Math.ceil((min - offset) / step) * step + offset
  const out = []
  for (let t = first; t <= max; t += step) out.push({ value: t })
  return out
}

const sum = (a) => a.reduce((x, y) => x + (+y || 0), 0)

/* ── Shared chrome ──────────────────────────────────────────────────────── */
/** Colour for series i. `slot` pins an entity: 1–6, 'other' or 'accent'. One series → module accent. */
function seriesColors(T, list) {
  if (list.length === 1 && !list[0].slot) return [T.accent]
  if (list.length > 6) console.warn('[BT24 chart] More than 6 categorical series: fold the tail into "Other" or use small multiples.')
  return list.map((s, i) => (s.slot === 'other' ? T.other : s.slot === 'accent' ? T.accent : T.series[((s.slot ?? i + 1) - 1) % 6]))
}

function legend(show, line = false) {
  return {
    display: show,
    position: 'top',
    align: 'start',
    labels: line
      ? { boxWidth: 14, boxHeight: 4, useBorderRadius: true, borderRadius: 2, padding: 14 }
      : { boxWidth: 10, boxHeight: 10, useBorderRadius: true, borderRadius: 2, padding: 14 },
  }
}

function valueScale(T, fmt, extra = {}) {
  return {
    grid: { color: T.grid, drawTicks: false },
    border: { display: false },
    ticks: { color: T.ink3, padding: 8, maxTicksLimit: 6, callback: fmt },
    ...extra,
  }
}
function categoryScale(T, extra = {}) {
  return {
    grid: { display: false },
    border: { color: T.axis },
    ticks: { color: T.ink3, padding: 6, autoSkip: true, maxRotation: 30, minRotation: 0 },
    ...extra,
  }
}

const base = (extra = {}) => ({
  responsive: true,
  maintainAspectRatio: false,
  animation: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? false : { duration: 450 },
  layout: { padding: { top: 4, right: 4 } },
  ...extra,
})

const timeScale = (T, span, extra = {}) => ({
  type: 'linear', grid: { display: false }, border: { color: T.axis },
  ticks: { color: T.ink3, callback: timeTick(span), maxRotation: 0, autoSkip: true, autoSkipPadding: 12 },
  // Replace Chart.js's evenly divided ticks with round times; recomputed from the live min/max.
  afterBuildTicks: (scale) => { scale.ticks = roundTicks(scale.min, scale.max, timeStep(scale.max - scale.min)) },
  ...extra,
})

/* ── Cartesian: line · area · bar (grouped, stacked, horizontal) · mixed · live ── */
function cartesian(kind, d, T, o, f) {
  const horizontal = !!o.horizontal
  const time = d.x === 'time'
  const list = d.series ?? []
  const cols = seriesColors(T, list)
  const many = list.length > 1
  const stacked = !!o.stack
  const barKind = kind === 'bar'
  const values = list.flatMap((s) => s.data.map((v) => (Array.isArray(v) ? v[1] : v))).filter((v) => Number.isFinite(+v))
  const max = stacked && d.categories ? Math.max(...d.categories.map((_, i) => sum(list.map((s) => s.data[i])))) : Math.max(...values.map(Math.abs), 0)
  const lastBar = list.map((s) => s.type ?? (barKind ? 'bar' : 'line')).lastIndexOf('bar')
  const big = time && list.some((s) => s.data.length > 400)

  const datasets = list.map((s, i) => {
    const type = s.type ?? (barKind ? 'bar' : 'line')
    const c = cols[i]
    const data = time ? s.data.map(([x, y]) => ({ x, y })) : s.data
    if (type === 'line') {
      return {
        type: 'line', label: s.name, data, borderColor: c, backgroundColor: alpha(c, stacked ? 0.22 : 0.1),
        pointBackgroundColor: c, pointBorderColor: T.surface, pointHoverBackgroundColor: c, pointHoverBorderColor: T.surface,
        pointRadius: o.markers ? 4 : 0, pointHoverRadius: 4, borderWidth: s.slot === 'other' ? 1.5 : 2,
        borderDash: s.dashed ? [4, 4] : [], tension: o.smooth ? 0.3 : 0, spanGaps: false,
        fill: o.area ? (stacked ? (i === 0 ? 'origin' : '-1') : 'origin') : false,
        stack: stacked && !barKind ? 'total' : undefined, order: s.slot === 'other' ? 0 : 1,
      }
    }
    const r = 4
    return {
      type: 'bar', label: s.name, data, backgroundColor: c, hoverBackgroundColor: c,
      borderRadius: stacked && i !== lastBar ? 0 : horizontal ? { topRight: r, bottomRight: r } : { topLeft: r, topRight: r },
      borderSkipped: false,
      // Stacked segments are separated by a surface-coloured gap, never an outline.
      borderColor: T.surface, borderWidth: stacked ? (horizontal ? { right: 2 } : { top: 2 }) : 0,
      maxBarThickness: 24, categoryPercentage: many && !stacked ? 0.72 : 0.6, barPercentage: many && !stacked ? 0.88 : 0.9,
      stack: stacked ? 'total' : undefined, order: 2,
    }
  })

  const span = time ? (list[0].data.at(-1)?.[0] ?? 0) - (list[0].data[0]?.[0] ?? 0) : 0
  const catScale = time ? timeScale(T, span, { min: list[0].data[0]?.[0], max: list[0].data.at(-1)?.[0] }) : categoryScale(T, { stacked, offset: barKind || list.some((s) => s.type === 'bar') })
  // Bars and areas start at zero; a line-only chart may start near its data (opts.zero forces zero).
  const lineOnly = !barKind && !o.area && !list.some((s) => s.type === 'bar')
  const valScale = valueScale(T, f.axis(max), {
    stacked, beginAtZero: !lineOnly || !!o.zero,
    title: d.yName ? { display: true, text: d.yName, color: T.ink3, align: 'end' } : undefined,
  })
  const target = d.target != null ? { value: d.target, label: `${d.targetLabel ?? 'Target'}\n${f.label(d.target)}`, axis: horizontal ? 'x' : 'y' } : undefined

  return {
    config: {
      type: barKind ? 'bar' : 'line',
      data: { labels: time ? undefined : d.categories, datasets },
      options: base({
        indexAxis: horizontal ? 'y' : 'x',
        parsing: big ? false : undefined,
        normalized: big || undefined,
        interaction: { mode: 'index', intersect: false, axis: horizontal ? 'y' : 'x' },
        layout: { padding: { top: 4, right: target ? 64 : horizontal && o.labels ? 52 : 4 } },
        scales: horizontal ? { x: valScale, y: catScale } : { x: catScale, y: valScale },
        plugins: {
          legend: legend(many, !barKind),
          decimation: big ? { enabled: true, algorithm: 'lttb', samples: 500 } : { enabled: false },
          bt24Labels: o.labels && !stacked ? { format: (v) => f.label(v) } : {},
          bt24Target: target ?? {},
        },
      }),
    },
    tip: {
      title: (items) => (time ? stamp(items[0].parsed.x) : items[0].label),
      row: (it) => [it.dataset.type === 'line' ? it.dataset.borderColor : it.dataset.backgroundColor, f.value(horizontal ? it.parsed.x : it.parsed.y), it.dataset.label],
    },
    table: {
      head: [d.xName ?? '', ...list.map((s) => s.name)],
      rows: time
        ? list[0].data.map((pt, r) => [stamp(pt[0]), ...list.map((s) => f.value(s.data[r]?.[1]))])
        : d.categories.map((c, r) => [c, ...list.map((s) => f.value(s.data[r]))]),
      num: list.map((_, i) => i + 1),
    },
  }
}

/* ── Waterfall: floating bars from the running total ───────────────────── */
function waterfall(d, T, o, f) {
  let run = 0
  const names = [], up = [], down = [], total = []
  for (const s of d.steps) {
    names.push(s.name)
    if (s.total) { up.push(null); down.push(null); total.push([0, run]) }
    else if (s.value >= 0) { up.push([run, run + s.value]); down.push(null); total.push(null); run += s.value }
    else { down.push([run + s.value, run]); up.push(null); total.push(null); run += s.value }
  }
  const amount = (i) => (total[i] ? total[i][1] : up[i] ? up[i][1] - up[i][0] : down[i] ? -(down[i][1] - down[i][0]) : null)
  const bar = (label, data, color) => ({ type: 'bar', label, data, backgroundColor: color, hoverBackgroundColor: color, borderRadius: 4, borderSkipped: false, maxBarThickness: 24, grouped: false, skipNull: true, categoryPercentage: 0.6 })
  const max = Math.max(...d.steps.map((_, i) => Math.max(up[i]?.[1] ?? 0, total[i]?.[1] ?? 0, down[i]?.[1] ?? 0)))
  return {
    config: {
      type: 'bar',
      data: { labels: names, datasets: [bar('Increase', up, T.series[0]), bar('Decrease', down, T.series[1]), bar('Total', total, T.other)] },
      options: base({
        interaction: { mode: 'index', intersect: false },
        scales: { x: categoryScale(T), y: valueScale(T, f.axis(max), { beginAtZero: true }) },
        plugins: { legend: legend(true), bt24Labels: { format: (v, j) => (v ? (amount(j) < 0 ? '−' : '') + f.label(Math.abs(amount(j))) : '') } },
      }),
    },
    tip: {
      title: (items) => items[0].label,
      rows: (items) => items.filter((it) => it.raw).map((it) => [it.dataset.backgroundColor, (amount(it.dataIndex) < 0 ? '−' : '') + f.value(Math.abs(amount(it.dataIndex))), it.dataset.label]),
    },
    table: { head: ['Step', 'Amount'], rows: d.steps.map((s, i) => [s.name, s.total ? f.value(amount(i)) : (s.value < 0 ? '−' : '+') + f.value(Math.abs(s.value))]), num: [1] },
  }
}

/* ── Range band: mean with a min–max band (telemetry) ──────────────────── */
function band(d, T, o, f) {
  const time = d.x === 'time'
  const pts = (arr) => (time ? arr.map(([x, y]) => ({ x, y })) : arr)
  const x = time ? d.mean.map((p) => p[0]) : d.categories
  const v = (arr, i) => (time ? arr[i][1] : arr[i])
  const name = d.name ?? 'Mean'
  const shade = alpha(T.accent, T.dark ? 0.24 : 0.16)
  return {
    config: {
      type: 'line',
      data: {
        labels: time ? undefined : x,
        datasets: [
          { label: 'min', data: pts(d.min), borderWidth: 0, pointRadius: 0, pointHoverRadius: 0, fill: false, backgroundColor: 'transparent', borderColor: 'transparent' },
          { label: 'Min–max range', data: pts(d.max), borderWidth: 0, pointRadius: 0, pointHoverRadius: 0, fill: '-1', backgroundColor: shade, borderColor: shade },
          { label: name, data: pts(d.mean), borderColor: T.accent, backgroundColor: T.accent, pointBackgroundColor: T.accent, pointBorderColor: T.surface, fill: false },
        ],
      },
      options: base({
        interaction: { mode: 'index', intersect: false },
        scales: { x: time ? timeScale(T, x.at(-1) - x[0], { min: x[0], max: x.at(-1) }) : categoryScale(T), y: valueScale(T, (val) => f.plain(val)) },
        plugins: { legend: { ...legend(true), labels: { ...legend(true).labels, filter: (item) => item.text !== 'min' } } },
      }),
    },
    tip: {
      title: (items) => (time ? stamp(items[0].parsed.x) : items[0].label),
      rows: (items) => {
        const i = items[0].dataIndex
        return [[T.accent, f.value(v(d.mean, i)), name], [shade, `${f.value(v(d.min, i))} – ${f.value(v(d.max, i))}`, 'Min–max range']]
      },
    },
    table: { head: [d.xName ?? '', 'Min', name, 'Max'], rows: x.map((c, i) => [time ? stamp(c) : c, f.value(v(d.min, i)), f.value(v(d.mean, i)), f.value(v(d.max, i))]), num: [1, 2, 3] },
  }
}

/* ── Part to whole: donut / pie (≤ 6 parts; the tail folds into Other) ─── */
function pie(d, T, o, f, donut) {
  let items = [...d.items].sort((a, b) => b.value - a.value)
  if (items.length > 6) items = [...items.slice(0, 5), { name: 'Other', value: sum(items.slice(5).map((t) => t.value)), slot: 'other' }]
  const total = sum(items.map((i) => i.value))
  const cols = seriesColors(T, items.length === 1 ? [{}, {}] : items)
  const pct = (val) => new Intl.NumberFormat('en', { style: 'percent', maximumFractionDigits: 0 }).format(val / total)
  return {
    config: {
      type: donut ? 'doughnut' : 'pie',
      data: { labels: items.map((i) => i.name), datasets: [{ data: items.map((i) => i.value), backgroundColor: cols, hoverBackgroundColor: cols, borderColor: T.surface, borderWidth: 2, borderRadius: donut ? 2 : 0, hoverOffset: 4 }] },
      options: base({ cutout: donut ? '64%' : 0, layout: { padding: 6 }, plugins: { legend: { display: false } } }),
    },
    tip: { title: (items2) => items2[0].label, row: (it) => [cols[it.dataIndex], f.value(it.raw), pct(it.raw)] },
    legend: items.map((it, i) => ({ name: it.name, color: cols[i], value: f.value(it.value), share: pct(it.value) })),
    center: donut ? { value: f.value(total), label: d.totalLabel ?? 'Total' } : null,
    table: { head: [d.nameLabel ?? 'Category', d.valueLabel ?? 'Value', 'Share'], rows: items.map((i) => [i.name, f.value(i.value), pct(i.value)]), num: [1, 2] },
  }
}

/* ── Scatter / bubble (cap: 3 series, the all-pairs-safe slots) ─────────── */
function scatter(d, T, o, f, bubble) {
  const list = d.series
  if (list.length > 3) console.warn('[BT24 chart] Scatter and bubble charts take at most 3 series (colour-blind safety across all pairs).')
  const cols = seriesColors(T, list.length === 1 ? [{ slot: 1 }] : list)
  const maxSize = Math.max(1, ...list.flatMap((s) => s.data.map((p) => p[2] ?? 0)))
  const fx = makeFormat(d.xFormat ?? {}), fy = makeFormat(d.yFormat ?? {}), fs = makeFormat(d.sizeFormat ?? {})
  const maxX = Math.max(...list.flatMap((s) => s.data.map((p) => p[0])))
  const maxY = Math.max(...list.flatMap((s) => s.data.map((p) => p[1])))
  return {
    config: {
      type: bubble ? 'bubble' : 'scatter',
      data: {
        datasets: list.map((s, i) => ({
          label: s.name, backgroundColor: bubble ? alpha(cols[i], 0.85) : cols[i], borderColor: T.surface, borderWidth: 2,
          pointRadius: 5, pointHoverRadius: 6, hoverBorderColor: T.ink, hoverBorderWidth: 1.5,
          data: s.data.map((p) => ({ x: p[0], y: p[1], r: bubble ? 4 + Math.sqrt((p[2] ?? 0) / maxSize) * 18 : undefined, size: p[2], name: p[3] })),
        })),
      },
      options: base({
        layout: { padding: bubble ? 18 : 6 },
        interaction: { mode: 'nearest', intersect: false },
        scales: {
          x: valueScale(T, fx.axis(maxX), { type: 'linear', grace: bubble ? '8%' : 0, grid: { display: false }, border: { display: true, color: T.axis }, title: { display: !!d.xName, text: d.xName, color: T.ink3 } }),
          y: valueScale(T, fy.axis(maxY), { grace: bubble ? '10%' : 0, title: { display: !!d.yName, text: d.yName, color: T.ink3 } }),
        },
        plugins: { legend: { ...legend(list.length > 1), labels: { usePointStyle: true, pointStyle: 'circle', boxWidth: 8, boxHeight: 8, padding: 14 } } },
      }),
    },
    tip: {
      title: (items) => items[0].raw.name ?? items[0].dataset.label,
      rows: (items) => {
        const it = items[0], c = cols[it.datasetIndex]
        return [[c, fy.value(it.raw.y), d.yName], [c, fx.value(it.raw.x), d.xName], ...(bubble ? [[c, fs.value(it.raw.size), d.sizeName]] : [])]
      },
    },
    table: {
      head: ['Series', d.labelName ?? 'Item', d.xName, d.yName, ...(bubble ? [d.sizeName] : [])],
      rows: list.flatMap((s) => s.data.map((p) => [s.name, p[3] ?? '', fx.value(p[0]), fy.value(p[1]), ...(bubble ? [fs.value(p[2])] : [])])),
      num: bubble ? [2, 3, 4] : [2, 3],
    },
  }
}

/* ── Radar: a few profiles across five to eight dimensions ──────────────── */
function radar(d, T, o, f) {
  const cols = seriesColors(T, d.series)
  const max = Math.max(...d.indicators.map((i) => i.max ?? 0))
  return {
    config: {
      type: 'radar',
      data: {
        labels: d.indicators.map((i) => i.name),
        datasets: d.series.map((s, i) => ({ label: s.name, data: s.data, borderColor: cols[i], backgroundColor: alpha(cols[i], 0.1), pointBackgroundColor: cols[i], pointBorderColor: T.surface, pointRadius: 3, pointHoverRadius: 5, fill: true })),
      },
      options: base({
        scales: { r: { min: 0, max: max || undefined, ticks: { display: false, stepSize: max <= 10 ? 1 : undefined }, grid: { color: T.grid }, angleLines: { color: T.grid }, pointLabels: { color: T.ink2, font: { size: 12 } } } },
        plugins: { legend: legend(d.series.length > 1, true) },
      }),
    },
    tip: { title: (items) => items[0].label, row: (it) => [cols[it.datasetIndex], f.value(it.raw), it.dataset.label] },
    table: { head: ['Dimension', ...d.series.map((s) => s.name)], rows: d.indicators.map((ind, i) => [ind.name, ...d.series.map((s) => f.value(s.data[i]))]), num: d.series.map((_, i) => i + 1) },
  }
}

/* ── Gauge: a half doughnut; the status is also written out with an icon ─ */
function gauge(d, T, o, f) {
  const min = d.min ?? 0, max = d.max ?? 100
  const level = (d.thresholds ?? []).find((t) => d.value <= t.upTo) ?? d.thresholds?.at(-1)
  const tone = level?.tone ?? 'accent'
  const color = tone === 'accent' ? T.accent : T.status[tone] ?? T.accent
  const val = Math.min(max, Math.max(min, d.value))
  return {
    config: {
      type: 'doughnut',
      data: { labels: [d.name ?? 'Value', 'Remaining'], datasets: [{ data: [val - min, max - val], backgroundColor: [color, T.surface3], hoverBackgroundColor: [color, T.surface3], borderWidth: 0, borderRadius: 0 }] },
      options: base({ rotation: -90, circumference: 180, cutout: '80%', aspectRatio: 2, layout: { padding: { top: 4, bottom: 0, left: 8, right: 8 } }, events: [], plugins: { legend: { display: false }, tooltip: { enabled: false } } }),
    },
    gauge: { min: f.plain(min), max: f.value(max) },
    center: { value: f.value(d.value), label: '', gauge: true },
    status: level ? { tone, label: level.label } : null,
    table: { head: ['Measure', 'Value', 'Range', 'Status'], rows: [[d.name ?? 'Value', f.value(d.value), `${f.plain(min)} – ${f.value(max)}`, level?.label ?? '']], num: [1] },
  }
}

/* ── Funnel: ordered stages as centred bars, an ordinal ramp of the module hue ─ */
function funnel(d, T, o, f) {
  const n = d.items.length
  const ramp = T.ramp(n + 2).slice(2).reverse()
  const first = d.items[0]?.value || 1
  const pct = (val) => new Intl.NumberFormat('en', { style: 'percent', maximumFractionDigits: 1 }).format(val / first)
  return {
    config: {
      type: 'bar',
      data: {
        labels: d.items.map((i) => i.name),
        datasets: [{ label: 'Count', data: d.items.map((i) => [(first - i.value) / 2, (first + i.value) / 2]), backgroundColor: ramp, hoverBackgroundColor: ramp, borderRadius: 2, borderSkipped: false, barPercentage: 0.94, categoryPercentage: 1, maxBarThickness: 64 }],
      },
      options: base({
        indexAxis: 'y',
        layout: { padding: { right: 120 } },
        scales: { x: { display: false, min: 0, max: first }, y: { grid: { display: false }, border: { display: false }, ticks: { color: T.ink2 } } },
        plugins: { legend: { display: false }, bt24Labels: { format: (_, j) => `${f.value(d.items[j].value)} · ${pct(d.items[j].value)}` } },
      }),
    },
    tip: { title: (items) => items[0].label, row: (it) => [ramp[it.dataIndex], f.value(d.items[it.dataIndex].value), `${pct(d.items[it.dataIndex].value)} of ${d.items[0].name.toLowerCase()}`] },
    table: { head: ['Stage', 'Count', 'Of first stage'], rows: d.items.map((i) => [i.name, f.value(i.value), pct(i.value)]), num: [1, 2] },
  }
}

/* ── State timeline / Gantt: floating bars on lanes over time ───────────── */
function timeline(d, T, o, f) {
  const keys = Object.keys(d.states)
  const colorFor = (k) => {
    const s = d.states[k]
    return s.tone ? T.status[s.tone] : s.slot === 'other' ? T.other : s.slot ? T.series[s.slot - 1] : T.accent
  }
  const ms = (t) => (typeof t === 'number' ? t : new Date(t).getTime())
  const fmt = d.time === 'time' ? hhmm : dayMonth
  const all = d.items.flatMap((it) => [ms(it.start), ms(it.end)])
  return {
    config: {
      type: 'bar',
      data: {
        labels: d.lanes,
        datasets: keys.map((k) => ({
          label: d.states[k].label, backgroundColor: colorFor(k), hoverBackgroundColor: colorFor(k), borderRadius: 2, borderSkipped: false,
          borderColor: T.surface, borderWidth: { left: 1, right: 1 }, grouped: false, barPercentage: 0.6, categoryPercentage: 1, maxBarThickness: 22,
          data: d.items.filter((it) => it.state === k).map((it) => ({ y: it.lane, x: [ms(it.start), ms(it.end)], note: it.label })),
        })),
      },
      options: base({
        indexAxis: 'y',
        interaction: { mode: 'nearest', intersect: true },
        scales: {
          x: { type: 'linear', min: Math.min(...all), max: Math.max(...all), grid: { color: T.grid }, border: { display: false }, ticks: { color: T.ink3, maxRotation: 0, autoSkip: true, autoSkipPadding: 12, callback: (v) => fmt(v) }, afterBuildTicks: (scale) => { scale.ticks = roundTicks(scale.min, scale.max, d.time === 'time' ? timeStep(scale.max - scale.min) : 864e5) } },
          y: { grid: { display: false }, border: { display: false }, ticks: { color: T.ink2 } },
        },
        plugins: { legend: legend(true) },
      }),
    },
    tip: {
      title: (items) => `${items[0].raw.y}${items[0].raw.note ? ' · ' + items[0].raw.note : ''}`,
      row: (it) => [it.dataset.backgroundColor, `${fmt(it.raw.x[0])} – ${fmt(it.raw.x[1])}`, it.dataset.label],
    },
    table: { head: [d.laneName ?? 'Lane', 'State', 'From', 'To'], rows: d.items.map((it) => [it.lane, d.states[it.state].label + (it.label ? ` · ${it.label}` : ''), fmt(ms(it.start)), fmt(ms(it.end))]), num: [] },
  }
}

/* ── Sparkline: a trend inside a stat tile (the tile carries the numbers) ── */
function spark(d, T, o, f) {
  const data = d.data
  return {
    config: {
      type: 'line',
      data: {
        labels: d.categories ?? data.map((_, i) => i + 1),
        datasets: [{
          label: d.name ?? '', data, borderColor: T.accent, backgroundColor: alpha(T.accent, 0.1), fill: 'origin', borderWidth: 1.75,
          pointRadius: data.map((_, i) => (i === data.length - 1 ? 3 : 0)), pointBackgroundColor: T.accent, pointBorderColor: T.surface, pointBorderWidth: 2,
        }],
      },
      options: base({
        animation: false,
        layout: { padding: { top: 6, bottom: 4, left: 2, right: 6 } },
        interaction: { mode: 'index', intersect: false },
        scales: { x: { display: false }, y: { display: false, grace: '5%' } },
        plugins: { legend: { display: false } },
      }),
    },
    tip: { title: (items) => (d.categories ? items[0].label : `Point ${items[0].label}`), row: (it) => [T.accent, f.value(it.raw), d.name ?? ''] },
    table: { head: [d.xName ?? '', d.name ?? 'Value'], rows: data.map((val, i) => [d.categories?.[i] ?? i + 1, f.value(val)]), num: [1] },
  }
}

/* ── Router ─────────────────────────────────────────────────────────────── */
export const KINDS = ['line', 'area', 'bar', 'live', 'waterfall', 'band', 'donut', 'pie', 'scatter', 'bubble', 'radar', 'gauge', 'funnel', 'timeline', 'spark']

export function build(kind, data, T, opts) {
  const f = makeFormat(opts)
  switch (kind) {
    case 'line': return cartesian('line', data, T, opts, f)
    case 'area': return cartesian('line', data, T, { ...opts, area: true }, f)
    case 'live': return cartesian('line', data, T, { ...opts, area: opts.area ?? true }, f)
    case 'bar': return cartesian('bar', data, T, opts, f)
    case 'waterfall': return waterfall(data, T, opts, f)
    case 'band': return band(data, T, opts, f)
    case 'donut': return pie(data, T, opts, f, true)
    case 'pie': return pie(data, T, opts, f, false)
    case 'scatter': return scatter(data, T, opts, f, false)
    case 'bubble': return scatter(data, T, opts, f, true)
    case 'radar': return radar(data, T, opts, f)
    case 'gauge': return gauge(data, T, opts, f)
    case 'funnel': return funnel(data, T, opts, f)
    case 'timeline': return timeline(data, T, opts, f)
    case 'spark': return spark(data, T, opts, f)
    default: throw new Error(`[BT24 chart] Unknown chart kind "${kind}". Available: ${KINDS.join(', ')}`)
  }
}
