/**
 * Alpine adapter for the BT24 Validator.
 *   <form x-data="formValidation({ onSubmit: (data) => save(data) })"> … </form>
 * Exposes `errors` (name → message), `valid` and `submitting` to the template,
 * and the validator itself as `validator` (setErrors, clearErrors, validateAll…).
 */
import { validate } from './validator.js'

export default (opts = {}) => ({
  validator: null,
  errors: {},
  valid: true,
  submitting: false,

  init() {
    this.validator = validate(this.$el, {
      ...opts,
      onSubmit: opts.onSubmit
        ? async (data, v) => {
            this.submitting = true
            try {
              await opts.onSubmit.call(this, data, v)
            } finally {
              this.submitting = false
            }
          }
        : undefined,
    })
    this.$el.addEventListener('bt:validated', (e) => {
      this.valid = e.detail.valid
      this.errors = e.detail.errors
    })
    const sync = () => (this.errors = this.validator.errors())
    this.$el.addEventListener('bt:invalid', sync)
    this.$el.addEventListener('bt:valid', sync)
  },

  destroy() {
    this.validator?.destroy()
    delete this.$el._btValidator
  },
})
