# BT24 UI

The design system, UI kit and site templates for the BT24 suite: **Account, Watch, HR, Telemetry, Talk, Reports and Works**. One theme, one set of components, one accent colour per site, light and dark mode.

```bash
npm install
npm run dev          # start page: links to the UI kit examples and every site
npm run build        # every page → dist/, and the handover kit → dist/kit
```

## Folders

```
src/        the code: the look (tokens, css) and the behaviour (js). No pages.
ui-kit/     BT24 UI: component templates + example pages. Open these to see everything.
sites/      one folder per site (account, watch, hr, telemetry, talk, reports, works)
              <site>/pages     the site's pages
              <site>/partials  templates only that site uses
docs/       plan, guide, design rules
dist/       build output
```

**Day to day:** build site pages in `sites/<site>/pages/` using the components from `ui-kit/`. If something is useful to more than one site, add it to the UI kit instead.

## Documentation

| Document | For |
|---|---|
| [docs/guide.md](docs/guide.md) | Running the project, folders, adding pages, components and sites |
| [docs/design-system.md](docs/design-system.md) | Tokens and usage rules: colour, type, spacing, motion, charts, tables |
| [docs/plan.md](docs/plan.md) | Phases, status, decisions log |
| [sites/README.md](sites/README.md) | Working in a site folder |
| [src/kit/README.md](src/kit/README.md) | Handing the kit to another backend (copied into `dist/kit/`) |
| [docs/phase-1-direction.md](docs/phase-1-direction.md) | Why the system looks the way it does |
| [PRODUCT.md](PRODUCT.md) | Users, purpose and constraints |
| [DESIGN.md](DESIGN.md) | The design system in one file: tokens, rules, do's and don'ts (for people and AI agents) |

## Status

Phases 1–4 done. Phase 5 (sample pages) is in review: HR employee list (`sites/hr/pages/employees.html`), Works sprint board (`sites/works/pages/board.html`) and Telemetry device overview (`sites/telemetry/pages/device.html`). The design system itself is summarised in [DESIGN.md](DESIGN.md).
