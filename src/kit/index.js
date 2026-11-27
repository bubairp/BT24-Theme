/**
 * BT24 UI kit bundle → dist/kit/bt24-ui.js (+ bt24-ui.css)
 *
 * Link both files in any backend template:
 *   <link rel="stylesheet" href="/vendor/bt24-ui/bt24-ui.css">
 *   <script type="module" src="/vendor/bt24-ui/bt24-ui.js"></script>
 * or, without modules:
 *   <script src="/vendor/bt24-ui/bt24-ui.iife.js"></script>
 *
 * Alpine starts automatically with every BT24 component registered.
 * Validation: <form data-validate>, or BT24.validate(form, opts) / import { validate } from this module.
 * Register your own components before it starts:
 *   <script>document.addEventListener('alpine:init', () => Alpine.data('myThing', () => ({ … })))</script>
 */
import './kit.css'
export * from '../js/boot.js'
