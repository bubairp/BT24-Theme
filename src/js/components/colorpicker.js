/**
 * Colour picker, powered by Coloris (https://coloris.js.org): saturation/brightness area,
 * hue slider, swatches and a hex field, all keyboard-operable.
 *   x-data="colorpicker({ value: '#894095' })"  on a wrapper holding <input x-ref="input" data-coloris>
 * Also reports which text colour reads on the choice (WCAG AA = 4.5:1).
 * Emits `color-change` with { value }.
 */
const SWATCHES = [
  '#0467A8', '#894095', '#5953B5', '#00737E', '#2D8949', '#A06700', '#C44039', '#4F5864',
  '#1E2329', '#B5367B', '#0F7FA8', '#6B8E23', '#C2611F', '#8A5A44', '#3B5BDB', '#7A8794',
]

let configured = false

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05)

export default (cfg = {}) => ({
  value: (cfg.value ?? '#0467A8').toUpperCase(),

  get valid() {
    return /^#[0-9A-F]{6}$/i.test(this.value)
  },
  get onWhite() {
    return this.valid ? ratio(this.value, '#FFFFFF') : 0
  },
  get onDark() {
    return this.valid ? ratio(this.value, '#1E2329') : 0
  },
  get textColour() {
    return this.onWhite >= this.onDark ? '#FFFFFF' : '#1E2329'
  },
  get textAdvice() {
    if (!this.valid) return 'Enter a 6-digit hex colour, like #0467A8.'
    const white = this.onWhite >= this.onDark
    const r = white ? this.onWhite : this.onDark
    return `${white ? 'White' : 'Dark'} text · ${r.toFixed(1)}:1 ${r >= 4.5 ? 'AA' : 'below AA, avoid for text'}`
  },

  async init() {
    const { default: Coloris } = await import('@melloware/coloris')
    if (!configured) {
      Coloris.init()
      Coloris({
        el: '[data-coloris]',
        theme: 'large',
        themeMode: document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
        format: 'hex',
        alpha: false,
        wrap: true,
        swatches: cfg.swatches ?? SWATCHES,
        focusInput: true,
        closeButton: true,
        closeLabel: 'Done',
        a11y: { open: 'Open colour picker', close: 'Close colour picker', swatch: 'Colour swatch', input: 'Hex colour' },
      })
      // Follow the BT24 theme switch.
      window.addEventListener('ds:apply', (e) => Coloris({ themeMode: e.detail.theme === 'dark' ? 'dark' : 'light' }))
      configured = true
    }
    const input = this.$refs.input
    // Inside a modal or drawer the rest of the page is inert: open the picker inside the dialog.
    const host = input.closest('.modal, .drawer, .popover')
    if (host && !host.id) host.id = `bt-host-${Math.random().toString(36).slice(2, 8)}`
    const useParent = () => Coloris({ parent: host ? `#${host.id}` : 'body' })
    input.addEventListener('pointerdown', useParent, true)
    input.addEventListener('focus', useParent, true)
    input.value = this.value
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.addEventListener('input', () => {
      this.value = input.value.toUpperCase()
      if (this.valid) this.$dispatch('color-change', { value: this.value })
    })
  },
})
