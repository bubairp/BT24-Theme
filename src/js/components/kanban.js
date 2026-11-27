/**
 * Kanban board. Columns and cards come from JSON inside the partial (or cfg.columns / cfg.cards).
 *   {{#> patterns/kanban id="sprint" label="Sprint 46"}}
 *     <script type="application/json">{ "columns": [{ "id": "todo", "title": "To do", "wip": 6 }], "cards": [{ "id": "TSK-2207", "col": "todo", "title": "…" }] }</script>
 *   {{/patterns/kanban}}
 *
 * Card fields: id · col · title · assignee { name, initials } · due (YYYY-MM-DD) · priority urgent|high|medium|low ·
 *              tags [] · comments · changed (label: shows a revision mark, e.g. "Moved to Review by Sadia")
 * Moving cards
 *   Mouse    drag a card (5px threshold), drop it in any column. Touch: press and hold, then drag.
 *   Keyboard Space picks up · ←/→ change column · ↑/↓ change position · Space or Enter drops · Esc cancels.
 *            Without a card picked up, arrows move focus between cards. Enter opens a card.
 *   Every move is announced to screen readers.
 * Filters (filters=true in the partial): q (text in title or ID) · who (assignee name) · tag. Counts then read "2 of 5".
 * Add a card from outside: window.dispatchEvent(new CustomEvent('kanban:insert', { detail: { board: 'board-id', card } }))
 * Events: card-move { card, from, to, index } · card-open { card } · card-add { column }
 * WIP limit: a column's count turns amber when it holds more cards than its wip.
 */
export default (cfg = {}) => {
  let drag = null // pointer drag state (kept out of Alpine's reactivity)
  let suppressClick = false
  let board = null // the board element: methods run from cards that a move may have replaced, so $root/$el can't be trusted
  const emit = (name, detail) => board.dispatchEvent(new CustomEvent(name, { detail, bubbles: true }))

  return {
    columns: [],
    cards: [],
    grabbed: null, // keyboard pick-up: { id, col, index }
    live: '',
    q: '',
    who: '',
    tag: '',
    today: cfg.today ? new Date(cfg.today) : new Date(),

    init() {
      board = this.$root
      const json = (() => {
        const el = board.querySelector('script[type="application/json"]')
        return el ? JSON.parse(el.textContent) : {}
      })()
      this.columns = cfg.columns ?? json.columns ?? []
      this.cards = cfg.cards ?? json.cards ?? []
      window.addEventListener('kanban:insert', (e) => {
        if (e.detail?.board !== board.id || !e.detail.card) return
        this.cards.unshift(e.detail.card)
        this.focusCard(e.detail.card.id)
        this.say(`Added ${e.detail.card.title} to ${this.column(e.detail.card.col)?.title}.`)
      })
      // While a touch drag runs, stop the page from scrolling (must be a non-passive listener).
      board.addEventListener('touchmove', (e) => drag?.active && e.preventDefault(), { passive: false })
      board.addEventListener('click', (e) => {
        if (suppressClick) {
          e.stopPropagation()
          e.preventDefault()
          suppressClick = false
        }
      }, true)
    },

    /* ── Reading ──────────────────────────────────────────────────────── */
    /** Cards shown in a column (filters applied) · allIn: every card in it */
    cardsIn(col) {
      return this.cards.filter((c) => c.col === col && this.matches(c))
    },
    allIn(col) {
      return this.cards.filter((c) => c.col === col)
    },
    matches(c) {
      const q = this.q.trim().toLowerCase()
      if (q && !`${c.id} ${c.title}`.toLowerCase().includes(q)) return false
      if (this.who && c.assignee?.name !== this.who) return false
      if (this.tag && !(c.tags ?? []).includes(this.tag)) return false
      return true
    },
    get filtering() {
      return !!(this.q.trim() || this.who || this.tag)
    },
    get shown() {
      return this.cards.filter((c) => this.matches(c)).length
    },
    get people() {
      const seen = new Map()
      for (const c of this.cards) if (c.assignee && !seen.has(c.assignee.name)) seen.set(c.assignee.name, c.assignee)
      return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name))
    },
    get tags() {
      return [...new Set(this.cards.flatMap((c) => c.tags ?? []))].sort()
    },
    clearFilters() {
      this.q = ''
      this.who = ''
      this.tag = ''
    },
    column(id) {
      return this.columns.find((c) => c.id === id)
    },
    over(col) {
      const c = this.column(col)
      return !!c?.wip && this.allIn(col).length > c.wip
    },
    countLabel(col) {
      const c = this.column(col)
      const n = this.allIn(col).length
      const base = c?.wip ? `${n} / ${c.wip}` : String(n)
      return this.filtering ? `${this.cardsIn(col).length} of ${n}` : base
    },
    countText(col) {
      const c = this.column(col)
      const n = this.allIn(col).length
      const shown = this.filtering ? `${this.cardsIn(col).length} shown of ` : ''
      return c?.wip ? `${shown}${n} cards, limit ${c.wip}${n > c.wip ? ', over the limit' : ''}` : `${shown}${n} cards`
    },
    dueLabel(card) {
      if (!card.due) return ''
      return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(new Date(card.due))
    },
    late(card) {
      if (!card.due || card.col === (cfg.doneColumn ?? 'done')) return false
      return new Date(card.due) < new Date(this.today.toDateString())
    },

    /* ── Moving ───────────────────────────────────────────────────────── */
    moveTo(id, col, index) {
      const from = this.cards.findIndex((c) => c.id === id)
      if (from < 0) return
      const [card] = this.cards.splice(from, 1)
      card.col = col
      const peers = this.cards.filter((c) => c.col === col && this.matches(c)) // index counts the cards on show
      const at = index >= peers.length
        ? (peers.length ? this.cards.indexOf(peers[peers.length - 1]) + 1 : this.cards.length)
        : this.cards.indexOf(peers[index])
      this.cards.splice(at, 0, card)
    },
    position(id) {
      const card = this.cards.find((c) => c.id === id)
      return { col: card.col, index: this.cardsIn(card.col).indexOf(card) }
    },
    commit(card, from, to) {
      if (from.col === to.col && from.index === to.index) return
      emit('card-move', { card, from: from.col, to: to.col, index: to.index })
    },
    focusCard(id, tries = 8) {
      requestAnimationFrame(() => {
        const el = board.querySelector(`[data-card="${CSS.escape(id)}"]`)
        if (el) el.focus()
        else if (tries > 0) this.focusCard(id, tries - 1)
      })
    },
    say(text) {
      this.live = ''
      requestAnimationFrame(() => (this.live = text))
    },
    where(id) {
      const { col, index } = this.position(id)
      return `${this.column(col)?.title}, position ${index + 1} of ${this.cardsIn(col).length}`
    },

    /* ── Keyboard ─────────────────────────────────────────────────────── */
    key(e, card) {
      const k = e.key
      if (k === ' ' || (k === 'Enter' && this.grabbed)) {
        e.preventDefault()
        return this.grabbed ? this.drop() : this.grab(card)
      }
      if (k === 'Enter') return this.open(card)
      if (k === 'Escape' && this.grabbed) {
        e.preventDefault()
        return this.cancel()
      }
      const dir = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[k]
      if (!dir) return
      e.preventDefault()
      const { col, index } = this.position(card.id)
      const ci = this.columns.findIndex((c) => c.id === col)
      if (this.grabbed) {
        const toCol = this.columns[Math.min(Math.max(ci + dir[0], 0), this.columns.length - 1)].id
        const peers = this.cardsIn(toCol).filter((c) => c.id !== card.id)
        const toIndex = dir[0] ? Math.min(index, peers.length) : Math.min(Math.max(index + dir[1], 0), peers.length)
        this.moveTo(card.id, toCol, toIndex)
        this.focusCard(card.id)
        this.say(`${card.title}: ${this.where(card.id)}`)
      } else {
        // Move focus: up/down in the column, left/right to the nearest card in the next non-empty column.
        if (dir[1]) {
          const next = this.cardsIn(col)[index + dir[1]]
          if (next) this.focusCard(next.id)
        } else {
          for (let i = ci + dir[0]; i >= 0 && i < this.columns.length; i += dir[0]) {
            const list = this.cardsIn(this.columns[i].id)
            if (list.length) return this.focusCard(list[Math.min(index, list.length - 1)].id)
          }
        }
      }
    },
    grab(card) {
      this.grabbed = { id: card.id, ...this.position(card.id) }
      this.say(`Picked up ${card.title}. ${this.where(card.id)}. Use the arrow keys to move, Space to drop, Escape to cancel.`)
    },
    drop() {
      const card = this.cards.find((c) => c.id === this.grabbed.id)
      const from = this.grabbed
      this.grabbed = null
      const to = this.position(card.id)
      this.say(`Dropped ${card.title} in ${this.where(card.id)}.`)
      this.commit(card, from, to)
    },
    cancel() {
      const { id, col, index } = this.grabbed
      this.grabbed = null
      this.moveTo(id, col, index)
      this.focusCard(id)
      const card = this.cards.find((c) => c.id === id)
      this.say(`Move cancelled. ${card.title} is back in ${this.where(id)}.`)
    },

    /* ── Pointer drag ─────────────────────────────────────────────────── */
    down(e, card) {
      if (e.button !== 0 || this.grabbed || e.target.closest('a, input, select, textarea, [data-no-drag]')) return
      const el = e.currentTarget
      drag = { id: card.id, el, x: e.clientX, y: e.clientY, active: false, from: this.position(card.id), touch: e.pointerType !== 'mouse', timer: null }
      if (drag.touch) drag.timer = setTimeout(() => drag && this.startDrag(e.clientX, e.clientY), 280)
      const move = (ev) => this.pointerMove(ev)
      const up = (ev) => {
        window.removeEventListener('pointermove', move)
        window.removeEventListener('pointerup', up)
        window.removeEventListener('pointercancel', up)
        if (ev.type === 'pointerup' && drag?.active) this.pointerMove(ev) // settle on where the pointer was released
        this.pointerUp(ev)
      }
      window.addEventListener('pointermove', move)
      window.addEventListener('pointerup', up)
      window.addEventListener('pointercancel', up)
    },
    startDrag(x, y) {
      const r = drag.el.getBoundingClientRect()
      const ghost = drag.el.cloneNode(true)
      ghost.classList.add('kanban-ghost')
      ghost.setAttribute('x-ignore', '') // a static copy: Alpine must not bind it outside the board
      ghost.removeAttribute('data-card')
      ghost.removeAttribute('id')
      ghost.setAttribute('aria-hidden', 'true')
      Object.assign(ghost.style, { width: `${r.width}px`, left: `${r.left}px`, top: `${r.top}px` })
      document.body.append(ghost)
      Object.assign(drag, { active: true, ghost, dx: x - r.left, dy: y - r.top })
      this.dragging = drag.id
      navigator.vibrate?.(10)
    },
    pointerMove(e) {
      if (!drag) return
      if (!drag.active) {
        const far = Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > (drag.touch ? 8 : 5)
        if (!far) return
        if (drag.touch) { // moved before the long press: it's a scroll, not a drag
          clearTimeout(drag.timer)
          drag = null
          return
        }
        this.startDrag(e.clientX, e.clientY)
      }
      drag.ghost.style.left = `${e.clientX - drag.dx}px`
      drag.ghost.style.top = `${e.clientY - drag.dy}px`
      this.autoScroll(e.clientX, e.clientY)
      const target = document.elementFromPoint(e.clientX, e.clientY)?.closest('.kanban-col')
      board.querySelectorAll('.kanban-col.is-target').forEach((c) => c !== target && c.classList.remove('is-target'))
      if (!target || !board.contains(target)) return
      target.classList.add('is-target')
      const col = target.dataset.col
      const others = [...target.querySelectorAll('[data-card]')].filter((n) => n.dataset.card !== drag.id)
      let index = others.findIndex((n) => {
        const b = n.getBoundingClientRect()
        return e.clientY < b.top + b.height / 2
      })
      if (index < 0) index = others.length
      const now = this.position(drag.id)
      if (now.col !== col || now.index !== index) this.moveTo(drag.id, col, index)
    },
    pointerUp() {
      if (!drag) return
      clearTimeout(drag.timer)
      const d = drag
      drag = null
      this.dragging = null
      board.querySelectorAll('.kanban-col.is-target').forEach((c) => c.classList.remove('is-target'))
      if (!d.active) return
      d.ghost.remove()
      suppressClick = true
      setTimeout(() => (suppressClick = false), 0)
      const card = this.cards.find((c) => c.id === d.id)
      const to = this.position(d.id)
      this.say(`Moved ${card.title} to ${this.where(d.id)}.`)
      this.commit(card, d.from, to)
    },
    autoScroll(x, y) {
      const cols = board.querySelector('.kanban-cols')
      const r = cols.getBoundingClientRect()
      const edge = 48
      if (x < r.left + edge) cols.scrollLeft -= 14
      else if (x > r.right - edge) cols.scrollLeft += 14
      const list = document.elementFromPoint(x, y)?.closest('.kanban-list')
      if (list) {
        const lr = list.getBoundingClientRect()
        if (y < lr.top + edge) list.scrollTop -= 10
        else if (y > lr.bottom - edge) list.scrollTop += 10
      }
    },
    dragging: null,

    /* ── Opening and adding ───────────────────────────────────────────── */
    open(card) {
      emit('card-open', { card })
    },
    add(column) {
      emit('card-add', { column })
    },
  }
}
