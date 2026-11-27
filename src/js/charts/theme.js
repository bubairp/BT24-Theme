/**
 * Reads the chart palette and chrome from BT24 tokens on the chart's own element,
 * so a chart inside a [data-module] or [data-theme] wrapper picks up that context.
 * Chart.js can't parse oklch(), so every colour is resolved to rgb through a 1×1 canvas.
 */
const cache = new Map()
let ctx

export function toRGB(value) {
  const v = value.trim()
  if (!v || /^rgb/i.test(v)) return v
  if (cache.has(v)) return cache.get(v)
  ctx ??= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })
  ctx.clearRect(0, 0, 1, 1)
  ctx.fillStyle = '#000'
  ctx.fillStyle = v
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
  const out = a === 255 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${(a / 255).toFixed(3)})`
  cache.set(v, out)
  return out
}

/** rgb(a) string → rgba with a new alpha */
export function alpha(color, a) {
  const m = color.match(/\d+(\.\d+)?/g)
  if (!m) return color
  return `rgba(${m[0]}, ${m[1]}, ${m[2]}, ${a})`
}

export function readTheme(el) {
  const cs = getComputedStyle(el)
  const get = (name) => toRGB(cs.getPropertyValue(name))
  const h = parseFloat(cs.getPropertyValue('--module-h')) || 247
  const c = parseFloat(cs.getPropertyValue('--module-c')) || 0.13
  const dark = el.closest('[data-theme]')?.getAttribute('data-theme') === 'dark'
  return {
    dark,
    font: getComputedStyle(document.body ?? document.documentElement).fontFamily,
    mono: '"JetBrains Mono", ui-monospace, monospace',
    surface: get('--ds-surface'),
    surface2: get('--ds-surface-2'),
    surface3: get('--ds-surface-3'),
    line: get('--ds-line'),
    ink: get('--ds-ink'),
    ink2: get('--ds-ink-2'),
    ink3: get('--ds-ink-3'),
    grid: get('--ds-chart-grid'),
    axis: get('--ds-chart-axis'),
    accent: get('--ds-chart-accent'),
    other: get('--ds-chart-other'),
    series: [1, 2, 3, 4, 5, 6].map((i) => get(`--ds-chart-${i}`)),
    status: { success: get('--ds-success'), warning: get('--ds-warning'), danger: get('--ds-danger'), info: get('--ds-info') },
    /** Sequential ramp: the module hue, light → dark (heatmaps, calendars, funnels). */
    ramp(steps = 5) {
      const [lo, hi] = dark ? [0.32, 0.8] : [0.94, 0.42]
      return Array.from({ length: steps }, (_, i) => {
        const t = i / (steps - 1)
        const L = lo + (hi - lo) * t
        const C = c * (0.25 + 0.75 * t)
        return toRGB(`oklch(${L} ${C} ${h})`)
      })
    },
  }
}
