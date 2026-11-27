/**
 * Copy a value to the clipboard (styleguide token swatches, API keys, IDs).
 *   <button x-data="copyText('--ds-accent')" @click="copy" :aria-label="copied ? 'Copied' : 'Copy'">
 */
export default (value = '') => ({
  copied: false,
  async copy() {
    try {
      await navigator.clipboard.writeText(value)
      this.copied = true
      setTimeout(() => (this.copied = false), 1200)
    } catch {
      window.toast?.({ title: 'Your browser blocked copying', message: value, tone: 'warning' })
    }
  },
})
