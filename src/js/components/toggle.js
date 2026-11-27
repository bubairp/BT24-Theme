/**
 * Switch
 *   <button class="switch" x-data="toggle(true)" x-bind="control" aria-label="Email alerts"></button>
 * Inside a form, mirror the value into a hidden input: <input type="hidden" name="alerts" :value="on">
 */
export default (initial = false) => ({
  on: Boolean(initial),
  control: {
    type: 'button',
    role: 'switch',
    ':aria-checked'() {
      return String(this.on)
    },
    '@click'() {
      this.on = !this.on
      this.$dispatch('toggle-change', { value: this.on })
    },
  },
})
