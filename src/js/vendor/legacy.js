/**
 * The libraries the old projects use, loaded up front and exposed as globals:
 * window.$ / jQuery (+ $.fn.select2, $.fn.DataTable), window.DataTable, window.Chart, window.FullCalendar.
 * Used by the classic-script kit (bt24-ui.iife.js), so existing page scripts such as
 *   $(function () { $('#t').DataTable({...}); $('#s').select2(); new Chart(ctx, {...}) })
 * keep working and pick up the BT24 look. The ES build loads these on demand instead.
 */
import './jquery.js'
import './select2.js'
import './datatables.js'
import './chart.js'
import './fullcalendar.js'
