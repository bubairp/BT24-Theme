/**
 * Classic-script kit → dist/kit/bt24-ui.iife.js
 * Same as the ES kit, plus jQuery, Select2, DataTables and Chart.js loaded up front as globals,
 * for pages moved from the old projects. Include it with a plain <script> (no defer) before
 * the page's own scripts; Alpine still waits for the DOM before it starts.
 */
import '../js/vendor/legacy.js'
export * from './index.js'
