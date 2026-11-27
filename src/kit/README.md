# BT24 UI kit

The distributable build of the BT24 design system, for any backend: Laravel, Django, .NET, Node, or plain HTML. You don't need Vite or Tailwind.

## Libraries inside

Select2 (combobox), DataTables 2 with Buttons, Responsive and Select (tables), Chart.js 4 (charts), flatpickr (date, range, time), Coloris (colour) and Swiper (carousel) are bundled and themed. jQuery 3 comes with them. Every library is themed globally, so existing `$(el).select2()`, `$(table).DataTable()` and `new Chart()` code looks right without changes.

- **`bt24-ui.js` (ES module, for new pages):** loads each library only when a page uses that component. Core (Alpine and every BT24 component) is about 56 KB gzipped.
- **`bt24-ui.iife.js` (classic script, for pages moved from the old projects):** loads jQuery, Select2, DataTables and Chart.js up front as globals (`$`, `jQuery`, `DataTable`, `Chart`), about 308 KB gzipped. Include it in `<head>` without `defer` so your page scripts can use them; Alpine still waits for the DOM.

## Files

| File | What it is |
|---|---|
| `bt24-ui.css` | Tokens, base styles, every component class, and a curated set of utility classes |
| `bt24-ui.js` | ES module: Alpine.js plus every BT24 component, auto-started |
| `bt24-ui.iife.js` | Classic script for old-project pages: the same plus jQuery, Select2, DataTables and Chart.js as globals |
| `partials/components/*.hbs` | Handlebars partials, for backends that render Handlebars |
| `partials/components/calendar.hbs` | Calendar (FullCalendar 6). The classic kit also exposes `window.FullCalendar` with the BT24 defaults |
| `partials/patterns/*.hbs` | Page parts: app shell, title block, detail panel, states, dashboard, Kanban, form page, incident bar |
| `example.html` | A complete page built only from these files |

## Use it

```html
<!doctype html>
<html lang="en" data-module="hr">
<head>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..700&family=JetBrains+Mono:wght@400;500&display=swap">
  <link rel="stylesheet" href="/vendor/bt24-ui/bt24-ui.css">
  <script src="/vendor/bt24-ui/bt24-ui.iife.js"></script>
</head>
<body>
  <button class="btn btn-primary">Approve request</button>
</body>
</html>
```

## Attributes on `<html>`

| Attribute | Values | Meaning |
|---|---|---|
| `data-module` | `hr`, `tasks`, `telemetry` (none = suite default) | Module colours |
| `data-module-fixed` | same | Locks the module; the user's saved choice is ignored |
| `data-theme-default` | `light`, `dark`, `system` | Theme when the user has not chosen one |
| `data-density-default` | `comfortable`, `compact` | Density when the user has not chosen one |

The user's choices (theme, density) are saved in `localStorage` under `bt24-ui`. To avoid a flash of the wrong theme, copy the inline script from `ui-kit/layouts/head.hbs` into your `<head>`.

## JavaScript

```js
toast({ title: 'Leave approved', message: 'Farhana Akter · 28–29 Nov', tone: 'success' })
Alpine.store('ui').setTheme('dark')
```

Register your own Alpine components before the kit starts Alpine:

```html
<script>
  document.addEventListener('alpine:init', () => {
    Alpine.data('leaveForm', () => ({ days: 1 }))
  })
</script>
<script src="/vendor/bt24-ui/bt24-ui.iife.js"></script>
```

## Utilities included

Utilities are available for:
- **Token colours:** `bg-surface`, `text-ink-2`, `border-line`, `bg-accent`… with `hover:` and `focus-visible:` variants.
- **Type roles:** `type-title`, `type-label`…
- **Layout:** flex, grid, `grid-cols-*`, `col-span-*`, gap, padding and margin from 0 to 64px, with `sm:`, `md:`, `lg:` and `xl:` variants.
- **Shape and depth:** radius, `shadow-1` to `shadow-3`, borders.

Anything else needs your own CSS, or a Tailwind build that imports `src/css` (`src/css/index.css`) and lists your templates with `@source`.

## Form validation

Add `data-validate` to a form and it gets BT24 messages instead of browser bubbles; the JS API is `BT24.validate(form, { rules, onSubmit })`, and `BT24.Validator.fromResponse(json)` turns a 422 response into field errors. Full guide: `docs/guide.md` → Form validation, live demo: `/pages/forms.html`.

## Icons

Copy SVGs from [Tabler Icons](https://tabler.io/icons): outline, `stroke-width="1.75"`, class `ti`. The `{{icon}}` helper exists only inside this project's Vite build.
