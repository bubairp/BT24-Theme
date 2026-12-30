/**
 * Combobox: searchable select powered by Select2 (https://select2.org), loaded on demand.
 *
 * Progressive enhancement: it enhances a native <select> (options, optgroups, `multiple`, `selected`,
 * `disabled` all come from the markup) and keeps it as the form value. Old code can still call
 * $('#x').select2({...}) directly; the BT24 look applies to every Select2 (pickers.css).
 *
 *   <div x-data="combobox({ clearable: true })"><select x-ref="native">…</select></div>
 *   (use {{> components/combobox}} for the full markup)
 *
 * Config
 *   placeholder   text shown when empty (single selects also need an empty first <option>)
 *   clearable     × button clears the selection
 *   creatable     lets people add a new value (Select2 "tags")
 *   max           selection limit for multiple
 *   source        async (query) => [{ value, label, desc? }]   server search, 250ms delay
 *   options       raw Select2 options, merged last
 * Option description line: <option data-desc="Payroll lead · Dhaka">
 * Emits `combobox-change` with { value } (string, or array for multiple).
 */
export default (cfg = {}) => {
  let $el = null

  return {
    async init() {
      const { default: $ } = await import('../vendor/select2.js')
      const el = this.$refs.native
      $el = $(el)
      const host = el.closest('.modal, .drawer, .popover')
      const label = document.querySelector(`label[for="${el.id}"]`)

      // Two-line options: name, then the data-desc line. Built with .text(), so it's always escaped.
      const template = (item) => {
        if (!item.id || item.loading) return item.text
        const desc = item.desc ?? item.element?.dataset?.desc
        const out = $('<span class="s2-option"></span>').append($('<span class="s2-name"></span>').text(item.text))
        if (desc) out.append($('<span class="combo-desc"></span>').text(desc))
        return out
      }

      $el.select2({
        placeholder: cfg.placeholder ?? el.dataset.placeholder ?? 'Select…',
        allowClear: !!cfg.clearable,
        tags: !!cfg.creatable,
        maximumSelectionLength: el.multiple ? cfg.max ?? 0 : 0,
        dropdownParent: host ? $(host) : $(document.body),
        closeOnSelect: !el.multiple,
        templateResult: template,
        templateSelection: (item) => item.text,
        ...(cfg.source && {
          minimumInputLength: 0,
          ajax: {
            delay: 250,
            transport: (params, success, failure) => {
              const p = cfg.source(params.data.term ?? '')
                .then((list) => success({ results: list.map((o) => ({ id: o.value, text: o.label, desc: o.desc })) }))
                .catch(failure)
              return { abort() {} }
            },
            processResults: (data) => data,
          },
        }),
        ...(cfg.creatable && { createTag: (p) => (p.term.trim() ? { id: p.term.trim(), text: p.term.trim(), newTag: true } : null) }),
        ...(cfg.options ?? {}),
      })

      // Accessible name and description for the box people actually focus.
      const box = $el.next('.select2-container').find('.select2-selection')
      if (label) {
        label.id ||= `${el.id}-label`
        box.attr('aria-labelledby', [label.id, box.attr('aria-labelledby')].filter(Boolean).join(' '))
        $el.next('.select2-container').find('.select2-search__field').attr('aria-label', label.textContent.trim())
      }
      for (const a of ['aria-describedby', 'aria-invalid', 'aria-required']) if (el.hasAttribute(a)) box.attr(a, el.getAttribute(a))
      if (el.required) box.attr('aria-required', 'true')

      $el.on('change.bt24', () => this.$dispatch('combobox-change', { value: $el.val() }))

      // A native form reset restores the <select> value but leaves Select2 showing the old
      // selection. Re-render once the reset has settled (and re-emit so listeners recount).
      el.form?.addEventListener('reset', () => setTimeout(() => $el.trigger('change')))
    },

    destroy() {
      if ($el?.data('select2')) $el.off('.bt24').select2('destroy')
    },
  }
}
