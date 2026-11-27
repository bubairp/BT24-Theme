/**
 * BT24 Validator: framework-agnostic form validation with accessible, custom messages.
 * No dependencies. Works with plain HTML, Alpine, React, Vue, Svelte, Laravel Blade, Django…
 *
 * ── Use it ──────────────────────────────────────────────────────────────────
 *   <form data-validate> … </form>                      auto-enhanced on page load (kit / BT24 pages)
 *   const v = validate(form, { onSubmit(data) {…} })    JS API (any framework); v.destroy() to clean up
 *   <form x-data="formValidation">                      Alpine adapter
 *
 * ── Rules ───────────────────────────────────────────────────────────────────
 * Read from native attributes (required, type=email|url|number, min, max, minlength, maxlength,
 * pattern) and from data-rules="required|email|between:1,30|after:start_date|async:emailFree".
 * Or pass them in JS: validate(form, { rules: { email: 'required|email' } }) (handy in React/Vue).
 *
 * ── Messages ────────────────────────────────────────────────────────────────
 * Defaults are specific and use the field's label ("Enter your work email").
 * Override per field: data-msg-required="Enter the employee's legal name" · data-msg (any rule)
 * Override globally: Validator.messages.email = (label) => '…'
 * Success line after an async check: data-msg-valid="This email is free to use"
 *
 * ── Behaviour ("reward early, punish late") ─────────────────────────────────
 * A field is checked when the person leaves it (only if they changed it). Once it shows an
 * error it re-checks on every keystroke, so the error clears as soon as it's fixed.
 * On submit every field is checked, an error summary lists the problems with links,
 * focus moves to it, and nothing is sent until the form is valid.
 *
 * ── Events (for any framework) ──────────────────────────────────────────────
 *   field: bt:invalid { name, message, rule } · bt:valid { name }
 *   form:  bt:validated { valid, errors } · bt:submit { data } (cancelable; default = native submit)
 *
 * ── Server errors ───────────────────────────────────────────────────────────
 *   v.setErrors(Validator.fromResponse(json))   Laravel 422, Django REST, RFC 7807, [{ field, message }]
 *   <form data-server-errors='{"email":["Already registered"]}'>   rendered on load
 */

/* ── helpers ──────────────────────────────────────────────────────────────── */
const ICON_ERROR =
  '<svg class="ti" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg>'
const ICON_OK =
  '<svg class="ti" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0"/><path d="M9 12l2 2l4 -4"/></svg>'

const lc = (s) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s)
const isEmpty = (v) => (Array.isArray(v) ? v.length === 0 : v == null || String(v).trim() === '')
const toDate = (s) => (/^\d{4}-\d{2}-\d{2}/.test(s ?? '') ? String(s).slice(0, 10) : null)
const fmtDate = (iso) => {
  const d = toDate(iso)
  if (!d) return iso
  const [y, m, day] = d.split('-').map(Number)
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(y, m - 1, day))
}
const todayIso = () => {
  const n = new Date()
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`
}
let uid = 0

/** Parse "required|between:1,30|pattern:EMP-\d{4}" → [['required', []], ['between', ['1','30']], ['pattern', ['EMP-\d{4}']]] */
function parseRules(str) {
  if (!str) return []
  return str
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const i = s.indexOf(':')
      if (i < 0) return [s, []]
      const name = s.slice(0, i)
      const arg = s.slice(i + 1)
      return [name, name === 'pattern' ? [arg] : arg.split(',')]
    })
}

/* ── rules: (value, args, ctx) → true | false ─────────────────────────────── */
const RULES = {
  required: (v, _, c) => (c.kind === 'checkbox' ? c.el.checked : !isEmpty(v)),
  accepted: (v, _, c) => c.el.checked,
  email: (v) => /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(v),
  url: (v) => {
    try {
      const u = new URL(v)
      return /^https?:$/.test(u.protocol)
    } catch {
      return false
    }
  },
  number: (v) => v !== '' && !Number.isNaN(Number(v)),
  integer: (v) => /^-?\d+$/.test(String(v).trim()),
  min: (v, [a]) => Number(v) >= Number(a),
  max: (v, [a]) => Number(v) <= Number(a),
  between: (v, [a, b]) => Number(v) >= Number(a) && Number(v) <= Number(b),
  minlength: (v, [a]) => String(v).length >= Number(a),
  maxlength: (v, [a]) => String(v).length <= Number(a),
  pattern: (v, [re]) => new RegExp(`^(?:${re})$`).test(v),
  digits: (v, [n]) => new RegExp(`^\\d{${n}}$`).test(v),
  phone: (v) => /^\+?[\d\s()-]{7,}$/.test(v) && (v.match(/\d/g) ?? []).length >= 7 && (v.match(/\d/g) ?? []).length <= 15,
  same: (v, [other], c) => v === c.valueOf(other),
  different: (v, [other], c) => v !== c.valueOf(other),
  date: (v) => !!toDate(v),
  after: (v, [ref], c) => !toDate(v) || !c.dateOf(ref) || toDate(v) > c.dateOf(ref),
  afterOrEqual: (v, [ref], c) => !toDate(v) || !c.dateOf(ref) || toDate(v) >= c.dateOf(ref),
  before: (v, [ref], c) => !toDate(v) || !c.dateOf(ref) || toDate(v) < c.dateOf(ref),
  /** "HH:MM" strings compare correctly as text */
  afterTime: (v, [ref], c) => !/^\d{2}:\d{2}/.test(v) || !/^\d{2}:\d{2}/.test(c.valueOf(ref)) || v > c.valueOf(ref),
  /** Range picker value "2026-12-14 – 2026-12-17": both ends chosen */
  range: (v) => (String(v).match(/\d{4}-\d{2}-\d{2}/g) ?? []).length === 2,
  maxdays: (v, [n]) => {
    const [a, b] = String(v).match(/\d{4}-\d{2}-\d{2}/g) ?? []
    return !a || !b || (new Date(b) - new Date(a)) / 864e5 + 1 <= Number(n)
  },
  minselected: (v, [n]) => [].concat(v).filter(Boolean).length >= Number(n),
  maxselected: (v, [n]) => [].concat(v).filter(Boolean).length <= Number(n),
  password: (v, [n = 10]) => String(v).length >= Number(n) && /[a-z]/i.test(v) && /\d/.test(v),
  filesize: (_, [kb], c) => [...(c.el.files ?? [])].every((f) => f.size <= Number(kb) * 1024),
  filetype: (_, types, c) =>
    [...(c.el.files ?? [])].every((f) => types.some((t) => f.name.toLowerCase().endsWith(`.${t.trim().toLowerCase()}`))),
}

/* ── messages: (label, args, ctx) → string ────────────────────────────────── */
const MESSAGES = {
  required: (l, _, c) =>
    c.kind === 'checkbox' ? `Confirm “${l}” to continue` : c.kind === 'choice' ? `Choose ${lc(l)}` : `Enter ${lc(l)}`,
  accepted: (l) => `Confirm “${l}” to continue`,
  email: () => 'Enter an email address like name@company.com',
  url: () => 'Enter a web address that starts with https://',
  number: (l) => `${l} must be a number`,
  integer: (l) => `${l} must be a whole number`,
  min: (l, [a]) => `${l} must be ${a} or more`,
  max: (l, [a]) => `${l} must be ${a} or less`,
  between: (l, [a, b]) => `${l} must be between ${a} and ${b}`,
  minlength: (l, [a]) => `${l} must be at least ${a} characters`,
  maxlength: (l, [a]) => `${l} must be ${a} characters or fewer`,
  pattern: (l) => `${l} isn't in the right format`,
  digits: (l, [n]) => `${l} must be exactly ${n} digits`,
  phone: () => 'Enter a phone number, like +880 1712 345678',
  same: (l, [o], c) => `${l} must match ${lc(c.labelOf(o))}`,
  different: (l, [o], c) => `${l} must be different from ${lc(c.labelOf(o))}`,
  date: () => 'Enter a real date, like 28 Nov 2026',
  after: (l, [r], c) => `${l} must be after ${c.describeDate(r)}`,
  afterOrEqual: (l, [r], c) => `${l} must be on or after ${c.describeDate(r)}`,
  before: (l, [r], c) => `${l} must be before ${c.describeDate(r)}`,
  afterTime: (l, [r], c) => `${l} must be later than ${lc(c.labelOf(r))} (${c.valueOf(r)})`,
  range: () => 'Choose both the first and the last day',
  maxdays: (_, [n]) => `Choose ${n} days or fewer`,
  minselected: (_, [n]) => `Choose at least ${n}`,
  maxselected: (_, [n]) => `Choose ${n} or fewer`,
  password: (_, [n = 10]) => `Use at least ${n} characters, with a letter and a number`,
  filesize: (_, [kb]) => `Choose a file smaller than ${Number(kb) >= 1024 ? `${Math.round(kb / 1024)} MB` : `${kb} KB`}`,
  filetype: (_, types) => `Choose a ${types.map((t) => t.trim().toUpperCase()).join(', ')} file`,
  async: (l) => `This ${lc(l)} can't be used`,
}

/* ── the validator ────────────────────────────────────────────────────────── */
export class Validator {
  static rules = RULES
  static messages = MESSAGES
  /** Async rules: Validator.asyncRules.emailFree = async (value, ctx) => true | 'message' */
  static asyncRules = {}

  /** Normalise common server error formats into { field: 'message' } */
  static fromResponse(json) {
    if (!json || typeof json !== 'object') return {}
    const out = {}
    const put = (k, v) => (out[k] = Array.isArray(v) ? v[0] : String(v))
    if (json.errors && !Array.isArray(json.errors)) Object.entries(json.errors).forEach(([k, v]) => put(k, v)) // Laravel, Rails
    else if (Array.isArray(json.errors)) json.errors.forEach((e) => put(e.field ?? e.path ?? e.name ?? e.param, e.message ?? e.msg ?? e.reason)) // express-validator, generic
    else if (Array.isArray(json['invalid-params'])) json['invalid-params'].forEach((p) => put(p.name, p.reason)) // RFC 7807
    else Object.entries(json).forEach(([k, v]) => Array.isArray(v) && put(k, v)) // Django REST
    return out
  }

  constructor(form, opts = {}) {
    this.form = form
    this.opts = { summary: true, summaryMin: 1, focus: true, liveAfterError: true, asyncDelay: 400, ...opts }
    this.state = new Map() // name → { dirty, error, rule, pending, valid }
    this.timers = new Map()
    this.seq = new Map()
    this.submitted = false
    this.id = `btv-${++uid}`

    form.noValidate = true // our messages replace the browser bubbles; attributes stay for no-JS fallback
    form.setAttribute('data-validating', '')
    this.live = document.createElement('div')
    this.live.className = 'sr-only'
    this.live.setAttribute('aria-live', 'polite')
    form.append(this.live)

    this.onInput = this.onInput.bind(this)
    this.onChange = this.onChange.bind(this)
    this.onBlur = this.onBlur.bind(this)
    this.onSubmit = this.onSubmit.bind(this)
    this.onReset = this.onReset.bind(this)
    form.addEventListener('input', this.onInput)
    form.addEventListener('change', this.onChange)
    // Select2 changes the native select through jQuery, which native listeners don't see; vendor/select2.js re-announces it.
    form.addEventListener('bt:change', this.onChange)
    form.addEventListener('focusout', this.onBlur)
    form.addEventListener('submit', this.onSubmit)
    form.addEventListener('reset', this.onReset)

    if (form.dataset.serverErrors) {
      try {
        this.setErrors(Validator.fromResponse(JSON.parse(form.dataset.serverErrors)))
      } catch {
        /* ignore malformed JSON */
      }
    }
  }

  destroy() {
    const f = this.form
    f.removeEventListener('input', this.onInput)
    f.removeEventListener('change', this.onChange)
    f.removeEventListener('focusout', this.onBlur)
    f.removeEventListener('submit', this.onSubmit)
    f.removeEventListener('reset', this.onReset)
    this.timers.forEach(clearTimeout)
    this.live.remove()
    f.removeAttribute('data-validating')
  }

  /* ── field discovery ─────────────────────────────────────────────────── */
  /** One entry per field name (radio groups and checkbox groups collapse to one) */
  fields() {
    const seen = new Set()
    const out = []
    for (const el of this.form.elements) {
      if (!el.name || el.disabled || seen.has(el.name)) continue
      if (['submit', 'button', 'reset', 'fieldset'].includes(el.type)) continue
      if (el.type === 'hidden' && !el._flatpickr && !el.dataset.rules) continue
      if (!this.rulesFor(el).length) continue
      seen.add(el.name)
      out.push(el)
    }
    return out
  }

  rulesFor(el) {
    const list = []
    const jsRules = this.opts.rules?.[el.name] ?? this.opts.rules?.[el.name.replace(/\[\]$/, '')]
    const add = (r) => !list.some(([n]) => n === r[0]) && list.push(r)
    if (el.hasAttribute('required') || this.groupHasRequired(el)) add(['required', []])
    if (el.type === 'email') add(['email', []])
    if (el.type === 'url') add(['url', []])
    if (el.type === 'number') add(['number', []])
    if (el.hasAttribute('min') && el.type === 'number') add(['min', [el.min]])
    if (el.hasAttribute('max') && el.type === 'number') add(['max', [el.max]])
    if (el.hasAttribute('minlength')) add(['minlength', [el.getAttribute('minlength')]])
    if (el.hasAttribute('maxlength') && el.tagName !== 'TEXTAREA') add(['maxlength', [el.getAttribute('maxlength')]])
    if (el.hasAttribute('pattern')) add(['pattern', [el.getAttribute('pattern')]])
    parseRules(el.dataset.rules).forEach((r) => {
      const i = list.findIndex(([n]) => n === r[0])
      i >= 0 ? (list[i] = r) : list.push(r)
    })
    parseRules(jsRules).forEach((r) => {
      const i = list.findIndex(([n]) => n === r[0])
      i >= 0 ? (list[i] = r) : list.push(r)
    })
    // "required" first, async last
    return list.sort((a, b) => (a[0] === 'required' ? -1 : b[0] === 'required' ? 1 : a[0] === 'async' ? 1 : b[0] === 'async' ? -1 : 0))
  }

  groupHasRequired(el) {
    if (el.type !== 'radio' && !(el.type === 'checkbox' && el.name.endsWith('[]'))) return false
    return [...this.form.querySelectorAll(`[name="${CSS.escape(el.name)}"]`)].some((x) => x.required)
  }

  kindOf(el) {
    if (el.type === 'checkbox' && !el.name.endsWith('[]')) return 'checkbox'
    if (el.tagName === 'SELECT' || el.type === 'radio' || el.type === 'checkbox' || el._flatpickr || el.dataset.kind === 'choice') return 'choice'
    return 'text'
  }

  /** Elements by name only (form.elements.namedItem also matches ids, which pickers move around) */
  named(name) {
    const list = [...this.form.elements].filter((e) => e.name === name)
    return list.length > 1 ? list : list[0]
  }

  /** Value of a field by element or name */
  valueOf(elOrName) {
    const el = typeof elOrName === 'string' ? this.named(elOrName) : elOrName
    if (!el) return ''
    if (Array.isArray(el)) {
      const first = el[0]
      if (first?.type === 'checkbox') return [...el].filter((x) => x.checked).map((x) => x.value)
      return el.value
    }
    if (el.type === 'radio') return this.form.querySelector(`[name="${CSS.escape(el.name)}"]:checked`)?.value ?? ''
    if (el.type === 'checkbox') {
      if (el.name.endsWith('[]')) return [...this.form.querySelectorAll(`[name="${CSS.escape(el.name)}"]:checked`)].map((x) => x.value)
      return el.checked ? el.value : ''
    }
    if (el.tagName === 'SELECT' && el.multiple) return [...el.selectedOptions].map((o) => o.value)
    if (el.type === 'file') return el.files?.length ? el.files[0].name : ''
    return el.value
  }

  labelOf(elOrName) {
    const el = typeof elOrName === 'string' ? this.named(elOrName) : elOrName
    const first = Array.isArray(el) ? el[0] : el
    if (!first) return String(elOrName)
    if (first.dataset.label) return first.dataset.label
    // flatpickr moves the id (and so the <label for>) to its visible alt input
    const id = first._flatpickr?.altInput?.id || first.id
    const group = (first.type === 'radio' || first.name?.endsWith('[]')) && first.closest('fieldset')?.querySelector('legend')
    const label =
      group ||
      (id && this.form.querySelector(`label[for="${CSS.escape(id)}"]`)) ||
      first.closest('label')
    const text = label ? [...label.childNodes].filter((n) => n.nodeType === 3 || !n.matches?.('.req, .opt, .check-desc, input')).map((n) => n.textContent).join('') : first.getAttribute('aria-label') ?? first.name
    return text.replace(/\s+/g, ' ').trim()
  }

  dateOf(ref) {
    if (ref === 'today') return todayIso()
    if (toDate(ref)) return toDate(ref)
    return toDate(this.valueOf(ref))
  }

  describeDate(ref) {
    if (ref === 'today') return 'today'
    if (toDate(ref)) return fmtDate(ref)
    const v = this.dateOf(ref)
    return v ? `${lc(this.labelOf(ref))} (${fmtDate(v)})` : lc(this.labelOf(ref))
  }

  /** Select2's visible box for an enhanced <select> (Select2 hides the select and inserts its container after it) */
  select2Of(el) {
    const c = el.classList?.contains('select2-hidden-accessible') && el.nextElementSibling
    return c?.classList?.contains('select2-container') ? c : null
  }

  /** The element people see and focus: flatpickr's alt input, Select2's box, or the field */
  targetOf(el) {
    if (el._flatpickr?.altInput) return el._flatpickr.altInput
    if (this.select2Of(el)) return this.select2Of(el).querySelector('.select2-selection')
    if (el.type === 'radio' || (el.type === 'checkbox' && el.name.endsWith('[]'))) return this.form.querySelector(`[name="${CSS.escape(el.name)}"]`)
    return el
  }

  /** Where the message goes: the .field wrapper, the group's fieldset, or the checkbox label */
  containerOf(el) {
    if (el.type === 'radio' || (el.type === 'checkbox' && el.name.endsWith('[]'))) return el.closest('fieldset') ?? el.closest('.field') ?? el.parentElement
    return el.closest('.field') ?? el.closest('.check')?.parentElement ?? el.parentElement
  }

  fieldFromEvent(t) {
    if (!(t instanceof Element)) return null
    for (const el of this.fields()) {
      if (el === t || (el.name && t.name === el.name && t.form === this.form)) return el
      if (el._flatpickr?.altInput === t) return el
      if (this.select2Of(el)?.contains(t)) return el
    }
    return null
  }

  ctx(el) {
    return {
      el,
      kind: this.kindOf(el),
      form: this.form,
      valueOf: (n) => this.valueOf(n),
      labelOf: (n) => this.labelOf(n),
      dateOf: (r) => this.dateOf(r),
      describeDate: (r) => this.describeDate(r),
    }
  }

  st(name) {
    if (!this.state.has(name)) this.state.set(name, { dirty: false, error: '', rule: '', pending: false, valid: false })
    return this.state.get(name)
  }

  /* ── validation ──────────────────────────────────────────────────────── */
  /** Synchronous rules only → { valid, rule, message } */
  checkSync(el) {
    const value = this.valueOf(el)
    const c = this.ctx(el)
    const label = this.labelOf(el)
    for (const [rule, args] of this.rulesFor(el)) {
      if (rule === 'async') continue
      if (rule !== 'required' && rule !== 'accepted' && isEmpty(value)) continue // only "required" complains about empty
      const fn = Validator.rules[rule]
      if (!fn) continue
      if (!fn(value, args, c)) {
        const custom = el.dataset[`msg${rule.charAt(0).toUpperCase()}${rule.slice(1)}`] ?? el.dataset.msg
        return { valid: false, rule, message: custom ?? Validator.messages[rule]?.(label, args, c) ?? `${label} isn't valid` }
      }
    }
    return { valid: true }
  }

  /** Full check, including async rules. Resolves to { valid, rule, message } */
  async checkField(el) {
    const sync = this.checkSync(el)
    if (!sync.valid) return sync
    const value = this.valueOf(el)
    const asyncRule = this.rulesFor(el).find(([r]) => r === 'async')
    if (!asyncRule || isEmpty(value)) return sync
    const [name] = asyncRule[1]
    const fn = Validator.asyncRules[name]
    if (!fn) return sync
    const s = this.st(el.name)
    const ticket = (this.seq.get(el.name) ?? 0) + 1
    this.seq.set(el.name, ticket)
    s.pending = true
    this.render(el)
    let res
    try {
      res = await fn(value, this.ctx(el))
    } catch {
      res = 'We couldn’t check this right now. Try again.'
    }
    if (this.seq.get(el.name) !== ticket) return { stale: true }
    s.pending = false
    if (res === true) return { valid: true, checked: true }
    return { valid: false, rule: 'async', message: typeof res === 'string' ? res : el.dataset.msgAsync ?? Validator.messages.async(this.labelOf(el)) }
  }

  async validateField(el) {
    const res = await this.checkField(el)
    if (res.stale) return this.st(el.name).error ? false : true
    const s = this.st(el.name)
    const hadError = !!s.error
    s.error = res.valid ? '' : res.message
    s.rule = res.valid ? '' : res.rule
    s.valid = res.valid
    s.checked = !!res.checked
    s.server = false
    this.render(el)
    if (!res.valid && (!hadError || hadError !== res.message)) this.announce(`${this.labelOf(el)}: ${res.message}`)
    el.dispatchEvent(new CustomEvent(res.valid ? 'bt:valid' : 'bt:invalid', { bubbles: true, detail: { name: el.name, message: s.error, rule: s.rule } }))
    this.updateSummary()
    return res.valid
  }

  async validateAll() {
    const fields = this.fields()
    const results = await Promise.all(fields.map((el) => this.validateField(el)))
    const valid = results.every(Boolean)
    this.form.dispatchEvent(new CustomEvent('bt:validated', { detail: { valid, errors: this.errors() } }))
    return valid
  }

  errors() {
    const out = {}
    this.state.forEach((s, name) => s.error && (out[name] = s.error))
    return out
  }

  /** Show errors from the server (or anywhere): { email: 'Already registered' } */
  setErrors(map) {
    Object.entries(map).forEach(([name, message]) => {
      const key = String(name).replace(/\.(\d+)\./g, '[$1][').replace(/\.(\d+)$/, '[$1]')
      const el = this.named(name) ?? this.named(key) ?? this.named(`${name}[]`)
      const field = Array.isArray(el) ? el[0] : el
      if (!field) return
      Object.assign(this.st(field.name), { error: message, rule: 'server', valid: false, server: true, dirty: true })
      this.render(field)
    })
    this.submitted = true
    this.updateSummary(true)
    this.focusFirstProblem()
  }

  clearErrors() {
    this.state.forEach((s) => Object.assign(s, { error: '', rule: '', valid: false, pending: false, checked: false }))
    this.fields().forEach((el) => this.render(el))
    this.updateSummary()
  }

  /* ── rendering ───────────────────────────────────────────────────────── */
  render(el) {
    const s = this.st(el.name)
    const box = this.containerOf(el)
    const target = this.targetOf(el)
    const id = (el.id || target?.id || `${this.id}-${el.name.replace(/\W/g, '')}`)
    const errId = `${id}-error`
    let msg = box.querySelector(`#${CSS.escape(errId)}`) ?? box.querySelector(':scope > .field-error')
    if (!msg) {
      msg = document.createElement('p')
      msg.className = 'field-error'
      msg.id = errId
      msg.hidden = true
      box.append(msg)
    }
    if (!msg.id) msg.id = errId
    let ok = box.querySelector(':scope > .field-success')
    const okText = el.dataset.msgValid

    if (s.error) {
      msg.innerHTML = `${ICON_ERROR}<span></span>`
      msg.lastChild.textContent = s.error
      msg.hidden = false
    } else {
      msg.hidden = true
    }
    if (okText) {
      if (!ok) {
        ok = document.createElement('p')
        ok.className = 'field-success'
        ok.id = `${id}-valid`
        box.append(ok)
      }
      ok.innerHTML = `${ICON_OK}<span></span>`
      ok.lastChild.textContent = okText
      ok.hidden = !(s.valid && s.checked && !s.error)
    }

    box.dataset.state = s.pending ? 'pending' : s.error ? 'invalid' : s.valid && s.checked ? 'valid' : ''
    const targets = new Set([el, target])
    if (el.type === 'radio' || (el.type === 'checkbox' && el.name.endsWith('[]'))) this.form.querySelectorAll(`[name="${CSS.escape(el.name)}"]`).forEach((x) => targets.add(x))
    targets.forEach((t) => {
      if (!t) return
      if (s.error) t.setAttribute('aria-invalid', 'true')
      else t.removeAttribute('aria-invalid')
      const ids = new Set((t.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean))
      s.error ? ids.add(msg.id) : ids.delete(msg.id)
      ids.size ? t.setAttribute('aria-describedby', [...ids].join(' ')) : t.removeAttribute('aria-describedby')
      if (t === target) t.toggleAttribute('aria-busy', !!s.pending)
    })
    this.renderPassword(el)
  }

  /** Live checklist for data-rules="password:N" fields (auto-created under the field) */
  renderPassword(el) {
    const r = this.rulesFor(el).find(([n]) => n === 'password')
    if (!r) return
    const n = Number(r[1][0] ?? 10)
    const v = String(this.valueOf(el))
    const box = this.containerOf(el)
    let list = box.querySelector(':scope > .pw-rules')
    if (!list) {
      list = document.createElement('ul')
      list.className = 'pw-rules'
      list.setAttribute('aria-label', 'Password requirements')
      list.innerHTML = `<li data-check="len">At least ${n} characters</li><li data-check="letter">A letter</li><li data-check="number">A number</li>`
      const after = box.querySelector(':scope > .input-group, :scope > .input') ?? el
      after.after(list)
    }
    const met = { len: v.length >= n, letter: /[a-z]/i.test(v), number: /\d/.test(v) }
    list.querySelectorAll('li').forEach((li) => {
      const m = met[li.dataset.check]
      li.dataset.met = String(m)
      li.setAttribute('aria-label', `${li.textContent}: ${m ? 'done' : 'not yet'}`)
    })
  }

  summaryEl() {
    let el = this.form.querySelector('[data-error-summary]')
    if (!el) {
      el = document.createElement('div')
      el.setAttribute('data-error-summary', '')
      this.form.prepend(el)
    }
    return el
  }

  updateSummary(force = false) {
    if (!this.opts.summary || (!this.submitted && !force)) return
    const errs = []
    this.fields().forEach((f) => {
      const s = this.st(f.name)
      if (s.error) errs.push({ el: f, message: s.error })
    })
    const box = this.summaryEl()
    if (errs.length < this.opts.summaryMin) {
      box.hidden = true
      box.innerHTML = ''
      return
    }
    box.hidden = false
    box.classList.add('form-summary')
    box.setAttribute('role', 'alert')
    box.tabIndex = -1
    const title = errs.length === 1 ? 'There is a problem' : `There are ${errs.length} problems`
    box.innerHTML = `${ICON_ERROR}<div><p class="form-summary-title"></p><ul></ul></div>`
    box.querySelector('.form-summary-title').textContent = title
    const ul = box.querySelector('ul')
    errs.forEach(({ el, message }) => {
      const li = document.createElement('li')
      const a = document.createElement('a')
      const t = this.targetOf(el)
      a.href = `#${t?.id ?? ''}`
      a.textContent = message
      a.addEventListener('click', (e) => {
        e.preventDefault()
        this.focusField(el)
      })
      li.append(a)
      ul.append(li)
    })
  }

  focusField(el) {
    const t = this.targetOf(el)
    t?.focus({ preventScroll: true })
    ;(this.containerOf(el) ?? t)?.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }

  focusFirstProblem() {
    if (!this.opts.focus) return
    const box = this.form.querySelector('[data-error-summary]:not([hidden])')
    if (box) {
      box.focus({ preventScroll: true })
      box.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
      return
    }
    const first = this.fields().find((f) => this.st(f.name).error)
    if (first) this.focusField(first)
  }

  announce(text) {
    this.live.textContent = ''
    requestAnimationFrame(() => (this.live.textContent = text))
  }

  /* ── events ──────────────────────────────────────────────────────────── */
  onInput(e) {
    const el = this.fieldFromEvent(e.target)
    if (!el) return
    const s = this.st(el.name)
    s.dirty = true
    if (s.server) Object.assign(s, { server: false })
    this.renderPassword(el)
    const hasAsync = this.rulesFor(el).some(([r]) => r === 'async')
    // Punish late, reward early: only re-check while typing once the field shows an error (or after submit).
    if (s.error || this.submitted || (hasAsync && s.checked)) {
      clearTimeout(this.timers.get(el.name))
      if (hasAsync) {
        s.checked = false
        this.timers.set(el.name, setTimeout(() => this.validateField(el), this.opts.asyncDelay))
        const sync = this.checkSync(el)
        if (!sync.valid || s.error) {
          Object.assign(s, { error: sync.valid ? '' : sync.message, rule: sync.rule ?? '' })
          this.render(el)
          this.updateSummary()
        }
      } else {
        this.validateField(el)
      }
    }
  }

  onChange(e) {
    const el = this.fieldFromEvent(e.target)
    if (!el) return
    const s = this.st(el.name)
    s.dirty = true
    // Choices (select, checkbox, radio, pickers) are final on change: check now.
    if (this.kindOf(el) !== 'text' || s.error || this.submitted) this.validateField(el)
    // Fields that depend on this one (after:start_date, same:password) re-check if they already show errors.
    this.fields().forEach((other) => {
      if (other === el) return
      const deps = this.rulesFor(other).some(([, args]) => args.includes(el.name))
      if (deps && (this.st(other.name).error || this.st(other.name).dirty)) this.validateField(other)
    })
  }

  onBlur(e) {
    const el = this.fieldFromEvent(e.target)
    if (!el) return
    // Ignore focus moving inside the same widget (Select2 dropdown, flatpickr calendar).
    if (e.relatedTarget && this.fieldFromEvent(e.relatedTarget) === el) return
    const s = this.st(el.name)
    if (s.dirty || s.error) this.validateField(el)
  }

  async onSubmit(e) {
    if (this.bypass) return
    e.preventDefault()
    this.submitted = true
    this.fields().forEach((f) => (this.st(f.name).dirty = true))
    const submitter = e.submitter
    submitter?.setAttribute('aria-busy', 'true')
    const valid = await this.validateAll()
    submitter?.removeAttribute('aria-busy')
    this.updateSummary()
    if (!valid) {
      this.focusFirstProblem()
      return
    }
    const fd = new FormData(this.form)
    const data = Object.fromEntries([...new Set(fd.keys())].map((k) => [k, fd.getAll(k).length > 1 ? fd.getAll(k) : fd.get(k)]))
    if (this.opts.onSubmit) return this.opts.onSubmit(data, this)
    const go = this.form.dispatchEvent(new CustomEvent('bt:submit', { cancelable: true, detail: { data, validator: this } }))
    if (go) {
      this.bypass = true
      this.form.requestSubmit ? this.form.requestSubmit(submitter) : this.form.submit()
      this.bypass = false
    }
  }

  onReset() {
    this.submitted = false
    requestAnimationFrame(() => {
      this.state.clear()
      this.fields().forEach((el) => this.render(el))
      const box = this.form.querySelector('[data-error-summary]')
      if (box) {
        box.hidden = true
        box.innerHTML = ''
      }
    })
  }
}

/** validate(form, opts) → Validator. Safe to call twice: returns the existing instance. */
export function validate(form, opts = {}) {
  if (!form) throw new Error('validate(form): form element is required')
  if (form._btValidator) return form._btValidator
  const v = new Validator(form, opts)
  form._btValidator = v
  return v
}

/** Enhance every <form data-validate> on the page (and ones added later). */
export function autoValidate(root = document) {
  root.querySelectorAll('form[data-validate]').forEach((f) => validate(f))
}
