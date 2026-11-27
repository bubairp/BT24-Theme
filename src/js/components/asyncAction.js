/**
 * Loading state for any async button.
 *   <button class="btn btn-primary"
 *           x-data="asyncAction(() => fetch('/api/save', { method: 'POST' }), { success: 'Saved' })"
 *           x-bind="button">Save</button>
 * Sets aria-busy while the promise runs (CSS draws the spinner) and blocks double submits.
 */
const demo = () => new Promise((resolve) => setTimeout(resolve, 1400))

export default (action = demo, { success, error } = {}) => ({
  busy: false,

  async run() {
    if (this.busy) return
    this.busy = true
    try {
      await action()
      if (success) window.toast?.({ title: success, tone: 'success' })
    } catch (e) {
      window.toast?.({ title: error ?? 'Could not complete the action', message: e?.message ?? '', tone: 'danger' })
    } finally {
      this.busy = false
    }
  },

  button: {
    ':aria-busy'() {
      return String(this.busy)
    },
    '@click.prevent'() {
      this.run()
    },
  },
})
