/**
 * Notification inbox (OpenProject-style): reasons on the left, notifications in the middle, the selected task's
 * activity on the right (patterns/activity, so you can reply in place).
 *   <div x-data="inbox"><script type="application/json" data-inbox>{ "items": [ … ], "people": [ … ] }</script> … </div>
 * item: { id, reason (mentioned | assignee | accountable | watcher | dateAlert | shared), key, type, title, project,
 *         status, tone, by, when, unread, count, watching, activity: [ activity items ] }
 * Filters: reason or project (left), Unread / All (middle). Opening a notification marks it read.
 */
import { activityMixin, withMixin } from '../lib/activity'

const REASONS = [
  { value: 'mentioned', label: 'Mentioned', icon: 'at' },
  { value: 'assignee', label: 'Assignee', icon: 'user-check' },
  { value: 'accountable', label: 'Accountable', icon: 'user-star' },
  { value: 'watcher', label: 'Watcher', icon: 'eye' },
  { value: 'dateAlert', label: 'Date alert', icon: 'calendar-due' },
  { value: 'shared', label: 'Shared', icon: 'share' },
]

export default () => {
  let root = null
  return withMixin(
    {
      me: { name: 'Arjun Mitra', initials: 'AM' },
      people: [],
      items: [],
      reasons: REASONS,
      reason: '',
      project: '',
      show: 'unread', // unread | all
      selectedId: null,

      init() {
        root = this.$root
        const d = JSON.parse(root.querySelector('script[data-inbox]')?.textContent ?? '{}')
        this.items = d.items ?? []
        this.people = d.people ?? []
        // Wide screens open the first notification; phones start on the list
        if (matchMedia('(min-width: 80rem)').matches && this.list[0]) this.open(this.list[0], false)
      },

      get list() {
        return this.items.filter(
          (n) => (this.show === 'all' || n.unread || n.id === this.selectedId) && (!this.reason || n.reason === this.reason) && (!this.project || n.project === this.project),
        )
      },
      get unreadTotal() {
        return this.items.filter((n) => n.unread).length
      },
      unreadBy(reason) {
        return this.items.filter((n) => n.unread && n.reason === reason).length
      },
      get projects() {
        const map = new Map()
        this.items.filter((n) => n.unread).forEach((n) => map.set(n.project, (map.get(n.project) ?? 0) + 1))
        return [...map.entries()].map(([name, count]) => ({ name, count }))
      },
      reasonLabel(r) {
        return REASONS.find((x) => x.value === r)?.label ?? r
      },
      pick(reason = '', project = '') {
        Object.assign(this, { reason, project })
      },

      /* ── Selection ── */
      get selected() {
        return this.items.find((n) => n.id === this.selectedId) ?? null
      },
      // the activity mixin reads and writes the selected task's activity
      get activity() {
        return this.selected?.activity ?? []
      },
      open(n, markRead = true) {
        this.selectedId = n.id
        if (markRead) n.unread = false
        this.actFilter = 'all'
        this.$nextTick(() => root.querySelector('.act-list')?.scrollTo({ top: 0 }))
      },
      close() {
        this.selectedId = null
      },
      toggleRead(n) {
        n.unread = !n.unread
      },
      markAllRead() {
        const was = this.items.filter((n) => n.unread)
        if (!was.length) return
        was.forEach((n) => (n.unread = false))
        window.toast?.({ title: `${was.length} notifications marked as read`, tone: 'success', action: { label: 'Undo', run: () => was.forEach((n) => (n.unread = true)) } })
      },
      toggleWatch(n) {
        n.watching = !n.watching
        window.toast?.({ title: n.watching ? `Watching ${n.key}` : `Stopped watching ${n.key}`, message: n.watching ? '' : 'You only hear about it when you are mentioned or assigned.', tone: 'success' })
      },
    },
    activityMixin(),
  )
}
