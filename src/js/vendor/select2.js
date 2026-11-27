/**
 * Select2 (https://select2.org) with BT24 defaults. Applies to every Select2 on the page,
 * including old code that calls $('#x').select2() directly. The look comes from pickers.css.
 */
import $ from './jquery'
import select2 from 'select2'

select2(window, $)

$.fn.select2.defaults.set('width', '100%')
$.fn.select2.defaults.set('language', {
  noResults: () => 'No matches',
  searching: () => 'Searching…',
  loadingMore: () => 'Loading more…',
  errorLoading: () => "Couldn't load the results. Try again.",
  inputTooShort: (a) => `Type ${a.minimum - a.input.length} more character${a.minimum - a.input.length === 1 ? '' : 's'}`,
  maximumSelected: (a) => `You can choose up to ${a.maximum}`,
  removeAllItems: () => 'Clear selection',
  removeItem: () => 'Remove',
  search: () => 'Search',
})

// Select2 changes the hidden <select> with jQuery's trigger('change'), which native listeners
// (the BT24 validator, Alpine @change) never see. Re-announce it as a native "bt:change" event
// instead of a second "change", so old jQuery handlers don't run twice.
$(document).on('change', 'select.select2-hidden-accessible', function (e) {
  if (!e.originalEvent) this.dispatchEvent(new CustomEvent('bt:change', { bubbles: true }))
})

// Keep the label's click working: Select2 hides the native select the label points at.
$(document).on('click', 'label[for]', function (e) {
  const el = document.getElementById(this.htmlFor)
  if (el?.classList.contains('select2-hidden-accessible') && !el.disabled) {
    e.preventDefault()
    $(el).select2('open')
  }
})

export default $
