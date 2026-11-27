/**
 * Split bar: parses "Name:value,Name:value" into parts with shares.
 *   <figure x-data="splitBar('Engineering:412,Operations:298')">…</figure>
 */
export default (spec = '') => {
  const raw = spec.split(',').map((s) => s.trim()).filter(Boolean).map((s) => {
    const i = s.lastIndexOf(':')
    return { name: s.slice(0, i).trim(), raw: Number(s.slice(i + 1)) || 0 }
  })
  if (raw.length > 6) console.warn('[BT24 split-bar] More than 6 parts: fold the smallest into "Other".')
  const total = raw.reduce((a, p) => a + p.raw, 0) || 1
  const n = new Intl.NumberFormat('en')
  const pc = new Intl.NumberFormat('en', { style: 'percent', maximumFractionDigits: 0 })
  return {
    parts: raw.map((p) => ({ ...p, value: n.format(p.raw), share: p.raw / total, pct: pc.format(p.raw / total) })),
  }
}
