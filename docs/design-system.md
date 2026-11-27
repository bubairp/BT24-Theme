# BT24 UI · Design system

The reference for designers and developers building any BT24 module. It describes **what the system is and the rules for using it**. To see every value live, open the styleguide (`npm run dev`, then `/pages/styleguide.html`).

Status: **Foundations and components complete (Phases 2–3).** Patterns and sample pages follow in Phases 4–5; see [plan.md](plan.md).

---

## 1. Principles

1. **Density with clarity.** People use these tools all day. Show more per screen without making it harder to read.
2. **One system, many modules.** A new module chooses a hue and its navigation. Everything else comes from the system.
3. **State is always visible.** Status, errors, loading and empty states are designed, never left to chance.
4. **Keyboard first.** Every interactive component works without a mouse.
5. **Swappable brand.** Everything brand-specific lives in tokens, so the suite can be white-labelled.

## 2. The direction: Drawing Sheet

The visual language comes from engineering drawing sets, used only for **type, palette, density and one signature move**. Layout, navigation and controls are standard web conventions.

| Drawing-set idea | In the product |
|---|---|
| Drafting film and white sheets | Cool grey canvas, white surfaces, hairline rules instead of shadows |
| Technical lettering | Condensed, tracked capitals for labels and table headers |
| Title block | The record-page header: title plus Ref, Owner, Status and Last changed |
| Revision triangle | **Revision marks**: what changed since your last visit |
| Square-cut sheets | Small radii (2–8px) |

---

## 3. Colour

### How to use colour tokens

- Use **semantic tokens only**: `bg-surface`, `text-ink-2`, `border-line`, `bg-accent`.
- Never use a hex value or a Tailwind palette colour (`bg-blue-600`) in components or pages.
- Every token works in light and dark mode and in every module, with no extra classes.

### Neutrals

| Token | Tailwind | Light | Dark | Use |
|---|---|---|---|---|
| `--ds-canvas` | `bg-canvas` | `#F4F6F8` | `#13171C` | App background |
| `--ds-surface` | `bg-surface` | `#FFFFFF` | `#1A1F26` | Cards, tables, inputs |
| `--ds-surface-2` | `bg-surface-2` | `#EEF1F4` | `#212730` | Hover, table header, footers |
| `--ds-surface-3` | `bg-surface-3` | `#E3E8ED` | `#29303A` | Pressed, tracks, segmented controls |
| `--ds-line` | `border-line` | `#D9DEE4` | `#2E3640` | Dividers, card borders |
| `--ds-line-strong` | `border-line-strong` | `#C3CAD3` | `#3D4652` | Title-block rules |
| `--ds-line-input` | `border-line-input` | `#858E9A` | `#68727F` | Form control borders |
| `--ds-ink` | `text-ink` | `#1E2329` | `#E6EAEE` | Primary text |
| `--ds-ink-2` | `text-ink-2` | `#4F5864` | `#A9B2BD` | Secondary text |
| `--ds-ink-3` | `text-ink-3` | `#626C7A` | `#8B95A1` | Meta, placeholders, captions |

**Rule:** `text-ink-3` is allowed on canvas, surface and surface-2. On `surface-3`, use `text-ink-2`.

### Module colours

Each module sets **two numbers**. Every module-coloured token is derived from them in OKLCH at a fixed lightness, so contrast holds for any hue.

```css
[data-module="hr"] { --module-h: 322; --module-c: 0.15; }
```

| Module | `data-module` | Hue / chroma | Accent (light) | Rail (light) |
|---|---|---|---|---|
| Suite default | none, or `suite` | 247 / 0.13 | `#0467A8` Prussian | `#0D283F` |
| HR | `hr` | 322 / 0.15 | `#894095` Aubergine | `#341B38` |
| Tasks | `tasks` | 282 / 0.15 | `#5953B5` Indigo | `#222244` |
| Telemetry | `telemetry` | 205 / 0.10 | `#00737E` Deep teal | `#052C30` |

Derived roles (Tailwind names):

| Token | Use |
|---|---|
| `bg-rail`, `bg-rail-2` | Navigation rail, and its active or hovered item |
| `text-rail-ink`, `text-rail-ink-2` | Text on the rail (primary, secondary) |
| `bg-accent`, `bg-accent-hover`, `text-accent-fg` | Primary buttons and their text |
| `bg-accent-soft`, `text-accent-ink` | Selected rows and chips, links, text on soft fills |

**Rules:**
- The accent appears **only** on things you can press, what is selected, focus rings and revision marks. Never as decoration.
- A new module hue must stay **at least 25° away** from the status hues: green ≈ 150°, amber ≈ 75°, red ≈ 27°.
- Text on the rail uses the rail tokens, never opacity.

### Status

Status colours are the same in every module.

| Status | Solid | Soft / text | Marker |
|---|---|---|---|
| Success | `bg-success` | `bg-success-soft` / `text-success-ink` | 6px dot |
| Warning | `bg-warning` | `bg-warning-soft` / `text-warning-ink` | 8px dot with ring |
| Danger | `bg-danger` | `bg-danger-soft` / `text-danger-ink` | 10px octagon |
| Info | `bg-info` (graphite) | `bg-info-soft` / `text-info-ink` | 6px dot |

**Rules:**
- Always pair a status colour with a word or an icon. Never a coloured dot alone.
- Severity shape classes: `.sev-ok`, `.sev-info`, `.sev-warning`, `.sev-critical`.
- Warning icons use `alert-circle` and critical icons use `alert-octagon`. **Never a triangle.**

### Contrast

Every text pair meets WCAG AA (4.5:1), and borders and focus rings meet 3:1, in both themes and all modules. The styleguide measures these live, so a token change that breaks contrast shows up in red.

---

## 4. Typography

**Archivo** (variable: width and weight) for everything; **JetBrains Mono** for identifiers only.

| Class | Size / line | Weight | Use |
|---|---|---|---|
| `type-display` | 28 / 36 | 600 | KPI values |
| `type-title` | 24 / 32 | 600 | Page title |
| `type-heading` | 18 / 24 | 600 | Section and modal titles |
| `type-subheading` | 16 / 22 | 600 | Card and drawer titles |
| `type-body` | 14 / 20 | 400 | Default text, controls |
| `type-small` | 13 / 18 | 400 | Table cells, secondary text |
| `type-caption` | 12 / 16 | 400 | Hints, meta, timestamps |
| `type-label` | 12 / 16 | 600, 80% width, caps | Table headers, title-block labels |
| `type-id` | 0.9em mono | 400 | EMP-0142, TSK-2207, DEV-0419 |

**Rules:**
- **12px is the floor.** Nothing is smaller.
- `type-label` is for labels, never sentences.
- Mono is for identifiers only. Dates, money and measurements use Archivo with tabular figures.
- All numbers use tabular figures (set on `body`; use `num` to re-apply).

---

## 5. Spacing, layout and density

**Spacing:** a 4px unit, used through Tailwind's scale (`p-1` = 4px, `p-4` = 16px…): 2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64.

| Between | Space |
|---|---|
| Parts inside a component | 4–12px |
| Components | 16–24px |
| Page sections | 32–48px, more above a heading than below |
| Page edge | 16px mobile · 24px tablet · 32px desktop |

**Grid:** 12 columns; 16px gutters below 1024px, 24px above. Content max width 1440px.

**Density** is a user setting (`data-density` on `<html>`, set by `$store.ui`):

| Token | Comfortable | Compact |
|---|---|---|
| `--ds-control-h` | 36px | 30px |
| `--ds-control-h-sm` | 30px | 26px |
| `--ds-control-h-lg` | 44px | 36px |
| `--ds-row-h` | 44px | 34px |

Components size themselves from these tokens, never from fixed pixel heights.

**Dashed borders** mean empty or drop zones only.

---

## 6. Shape and depth

| Radius | Value | Use |
|---|---|---|
| `rounded-xs` | 2px | Tags, checkboxes, kbd |
| `rounded-sm` | 4px | Buttons, inputs, menu items |
| `rounded-md` | 6px | Cards, tables, menus |
| `rounded-lg` | 8px | Modals, drawers, toasts |
| `rounded-full` | — | Avatars, switches, dots only |

| Elevation | Class | Use |
|---|---|---|
| 0 | `border border-line` | Cards, tables, title blocks |
| 1 | `shadow-1` | Buttons, inputs |
| 2 | `shadow-2` | Menus, popovers, tooltips |
| 3 | `shadow-3` | Modals, drawers |

Rules before shadows: most surfaces sit flat on a 1px rule.

---

## 7. Motion

| Token | Value | Use |
|---|---|---|
| `--ds-dur-fast` | 100ms | Hover, press, colour |
| `--ds-dur-base` | 160ms | Menus, tooltips, switches, tabs |
| `--ds-dur-slow` | 240ms | Modals, drawers, toasts, revision draw-in |
| `--ds-ease-out` | `cubic-bezier(.2,.8,.2,1)` | Entering |
| `--ds-ease-in` | `cubic-bezier(.4,0,1,1)` | Leaving, at 75% of the entering duration |

**Rules:**
- Live data never animates on refresh. Numbers swap in place; charts append points.
- The one orchestrated moment is the revision mark drawing in, the first time a changed record is viewed.
- `prefers-reduced-motion` turns every transition into an instant change. This is handled globally in `base.css`.

---

## 8. Breakpoints

| Name | From | Behaviour |
|---|---|---|
| base | 360px | One column; rail becomes an off-canvas drawer; title-block cells stack |
| `sm` | 640px | Two-column forms |
| `md` | 768px | Filters inline; tables show priority columns |
| `lg` | 1024px | Rail docks; full tables |
| `xl` | 1280px | Detail panel sits beside lists |
| `2xl` | 1536px | App content fills the width beside the rail; `.app-content-narrow` and `.container` cap at 1440px |

---

## 9. Icons

[Tabler Icons](https://tabler.io/icons), outline, stroke 1.75, inlined as SVG at build time:

```hbs
{{icon "users"}}                       16px, decorative (aria-hidden)
{{icon "users" class="ti-lg"}}         20px (navigation)
{{icon "star" filled=true}}            filled variant, selected states only
{{icon "trash" label="Delete"}}        meaningful icon with an accessible name
```

Sizes: `ti-sm` 14px · `ti` 16px · `ti-lg` 20px · `ti-xl` 24px. Triangle glyphs are not used.

---

## 10. Focus and keyboard

- Every focusable element shows a **2px module-accent outline, offset 2px** (`:focus-visible`, global in `base.css`).
- **Selected** rows and items use `bg-accent-soft`. **Focused** rows use the focus outline (inset). No coloured edge bars, and nothing lifts.
- Text selection, caret and scrollbars are themed from the tokens.

---

## 11. Revision marks (the signature)

A revision mark flags a **discrete change since the user's last visit**.

```hbs
{{> components/revision-mark label="Changed: status"}}
{{> components/revision-mark n="2" label="Changed: status, leave left" new=true}}
{{> components/revision-mark n="2" size="lg" label="2 changes"}}
```

| Mark | Don't mark |
|---|---|
| A changed employee field | Values that stream (temperatures, CPU, counters) |
| A task moved, reassigned or re-dated | Changes the user made themselves |
| A device that changed state (online → offline, crossed a threshold, config edited) | Anything older than the user's last visit |

**Rules:**
- Mark colour is always the **module accent**. A change is not an error.
- `label` is required. It names what changed, for screen readers.
- Highlight the changed cell or field with `.is-changed` (a faint accent fill).
- Every marked list offers **"Show N changed"** and **"Mark all as seen"**.
- `new=true` plays the draw-in once, the first time the record is viewed.

---

## 12. Writing (UI copy)

- Sentence case everywhere: "New employee", not "New Employee".
- Buttons say exactly what they do: "Approve request", "Export CSV", "Mark all as seen".
- Errors say what went wrong and how to fix it: "Start date is after end date. Pick a start date on or before 30 Nov."
- Use the user's words, not the system's. Say "Last changed", not "Rev"; say "Notifications", not "Webhook config".

---

## 13. Components

Every component exists as three things:
- a **CSS class** (write the markup by hand in any backend);
- a **Handlebars partial** (`ui-kit/components/*.hbs`, with usage notes at the top);
- an **Alpine component** if it's interactive (`src/js/components/*.js`).

The live reference, with every state, is in five docs pages: `/pages/components.html` (basics), `/pages/pickers.html`, `/pages/navigation.html`, `/pages/overlays.html` and `/pages/carousel.html`.

| Component | Class | Partial | Alpine | When to use |
|---|---|---|---|---|
| Button | `.btn .btn-primary / -secondary / -ghost / -danger / -link` | `button` | `asyncAction` (loading) | One primary per view. Labels name the action. Icon-only buttons need a tooltip. |
| Input | `.field .label .input .hint .field-error .input-group` | `field` | — | Always a visible label. Units go in a suffix. Errors say how to fix. |
| Select | `.select` | `select` | — | 5–15 known options. Fewer: radios. More or searchable: combobox (Phase 4). |
| Textarea | `.textarea .char-count` | `textarea` | — | Notes and reasons. Show the count when there is a limit. |
| Checkbox | `.check .checkbox` | `checkbox` | — | Independent choices saved with a form, and row selection. |
| Radio | `.check .radio` in `.fieldset` | `radio` | — | One of 2–5 options, always with a legend. |
| Toggle | `.switch-row .switch` | `toggle` | `toggle` | Takes effect immediately. If it waits for Save, use a checkbox. |
| Badge | `.badge .badge-{tone}` + `.sev-*` | `badge` | — | Status always has a marker and a word. |
| Avatar | `.avatar .avatar-{size}` `.avatar-stack` | `avatar` | — | Initials on soft accent; devices use the neutral avatar. |
| Tooltip | `.tooltip-wrap .tooltip` | `tooltip` | `tooltip` | Supporting text only. Hover (400ms) or focus; Esc hides. |
| Tabs | `.tabs .tab`, `.segmented` | `tabs` `tablist` `tab` `tabpanel` | `tabs` | Views of one record. Segmented control for modes within a view. |
| Breadcrumb | `.breadcrumb` | `breadcrumb` | — | Last item is the current page. Phones show parent and current. |
| Pagination | `.pagination .page-btn` | `pagination` | `pagination` | Below paged tables. Emits `page-change`. |
| Dropdown | `.dropdown .menu .menu-item` | `dropdown` | `dropdown` | Actions menu. Destructive item last, after a separator. |
| Modal | `.modal …` | `modal` | `dialog` | Only when the task must interrupt. Danger dialogs focus Cancel first. |
| Drawer | `.drawer …` | `drawer` | `dialog` | Details and longer edits that keep the list in view. |
| Toast | `.toast-region .toast` | `toast-region` | `$store.toasts` | Confirms what happened. Offer Undo instead of "Are you sure?". Danger stays until dismissed. |
| Progress bar | `.progress .progress-{tone}` `-ruled` `-indeterminate` | `progress` | — | Say what the number means ("6 of 8 steps"). Ruled for capacities. |
| Popover | `.popover-wrap .popover` | `popover` | `popover` | Click-to-open panel for links, buttons or a small form. Use a tooltip for a label only. |
| Combobox | Select2, themed | `combobox` | `combobox` | Searchable select: more than 15 options, multi-select tags, create new, server search. Old `$(el).select2()` code gets the same look. |
| Date picker / range | flatpickr, themed | `datepicker` | `datepicker` | Disable what can't be chosen (weekends, holidays, before a minimum). Ranges get presets for reports. |
| Time picker | flatpickr time mode | `timepicker` | `timepicker` | Step, min and max. Always submits 24-hour `HH:MM`. |
| Colour picker | Coloris, themed | `colorpicker` | `colorpicker` | User-defined colours (labels, client brand). Shows whether text on the colour passes AA. |
| Alert | `.alert .alert-{tone}` · `-banner` | `alert` | — | A message that belongs to the page until it no longer applies. Status icon plus words. |
| Card | `.card` · `-header` `-body` `-footer` `-media` · `card-horizontal` · `card-link` · `card-selected` | `card` | — | Content about one thing. Never nest cards. |
| Accordion / collapse | `.accordion` `.accordion-trigger` · `.collapse-trigger` + `x-collapse` | `accordion`, `accordion-item` | `accordion` | One section at a time (FAQs, policies); collapse hides one optional block. |
| List group | `.list-group` `.list-item` · `-flush` · `-numbered` | — | — | Short lists of rows; the whole row is the link. |
| Navbar / nav | `.navbar` · `navbar-rail` · `.nav` `.nav-link` · `nav-vertical` | — | `navbar` | Top bar for pages without the side rail; folds behind a menu below 1024px. |
| Close button | `.btn-close` | `close-button` | — | Its label says what closes. |
| Spinners / placeholders | `.spinner` (sm/lg/xl) · `.spinner-dots` · `.skeleton` | `spinner` | — | Spinner for under a few seconds; skeletons where content will appear. |
| Scrollspy | `.toc` | — | `scrollspy` | "On this page" for long documents. |
| Range | `.range` + `<output>` | `range` | (framework-free) | A value within known limits; always show the value. |
| Input group | `.input-join` + `.input-addon` | — | — | Fixed parts of a value (domain, currency) or its one action. |
| Floating labels | `.field-float` | `field-float` | — | Short, sparse forms only (sign-in). |
| Form layout | `.form-section` · `.form-horizontal` · `.form-inline` · `.form-actions` | — | — | Settings sections, record editing, filter bars. |
| Carousel | Swiper, themed | `carousel` | `carousel` | Peer items people browse. Never the only copy of important content. Autoplay always has Pause. |

### Variants (the Bootstrap-style options)

Every variant is a parameter on the same partial, not a new component. The live reference is `/pages/navigation.html`, `/pages/overlays.html` and `/pages/carousel.html`.

| Component | Options |
|---|---|
| Tabs | `variant="pills"` · `fill` · `center` · `vertical` (wrap in `.tabs-layout-vertical`) · icons, counts, disabled · overflow scroll · segmented control |
| Breadcrumb | `divider="slash"` · home icon · collapsed middle (`.breadcrumb-collapse`) |
| Pagination | `size="sm/lg"` · `simple` · `jump` · `center` · `noSizes` · "Load more" pattern |
| Dropdown | `direction="up/right/left"` · `align="end"` · `split="…"` · `menuitemcheckbox` · `menuitemradio` · active item · header, divider, help text · search inside |
| Modal | `size="sm/lg/xl/xxl/fullscreen/fullscreen-md-down"` · `position="top"` · `scroll="page"` · `static` · `dialog` + `swapTo` (toggle between modals) · `tone="danger"` |
| Drawer | `placement="start/end/top/bottom"` · `size="sm/lg/xl"` · `backdrop=false` (page stays usable) · `static` · `dialog` |
| Popover | `placement="top/right/bottom/left/bottom-end/top-end"` · `wide` · `footer` |
| Tooltip | `placement="top/right/bottom/left"` · on disabled buttons (wrap in `<span tabindex="0">`) · shortcut text |
| Toast | `position` (6) · `action` (Undo) · `actions` (two buttons) · `avatar` · `timer` (countdown) · `timeout: 0` (persistent) · stacking (max 4 per position) |
| Carousel | `perView` · `breakpoints` · `loop` · `centered` · `effect="fade"` · `autoplay` · `pagination="bullets/fraction/progressbar"` · `freeMode` · `scrollbar` · thumbnails · `overlay` |

### Third-party libraries

| Library | Used for | Loaded |
|---|---|---|
| [jQuery](https://jquery.com) 3 | Needed by Select2 and DataTables; global `$` for old page scripts | With Select2 or DataTables |
| [Select2](https://select2.org) 4.1 | Combobox | Only on pages with a combobox |
| [flatpickr](https://flatpickr.js.org) 4.x | Date, range and time pickers | Only on pages with a date or time picker |
| [Coloris](https://coloris.js.org) | Colour picker | Only on pages with a colour picker |
| [Swiper](https://swiperjs.com) 14 | Carousel (only the 9 modules we use) | Only on pages with a carousel |
| [DataTables](https://datatables.net) 2 + Buttons, Responsive, Select, JSZip | Data table (CSV, Excel and print export, column visibility, responsive rows, row selection) | Only on pages with a table |
| [Chart.js](https://www.chartjs.org) 4 | Charts | Only on pages with a chart |

These four are the libraries the old projects use, so their page scripts move over unchanged. Each one is themed **globally** (`src/js/vendor/*.js` sets defaults; `src/css/pickers.css` and `data.css` style their own class names), so plain `$(el).select2()`, `$(table).DataTable()` and `new Chart()` calls get the BT24 look without the partials. In the ES kit they load on demand; the classic kit (`bt24-ui.iife.js`) loads them up front as globals.

**Rules:**
- Libraries are wrapped in Alpine components. Pages never call a library directly.
- The library CSS sits in the `vendor` cascade layer, below `components`, so BT24 theme rules always win.
- Popups that the libraries attach to `<body>` are moved inside the dialog when a picker sits in a modal or drawer. Otherwise the dialog's focus trap would make them unclickable.

### State rules (all components)

| State | Treatment |
|---|---|
| Hover | One step darker or a `surface-3` fill. Nothing moves. |
| Focus | 2px accent outline, offset 2px (inset for tabs and menu items). |
| Pressed | Darker fill; primary gets a faint inner shadow. |
| Disabled | 50% opacity or `surface-2` fill with `ink-3` text; `cursor: not-allowed`. Never the only way to explain why: add a hint. |
| Loading | `aria-busy="true"`. Buttons keep their width and show a spinner; inputs show a trailing spinner. |
| Error | `aria-invalid="true"`, danger border, and a `.field-error` line linked with `aria-describedby`. |

State classes `.is-hover`, `.is-focus` and `.is-active` force a state for documentation and visual tests. Never use them in product pages.

### Motion classes

Alpine transitions use token-timed classes, so they work in the kit without Tailwind: `ds-enter` / `ds-leave` (or `-fast`), with start or end states `ds-fade`, `ds-pop`, `ds-rise`, `ds-zoom`, `ds-slide`, `ds-shown`. Under reduced motion, movement is removed and short fades stay.

---

## 14. Changing the system

1. Propose the change (a token, component or rule) with the reason.
2. Update `tokens.css`, `components.css` or the partial, and the matching section of the styleguide.
3. Check the styleguide's live contrast readouts in light and dark mode, in all four modules.
4. Update this document and add a line to the decisions log in [plan.md](plan.md).

---

## 15. Validation

Messages are BT24's own; the browser's bubbles are never shown. The engine is `src/js/validation/validator.js`. It has no dependencies, so it works with any framework. The live demo and full rule list are at `/pages/forms.html`.

### Behaviour: "reward early, punish late"

| Moment | What happens |
|---|---|
| Typing in a fresh field | Nothing. No error for something not finished yet. |
| Leaving a changed field | It's checked. An error appears under it, and screen readers hear it. |
| Typing in a field that shows an error | It re-checks on every keystroke, so the error clears the moment it's fixed. |
| Choosing in a select, picker, checkbox or radio | Checked at once. Dependent fields (`after:start_date`, `same:password`) re-check too. |
| Async rule (for example "email already used") | Shows "Checking…", then the error, or the `data-msg-valid` success line. |
| Submit | Every field is checked. A summary lists the problems as links, focus moves to it, and nothing is sent. |
| Server returns 422 | `setErrors(Validator.fromResponse(json))` shows the errors on the same fields and in the summary. |

### Writing messages

- Say what to do, using the field's label: "Enter work email", "Choose department", "Monthly salary must be between 10000 and 500000".
- Give a real example when there's a format: "Enter an email address like name@company.com", "Use the format EMP-0000, for example EMP-0262".
- Override a message per field with `data-msg-{rule}`, or for every field with `Validator.messages.{rule}`. That's also how to translate them.
- Never disable the submit button until the form is valid. Let people submit and see the summary.

### Markup contract

- Each field sits in a `.field` with a `<label for>`. Groups (radios, checkbox groups) sit in a `<fieldset>` with a `<legend>`.
- The engine sets `aria-invalid` and adds the error's id to `aria-describedby`. It also sets `data-state="invalid | pending | valid"` on the `.field` or `fieldset`.
- The error summary goes into `[data-error-summary]` if the form has one; otherwise it's created at the top of the form.


---

## 16. Layout and content

**Containers:** `.container` (1440px), plus `.container-xl` 1280, `-lg` 1024, `-md` 768, `-sm` 640, and `.container-fluid` (100%). The page edge padding is built in: 16, 24 and 32px by breakpoint.

**Grid:** 12 columns on CSS grid with Tailwind utilities: `grid grid-cols-12 gap-6` · `col-span-*` · `col-start-*` (offsets) · responsive prefixes. Use named `grid-template-areas` for dashboards.

**Z-index:** always use a token, never a number.

| Token | Value | Layer |
|---|---|---|
| `--ds-z-base` | 1 | Inside a component |
| `--ds-z-sticky` | 30 | Topbar, sticky table heads |
| `--ds-z-rail` / `--ds-z-dropdown` | 40 | Mobile rail · menus |
| `--ds-z-popover` | 45 | Popovers, pickers |
| `--ds-z-scrim` / `--ds-z-modal` | 50 / 51 | Dialogs |
| `--ds-z-toast` | 60 | Toasts |
| `--ds-z-tooltip` | 70 | Tooltips |

**Content:**
- **Tables:** `.table` with `-hover`, `-striped`, `-bordered`, `-compact` and `-sticky`, inside `.table-wrap` (add `.table-scroll` for a sticky header). Use `td.num` for numbers, `tr[aria-selected="true"]` for a selected row, and `<tfoot>` for totals.
- **Images:** `.img-fluid`, `.img-rounded`, `.img-thumb`, `.img-cover` and `.ratio-{1x1,4x3,16x9,21x9}`. Always set `width`, `height` and `alt`.
- **Figures:** `.figure`, `.figure-img`, `.figure-caption`.
- **Long-form text:** wrap written content in `.prose`.

## 17. Charts

Charts are for reading data, so the data is the only loud thing on them. Each one is an Alpine component around Chart.js and takes plain JSON. Live examples are in `ui-kit/pages/charts.html`; the code is in `src/js/charts/` (recipes, usable from any framework) and `src/js/components/chart.js`.

### Pick the form first

| The data's job | Use |
|---|---|
| One number that matters | Stat tile (`components/stat`), with an optional trend line |
| Change over time | Line; area when the amount itself matters; stacked area for parts over time |
| Compare amounts | Bar (≤ 24px thick); horizontal and ranked when names are long |
| Parts of one whole | Split bar (`components/split-bar`) or donut, 6 parts at most |
| How a total is built | Waterfall |
| Two measures together | Scatter; bubble for a third measure (3 series at most) |
| Spread | Band (mean with min–max) for telemetry |
| Ordered stages | Funnel |
| Profiles across dimensions | Radar (3 series at most) |
| One value against limits | Gauge, with the status written out |
| Up, degraded, down over time | State timeline |
| Readings arriving now | Live (always has Pause) |

### Colour

- **Categorical:** six fixed slots, `--ds-chart-1` to `--ds-chart-6` (blue, orange, magenta, teal, violet, olive), the same in every module. Dark and light colours alternate so neighbours stay apart for colour-blind readers. Validated with the dataviz six-checks script: worst neighbouring pair ΔE 14.8 (light) and 9.6 (dark), target 8.
- **Colour follows the entity:** pin a series with `"slot": 3` so it keeps its colour when filters change. A seventh series folds into "Other" (`"slot": "other"`).
- **One series** uses the module accent (`--ds-chart-accent`). Funnels use a light-to-dark ramp of the module hue.
- **Status colours mean status only** (gauges, state timelines), and always come with an icon or a label.
- Slots 2, 4 and 6 are under 3:1 on white, so every chart ships a legend and a table view.

### Marks and text

- Bars ≤ 24px with a 4px rounded end, square at the baseline. Lines 2px. Markers 8px with a 2px surface ring. Area fill is a 10% wash.
- Gridlines are solid 1px hairlines one step off the surface. Never dashed (dashes are reserved for targets and thresholds).
- **One value axis per chart.** Never two y-scales; use two charts instead.
- Text uses ink tokens, never the series colour. Direct labels are selective: bar ends, a target, the one series the story is about.
- Bar and line axes: bars start at zero; a line-only chart may start near its data.

### Every chart has

A **table view** (Chart/Table switch), **CSV and PNG downloads**, an HTML tooltip that lists every series (values first), and **loading, empty and error** states. A refresh keeps the current chart dimmed until new data arrives. Charts redraw when the theme or module changes.

**Kinds:** line, area, bar (grouped, stacked, horizontal, with a line or a target), waterfall, band, donut, pie, funnel, scatter, bubble, radar, gauge, state timeline, sparkline, live. Not included (they need extra Chart.js plugins): heatmap, calendar, treemap, sunburst, sankey, box plot, candlestick, zoom.

**Old `new Chart()` code** gets BT24 fonts, gridlines, tooltip and legend, and datasets without their own colours take the categorical order. Two small built-in plugins replace extra packages: `bt24Labels` (value labels at bar ends) and `bt24Target` (a dashed target line).

```hbs
{{#> components/chart kind="bar" title="Hires per month" caption="2026" opts="labels: true"}}
  <script type="application/json">{ "categories": ["Jun", "Jul"], "series": [{ "name": "Hires", "data": [14, 22] }] }</script>
{{/components/chart}}
```

`opts` takes `stack`, `horizontal`, `labels`, `markers`, `smooth`, `zero`, `unit`, `format` (`number`, `percent`, `currency`), `currency`, `decimals`, `data`, `url`, `live`, and `option` (raw Chart.js options merged last). Data shapes per kind are listed at the top of `src/js/charts/recipes.js`.

## 18. Data table

`components/datatable` wraps **DataTables 2** with the Buttons, Responsive and Select extensions. Live examples are in `ui-kit/pages/data-table.html`.

- **Features:** search, filter selects above the table, multi-column sort (shift-click), paging, row selection with a bulk bar and "select all N matching", column visibility, compact rows, expandable detail rows (Responsive), a row action menu, CSV, Excel and print export.
- **Data:** inline rows (JSON or `rows:`), `fetch: 'fnName'` (returns `{ rows, total }`), or `url:` with the standard DataTables server-side protocol, which Yajra DataTables (Laravel) and similar packages speak. Server tables keep the current rows dimmed while the next page loads.
- **Column types:** text, person, link, id, number, currency, percent, date, status, progress, tags, each a BT24 renderer (`DataTable.render.bt24.*`) that escapes its text. Exports use the plain text.
- **States:** a loading indicator; "nothing here yet" with your own copy (`emptyTitle`, `emptyText`); "no matches"; an error bar with Try again.
- **Phones:** columns that don't fit move into the expanded row (Responsive).
- **Events:** `row-action`, `bulk-action`, `selection-change`. `Alpine.$data(el).api()` returns the DataTables API.
- **Old code:** `$('#t').DataTable({...})` on a plain table gets the same look; no partial needed.
- **Keyboard:** sortable headers take Enter; the row menu opens with focus on its first item, arrow keys move, Esc closes and returns focus.

## 19. Patterns

Patterns are whole page parts built from the components. They live in `ui-kit/patterns/` (`{{> patterns/…}}`), are styled in `src/css/patterns.css`, and are shown on `ui-kit/pages/patterns.html`, with full-page templates in `ui-kit/pages/patterns/`.

| Pattern | Rules |
|---|---|
| **App shell** | Rail in the module's deep tone (the only place the module colour fills a large area), 240px wide or 64px collapsed on ≥ 1024px (Ctrl B). Menu groups are accordions (`patterns/rail-section`): the group with the current page opens itself and is marked; the rest remember their state. Collapsed, a group is one icon whose links open in a flyout (hover, click or Enter; Esc closes). Below 1024px it slides in over the page (up to 288px), with a close button, traps focus, and Esc returns focus to the menu button. The rail colour comes from `data-module-fixed` on `<html>`. Topbar: breadcrumb or quick links to the other suite apps (`links`), search (Ctrl K, optional), notifications, theme, user menu (with the name and role when `showName`). Nothing else goes in the topbar. When the topbar holds quick links, the breadcrumb sits at the top of the page body (`patterns/crumbs`). |
| **Page header (title block)** | Title, ID (mono), one status badge, a freshness line ("Updated 12 min ago by …"), up to **four** key figures, and at most two actions (one primary). List pages use the plain version. Every key figure names its unit or period. |
| **Revision rows** | Rows changed since the viewer's last visit get a revision mark in the first column; changed cells get the soft accent tint, and hovering a changed cell (or reading it with a screen reader) gives the old value. "Changed" filters to those rows; "Mark as seen" clears them. The header's freshness line says how many changed and since when. Never colour a whole row for a change. |
| **Detail panel** | Opens a record beside its list without leaving the page. Docked when the list area is at least 896px wide, otherwise a modal drawer. ↑/↓ step through the list in its current order; the open row gets the soft accent fill. Old values show struck through next to the new ones. |
| **Empty and error states** | One message, one way forward. Empty = a blank sheet (dashed frame) plus the action that fills it. Problems say what happened and how to recover, keep the user's filters, and show a reference ID support can trace. Never a dead end: every state has an action, a link back, or says what will make it change. |
| **Dashboard** | Filters in one row at the top; the key figures as one joined strip; then panels on a 12-column grid (spans 3–8, 12). Every panel names its period and links to the list behind it. Charts follow section 17. |
| **Kanban board** | Columns scroll sideways; a column over its WIP limit shows its count in amber (a warning, never a block). Cards show ID, title, priority (urgent and high only), tags, due date (late in red with the word "Late"), comments and assignee. Drag with mouse or touch (press and hold), or keyboard: Space picks up, arrows move, Space drops, Esc cancels; every move is announced. |
| **Form page** | Sections: purpose on the left, fields on the right (two per row from 768px). The action bar sticks to the bottom and shows "Unsaved changes" / "Saving…" / "Saved 14:32"; leaving with unsaved changes asks first. Validation follows section 15. |
| **Incident mode** | Telemetry only. While an incident is open: a bar under the topbar (critical = solid red, major = amber) with ID, title, time open, owner, Acknowledge / Incident room / Resolve; blocks marked `incident-quiet` are hidden and `incident-only` blocks appear (affected devices, runbook). Set by `$store.incident.start()` or `<html data-incident="critical">` from the server. |

## 20. Calendar

FullCalendar 6 (month, week, day, list), loaded on demand, with our own toolbar above it. Examples: `ui-kit/pages/calendar.html`; code: `src/js/components/calendar.js`, `src/js/vendor/fullcalendar.js`, `src/css/calendar.css`.

- **Event colour follows the type,** from the six chart slots (`"slot": 1–6`), or a tone (`accent`, `success`, `warning`, `danger`, `neutral`) when the type *is* a status. Events are a 16% tint with an edge of the colour and ink text; never white text on a colour. Every calendar with types shows a legend, and each event's accessible name includes its type and time.
- **Weekends** (default Fri–Sat) are shaded; **public holidays** are hatched with their name, never coloured.
- **Today** is the accent-filled day number and a soft tint; the current time is a red line in week and day views.
- Week and day views show 07:00–21:00 by default; times are 24-hour, dates "26 Nov 2026".
- **Below 640px** a calendar opens in the list view.
- **Changing things:** `editable` (drag, resize) always pairs with an undo or a server check (`event-change` gives `revert()`); `selectable` needs a keyboard alternative, so give the calendar a "New …" button (`primary`).
- FullCalendar injects its CSS outside our cascade layers, so `calendar.css` is unlayered and scoped to `.fc.fc-theme-standard` / `.cal`. Colours go through FullCalendar's `--fc-*` variables, so old `new FullCalendar.Calendar()` code gets the same look.
