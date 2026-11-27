/**
 * Chart, powered by Chart.js 4 (https://www.chartjs.org), loaded on demand.
 *
 *   {{#> components/chart kind="bar" title="Hires by month" opts="stack: true"}}
 *     <script type="application/json">{ "categories": [...], "series": [{ "name": "Engineering", "data": [...] }] }</script>
 *   {{/components/chart}}
 *
 * Data: a JSON <script> inside the chart, `data: {...}` in the config, or `url: '/api/…'` (GET, JSON).
 * Kinds: line · area · bar · waterfall · band · donut · pie · scatter · bubble · radar · gauge · funnel ·
 *        timeline · spark · live. Data shapes: docs/design-system.md § 17.
 * Options (in `opts`): stack · horizontal · labels · markers · smooth · zero · unit · format
 *        ('number' | 'percent' | 'currency') · currency · decimals ·
 *        option: { … } raw Chart.js options, merged last (escape hatch).
 * Live:  kind 'live' + live: { interval: 2000, points: 60, source: 'fnName' } — window[fnName](series)
 *        returns the next value (or one per series). A Pause button is always shown (WCAG 2.2.2).
 *
 * Every chart has a table view (the accessible twin), CSV and PNG downloads, and re-colours itself
 * when the theme or module changes. `data` may come from the page's Alpine state (it is copied). Call `refresh(data?)` to reload: the old render stays, dimmed,
 * until the new data arrives (no skeleton flash). Plain `new Chart(...)` code is themed too (vendor/chart.js).
 */
import { readTheme } from '../charts/theme.js'
import { build } from '../charts/recipes.js'

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v)
function merge(a, b) {
  if (!isObj(b)) return a
  const out = { ...a }
  for (const [k, v] of Object.entries(b)) out[k] = isObj(v) && isObj(a?.[k]) ? merge(a[k], v) : v
  return out
}

/** A plain copy of chart data. Data from an Alpine scope arrives as a reactive Proxy, which structuredClone rejects. */
const plain = (d) => JSON.parse(JSON.stringify(d))

function hasData(d) {
  if (!d) return false
  if (d.value != null) return true
  const lists = [d.series?.flatMap((s) => s.data), d.items, d.values, d.steps, d.data, d.mean]
  return lists.some((l) => Array.isArray(l) && l.length > 0)
}

export default (cfg = {}) => {
  // Not reactive: Chart.js instances must stay outside Alpine's proxy, so they live in this closure.
  const _ = { chart: null, Chart: null, data: null, timer: null, onTheme: null, tip: null }

  return {
    state: 'loading', // loading · ready · empty · error
    view: 'chart',
    busy: false,
    paused: false,
    table: { head: [], rows: [], num: [] },
    center: null,
    status: null,
    legend: null,
    gauge: null,
    error: '',

    async init() {
      try {
        const [mod, data] = await Promise.all([import('../vendor/chart.js'), this.load()])
        _.Chart = mod.default
        _.data = data
        this.state = hasData(data) ? 'ready' : 'empty'
        await this.$nextTick()
        await new Promise(requestAnimationFrame) // x-show reveals the canvas box a frame later
        if (this.state === 'ready') this.draw()
      } catch (e) {
        console.error('[BT24 chart]', e)
        this.error = cfg.errorText ?? "The chart data couldn't be loaded."
        this.state = 'error'
      }
      _.onTheme = () => requestAnimationFrame(() => this.state === 'ready' && this.draw())
      window.addEventListener('ds:apply', _.onTheme)
      if (cfg.kind === 'live' && this.state === 'ready') this.startLive()
    },

    async load() {
      if (cfg.data) return plain(cfg.data)
      if (cfg.url) {
        const res = await fetch(cfg.url, { headers: { Accept: 'application/json' } })
        if (!res.ok) throw new Error(`${res.status} ${res.statusText}`)
        return res.json()
      }
      const el = this.$root.querySelector('script[type="application/json"]')
      return el ? JSON.parse(el.textContent) : null
    },

    draw() {
      const T = readTheme(this.$root)
      const out = build(cfg.kind, _.data, T, { ...cfg })
      this.table = out.table
      this.center = out.center ?? null
      this.status = out.status ?? null
      this.legend = out.legend ?? null
      this.gauge = out.gauge ?? null
      _.tip = out.tip

      const config = out.config
      config.options.plugins ??= {}
      if (config.options.plugins.tooltip?.enabled !== false) {
        config.options.plugins.tooltip = { enabled: false, external: (ctx) => this.renderTip(ctx) }
      }
      if (cfg.option) config.options = merge(config.options, cfg.option)

      _.chart?.destroy()
      _.chart = new _.Chart(this.$refs.canvas, config)
      _.chart.$bt24 = true
      // If the box was still hidden when Chart.js measured it, measure again once it is visible.
      requestAnimationFrame(() => _.chart?.canvas && !_.chart.canvas.width && _.chart.resize())
      this.$dispatch('chart-ready', { chart: _.chart })
    },

    /* ── Tooltip: HTML, values first; text set with textContent (labels may come from data) ── */
    renderTip({ tooltip }) {
      const box = this.$refs.tip
      if (!box) return
      if (tooltip.opacity === 0 || !tooltip.dataPoints?.length || !_.tip) {
        box.hidden = true
        return
      }
      const items = tooltip.dataPoints
      const rows = _.tip.rows ? _.tip.rows(items) : items.map((it) => _.tip.row(it))
      if (!rows.length) {
        box.hidden = true
        return
      }
      box.replaceChildren()
      const head = document.createElement('div')
      head.className = 'chart-tip-head'
      head.textContent = _.tip.title(items)
      box.append(head)
      for (const [color, value, name] of rows) {
        const row = document.createElement('div')
        row.className = 'chart-tip-row'
        const key = document.createElement('span')
        key.className = 'chart-tip-key'
        key.style.setProperty('--key', color)
        const b = document.createElement('b')
        b.textContent = value
        const n = document.createElement('span')
        n.textContent = name ?? ''
        row.append(key, b, n)
        box.append(row)
      }
      box.hidden = false
      // Beside the caret, kept inside the plot box.
      const body = this.$refs.canvas.parentElement
      const w = box.offsetWidth, h = box.offsetHeight
      let x = tooltip.caretX + 14
      if (x > body.clientWidth - w - 4) x = tooltip.caretX - w - 14
      const y = Math.min(Math.max(4, tooltip.caretY - h / 2), body.clientHeight - h - 4)
      box.style.transform = `translate(${Math.max(4, x)}px, ${Math.max(4, y)}px)`
    },

    hideTip() {
      if (this.$refs.tip) this.$refs.tip.hidden = true
    },

    /** Reload data (from url / JSON / the argument) keeping the current render dimmed meanwhile. */
    async refresh(next) {
      this.busy = true
      try {
        _.data = next ? plain(next) : await this.load()
        this.state = hasData(_.data) ? 'ready' : 'empty'
        await this.$nextTick()
        await new Promise(requestAnimationFrame) // x-show reveals the canvas box a frame later
        if (this.state === 'ready') this.draw()
      } catch (e) {
        this.error = cfg.errorText ?? "The chart data couldn't be loaded."
        this.state = 'error'
      } finally {
        this.busy = false
      }
    },

    async retry() {
      this.state = 'loading'
      await this.refresh()
    },

    /* ── Live (streaming) ─────────────────────────────────────────────── */
    startLive() {
      const live = cfg.live ?? {}
      const points = live.points ?? 60
      const source = typeof live.source === 'string' ? window[live.source] : live.source
      const tick = () => {
        if (this.paused || document.hidden || !_.chart) return
        const series = _.data.series
        const now = Date.now()
        const next = source ? source(series) : series.map((s) => {
          const last = s.data.at(-1)?.[1] ?? 50
          return Math.round((last + (Math.random() - 0.5) * (live.noise ?? 4)) * 10) / 10
        })
        const vals = Array.isArray(next) ? next : [next]
        series.forEach((s, i) => {
          s.data.push([now, vals[i] ?? null])
          if (s.data.length > points) s.data.shift()
          _.chart.data.datasets[i].data = s.data.map(([x, y]) => ({ x, y }))
        })
        const span = series[0].data.at(-1)[0] - series[0].data[0][0]
        if (_.chart.options.scales?.x) Object.assign(_.chart.options.scales.x, { min: series[0].data[0][0], max: series[0].data.at(-1)[0] })
        _.chart.update('none')
        if (this.view === 'table' && span) this.table = build(cfg.kind, _.data, readTheme(this.$root), { ...cfg }).table
      }
      _.timer = setInterval(tick, live.interval ?? 2000)
    },

    togglePause() {
      this.paused = !this.paused
    },

    /* ── View and downloads ───────────────────────────────────────────── */
    setView(v) {
      this.view = v
      this.hideTip()
      if (v === 'chart') this.$nextTick(() => _.chart?.resize())
    },

    downloadCSV() {
      const cell = (s) => `"${String(s).replace(/"/g, '""')}"`
      const csv = [this.table.head, ...this.table.rows].map((r) => r.map(cell).join(',')).join('\r\n')
      this.save(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }), 'csv')
    },

    downloadPNG() {
      const src = this.$refs.canvas
      if (!src) return
      // The canvas is transparent: paint the chart surface behind it.
      const c = document.createElement('canvas')
      c.width = src.width
      c.height = src.height
      const ctx = c.getContext('2d')
      ctx.fillStyle = readTheme(this.$root).surface
      ctx.fillRect(0, 0, c.width, c.height)
      ctx.drawImage(src, 0, 0)
      this.save(c.toDataURL('image/png'), 'png')
    },

    save(blobOrUrl, ext) {
      const a = document.createElement('a')
      a.href = typeof blobOrUrl === 'string' ? blobOrUrl : URL.createObjectURL(blobOrUrl)
      a.download = `${(cfg.filename ?? this.$root.querySelector('.chart-title')?.textContent ?? 'chart').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}.${ext}`
      a.click()
      if (typeof blobOrUrl !== 'string') setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    },

    destroy() {
      clearInterval(_.timer)
      window.removeEventListener('ds:apply', _.onTheme)
      _.chart?.destroy()
    },
  }
}
