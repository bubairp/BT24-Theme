# Sites

One folder per BT24 site: **account, watch, hr, telemetry, talk, reports, works**.
Each site has its own pages and its own templates; everything shared comes from the UI kit.

```
sites/<site>/
  pages/      the site's pages: every .html here is built automatically
  partials/   templates only this site uses: {{> <site>/name}}
```

**Works (from the live Works app):** `works/pages/index.html` (dashboard), `sprint-board.html` (list) and `board.html`
(Kanban), `scrum.html`, `impediments.html`, `backlog.html`, `sprints.html`, `milestones.html`, `all-tasks.html`,
`projects.html`, `docs.html`, `task.html`, `log-work.html`. Shared: `works/rail`, `works/topbar`, `works/crumbs`,
`works/create-task`, `works/tasks-data` (one illustrative task set for every page). All people and figures are illustrative.

**HR (from the live HR app):** `hr/pages/index.html` (dashboard), `attendance.html`, `my-space.html` (profile),
`requests.html`, `leaves.html`, `time-off.html`, and `employees.html` for managers. Shared bits: `hr/rail`, `hr/topbar`,
`hr/attendance-rows` (generated sample month). All people and figures are illustrative.

**Sample pages (Phase 5):** `hr/pages/employees.html`, `works/pages/board.html`, `telemetry/pages/device.html`. Each site's
rail is `partials/rail.hbs` (`{{> hr/rail current="employees"}}`). Start a new app page by copying one of these.

**New page:** copy `pages/index.html`, rename it, change the content. `npm run dev` shows it at
`/sites/<site>/pages/<name>.html`; `npm run build` writes it to `dist/sites/<site>/pages/`.

**New site:** copy a site folder, rename it, set `data-module-fixed` on its pages, and add it to the list in `index.html`.

**Site colours:** `data-module-fixed` picks the accent colour. HR, Telemetry and Works (tasks) have their own;
Account, Watch, Talk and Reports use the suite colour until theirs is chosen (one line each in `src/tokens/tokens.css`).

**Rules:** use UI kit components and classes only. If a site needs something the kit doesn't have and other sites
could use it too, add it to the UI kit instead (`ui-kit/components` + `src/css`).
