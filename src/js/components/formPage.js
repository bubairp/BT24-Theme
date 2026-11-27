/**
 * Form page: tracks unsaved changes for the sticky action bar and warns before leaving.
 *   <div x-data="formPage">  <form x-data="formValidation(…)" …> … </form>  </div>
 *
 * dirty     true once any field changes; back to false after reset() or a 'form:saved' event
 * saving    set while your save runs: formPage.saving = true / false, or dispatch 'form:saving' / 'form:saved'
 * savedAt   time of the last save, shown as "Saved 14:32"
 * The browser's "Leave site?" prompt appears while dirty (unless cfg.warn === false).
 */
export default (cfg = {}) => ({
  dirty: false,
  saving: false,
  savedAt: null,

  init() {
    const mark = (e) => {
      if (e.target.closest('[data-form-ignore]')) return
      this.dirty = true
    }
    this.$root.addEventListener('input', mark)
    this.$root.addEventListener('change', mark)
    this.$root.addEventListener('form:saving', () => (this.saving = true))
    this.$root.addEventListener('form:saved', () => this.saved())
    this.$root.addEventListener('reset', () => this.$nextTick(() => (this.dirty = false)))
    if (cfg.warn !== false) {
      window.addEventListener('beforeunload', (e) => {
        if (this.dirty) e.preventDefault()
      })
    }
  },

  saved() {
    this.saving = false
    this.dirty = false
    this.savedAt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(new Date())
  },

  get status() {
    if (this.saving) return 'Saving…'
    if (this.dirty) return 'Unsaved changes'
    if (this.savedAt) return `Saved ${this.savedAt}`
    return 'No changes'
  },
})
