# BT24 UI · Project plan

**What we are building:** one design system and UI kit for the whole BT24 suite (HR, Task management, Telemetry, and future modules), in the same spirit as Bootstrap: shared tokens, ready-made component classes, interactive behaviours, a documentation site, and a distributable CSS/JS bundle any backend can use.

**Status:** Phase 5 (Sample pages) delivered and waiting for review. Phases 3 and 4 were accepted when Phase 5 was started.
**Updated:** 26 Nov 2026

---

## How we work

- **Phases with approval gates.** Each phase ends with a review. Nothing in the next phase starts until the current one is approved.
- **System first, pages last.** When a page needs something new, it is added to the system first (token, component or pattern), then used.
- **Every phase is checked** in a real browser (Playwright) at desktop and 360px, in light and dark mode, and with the Impeccable detector. Phases 3 and 5 also get a full audit.

## Phases

| # | Phase | Deliverables | Status |
|---|---|---|---|
| 1 | **Design direction** | Direction ("Drawing Sheet"), token plan, critique and revisions. See [phase-1-direction.md](phase-1-direction.md) | Approved 26 Nov 2026 |
| 2 | **Foundations** | `tokens.css` (light/dark, 4 modules, density); base styles; styleguide page showing every token live with module, theme, density and grid switches; plan, guide and design system docs | Approved 26 Nov 2026 |
| 3 | **Components** | Plus: popover, combobox (Select2), date and range picker and time picker (flatpickr), colour picker (Coloris), carousel (Swiper), and Bootstrap-style variants for every overlay and navigation component. All 18 components in every state (default, hover, focus, pressed, disabled, loading, error): button, input, select, checkbox, radio, toggle, textarea, badge, avatar, tooltip, tabs, breadcrumb, pagination, dropdown, modal, drawer, toast, progress bar. Each is a Handlebars partial, plus an `Alpine.data` module if interactive. All shown on `/pages/components.html`. **Added on request:** data table (`/pages/data-table.html`) and twenty chart types with stat tiles and split bars (`/pages/charts.html`, Apache ECharts). **Distributable kit build** (`dist/kit/`: `bt24-ui.css`, `bt24-ui.js`, `bt24-ui.iife.js`, partials, example, README). Audit done and fixed. | **In review** |
| 4 | **Patterns** | App shell (collapsible rail and topbar), page header and title block, data table pattern (revision marks on changed records; the component itself shipped early in Phase 3), form with validation, detail side panel, empty and error states, dashboard layout using the stat tiles and charts, Kanban board, **Telemetry incident mode**. Delivered as `ui-kit/patterns/*.hbs` + `src/css/patterns.css`, shown on `ui-kit/pages/patterns.html` with five full-page templates in `ui-kit/pages/patterns/` | **In review** |
| 5 | **Sample pages** | HR: employee list. Tasks: Kanban board. Telemetry: device overview with charts. Realistic content. Audit and polish on every page. Final design review and DESIGN.md. Delivered: `sites/hr/pages/employees.html`, `sites/works/pages/board.html`, `sites/telemetry/pages/device.html`, `DESIGN.md` | **In review** |

## The UI kit: what ships

| Part | Bootstrap equivalent | Where |
|---|---|---|
| Design tokens | Sass variables | `src/tokens/tokens.css` |
| Base styles | Reboot | `src/css/base.css` |
| Component classes (`.btn`, `.input`, `.badge` …) | Component CSS | `src/css/*.css` |
| Interactive behaviour | JS plugins | `src/js/components/*.js` (Alpine) · `src/js` (framework-free) |
| Markup snippets | Docs examples | `ui-kit/components/*.hbs` |
| Documentation site | getbootstrap.com | `ui-kit` (every page, with a code panel under each example) |
| **Kit bundle** | `bootstrap.css` / `bootstrap.js` | `dist/kit/` via `npm run build:kit` |

The kit bundle lets any backend (Laravel, Django, .NET, Node…) link two files and use the classes and Alpine components, without running Vite.

## Decisions log

| Date | Decision | Why |
|---|---|---|
| 26 Nov 2026 | Stack: Vite, Tailwind CSS v4, Alpine.js 3, vite-plugin-handlebars, Tabler Icons (inline SVG at build time) | Spec; no runtime icon font, no framework lock-in |
| 26 Nov 2026 | Direction: **Drawing Sheet** | Chosen by the team from four options |
| 26 Nov 2026 | Each module is defined by **one hue and one chroma**; all module colours are derived | White-label ready; contrast guaranteed for any hue |
| 26 Nov 2026 | Module colours: Suite = Prussian, HR = Aubergine, Tasks = Indigo, Telemetry = Deep teal | Kept away from status hues (green, amber, red) |
| 26 Nov 2026 | Info status is graphite, not blue | Frees blue for modules |
| 26 Nov 2026 | Triangle shape reserved for revision marks; warnings use a circle, critical an octagon | Triangle otherwise reads as "warning" |
| 26 Nov 2026 | English-only UI; templates stay framework-neutral | Product answers |
| 26 Nov 2026 | Product name "BT24" (placeholder) and Prussian suite default | Team chose defaults |
| 26 Nov 2026 | Telemetry incident mode added to Phase 4 | Team chose defaults |
| 26 Nov 2026 | Ship a distributable kit bundle | Team wants a Bootstrap-like UI kit |
| 26 Nov 2026 | Page title size raised from 22px to 24px | Detector found heading steps too close (1.23:1) |
| 26 Nov 2026 | Focused rows use the focus outline; selected rows use the soft accent fill; no coloured edge bars | Quality floor bans thick coloured edge bars |
| 26 Nov 2026 | Transitions use token-timed `ds-*` classes instead of Tailwind utilities | Components work in the kit without a Tailwind build |
| 26 Nov 2026 | Reduced motion removes movement but keeps short fades; loops get static versions | Audit: a blanket animation kill removes useful feedback |
| 26 Nov 2026 | Destructive dialogs open with focus on Cancel | Enter must never confirm a destructive action by accident |
| 26 Nov 2026 | Minimum 24px hit area on every control (badge remove, switch, link buttons, breadcrumb links) | WCAG 2.2 target size (2.5.8) |
| 26 Nov 2026 | `data-module` written in the markup wins over the user's saved module | Kit pages must keep the module their author set |
| 26 Nov 2026 | Progress fill animates with `clip-path`, not `width` | Audit: avoid animating layout properties |
| 26 Nov 2026 | Pickers use proven libraries: Tom Select (combobox; later replaced by Select2), flatpickr (date, range, time), Coloris (colour) | Team asked for the best libraries rather than hand-built pickers |
| 26 Nov 2026 | Carousel built on Swiper 14, tree-shaken to the 9 modules used | Team asked for Swiper sliders |
| 26 Nov 2026 | Library CSS lives in a `vendor` cascade layer below `components` | The BT24 theme always wins without specificity fights |
| 26 Nov 2026 | Libraries load lazily (dynamic import), only on pages that use them | Keeps pages without pickers or carousels light |
| 26 Nov 2026 | Bootstrap-style variants added for tabs, breadcrumb, pagination, dropdown, modal, drawer, popover, tooltip and toast | Team asked for Bootstrap's important options |
| 26 Nov 2026 | Component docs split into Basics, Pickers, Navigation, Overlays and Carousel pages | One page had grown too long to use |
| 26 Nov 2026 | Own validation engine (no dependencies) replaces browser bubbles; usable from HTML, JS, React, Vue, Alpine; reads native attributes | Modern, accessible messages that work in every stack the suite may use |
| 26 Nov 2026 | Validation behaviour: check on leave, re-check live after an error, error summary on submit | "Reward early, punish late": no errors while typing, fixes show at once |
| 26 Nov 2026 | Bootstrap 5.3 parity: added containers, z-index tokens, tables, images, figures, range, joined input groups, floating labels, form layouts, alerts, cards, accordion, collapse, list group, navbar, nav, close button, spinners, placeholders, scrollspy and a Getting started page | Team asked for everything in Bootstrap's docs |
| 26 Nov 2026 | Docs restructured like Bootstrap: Getting started, Foundations, Layout, Content, Forms, Components | Familiar navigation for anyone who knows Bootstrap |
| 26 Nov 2026 | Handlebars `explicitPartialContext` turned on: partials only see their own parameters | A wrapper's `class` leaked into the vertical tab list and broke its layout |
| 26 Nov 2026 | Vertical tabs become a horizontal scrolling tab bar below 768px | A vertical list with an edge indicator wastes a phone screen |
| 26 Nov 2026 | Modal/drawer parameter `name` renamed to `dialog` | Partials inherit parameters; `name` leaked into the fields inside dialogs |
| 26 Nov 2026 | Date range picker: weekends and holidays are marked, not disabled; a range may span them but not start or end on them; the field shows working days | flatpickr won't let a range cross a disabled day, which trapped leave requests in one week |
| 26 Nov 2026 | Data table and charts pulled forward from Phase 4 into the kit | Team asked for data table and every chart type |
| 26 Nov 2026 | Charts on Apache ECharts 5, tree-shaken and lazy-loaded (later replaced by Chart.js) | Covers every chart type asked for and handles large telemetry series |
| 26 Nov 2026 | Data table is our own Alpine component, not a library (later replaced by DataTables) | Full control of markup, tokens, accessibility and server paging; no jQuery |
| 26 Nov 2026 | Chart palette: six fixed categorical slots (blue, orange, magenta, teal, violet, olive), the same in every module; single series uses the module accent | The old palette followed the module accent and collided with HR's own hue; colour must follow the entity. Validated for colour-blind separation in light and dark |
| 26 Nov 2026 | Charts: one value axis, legend for 2+ series, table view and CSV/PNG on every chart, scatter capped at 3 series | Dataviz rules: no dual axes, never colour alone, tooltips never the only way to a value |
| 26 Nov 2026 | **Switch to DataTables, Select2 and Chart.js**, with jQuery bundled | The old projects use these libraries and are moving onto this theme; their page scripts must keep working unchanged |
| 26 Nov 2026 | Each library is themed globally (defaults + CSS on its own class names), not only through the partials | Old `$().DataTable()`, `$().select2()` and `new Chart()` code gets the BT24 look with no changes |
| 26 Nov 2026 | Classic kit (`bt24-ui.iife.js`) loads jQuery, Select2, DataTables and Chart.js up front as globals; the ES kit loads them on demand | Old inline scripts need `$`, `DataTable` and `Chart` before they run; new pages shouldn't pay for libraries they don't use |
| 26 Nov 2026 | Charts: Chart.js core only (Option B). Dropped heatmap, calendar, treemap, sunburst, sankey, box plot, candlestick and zoom; gauge, funnel, state timeline and waterfall are built from doughnut and floating bars | Team chose one chart library without plugins |
| 26 Nov 2026 | Every docs example gets a code panel (Handlebars, HTML, Reference) generated from the page source | Code shown is always the code that renders the example; nothing to keep in sync by hand |
| 26 Nov 2026 | Folders: `src/` (code: tokens, css, js) · `ui-kit/` (component templates + example pages) · `sites/` (one folder per site: account, watch, hr, telemetry, talk, reports, works). HTML only for now; Laravel and Next.js set aside | The team works on HTML sites; each site keeps its own templates while the look stays in one place. Simpler than the npm-workspace and per-stack layouts tried first |
| 26 Nov 2026 | Tailwind in src/css imports with automatic scanning off; each consumer declares its @source | The kit only carries utilities its components use plus the curated set; docs utilities stay in the docs |
| 26 Nov 2026 | Patterns live in `ui-kit/patterns/` (`{{> patterns/…}}`), styled in `src/css/patterns.css`, shipped in the kit under `partials/patterns` | Page parts are reused by every site, same as components, but are compositions rather than controls |
| 26 Nov 2026 | Detail panel docks beside the list when the list area is ≥ 896px wide (measured on the container, not the viewport), else it is a modal drawer | The same markup works inside any layout width, including the docs frames |
| 26 Nov 2026 | Revision marks in tables come from a `_changed` field per row (field → old value); changed cells are tinted and reveal the old value; "Changed" filter and "Mark as seen" in the toolbar | The Drawing Sheet signature: see what changed since your last visit without re-reading the list |
| 26 Nov 2026 | Kanban is our own Alpine component (pointer events, no drag library), with full keyboard moves and live announcements | Native HTML drag and drop has no keyboard or touch support |
| 26 Nov 2026 | Incident mode is page-wide: `data-incident` on `<html>`, a bar under the topbar, `incident-quiet` / `incident-only` blocks | During an incident the whole app should change, not one widget |
| 26 Nov 2026 | The open row in a list uses the soft accent fill only, no edge stripe | Quality floor: no coloured edge bars (matches the focused/selected row rule) |
| 26 Nov 2026 | Tailwind never generates the `list-item` utility (`@source not inline`) | It shares a name with our list group item class and overrode its layout |
| 26 Nov 2026 | Phase 5 sample pages live in the site folders: `sites/hr/pages/employees.html`, `sites/works/pages/board.html`, `sites/telemetry/pages/device.html`, each with its own rail partial | They are the first real pages of those sites, not docs examples |
| 26 Nov 2026 | Kanban gains filters (text, assignee, tag) and `kanban:insert`; moves count only the cards on show | A sprint board is unusable without filtering by person |
| 26 Nov 2026 | Data table gains a `datetime` cell type; dates, IDs and numbers never wrap | Readings need the time; wrapped dates made rows uneven |
| 26 Nov 2026 | `$dispatch('tabs:select', id)` selects a tab from anywhere | "Edit thresholds" in the title block opens the Settings tab |
| 26 Nov 2026 | DESIGN.md written (DESIGN.md spec + `.impeccable/design.json` sidecar) from the shipped tokens and the approved Drawing Sheet direction | Agents and new modules build on the system without new visual decisions |
| 26 Nov 2026 | Calendar on FullCalendar 6 (core, daygrid, timegrid, list, interaction; MIT), lazy in the ES kit and global `window.FullCalendar` in the classic kit; our own toolbar, event colours from the chart slots, Fri–Sat weekend shaded, holidays hatched | Team asked for FullCalendar. v7 (Nov 2026) is a rewrite; v6 stays maintained under the `legacy` tag and is what old projects use |
| 26 Nov 2026 | HR site pages follow the live HR app (hr.cloudbi247.com, viewed read-only): dashboard, my attendance, my profile, all requests, leaves, time-offs, plus employees for managers | The team's real menu and data, redrawn in BT24 |
| 26 Nov 2026 | Sample pages never copy real people or data from the live apps: names, emails, phones, company and figures are illustrative; structure, fields and rules are kept | The live app shows colleagues' personal details |
| 26 Nov 2026 | HR shows times of day on a 12-hour clock ("10:12 AM"), as the live app does; durations stay h:mm | What HR users already read every day |
| 26 Nov 2026 | Kit additions for HR: day-by-day table (`.table-days`), `.tally`, `.balances`, `.today`, `.timeline`; calendar `statuses` (pending outlined, partly approved half filled) and `offDays`; stat `note`; detail-panel `primaryShow` / `secondaryShow` | Reusable by every site; no HR-only CSS |
| 26 Nov 2026 | Topbar breadcrumb by parameters; the rail marks the current link from the page address | Handlebars partial blocks can't read the wrapping partial's parameters here, so values passed into blocks came out empty |
| 26 Nov 2026 | `.table-wrap` and Kanban columns are positioned boxes | Screen-reader-only text inside them escaped the scroll box and widened the page on phones |
| 26 Nov 2026 | Rail menu groups are accordions (`patterns/rail-section`); collapsed rail opens groups as flyouts; mobile rail gets a close button and taller touch targets; Ctrl B collapses | Team asked for an accordion sidebar like the live HR app, designed for expanded, collapsed and mobile |
| 26 Nov 2026 | HR header: quick links to Account, Works and Watch on the left, no search, the signed-in name and role on the right; the breadcrumb moves to the top of the page body (`patterns/crumbs`, topbar `links` and `showName`) | Team asked for the live app's header layout |
| 26 Nov 2026 | App content fills the width beside the rail (no 1440px cap by default; `.app-content-narrow` keeps it); page breadcrumb sits 16px under the topbar | On wide screens a collapsed rail left an empty band on the right |
| 26 Nov 2026 | HR "today" strip shows status by time: on time / late, desk-time pace (on track, stay until…, below the minimum) with a bar; tone always comes with an icon and words | The figures alone didn't say whether the day is going well |
| 26 Nov 2026 | Filter bars: "Apply filters" is the soft accent button (`.btn-soft`), "Reset" is a ghost button that appears only after a change. Red is never used for reset | Red means destructive; resetting filters loses nothing |
| 26 Nov 2026 | Header controls (quick links, icon buttons, user area) hover in the light module tint | Team asked; ties the header to the app colour |
| 26 Nov 2026 | Title-block cells and balance figures take a `tone`; low leave balances say "Low" in amber | Colour where it carries meaning, with words beside it |
| 26 Nov 2026 | A list group inside a rounded container (dashboard panel, card, modal, drawer, popover) takes the container's inner corner radius | Hovered first and last rows showed square corners poking out of the rounded box |
| 26 Nov 2026 | HR sign off works like the live app: no dialog; it records the out time (sign off again to update it). The day counts down to the 8:00 desk target in h:mm:ss; once met, the strip turns green, "Time left" becomes "Extra hours" and the button turns green (`.btn-success`) | Matches the live app; a confirmation dialog slowed an everyday action |
| 26 Nov 2026 | Today-strip blocks carry a large faint icon in the corner (clock, history, hourglass or plus, sign out) that takes the block's tone | Team asked for background icons like the live app's tiles; kept faint so the numbers stay the loudest thing |
| 26 Nov 2026 | Sign off button: amber (`.btn-warning`) before the 8:00 target, green (`.btn-success`, one step deeper than the status green so white text passes AA) after it | Matches the live app's yellow-then-green; the grey secondary button didn't say anything |
| 27 Nov 2026 | Works site pages follow the live Works app (viewed read-only): dashboard, sprint board (list, plus Kanban view), daily scrum, impediments, backlog, sprints, milestones, all tasks, projects, docs, task detail, log work | The team's real workflow, redrawn in BT24 |
| 27 Nov 2026 | New kit pattern `patterns/task-list` (`taskList`): grouped, filterable, selectable tasks with remaining hours; one data set drives sprint board, backlog, all tasks, the assignee summary and the Kanban view | Three live pages share one shape; one component keeps them consistent |
| 27 Nov 2026 | `patterns/task-list` redrawn as an OpenProject-style work-package table: Type · ID · Subject · Project (chart-slot swatch + name) · Status (pill with dot) · Assignee · Priority · Left. One-level "Group by" switch (project / status / assignee / priority / epic / none), status chips with live counts, sortable columns, sticky header, cards under 56rem. Fixed status hues: to-do grey (hollow dot), in progress accent, paused amber, QA magenta (chart-3), done green. New Works "My page" (assigned to me, work by project, spent time, activity, waiting on QA) | Nested group headers hid which project and status a row belonged to; every row now says it |
| 27 Nov 2026 | New kit patterns `widget-board` + `widget` (`widgetBoard`): My page widgets after OpenProject: Add widget catalogue (search, "On your page"), drag to move, corner-drag resize (snaps to 12 columns), menu (Configure view… · Rename · Size · Move earlier/later · Add widget after · Remove with Undo), Reset; layout saved in localStorage. Task list gains inline Status and Assignee menus (toast with Undo, `task-change` keeps other lists in step) and built-in bulk Set status / Assign. Dropdown menus now close when an item is chosen | User asked for OpenProject-style widgets and for changing status/assignee from the list |
| 27 Nov 2026 | Widget board `designer=true` + `patterns/widget-inspector`: "Edit design" inspector. Page: accent hue, corner radius, density, widget gap. Widget: title, width, height (fixed scrolls), style (plain/card/tinted/raised), accent colour, header/content alignment, title size, padding, caption; tables: row height, tinted header, stripes, per-column show · width (drag a heading edge or type rem) · alignment. Export/import as JSON. Demo: Works `page-designer.html`. Task-list columns now read `--col-*` / `--al-*` | User wants to edit widget size, column size, colour and alignment on a My page–like demo |
| 27 Nov 2026 | Topbar gains `team`/`teams` (team switcher) and `actions` ("#dialog:name" opens a dialog); on phones a row of 4+ quick links hides (the rail's app switcher has them) | The live Works header has a team picker, Create Task and Log Work; six app links don't fit a phone |
| 27 Nov 2026 | Kit additions: work patterns (scrum, impediments, sprint rows), document library, day-grouped log table; body row headers in tables read like data | Reusable by any site; no site-only CSS |

## Open questions

- Final product name and logo (placeholder "BT24" until then).
- Backend for the first integration (not decided; templates stay plain HTML until it is).
