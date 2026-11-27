# BT24 UI · Developer guide

How to run the project, how it is organised, and how to add pages, components and modules. For design rules (colours, type, spacing, when to use what), see [design-system.md](design-system.md).

---

## 1. Requirements

- Node.js **22 or newer**
- npm 10+

## 2. Run it

```bash
npm install
npm run dev            # http://localhost:5173: the start page links to the UI kit examples and every site
npm run build          # every page into dist/ (dist/ui-kit, dist/sites/<site>) AND the UI kit into dist/kit
npm run build:kit      # UI kit only: dist/kit/bt24-ui.css, bt24-ui.js, bt24-ui.iife.js, partials/
npm run preview        # serve dist/ locally
```

## 3. Folders

Three folders matter: **`src/`** is the code, **`ui-kit/`** holds the templates and examples, **`sites/`** holds one folder per site.

```
theme/
├─ src/                       The code: the look and the behaviour (no pages here)
│  ├─ tokens/
│  │  ├─ tokens.css           CSS variables: neutrals, status, modules, dark mode, density, radius, motion, z-index
│  │  └─ tailwind.css         The same tokens for Tailwind v4 (bg-surface, text-ink-2, type scale, breakpoints)
│  ├─ css/
│  │  ├─ index.css            Entry: layer order, Tailwind, tokens, then every file below
│  │  ├─ base.css · components.css · forms.css · content.css · blocks.css · variants.css
│  │  ├─ data.css             Charts, stat tiles, split bars, DataTables theme
│  │  ├─ pickers.css          Popover + Select2, flatpickr, Coloris themes
│  │  ├─ carousel.css         Swiper theme
│  │  ├─ vendor.css           Library CSS in the `vendor` layer (the BT24 theme always wins)
│  │  ├─ patterns.css         App shell, title block, detail panel, states, dashboard, Kanban, form page, incident mode
│  │  └─ calendar.css         FullCalendar theme (unlayered on purpose: see the file)
│  ├─ js/
│  │  ├─ boot.js              Starts Alpine with every component; window.BT24
│  │  ├─ components/*.js      dropdown, dialog, tabs, combobox, datepicker, chart, datatable…
│  │  ├─ stores/              $store.ui (theme, density, module) · $store.toasts
│  │  ├─ validation/          validator.js (the engine) · alpine.js (formValidation)
│  │  ├─ charts/              recipes.js (data → Chart.js config) · theme.js (reads tokens)
│  │  └─ vendor/              jQuery, Select2, DataTables, Chart.js, Swiper setup; legacy.js = all as globals
│  ├─ main.js · main.css      The entry every page loads (through layouts/head)
│  ├─ kit/                    Entries for the handover kit (dist/kit), example.html, README.md
│  └─ build/                  handlebars.js (helpers, partial folders) · hbs-source.js (code panels)
│
├─ ui-kit/                    BT24 UI: templates + examples
│  ├─ components/*.hbs        One template per component, usage notes at the top: {{> components/button}}
│  ├─ patterns/*.hbs          Page parts built from components: shell, title block, detail panel, states, Kanban…
│  ├─ layouts/head.hbs        The <head> every page uses: {{> layouts/head title="…"}}
│  ├─ pages/                  The examples: open these to see every component, with its code underneath
│  ├─ samples/                Sample images for the examples
│  └─ _docs/                  Only for the example pages: sidebar, code panels, docs styles
│
├─ sites/                     One folder per site: account, watch, hr, telemetry, talk, reports, works
│  └─ <site>/
│     ├─ pages/               The site's pages (each .html is built automatically)
│     └─ partials/            Templates only this site uses: {{> <site>/page-header}}
│
├─ index.html                 Start page: links to the UI kit examples and every site
├─ dist/                      Build output (never edit)
├─ docs/                      plan.md · guide.md · design-system.md · phase-1-direction.md
├─ vite.config.js             Builds the UI kit examples and every site
├─ vite.kit.config.js         Builds the handover kit (dist/kit)
└─ package.json
```

**Where do I change…**

| I want to… | Go to |
|---|---|
| Build or change a page of a site | `sites/<site>/pages/` |
| Add a template only one site needs | `sites/<site>/partials/` |
| See how a component looks and copy its code | `ui-kit/pages/` (or the start page in `npm run dev`) |
| Change a component's HTML | `ui-kit/components/` |
| Change a page part (shell, title block, detail panel, board…) | `ui-kit/patterns/` + `src/css/patterns.css` |
| Change how something looks | `src/css/` |
| Change a colour, radius or font size | `src/tokens/tokens.css` |
| Change how something behaves | `src/js/components/` |

**Rules:**
- Sites use UI kit components and classes only: no new colours, fonts or one-off CSS. If a site needs something
  other sites could use too, add it to `ui-kit/components` + `src/css` instead.
- `src/` never contains pages, and `src/js/validation/validator.js` and `src/js/charts/` never use Alpine
  (so they keep working if a site later moves to another framework).
- Tailwind: `src/css/index.css` imports Tailwind with automatic scanning off. `src/main.css` scans `ui-kit/`,
  `sites/` and `src/js`; the kit's `src/kit/kit.css` scans only the components plus a curated set of utilities.

## 4. Create a page

```html
<!doctype html>
<html lang="en" data-module-fixed="hr">
<head>
  {{> layouts/head title="Employees · BT24 HR"}}
</head>
<body>
  …
</body>
</html>
```

- `data-module-fixed="hr"` locks the page to a module. The user's saved module choice applies only where no module is fixed, as in the styleguide.
- Use **token classes only**: `bg-surface`, `text-ink-2`, `border-line`, `bg-accent`. Never a hex value or `bg-blue-600`.
- Use the type roles (`type-title`, `type-small`, `type-label`…) instead of mixing sizes and weights by hand.

## 5. Handlebars

| Need | Write |
|---|---|
| Include a partial | `{{> components/revision-mark label="Changed: status"}}` |
| Pass values | Any `key="value"`; inside the partial use `{{key}}` |
| Conditional | `{{#if n}}…{{/if}}` |
| Icon | `{{icon "users"}}`, `{{icon "users" class="ti-lg"}}`, `{{icon "star" filled=true}}`, `{{icon "trash" label="Delete"}}` |
| Literal braces in docs | `\{{icon "name"}}` |

Partials are named by their path: component partials live in `ui-kit/components/` (`components/revision-mark.hbs` → `components/revision-mark`), docs-only ones in `ui-kit/_docs/partials/`. The `{{icon}}` helper reads Tabler SVGs from `node_modules` at build time and fails the build if a name is wrong. Browse names at [tabler.io/icons](https://tabler.io/icons).

## 6. Theme, density and module at runtime

`$store.ui` controls them and saves them to `localStorage` (`bt24-ui`). A small inline script in `layouts/head.hbs` applies them before first paint, so there is no flash.

```js
$store.ui.setTheme('dark')        // 'light' | 'dark' | 'system'
$store.ui.setDensity('compact')   // 'comfortable' | 'compact'
$store.ui.setModule('tasks')      // 'hr' | 'tasks' | 'telemetry' | null (suite)
$store.ui.resolvedTheme           // 'light' | 'dark'
```

After any change the store fires a `ds:apply` event on `window`. Charts and anything else that reads computed colours should listen for it and redraw.

## 7. Add a component

1. **CSS:** add the class to `src/css/components.css` using `--ds-*` tokens only. Cover every state: default, hover, focus-visible, disabled, loading and error. Also support the doc state classes, for example `:is(:hover, .is-hover)`.
2. **Markup:** add `ui-kit/components/<name>.hbs` with a usage comment at the top listing every parameter.
3. **Behaviour (if interactive):** add `src/js/components/<name>.js` exporting a function that returns the Alpine component; put any logic that isn't Alpine-specific in `src/js`. Register it in `src/js/boot.js` with `A.data('<name>', …)`. Keyboard support is required.
4. **Transitions:** use the `ds-*` motion classes, not Tailwind transition utilities, so the component also works in the kit.
5. **Document it:** add a section to `ui-kit/pages/components.html` with every state visible (its code panel appears automatically), a link in `ui-kit/_docs/partials/docs/rail.hbs`, and a row in the components table in `design-system.md`.
6. **Check it:** light and dark mode, all modules, 360px and desktop, keyboard only. Then run `npm run build` so the kit picks it up.

### Wrapping a third-party library

The pickers and carousel show the pattern. Follow it for any new library:
1. `npm i <library>`.
2. Import its CSS in `src/css/vendor.css` with `layer(vendor)`, so the theme always wins.
3. Write the theme rules on `--ds-*` tokens in a `src/css/*.css` file (components layer). Plain selectors are enough.
4. Write an Alpine component that loads the library with `await import('<library>')` in `init()`, and calls the library's `destroy()` in `destroy()`.
5. If the library attaches popups to `<body>`, attach them to the enclosing `.modal` or `.drawer` instead. A modal's focus trap makes everything outside it inert.
6. Use Tabler SVGs for any icons the library renders. Never use text glyphs like ×.

### Handlebars gotchas

- Partials see only the parameters passed to them (`explicitPartialContext` in `vite.config.js`). A wrapper's `class` or a modal's `dialog` never leaks into the partials inside it. Pass every value a partial needs explicitly.
- Read a parameter that shares a name with a helper as `this.icon`, never `icon`.
- Page metadata is `{{_file}}`; avoid naming parameters with a leading underscore.
- Text inside a partial block (`{{#> x}}…{{/x}}`) can't rely on the parameters of the partial that wraps it, nor on
  computed values passed down to it: in this setup they come out empty. Pass such values as plain parameters to a partial
  that renders them itself (as `patterns/topbar` does with `page`), or let JavaScript decide (as the rail does for the current link).

## 8. Add a module

1. Pick a hue at least 25° away from the status hues (green ≈ 150°, amber ≈ 75°, red ≈ 27°) and from the other modules.
2. Add one line to `src/tokens/tokens.css`:
   ```css
   [data-module="finance"] { --module-h: 60; --module-c: 0.12; }
   ```
3. Add the module to the styleguide's module switcher and module cards, then check that every contrast readout is green in both themes.
4. Create `sites/<module>/` and set `data-module-fixed="<module>"` on its pages.
5. Record the decision in [plan.md](plan.md).

## 9. White-label a client

Override the suite default hue and chroma. Nothing else changes:

```css
:root, [data-module="suite"] { --module-h: 160; --module-c: 0.11; }
```

Replace the product name and logo in the shell partials (Phase 4).

## 10. Using the kit in a backend

`npm run build:kit` writes `dist/kit/`. Copy that folder into the backend's public assets (for example `public/vendor/bt24-ui/`), then:

```html
<html lang="en" data-module="hr">
<head>
  <link rel="stylesheet" href="/vendor/bt24-ui/bt24-ui.css">
  <script src="/vendor/bt24-ui/bt24-ui.iife.js"></script>   <!-- or type="module" bt24-ui.js -->
</head>
```

Copy markup from the HTML tab under any example in the docs, or use the Handlebars partials in `dist/kit/partials/`. `dist/kit/example.html` is a complete working page, and `dist/kit/README.md` lists the `<html>` attributes, the JavaScript API and the utility classes the kit includes.

## 11. Conventions

- **Copy:** sentence case; buttons say what they do; errors give the problem and the fix.
- **Accessibility:** WCAG AA contrast, visible focus, full keyboard support, labels on every control, `aria-label` on icon-only buttons, and a `label` on every revision mark.
- **Numbers:** tabular figures everywhere (already set on `body`).
- **No `!important`** outside `base.css` utilities, and no inline colour styles in pages.

## 12. Form validation (any framework)

The engine is `src/js/validation/validator.js`. It has no dependencies. Pick the entry point that suits the stack:

| Stack | How |
|---|---|
| Plain HTML, Blade, Django, .NET | `<form data-validate>`. It's enhanced on page load. Listen for `bt:submit` to send with `fetch`, or let it submit normally. |
| Laravel server errors | `<form data-validate data-server-errors='@json($errors->getMessages())'>` |
| Any JavaScript | `const v = BT24.validate(form, { rules, onSubmit })`, or `import { validate } from './src/js/index.js'`. Call `v.destroy()` when the form unmounts. |
| React / Vue / Svelte | Call `validate(ref)` on mount and `destroy()` on unmount. Pass rules in JS (`rules: { email: 'required|email' }`) if you'd rather not add `data-rules` attributes. |
| Alpine | `<form x-data="formValidation({ onSubmit })">`. This exposes `errors`, `valid`, `submitting` and `validator`. |

Add a rule with `BT24.Validator.rules.myRule = (value, args, ctx) => boolean`, and its message with `BT24.Validator.messages.myRule = (label, args) => '…'`.

Async rules use `BT24.Validator.asyncRules.emailFree = async (value) => true | 'message'`, then `data-rules="async:emailFree"` on the field.

Turn any API error into field errors with `v.setErrors(BT24.Validator.fromResponse(json))`. It understands Laravel/Rails `{errors:{…}}`, Django REST `{field:[…]}`, RFC 7807 `invalid-params`, and `[{ field, message }]`.

## 13. Data tables and charts

**A table from your API** (any backend):

```hbs
{{#> components/datatable id="devices" title="Devices" noun="device,devices" opts="url: '/api/devices', pageSize: 25"}}
  <script type="application/json">{ "columns": [
    { "key": "id", "label": "Device", "type": "link", "href": "/devices/{id}" },
    { "key": "status", "label": "Status", "type": "status", "filter": true,
      "statuses": { "online": { "label": "Online", "tone": "success" }, "offline": { "label": "Offline", "tone": "danger" } } }
  ] }</script>
{{/components/datatable}}
```

`url:` uses the standard DataTables server-side protocol, so Yajra DataTables (Laravel) works as is. Listen for `row-action` and `bulk-action` on any parent element.

**A chart** with server data: `{{> components/chart kind="line" title="Power draw" url="/api/power?range=24h" opts="unit: 'kW'"}}`. To reload after a filter changes, call `Alpine.$data(chartEl).refresh()`; the chart stays visible, dimmed, until the new data lands.

**Adding a chart kind:** add a recipe in `src/js/charts/recipes.js` that returns `{ config, table, tip }` and route it in `build()`. Use the shared helpers (`legend`, `valueScale`, `categoryScale`, `seriesColors`) so it follows the chart rules in design-system.md § 17.

## 14. Moving pages from the old projects

1. Replace the old Bootstrap / theme CSS and the separate jQuery, Select2, DataTables and Chart.js tags with the kit:
   ```html
   <link rel="stylesheet" href="/vendor/bt24-ui/bt24-ui.css">
   <script src="/vendor/bt24-ui/bt24-ui.iife.js"></script>   <!-- in <head>, no defer: $, DataTable and Chart are ready for your scripts -->
   ```
2. Keep the page scripts. `$('#t').DataTable({...})`, `$('#s').select2({...})` and `new Chart(...)` keep working and take the BT24 look.
3. Remove per-library theme options that fight the kit: Select2 `theme: 'bootstrap4'`/`'bootstrap-5'` (use the default), DataTables Bootstrap integration files (`dataTables.bootstrap*.js/css`), hard-coded Chart.js colours (let the palette apply).
4. Swap markup page by page as you touch it: form fields to `.field`/`.input`, buttons to `.btn`, and so on (see the component pages).

## 15. Code panels in the docs

Every example on the docs pages gets a code panel automatically; there's nothing to keep in sync by hand.

- **Handlebars:** the exact partial call from the page source. `src/build/hbs-source.js` (a Vite step that runs before Handlebars) wraps each top-level `{{> components/…}}` call in a comment that carries its source.
- **HTML:** the markup the server sends, captured before Alpine or any library changes it, re-indented, with icons folded for reading (Copy keeps them whole).
- **Reference:** a hand-written `<code class="sg-code">` inside a panel becomes this tab; one outside a panel stays a stand-alone block with Copy.

To add an example, write it in a `.sg-panel` (or a grid of chart cards) inside a `.sg-section`; the panel appears on its own. A page without examples can turn the panels off with `<body data-auto-code="off">`. The code is in `ui-kit/_docs/js/code-panels.js`; none of it ships in the kit.

## 16. Build an app page from the patterns

Start from a full-page template in `ui-kit/pages/patterns/` (list, dashboard, board, form, not-found): copy it into
`sites/<site>/pages/`, replace the example rail partial (`docs/demo-rail-…`) with your site's own rail partial in
`sites/<site>/partials/`, and change the content. The skeleton every app page shares:

```html
<html lang="en" data-module-fixed="hr">
<head>{{> layouts/head title="Employees · BT24 People"}}</head>
<body class="app" x-data="appShell" :data-rail="rail" :data-nav="navOpen && 'open'">
  {{#> patterns/rail product="People" app="hr" suiteHref="/{app}/"}}
    {{> patterns/rail-group label="People"}}
    {{> patterns/rail-link href="/hr/employees" icon="users" label="Employees" current=true}}
  {{/patterns/rail}}
  <div class="app-main">
    <div class="app-header">
      {{#> patterns/topbar user="Nusrat Jahan" initials="NJ" search="Search people"}}
        <li><a href="/hr">People</a></li><li><span aria-current="page">Employees</span></li>
      {{/patterns/topbar}}
    </div>
    <main id="main" class="app-content" tabindex="-1">
      {{> patterns/page-header title="Employees" plain=true primary="Add employee" primaryIcon="plus"}}
      …
    </main>
  </div>
  {{> components/toast-region}}
</body>
</html>
```

- **Revision marks from the server:** send `_changed` on each changed row: `{ "status": "Active" }` (field → old value)
  and turn them on with `changed: { since: '24 Nov' }` in the data table's `opts`.
- **List + detail:** wrap the table and `patterns/detail-panel` in `<div class="detail-split" x-data="detailPanel({ list: 'people' })" :data-open="open" :data-docked="docked">`
  and add `rowClick: 'view'` to the table.
- **Kanban:** listen for `@card-move` and save `{ card, from, to, index }`; if the save fails, reload the board data.
- **Incident mode:** render `<html data-incident="critical" data-incident-ref="…" data-incident-title="…" data-incident-started="…">`
  while an incident is open, and mark dashboard blocks with `incident-quiet` / `incident-only`.
- The rail marks the current page by itself (the link whose file name matches the page), so `current=true` on a
  rail link is optional. The topbar takes the breadcrumb as parameters: `home`, `homeHref`, `parent`, `parentHref`, `page`.
