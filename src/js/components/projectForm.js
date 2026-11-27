/**
 * Add project (Works project-new.html). Fields follow the live Add Project form: name, key, project type, team,
 * product owner, scrum master, lead developer, parent project, initial quote / ballpark hours and the variance
 * threshold for the sprint retrospective (blank = the team default).
 *   <div x-data="formPage"><form x-data="projectForm({ team: 'Web team', defaultVariance: 20 })" …>
 *     {{> works/projects-data}} {{> works/tasks-data}}   ← existing keys (for the unique check) and people
 *   </form></div>
 * The key is suggested from the name until you type your own; it must be 2–6 capital letters or digits, start with
 * a letter and not be taken. Errors show after the first submit (then live). Submit shows a "created" panel.
 */
const TYPES = ['Software', 'Website', 'Support', 'Internal']

export default (cfg = {}) => ({
  f: { name: '', key: '', type: '', team: cfg.team ?? '', owner: '', scrum: cfg.scrum ?? '', lead: '', parent: '', quote: '', ballpark: '', variance: '' },
  keyTouched: false,
  tried: false,
  created: null,
  people: {},
  projects: {},
  types: TYPES,
  teams: cfg.teams ?? ['Web team', 'Mobile team', 'Support team'],
  defaultVariance: cfg.defaultVariance ?? 20,

  init() {
    const root = this.$root
    this.projects = JSON.parse(root.querySelector('script[data-projects]')?.textContent ?? '{}')
    const data = JSON.parse(root.querySelector('script[type="application/json"]:not([data-projects]):not([data-milestones])')?.textContent ?? '{}')
    this.people = data.people ?? {}
    this.$watch('f.name', (v) => {
      if (!this.keyTouched) this.f.key = this.suggestKey(v)
    })
  },

  /** "Customer Portal" → "CP", "Studio" → "STU"; a number is added when the key is taken. */
  suggestKey(name) {
    const words = String(name).toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').split(/\s+/).filter(Boolean)
    if (!words.length) return ''
    let k = words.length > 1 ? words.map((w) => w[0]).join('').slice(0, 4) : words[0].slice(0, 3)
    if (!/^[A-Z]/.test(k)) k = `P${k}`
    let out = k
    for (let i = 2; this.projects[out]; i++) out = `${k}${i}`
    return out.slice(0, 6)
  },
  typeKey(v) {
    this.keyTouched = v !== ''
    this.f.key = v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)
  },

  get errors() {
    const e = {}
    const num = (v) => v === '' || (Number(v) >= 0 && Number.isFinite(Number(v)))
    if (!this.f.name.trim()) e.name = 'Enter the project name.'
    if (!this.f.key) e.key = 'Enter a key.'
    else if (!/^[A-Z][A-Z0-9]{1,5}$/.test(this.f.key)) e.key = '2 to 6 capital letters or digits, starting with a letter.'
    else if (this.projects[this.f.key]) e.key = `${this.f.key} is taken by ${this.projects[this.f.key].name}.`
    if (!this.f.type) e.type = 'Choose the project type.'
    if (!this.f.team) e.team = 'Choose the team.'
    if (!this.f.scrum) e.scrum = 'Choose the scrum master.'
    if (!num(this.f.quote)) e.quote = 'Hours, 0 or more.'
    if (!num(this.f.ballpark)) e.ballpark = 'Hours, 0 or more.'
    if (this.f.variance !== '' && !(Number(this.f.variance) >= 0 && Number(this.f.variance) <= 100)) e.variance = '0 to 100, or leave it blank.'
    return e
  },
  /** Error for a field, only once the form has been submitted. */
  err(k) {
    return this.tried ? this.errors[k] ?? '' : ''
  },
  get keyOk() {
    return this.f.key && !this.errors.key
  },
  get ballparkNote() {
    const q = Number(this.f.quote)
    const b = Number(this.f.ballpark)
    if (!q || !b) return ''
    const d = Math.round(((b - q) / q) * 100)
    return d === 0 ? 'Same as the quote' : d < 0 ? `${-d}% under the quote` : `${d}% over the quote`
  },

  submit() {
    this.tried = true
    const bad = Object.keys(this.errors)
    if (bad.length) {
      const id = { name: 'np-name', key: 'np-key', type: 'np-type', team: 'np-team', scrum: 'np-scrum', quote: 'np-quote', ballpark: 'np-ball', variance: 'np-var' }[bad[0]]
      this.$nextTick(() => document.getElementById(id)?.focus())
      window.toast?.({ title: `Check ${bad.length} ${bad.length === 1 ? 'field' : 'fields'}`, tone: 'danger' })
      return
    }
    this.$dispatch('form:saving')
    setTimeout(() => {
      this.$dispatch('form:saved')
      this.created = { key: this.f.key, name: this.f.name.trim() }
      window.toast?.({ title: `${this.f.key} created`, message: this.f.name.trim(), tone: 'success' })
      this.$nextTick(() => document.getElementById('np-done')?.focus())
    }, 500)
  },
  another() {
    this.f = { name: '', key: '', type: '', team: cfg.team ?? '', owner: '', scrum: cfg.scrum ?? '', lead: '', parent: '', quote: '', ballpark: '', variance: '' }
    this.keyTouched = false
    this.tried = false
    this.created = null
    this.$nextTick(() => document.getElementById('np-name')?.focus())
  },
})
