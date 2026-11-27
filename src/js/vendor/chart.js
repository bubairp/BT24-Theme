/**
 * Chart.js 4 (https://www.chartjs.org) with BT24 defaults, exposed as window.Chart.
 * Old code that calls new Chart(ctx, {...}) directly gets the BT24 fonts, gridlines, tooltip and
 * palette (datasets without their own colours take the categorical order), and re-colours with
 * the theme. Two small built-in plugins replace extra packages:
 *   bt24Labels  value labels at bar ends:  options.plugins.bt24Labels = { format: (v) => '12 h' }
 *   bt24Target  a dashed target line:      options.plugins.bt24Target = { value: 240, label: 'Target 240', axis: 'y' }
 */
import { Chart, registerables } from 'chart.js'
import { readTheme, alpha } from '../charts/theme.js'

Chart.register(...registerables)
window.Chart = Chart

let T = null

/** Re-read tokens into Chart.defaults (on load and whenever theme or module changes). */
export function applyChartTheme() {
  T = readTheme(document.documentElement)
  const d = Chart.defaults
  d.font.family = T.font
  d.font.size = 12
  d.color = T.ink2
  d.borderColor = T.grid
  d.scale.grid.color = T.grid
  d.scale.border.color = T.axis
  d.scale.ticks.color = T.ink3
  d.scale.title.color = T.ink3
  d.elements.line.borderWidth = 2
  d.elements.line.borderCapStyle = 'round'
  d.elements.line.borderJoinStyle = 'round'
  d.elements.point.radius = 0
  d.elements.point.hoverRadius = 4
  d.elements.point.hitRadius = 12
  d.elements.point.borderWidth = 2
  d.elements.point.hoverBorderWidth = 2
  d.elements.bar.borderRadius = 4
  d.elements.arc.borderColor = T.surface
  d.elements.arc.borderWidth = 2
  d.datasets.bar.maxBarThickness = 24
  d.plugins.legend.align = 'start'
  d.plugins.legend.labels.boxWidth = 10
  d.plugins.legend.labels.boxHeight = 10
  d.plugins.legend.labels.color = T.ink2
  d.plugins.legend.labels.padding = 14
  Object.assign(d.plugins.tooltip, {
    backgroundColor: T.surface, borderColor: T.line, borderWidth: 1, titleColor: T.ink, bodyColor: T.ink2,
    footerColor: T.ink3, padding: 10, cornerRadius: 6, boxPadding: 4, boxWidth: 10, boxHeight: 3,
    titleFont: { weight: '600' }, displayColors: true,
  })
  d.animation.duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 450
  return T
}

export const theme = () => T ?? applyChartTheme()

/* Palette for datasets that don't set colours (old charts, quick charts). */
const PER_POINT = ['pie', 'doughnut', 'polarArea']
Chart.register({
  id: 'bt24Colors',
  beforeUpdate(chart) {
    const t = theme()
    const many = chart.data.datasets.length > 1
    chart.data.datasets.forEach((ds, i) => {
      if (ds.backgroundColor && !ds._bt24Auto) return
      ds._bt24Auto = true
      const type = ds.type ?? chart.config.type
      if (PER_POINT.includes(type)) {
        ds.backgroundColor = (ds.data ?? []).map((_, j) => t.series[j % 6])
        return
      }
      const c = many ? t.series[i % 6] : t.accent
      ds.borderColor = c
      ds.backgroundColor = type === 'line' || type === 'radar' ? alpha(c, 0.1) : c
      ds.pointBackgroundColor = c
      ds.pointBorderColor = t.surface
    })
  },
})

/* Value labels at bar ends (selective: turn on per chart). */
Chart.register({
  id: 'bt24Labels',
  afterDatasetsDraw(chart, _, opts) {
    if (!opts?.format) return
    const t = theme()
    const { ctx } = chart
    const horizontal = chart.options.indexAxis === 'y'
    ctx.save()
    ctx.font = `12px ${t.font}`
    ctx.fillStyle = t.ink2
    chart.data.datasets.forEach((ds, i) => {
      const meta = chart.getDatasetMeta(i)
      if (meta.hidden || meta.type !== 'bar' || ds.bt24NoLabels) return
      meta.data.forEach((bar, j) => {
        const raw = ds.data[j]
        const text = opts.format(raw, j, ds)
        if (text == null || text === '') return
        const { x, y, base } = bar.getProps(['x', 'y', 'base'], true)
        if (horizontal) {
          ctx.textAlign = 'left'
          ctx.textBaseline = 'middle'
          ctx.fillText(text, Math.max(x, base) + 6, y)
        } else {
          ctx.textAlign = 'center'
          ctx.textBaseline = 'bottom'
          ctx.fillText(text, x, Math.min(y, base) - 4)
        }
      })
    })
    ctx.restore()
  },
})

/* A dashed target or threshold line with its label at the right end. */
Chart.register({
  id: 'bt24Target',
  afterDatasetsDraw(chart, _, opts) {
    if (opts?.value == null) return
    const t = theme()
    const axis = opts.axis === 'x' ? chart.scales.x : chart.scales.y
    if (!axis) return
    const p = axis.getPixelForValue(opts.value)
    const { left, right, top, bottom } = chart.chartArea
    const { ctx } = chart
    ctx.save()
    ctx.strokeStyle = t.ink3
    ctx.lineWidth = 1
    ctx.setLineDash([4, 4])
    ctx.beginPath()
    if (opts.axis === 'x') { ctx.moveTo(p, top); ctx.lineTo(p, bottom) } else { ctx.moveTo(left, p); ctx.lineTo(right, p) }
    ctx.stroke()
    if (opts.label) {
      ctx.setLineDash([])
      ctx.font = `12px ${t.font}`
      ctx.fillStyle = t.ink2
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      const lines = String(opts.label).split('\n')
      lines.forEach((l, k) => (opts.axis === 'x' ? ctx.fillText(l, p + 6, top + 8 + k * 14) : ctx.fillText(l, right + 6, p + (k - (lines.length - 1) / 2) * 14)))
    }
    ctx.restore()
  },
})

// Legend keys are solid swatches in the series colour (line datasets would otherwise show a hollow box).
const baseLabels = Chart.defaults.plugins.legend.labels.generateLabels
// Listed in data order, not draw order (a target line drawn on top would otherwise come first).
Chart.defaults.plugins.legend.labels.generateLabels = (chart) =>
  baseLabels(chart).sort((a, b) => (a.datasetIndex ?? a.index ?? 0) - (b.datasetIndex ?? b.index ?? 0)).map((item) => {
    const ds = chart.data.datasets[item.datasetIndex]
    const type = ds?.type ?? chart.config.type
    if (type === 'line' || type === 'radar') return { ...item, fillStyle: item.strokeStyle, lineWidth: 0, lineDash: [] }
    return { ...item, lineWidth: 0 }
  })

applyChartTheme()
// Loaded from <head> (classic kit), the body's font isn't known yet: read the theme again once it is.
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => applyChartTheme(), { once: true })
window.addEventListener('ds:apply', () => {
  requestAnimationFrame(() => {
    applyChartTheme()
    Object.values(Chart.instances).forEach((c) => {
      if (c.$bt24) return // BT24 chart components rebuild themselves
      c.update('none')
    })
  })
})

export default Chart
