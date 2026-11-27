---
version: 1
slug: "pages-styleguide-html"
primary_target: "pages/styleguide.html"
related_targets: []
---

## Scope

Design system and styleguide for the BT24 suite (HR, Tasks, Telemetry). Mode: Operate. Primary surface: pages/styleguide.html; the system then carries every module page.

## Audience and task

HR managers, project teams, ops/IoT engineers in long daily sessions: find a record, see what changed, act. Dense tables, forms, boards, live metrics. English only, WCAG AA, 360px+.

## Direction contract

THESIS: Every record is a drawn sheet: a title block names it and revision marks show what changed since you last looked. Refuses the white-sidebar, indigo-accent SaaS admin.

OWN-WORLD: Drafting-film grey ground, white sheets, graphite ink, hairline rules before shadows, near-square corners (2/4/6/8px). Navigation rail is a solid field in the module's deep tone (Prussian, Aubergine, Forest, Deep teal); a brighter module accent only on actionable or selected things and on revision triangles. Archivo, condensed tracked caps for technical labels; JetBrains Mono only for IDs.

STORY: The user knows which module they are in from the rail colour, reads the title block to know what this is and how fresh it is, scans the table, and spots changes by revision triangles without re-reading.

FIRST VIEWPORT: Rail left (240px, module deep tone). 56px topbar: breadcrumb, search, notifications, user. Title block row: page title and meta, up to 4 labelled cells, primary action at right. Then tabs, filters, and the dense table with revision triangles on changed rows; footer counts changes and paginates.

FORM: Drawing Sheet, candidate 5 of 7 on the ordered list. seed:bbf1f322c05f2d5b

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Unresolved

Product name (BT24 is a placeholder); suite default colour (Prussian proposed).
