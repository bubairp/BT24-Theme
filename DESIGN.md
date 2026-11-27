---
name: BT24 UI
description: One design system for the BT24 suite (Account, Watch, HR, Telemetry, Talk, Reports, Works), drawn like a technical sheet.
colors:
  canvas: "#F4F6F8"
  surface: "#FFFFFF"
  surface-2: "#EEF1F4"
  surface-3: "#E3E8ED"
  line: "#D9DEE4"
  line-strong: "#C3CAD3"
  line-input: "#858E9A"
  ink: "#1E2329"
  ink-2: "#4F5864"
  ink-3: "#626C7A"
  accent-suite: "oklch(0.5 0.13 247)"
  accent-hr: "oklch(0.5 0.15 322)"
  accent-tasks: "oklch(0.5 0.15 282)"
  accent-telemetry: "oklch(0.5 0.1 205)"
  rail-suite: "oklch(0.27 0.0546 247)"
  rail-hr: "oklch(0.27 0.063 322)"
  rail-tasks: "oklch(0.27 0.063 282)"
  rail-telemetry: "oklch(0.27 0.042 205)"
  success: "#2D8949"
  success-soft: "#E2F7E5"
  warning: "#A06700"
  warning-soft: "#FDEED9"
  danger: "#C44039"
  danger-soft: "#FFE6E1"
  info: "#4F5864"
  chart-1: "#1762B6"
  chart-2: "#E98A35"
  chart-3: "#B92D7E"
  chart-4: "#17B6A8"
  chart-5: "#6A3EA5"
  chart-6: "#A8B532"
  dark-canvas: "#13171C"
  dark-surface: "#1A1F26"
  dark-line: "#2E3640"
  dark-ink: "#E6EAEE"
typography:
  display:
    fontFamily: "Archivo, ui-sans-serif, system-ui, Segoe UI, Roboto, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 600
    lineHeight: "2.25rem"
  title:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: "2rem"
    letterSpacing: "-0.01em"
  heading:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: "1.5rem"
  subheading:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: "1.375rem"
  body:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: "1.25rem"
  small:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: "1.125rem"
  label:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: "1rem"
    letterSpacing: "0.05em"
    fontVariation: "'wdth' 80"
  id:
    fontFamily: "JetBrains Mono, ui-monospace, Consolas, monospace"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: "1.125rem"
rounded:
  xs: "2px"
  sm: "4px"
  md: "6px"
  lg: "8px"
spacing:
  control: "36px"
  control-sm: "30px"
  control-lg: "44px"
  row: "44px"
  row-compact: "34px"
  rail: "240px"
  rail-collapsed: "64px"
  topbar: "56px"
  content-max: "1440px"
components:
  button-primary:
    backgroundColor: "{colors.accent-suite}"
    textColor: "{colors.surface}"
    rounded: "{rounded.sm}"
    height: "{spacing.control}"
    padding: "0 14px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    height: "{spacing.control}"
    padding: "0 14px"
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.surface}"
    rounded: "{rounded.sm}"
    height: "{spacing.control}"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    height: "{spacing.control}"
    padding: "0 12px"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.md}"
    padding: "20px"
  page-header:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.md}"
    padding: "16px 20px"
  rail:
    backgroundColor: "{colors.rail-suite}"
    width: "{spacing.rail}"
  badge:
    backgroundColor: "{colors.surface-3}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xs}"
---

# Design System: BT24 UI

## Overview

**Creative North Star: "The Drawing Sheet"**

Every record in BT24 is a drawn sheet. A title block names it, gives its ID and status and says how fresh it is; revision marks show what changed since you last looked. The suite is used all day by HR managers, project teams and on-call engineers, so the system spends its effort on scanning, density and state, not decoration. Grey drafting-film ground, white sheets, graphite ink, hairline rules before shadows, near-square corners.

One theme serves seven apps. Each app is identified only by its module colour, and that colour fills one large area, the navigation rail. Everywhere else the accent appears only on things you can act on or that are selected, and on revision triangles. Light and dark mode are both first-class; dark is drawn from the same ramps, not inverted.

The system refuses the generic SaaS admin: no white sidebar with an indigo accent, no card grid of icon-heading-text tiles, no gradients, no glass.

**Key Characteristics:**
- Grey canvas, white sheets, 1px hairlines; shadows only for things that float (menus, drawers, toasts).
- One accent per app, derived from a single hue and chroma; status colours are fixed and never reused for anything else.
- Archivo throughout, condensed and tracked for technical labels; JetBrains Mono only for IDs and codes.
- Dense by default, with a comfortable and a compact density.
- State is always drawn: loading, empty, error, changed, late, over limit.

## Colors

A cool, low-chroma neutral ramp carries the page; colour is reserved for meaning.

### Primary (module accent)
- **Prussian** (`oklch(0.5 0.13 247)`): the suite default and Account, Watch, Talk, Reports until they get their own.
- **Aubergine** (`oklch(0.5 0.15 322)`): HR.
- **Indigo** (`oklch(0.5 0.15 282)`): Works (tasks).
- **Deep teal** (`oklch(0.5 0.1 205)`): Telemetry.
- Every module colour is derived from `--module-h` and `--module-c` in `src/tokens/tokens.css`: accent, hover, soft fill, ink, and the rail's deep tone (`L 0.27`). Set `data-module-fixed` on `<html>`.

### Neutral
- **Drafting film** (`#F4F6F8`): the page canvas.
- **Sheet white** (`#FFFFFF`): every surface that holds content.
- **Hairline** (`#D9DEE4`) and **strong hairline** (`#C3CAD3`): dividers, panel borders, title-block rules.
- **Input stroke** (`#858E9A`): form control borders (3:1 against white).
- **Graphite ink** (`#1E2329`), **secondary ink** (`#4F5864`), **tertiary ink** (`#626C7A`): text; all pass 4.5:1 on white and on the canvas.

### Status
- **Success** `#2D8949`, **warning** `#A06700`, **danger** `#C44039`, **info** `#4F5864` (graphite, not blue: blue belongs to modules). Each has a soft fill and an ink for text on it.

### Chart series
- Six fixed categorical slots, the same in every app: blue `#1762B6`, orange `#E98A35`, magenta `#B92D7E`, teal `#17B6A8`, violet `#6A3EA5`, olive `#A8B532`. A single series uses the module accent.

### Named Rules
**The One Field Rule.** The module colour fills exactly one large area: the rail. In content it marks only actionable, selected or changed things.

**The Status Is Sacred Rule.** Green, amber and red mean state, always with an icon or a word, and are never a chart series or a decoration.

**The Shape Carries Severity Rule.** Severity uses a size and shape ramp (dot, ringed dot, octagon) so it reads without colour. The triangle is reserved for revision marks.

## Typography

**Body and display font:** Archivo (with ui-sans-serif, system-ui)
**ID font:** JetBrains Mono (IDs, serials, codes only)

**Character:** Archivo's width axis does the work: normal width for reading, condensed (80%) and tracked uppercase for the technical labels of a drawing.

### Hierarchy
- **Display** (600, 28/36): rare; the code on full-page states.
- **Title** (600, 24/32, −0.01em): page and record titles in the title block.
- **Heading** (600, 18/24): section and panel headings, dashboard sections.
- **Subheading** (600, 16/22): card titles, form section titles.
- **Body** (400, 14/20): everything you read; long text capped at 65–75ch.
- **Small** (400, 13/18) and **caption** (400, 12/16): metadata, hints, table secondary lines.
- **Label** (600, 12/16, 0.05em, uppercase, width 80%): title-block cells, nav groups, table headers.
- **ID** (JetBrains Mono, 13/18): `EMP-0142`, `DEV-0419`, `TSK-2207`.

### Named Rules
**The Mono Is Data Rule.** Monospace appears only where the text is an identifier or a code, never to make something look technical.

## Layout

- **App shell:** rail 240px (64px collapsed) in the module's deep tone, topbar 56px, content filling the width beside the rail (`.app-content-narrow` caps it at 1440px) with 32px side padding (24px tablet, 16px phone). Below 1024px the rail slides in over the page.
- **Breakpoints:** 640 (two-column forms), 768 (inline filters), 1024 (rail docks), 1280 (detail panel beside lists), 1536.
- **Spacing:** a 4px base; tight inside groups (8–12px), generous between them (24px between page sections).
- **Density:** comfortable (36px controls, 44px rows) and compact (30px controls, 34px rows), switched per user.
- **Dashboards:** filters in one row, key figures as one joined strip, then a 12-column grid (spans 3–8, 12).
- **List and detail:** the detail panel docks beside the list when the list area is at least 896px wide; otherwise it opens as a drawer.

## Elevation & Depth

Flat by default: depth comes from the canvas-to-sheet step and 1px hairlines. Shadows exist only for things that float above the page.

### Shadow Vocabulary
- **Rest** (`0 1px 2px rgb(30 35 41 / 0.06)`): Kanban cards, the selected segment of a switch.
- **Raised** (`0 6px 16px -4px rgb(30 35 41 / 0.14), 0 2px 4px -2px rgb(30 35 41 / 0.06)`): menus, popovers, pickers.
- **Overlay** (`0 20px 44px -12px rgb(30 35 41 / 0.26), 0 4px 10px -4px rgb(30 35 41 / 0.08)`): drawers, modals, the open mobile rail, a dragged card.

### Named Rules
**The Rules Before Shadows Rule.** If a hairline can separate it, it gets a hairline, not a shadow.

## Shapes

Near-square corners: 2px (tags, checkboxes), 4px (buttons, inputs, menu items), 6px (cards, tables, the title block), 8px (modals, drawers, toasts). No pills except avatars, counts and switches. Panels are bordered rectangles; the title block is a table of ruled cells. Empty states are drawn as a blank sheet: a dashed frame with registration ticks at two corners.

## Components

### Buttons
- **Shape:** 4px corners, 36px tall (30px small, 44px large), 14px side padding, 500 weight.
- **Primary:** module accent fill, white text. One per view region.
- **Secondary:** white fill, input-stroke border, ink text. **Ghost:** no border, for toolbars. **Danger:** red fill, only for the destructive confirm.
- **Hover / focus:** colour shift in 100ms; focus is a 2px accent ring offset 2px, never removed.

### Inputs / Fields
- **Style:** white fill, 1px input-stroke border, 4px corners; label above, hint below.
- **Validation:** checked on leave, re-checked live after an error, summary at the top on submit. Errors name the problem and the fix.

### Title block (page header)
- The signature container: a white sheet with a strong hairline; title, mono ID, one status badge, a freshness line, up to four ruled key-figure cells, at most two actions.

### Navigation rail
- Solid module deep tone; links 36px tall with icon and label; current page on the raised tone in 600 weight; counts at the right (red only when they need attention). Collapses to icons with tooltips.

### Data table
- DataTables themed by tokens: uppercase condensed headers, 44px rows (34px compact), hairline row rules. Revision marks on changed rows, soft-accent tint on changed cells with the old value on hover. Toolbar: search, filters, Changed, density, columns, export.

### Revision mark (signature)
- A 16px outlined triangle in the module accent, optionally numbered; drawn in once when new. It means "changed since you last looked" and nothing else.

### Kanban card
- White, 4px corners, rest shadow; ID in mono, title, priority only when high or urgent, due date (late in red with the word "Late"), assignee initials. Grabbed: accent ring; placeholder: dashed.

### Incident bar (Telemetry)
- A full-width bar under the topbar while an incident is open: solid red for critical, amber for major; ID, title, time open, owner, Acknowledge / Incident room / Resolve.

## Do's and Don'ts

### Do:
- **Do** put the module colour in the rail and keep content neutral; mark only actions, selection and changes with the accent.
- **Do** name the period or unit on every number ("vs October", "°C", "days").
- **Do** give every list an empty, no-results and error state with a way forward.
- **Do** use hairlines (`#D9DEE4`) to separate, and the three shadows only for floating layers.
- **Do** keep IDs in JetBrains Mono and everything else in Archivo.

### Don't:
- **Don't** add a coloured stripe thicker than 1px to the edge of a row, card or alert; selected rows use the soft accent fill.
- **Don't** use green, amber or red for anything but status, or the triangle for anything but revisions.
- **Don't** build pages from same-size icon-heading-text cards, or put a big-number hero with a small label above a page.
- **Don't** use gradients, gradient text, glass or decorative blur.
- **Don't** put two value axes on one chart; draw two charts.
- **Don't** add new colours, fonts or one-off CSS inside a site; add it to the kit for every site.
