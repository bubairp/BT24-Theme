/**
 * Range sliders: keeps the filled part of the track (--fill) and a linked
 * <output for="id" data-unit=" days"> in sync. Framework-free: runs on every
 * <input type="range" class="range"> on the page, including ones added later.
 */
const fmt = new Intl.NumberFormat('en')

export function syncRange(el) {
  const min = Number(el.min || 0)
  const max = Number(el.max || 100)
  el.style.setProperty('--fill', `${((Number(el.value) - min) / (max - min || 1)) * 100}%`)
  if (el.id) {
    const out = document.querySelector(`output[for~="${CSS.escape(el.id)}"]`)
    if (out) out.textContent = `${out.dataset.prefix ?? ''}${fmt.format(Number(el.value))}${out.dataset.unit ?? ''}`
  }
}

export function initRanges(root = document) {
  root.querySelectorAll('input[type="range"].range').forEach(syncRange)
}

document.addEventListener('input', (e) => e.target.matches?.('input[type="range"].range') && syncRange(e.target))
