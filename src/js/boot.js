/**
 * BT24 UI · Alpine boot (shared by the site entry and the kit bundle)
 * Registers plugins, stores and every interactive component, then starts Alpine.
 * Page-specific modules (e.g. styleguide.js) register on `alpine:init` and are
 * loaded before this file.
 */

import Alpine from 'alpinejs'
import focus from '@alpinejs/focus'
import collapse from '@alpinejs/collapse'

import ui from './stores/ui'
import toasts from './stores/toasts'
import incident from './stores/incident'

import dropdown from './components/dropdown'
import dialog from './components/dialog'
import tabs from './components/tabs'
import toggle from './components/toggle'
import tooltip from './components/tooltip'
import pagination from './components/pagination'
import asyncAction from './components/asyncAction'
import copyText from './components/copyText'
import popover from './components/popover'
import combobox from './components/combobox'
import timepicker from './components/timepicker'
import datepicker from './components/datepicker'
import colorpicker from './components/colorpicker'
import carousel from './components/carousel'
import formValidation from './validation/alpine'
import accordion from './components/accordion'
import navbar from './components/navbar'
import scrollspy from './components/scrollspy'
import chart from './components/chart'
import datatable from './components/datatable'
import splitBar from './components/splitBar'
import calendar from './components/calendar'
import taskList from './components/taskList'
import widgetBoard from './components/widgetBoard'
import scrum from './components/scrum'
import taskDetail from './components/taskDetail'
import inbox from './components/inbox'
import tabScroller from './components/tabScroller'
import projectDetail from './components/projectDetail'
import projectForm from './components/projectForm'
import logWork from './components/logWork'
import appShell, { railSection } from './components/appShell'
import detailPanel from './components/detailPanel'
import kanban from './components/kanban'
import formPage from './components/formPage'
import { initRanges } from './components/range'
import { validate, autoValidate, Validator } from './validation/validator.js'

export function register(A = Alpine) {
  A.plugin(focus)
  A.plugin(collapse)

  A.store('ui', ui)
  A.store('toasts', toasts)
  A.store('incident', incident)

  A.data('dropdown', dropdown)
  A.data('dialog', dialog)
  A.data('tabs', tabs)
  A.data('toggle', toggle)
  A.data('tooltip', tooltip)
  A.data('pagination', pagination)
  A.data('asyncAction', asyncAction)
  A.data('copyText', copyText)
  A.data('popover', popover)
  A.data('combobox', combobox)
  A.data('timepicker', timepicker)
  A.data('datepicker', datepicker)
  A.data('colorpicker', colorpicker)
  A.data('carousel', carousel)
  A.data('formValidation', formValidation)
  A.data('accordion', accordion)
  A.data('navbar', navbar)
  A.data('scrollspy', scrollspy)
  A.data('chart', chart)
  A.data('datatable', datatable)
  A.data('splitBar', splitBar)
  A.data('calendar', calendar)
  A.data('taskList', taskList)
  A.data('widgetBoard', widgetBoard)
  A.data('scrum', scrum)
  A.data('taskDetail', taskDetail)
  A.data('inbox', inbox)
  A.data('tabScroller', tabScroller)
  A.data('projectDetail', projectDetail)
  A.data('projectForm', projectForm)
  A.data('logWork', logWork)
  // Patterns
  A.data('appShell', appShell)
  A.data('railSection', railSection)
  A.data('detailPanel', detailPanel)
  A.data('kanban', kanban)
  A.data('formPage', formPage)

  // Raise a toast from anywhere, including backend-rendered inline scripts:
  // toast({ title: 'Saved', tone: 'success' })
  window.toast = (opts) => A.store('toasts').push(opts)
}

// Framework-neutral validation: <form data-validate> works without Alpine, and the API is global
// for Blade/Django/plain pages: BT24.validate(form, opts), BT24.Validator.fromResponse(json)…
// Set before Alpine starts, so pages can add rules inside an 'alpine:init' listener.
window.BT24 = Object.assign(window.BT24 ?? {}, { validate, autoValidate, Validator })

register()
window.Alpine = Alpine
// Pages with their own module (data-page-script, see layouts/head.hbs) start once it has registered.
// The build may run that module before or after this one, so it signals with a flag and an event.
// The classic kit may also be included in <head> without defer (old pages), so wait for the DOM too.
const start = () => {
  if (window.__bt24Started) return
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true })
    return
  }
  window.__bt24Started = true
  Alpine.start()
}
if (!document.documentElement.hasAttribute('data-page-script') || window.__bt24PageReady) start()
else window.addEventListener('bt24:page-ready', start, { once: true })

const ready = () => {
  autoValidate()
  initRanges()
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready)
else ready()

export { Alpine, validate, autoValidate, Validator }
