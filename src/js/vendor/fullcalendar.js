/**
 * FullCalendar 6 (https://fullcalendar.io, MIT) with BT24 defaults, exposed as window.FullCalendar.
 * Month, week, day and list views, plus drag-to-move, resize and select (interaction plugin).
 *
 * Old code that calls  new FullCalendar.Calendar(el, {...})  directly gets the BT24 look and defaults:
 * the colours come from the --fc-* variables set in src/css/calendar.css, and the options below are merged
 * under whatever the page passes. Pass your own `plugins` and they are added to these.
 */
import { Calendar as FCCalendar } from '@fullcalendar/core'
import * as FCCore from '@fullcalendar/core'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import listPlugin from '@fullcalendar/list'
import interactionPlugin from '@fullcalendar/interaction'
import enGb from '@fullcalendar/core/locales/en-gb'

export const plugins = [dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]

const hm = { hour: '2-digit', minute: '2-digit', hour12: false }

/** The defaults every BT24 calendar starts from. */
export const defaults = {
  plugins,
  locales: [enGb],
  locale: 'en-gb', // 26 Nov 2026, 24-hour times
  firstDay: 0,
  height: 'auto',
  fixedWeekCount: false,
  dayMaxEvents: true,
  nowIndicator: true,
  eventInteractive: true, // events are focusable and open with Enter
  navLinks: false,
  weekNumbers: false,
  eventTimeFormat: hm,
  slotLabelFormat: hm,
  slotMinTime: '07:00:00',
  slotMaxTime: '21:00:00',
  scrollTime: '08:00:00',
  slotDuration: '00:30:00',
  allDayText: 'All day',
  defaultRangeSeparator: ' – ',
  noEventsText: 'Nothing scheduled',
  moreLinkText: (n) => `+${n} more`,
  dayHeaderFormat: { weekday: 'short' },
  views: {
    timeGridWeek: { dayHeaderFormat: { weekday: 'short', day: 'numeric' } },
    timeGridDay: { dayHeaderFormat: { weekday: 'long', day: 'numeric', month: 'long' } },
    listWeek: { listDayFormat: { weekday: 'long' }, listDaySideFormat: { day: 'numeric', month: 'short' } },
    listMonth: { listDayFormat: { weekday: 'long' }, listDaySideFormat: { day: 'numeric', month: 'short' } },
  },
  buttonText: { today: 'Today', month: 'Month', week: 'Week', day: 'Day', list: 'List' },
  headerToolbar: { start: 'prev,next today', center: 'title', end: 'dayGridMonth,timeGridWeek,listWeek' },
}

/** Calendar with the BT24 defaults merged under the page's own options. */
export class Calendar extends FCCalendar {
  constructor(el, options = {}) {
    super(el, { ...defaults, ...options, plugins: [...plugins, ...(options.plugins ?? [])] })
  }
}

window.FullCalendar = { ...FCCore, Calendar, bt24Defaults: defaults }
export default Calendar
