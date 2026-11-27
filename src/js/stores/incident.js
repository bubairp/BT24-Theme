/**
 * $store.incident: Telemetry incident mode.
 *   $store.incident.start({ ref: 'INC-0412', severity: 'critical', title: 'Cold-chain sensors offline', startedAt: '2026-11-26T14:02:00' })
 *   $store.incident.acknowledge('Rafiq Islam') · $store.incident.resolve()
 *
 * While active, <html data-incident="critical|major">: the incident bar shows under the topbar,
 * elements with .incident-quiet step back and .incident-only appear. Backends can render
 * data-incident on <html> directly; the store picks the details up from data-incident-* attributes.
 */
export default {
  active: false,
  ref: '',
  severity: 'critical', // 'critical' | 'major'
  title: '',
  startedAt: null,
  owner: '',
  now: Date.now(),
  _timer: null,

  init() {
    const d = document.documentElement.dataset
    if (d.incident) {
      this.start({ severity: d.incident, ref: d.incidentRef, title: d.incidentTitle, startedAt: d.incidentStarted, owner: d.incidentOwner })
    }
  },

  start({ ref = '', severity = 'critical', title = '', startedAt = null, owner = '' } = {}) {
    Object.assign(this, { active: true, ref, severity, title, owner, startedAt: startedAt ? new Date(startedAt).getTime() : Date.now() })
    document.documentElement.dataset.incident = severity
    clearInterval(this._timer)
    this.now = Date.now()
    this._timer = setInterval(() => (this.now = Date.now()), 1000)
    window.dispatchEvent(new CustomEvent('incident:change', { detail: { active: true, ref, severity } }))
  },

  acknowledge(owner) {
    this.owner = owner
    window.dispatchEvent(new CustomEvent('incident:ack', { detail: { ref: this.ref, owner } }))
  },

  resolve() {
    const ref = this.ref
    this.active = false
    clearInterval(this._timer)
    delete document.documentElement.dataset.incident
    window.dispatchEvent(new CustomEvent('incident:change', { detail: { active: false, ref } }))
  },

  /** "18 min" · "1 h 04 min": time since the incident started */
  get elapsed() {
    if (!this.startedAt) return ''
    const m = Math.max(0, Math.floor((this.now - this.startedAt) / 60000))
    return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`
  },

  get startedLabel() {
    return this.startedAt ? new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(this.startedAt) : ''
  },
}
