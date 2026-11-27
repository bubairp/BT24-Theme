/**
 * $store.toasts
 *   toast({
 *     title, message?,
 *     tone?: 'success' | 'warning' | 'danger' | 'info' (default info),
 *     position?: 'bottom-right' (default) | 'bottom-left' | 'bottom-center' | 'top-right' | 'top-left' | 'top-center',
 *     timeout?: ms (0 = stays until dismissed; danger defaults to 0),
 *     action?: { label, run },                      one inline action (e.g. Undo)
 *     actions?: [{ label, run, primary? }],         two-button toast (custom content)
 *     avatar?: 'MH',                                initials instead of the status icon
 *     timer?: true                                  shows a countdown bar
 *   })
 * Render the regions once per page with {{> components/toast-region}}.
 * Timers pause while the pointer is over a toast or focus is inside it.
 * At most 4 toasts per position; the oldest goes first.
 */
let nextId = 1
const timers = new Map()
const MAX_PER_POSITION = 4

export default {
  items: [],
  positions: ['top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right'],

  push({ title, message = '', tone = 'info', position = 'bottom-right', timeout, action = null, actions = null, avatar = null, timer = false } = {}) {
    const id = nextId++
    const ms = timeout ?? (tone === 'danger' ? 0 : action || actions ? 8000 : 5000)
    const same = this.items.filter((t) => t.position === position)
    if (same.length >= MAX_PER_POSITION) this.dismiss(same[0].id)
    this.items.push({ id, title, message, tone, position, action, actions, avatar, ms, timer: timer && ms > 0, paused: false })
    if (ms) this.start(id, ms)
    return id
  },

  at(position) {
    const list = this.items.filter((t) => t.position === position)
    return position.startsWith('top') ? list.reverse() : list
  },

  start(id, ms) {
    timers.set(id, { at: Date.now(), left: ms, t: setTimeout(() => this.dismiss(id), ms) })
  },

  pause(id) {
    const tm = timers.get(id)
    const item = this.items.find((t) => t.id === id)
    if (item) item.paused = true
    if (!tm) return
    clearTimeout(tm.t)
    tm.left -= Date.now() - tm.at
  },

  resume(id) {
    const tm = timers.get(id)
    const item = this.items.find((t) => t.id === id)
    if (item) item.paused = false
    if (!tm) return
    this.start(id, Math.max(1500, tm.left))
  },

  runAction(item, action = item.action) {
    action?.run?.()
    this.dismiss(item.id)
  },

  dismiss(id) {
    clearTimeout(timers.get(id)?.t)
    timers.delete(id)
    this.items = this.items.filter((t) => t.id !== id)
  },

  clear() {
    this.items.forEach((t) => clearTimeout(timers.get(t.id)?.t))
    timers.clear()
    this.items = []
  },
}
