# BT24 UI · Phase 1: design direction

Status: **approved 26 Nov 2026**. This is the decision record. The living reference is [design-system.md](design-system.md), which supersedes it where they differ: the page title is now 24px, and focused rows use the focus outline instead of an edge rule.
Direction: **Drawing Sheet**. The language of engineering drawing sets (title blocks, revision marks, technical lettering), applied to a standard, modern web-app layout.

## Why this direction fits

HR managers, project teams and operations engineers spend whole days in these tools. Their recurring jobs are to find a record, see what changed since they last looked, and act on it. A drawing set solves the same problem on paper:

- Every sheet carries a **title block** saying what it is, who owns it and when it last changed.
- Every change carries a **revision mark**, so a reviewer sees what moved without re-reading the sheet.
- Lettering is **condensed, upright and uniform**, built for dense information.

The world contributes only **type, palette, density and one signature move**. Layout, navigation and controls stay standard web conventions, so nobody has to learn a new UI.

## The signature: revision marks

The critique asked which signature move really carries the direction. The answer is the **revision mark**; the title block supports it.

- **What it marks:** a *discrete* change since the user's last visit. That means a changed employee field, a task that moved or was reassigned, or a device that changed state (online → offline, crossed a threshold, had its config edited).
- **What it never marks:** streaming values. A temperature updating every 5 seconds is live data, not a revision. Otherwise the mark would cover every Telemetry row and mean nothing.
- **What it looks like:** a 16px outlined triangle in the **module accent**, with an optional numeral, on the row's left edge. The changed cell gets a faint `accent-soft` fill.
- **Every mark has a label** for screen readers, for example "Changed: status, leave balance".
- **It's actionable.** Table footers show "Show 2 changed" (a filter toggle) and "Mark all as seen". The draw-in animation plays only the first time a record is viewed.
- **The triangle shape is reserved for revision marks.** Warnings use a circle with an exclamation mark (`alert-circle`) and danger uses an octagon (`alert-octagon`). Nothing else in the system is triangular.

## Title blocks change by page type

| Page type | Header |
|---|---|
| **List pages** (employees, tasks, devices) | Slim header: title, count, last updated, and the primary action. **No labelled cells.** |
| **Record pages** (one employee, task or device) | Full title block, with cells from a fixed vocabulary in plain words: **Ref · Owner · Status · Last changed (who, when)**. At most 4 cells, one row, values never wrap. |
| **Mobile (< 640px)** | Title plus one meta line. Cells stack under a "Details" disclosure. |

Drafting jargon ("Sheet", "Rev") never appears in the UI.

## Rules taken from the declined challengers

| From | Rule |
|---|---|
| Grid specimen | A 4px baseline and a 12-column grid that every component snaps to. The styleguide can overlay the grid. |
| Warm consumer app | The accent appears only on things you can press, what is selected, focus rings and revision marks. Never as decoration. |
| Star atlas | Severity uses a **size and shape ramp**, so it reads before the label: info is a 6px dot, warning an 8px circle with a ring, critical a 10px octagon. |
| Catalog sleeve | Every record shows a reference number (EMP-0142, TSK-2207, DEV-0419) as its primary handle. |
| Title card wall | Only one thing is focused at a time. The focused or selected row gets a **2px accent rule on its left edge**; nothing lifts or moves. |

---

## 1. Colour

**Strategy: restrained ground, committed shell.** The workspace is a cool drafting-film grey with white sheets on it. The **navigation rail is a solid field in the module's deep tone**, so you always know where you are. Each module also has a brighter accent for interactive and selected things.

### One input per module (white-label ready)

A module, or a client brand, supplies **one hue and one chroma value**. Every other module colour is derived in OKLCH at fixed lightness, so contrast is guaranteed for any hue:

```css
[data-module="hr"] { --module-h: 322; --module-c: 0.15; }
/* derived in tokens.css, e.g. */
--accent:      oklch(0.50 var(--module-c) var(--module-h));
--rail:        oklch(0.27 calc(var(--module-c) * .42) var(--module-h));
--accent-soft: oklch(0.955 calc(var(--module-c) * .18) var(--module-h));
```

**Hue bands are reserved.** Status colours own green (~150°), amber (~75°) and red (~27°). Module hues must stay at least 25° away from them. **Info is not blue:** it uses graphite, so blue stays free for modules.

### Module palette (rendered values)

| Module | Input (h, c) | Rail | Accent | Accent hover | Soft | Accent ink |
|---|---|---|---|---|---|---|
| Suite default: **Prussian** | 247, .13 | `#0D283F` | `#0467A8` | `#005898` | `#E4F2FF` | `#005692` |
| HR: **Aubergine** | 322, .15 | `#341B38` | `#894095` | `#7A3185` | `#F9EBFB` | `#753180` |
| Tasks: **Indigo** | 282, .15 | `#222244` | `#5953B5` | `#4C44A4` | `#EDEEFF` | `#49439D` |
| Telemetry: **Deep teal** | 205, .10 | `#052C30` | `#00737E` | `#00646F` | `#E3F4F6` | `#00616B` |

| Module (dark) | Rail | Accent | Text on accent | Soft | Accent ink |
|---|---|---|---|---|---|
| Prussian | `#031B2F` | `#73B1E9` | `#041524` | `#1A3248` | `#ACD3F7` |
| Aubergine | `#250F29` | `#CE91D8` | `#1D0C20` | `#3E2641` | `#E6BEEB` |
| Indigo | `#161533` | `#9FA1F5` | `#111127` | `#2C2C4C` | `#C5C8FE` |
| Deep teal | `#001E22` | `#69BAC3` | `#02181A` | `#163639` | `#A8D8DD` |

Tasks moved from green to **Indigo**, because green read as "success". Hue gaps are now Prussian 247°, Indigo 282°, Aubergine 322° and Teal 205°, with every status hue at least 50° from any module.

### Neutrals: "drafting film" (cool)

| Token | Light | Dark | Use |
|---|---|---|---|
| `canvas` | `#F4F6F8` | `#13171C` | App background |
| `surface` | `#FFFFFF` | `#1A1F26` | Sheets: cards, tables, inputs |
| `surface-2` | `#EEF1F4` | `#212730` | Hover, table header, footers |
| `surface-3` | `#E3E8ED` | `#29303A` | Pressed, tracks, segmented control |
| `line` | `#D9DEE4` | `#2E3640` | Dividers, card borders |
| `line-strong` | `#C3CAD3` | `#3D4652` | Title-block rules |
| `line-input` | `#858E9A` | `#68727F` | Form control borders (≥ 3:1) |
| `ink` | `#1E2329` | `#E6EAEE` | Primary text |
| `ink-2` | `#4F5864` | `#A9B2BD` | Secondary text |
| `ink-3` | `#626C7A` | `#8B95A1` | Meta, placeholders (≥ 4.5:1 on canvas, surface and surface-2) |

### Status (fixed across modules)

| Status | Solid (dots, bars) | Soft bg | Text on soft | Dark soft / text |
|---|---|---|---|---|
| Success | `#2D8949` | `#E2F7E5` | `#0F662F` | `#1C3421` / `#A7D9B0` |
| Warning | `#A06700` | `#FDEED9` | `#7A4900` | `#3B2A12` / `#E9C491` |
| Danger | `#C44039` | `#FFE6E1` | `#982421` | `#47211D` / `#FFB1A7` |
| Info | `ink-2` | `surface-3` | `ink` | graphite equivalents |

**Contrast, measured (WCAG AA):**
- Every text pair is at least 4.5:1. For example, the module accent with white text measures 5.6–6.5:1, and status text on its soft background 6.2–6.8:1.
- Rail text on rail is at least 12:1.
- Focus rings and input borders are at least 3:1 in both themes.
- Text on the rail uses solid tokens, never opacity. The detector caught a 50%-alpha label at 4.0:1.
- The detector found one pair failing in the sketch: green "Active" tags at 3.9:1. The new success pair is 6.25:1.

## 2. Typography

- **Archivo** (variable: width 62–125, weight 400–700) for the whole UI.
  - **Normal width** for body, controls and headings.
  - **Condensed 80%, uppercase, tracked 0.05em, weight 600** for technical labels: table headers, title-block labels, overlines and nav section labels. These are labels, never sentences.
- **JetBrains Mono only for identifiers:** refs, device IDs, keys and code. Dates and numbers use Archivo with `tabular-nums`. In the sketch, mono dates were too wide and wrapped in the title block.

| Role | Size / line | Weight | Use |
|---|---|---|---|
| `display` | 28 / 36 | 600 | KPI values |
| `title` | 22 / 28 | 600 | Page title |
| `heading` | 18 / 24 | 600 | Section, modal titles |
| `subheading` | 16 / 22 | 600 | Card, drawer titles |
| `body` | 14 / 20 | 400 | Default text, controls |
| `small` | 13 / 18 | 400 | Table cells, secondary |
| `caption` | 12 / 16 | 400–500 | Hints, meta, badges, emails under names |
| `label` | 12 / 16 | 600, condensed caps | Table headers, title-block labels |

**Floor: nothing smaller than 12px.** The detector flagged 10–11.5px labels in the sketch. Every number uses `tabular-nums`.

## 3. Spacing, grid, density

- **4px unit:** 2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64.
- **Rhythm rule:** inside a component, steps are 4–12px. Between components, 16–24px. Between page sections, 32px. Title block to content is always 24px.
- **Grid:** 12 columns. Gutters are 16px below 1024px and 24px above. Page padding is 16, 24 or 32px by breakpoint.
- **Density** is a user setting, so ops engineers can choose compact and HR can keep comfortable:

| | Comfortable | Compact |
|---|---|---|
| Control | 36px | 30px |
| Small control | 30px | 26px |
| Table row | 44px | 34px |

- Rail is 240px, or 64px collapsed. Topbar is 56px.
- **Dashed borders** mean only empty or drop zones, never controls. The sketch's dashed filter buttons read as placeholders.

## 4. Radius: cut square

The sheet is cut square, so radii stay just above sharp:

| Token | Value | Use |
|---|---|---|
| `radius-xs` | 2px | Tags, checkboxes, kbd |
| `radius-sm` | 4px | Buttons, inputs, menu items |
| `radius-md` | 6px | Cards, tables, menus |
| `radius-lg` | 8px | Modals, drawers, toasts |
| `full` | — | Avatars, switches, status dots only |

## 5. Elevation: rules before shadows

| Level | Treatment | Use |
|---|---|---|
| 0 | 1px `line` rule | Cards, tables, title blocks, the focused row (accent edge rule) |
| 1 | `0 1px 2px rgb(30 35 41 / .06)` | Buttons, inputs |
| 2 | rule + `0 6px 16px -4px rgb(30 35 41 / .14)` | Menus, popovers, tooltips |
| 3 | rule + `0 20px 44px -12px rgb(30 35 41 / .26)` | Modals, drawers |

Dark mode: surfaces step lighter as they come forward, and shadows are black at higher opacity.

## 6. Motion: quiet by default

| Token | Value | Use |
|---|---|---|
| `dur-fast` | 100ms | Hover, press, colour |
| `dur-base` | 160ms | Menus, tooltips, switches, tabs |
| `dur-slow` | 240ms | Modals, drawers, toasts, the revision draw-in |
| `ease-out` | `cubic-bezier(.2, .8, .2, 1)` | Entering |
| `ease-in` | `cubic-bezier(.4, 0, 1, 1)` | Leaving, at 75% of the entering duration |

- **Live data never animates on refresh.** Numbers swap in place. Charts don't re-draw their whole line; new points append.
- **One orchestrated moment:** the revision mark draws in the first time a changed record is viewed.
- **Reduced motion:** under `prefers-reduced-motion` every transition becomes instant and the spinner becomes a static "Loading…" label.

## 7. Breakpoints

| Name | Min | Behaviour |
|---|---|---|
| base | 360px | Single column; rail becomes an off-canvas drawer; title-block cells collapse |
| `sm` | 640px | Two-column forms |
| `md` | 768px | Filters inline; tables show priority columns, the rest in row detail |
| `lg` | 1024px | **Rail docks**; full tables |
| `xl` | 1280px | Detail side panel sits beside lists instead of over them |
| `2xl` | 1536px | Content max width 1440px |

## 8. Focus, icons, accessibility

- **Focus:** a 2px module-accent outline with 2px offset, on every focusable element. The sketch had no `:focus-visible` style at all; the system defines it globally, at ≥ 3:1 in both themes.
- **Icons:** Tabler outline, 1.75 stroke, 16px in controls and 20px in nav. They are inlined as SVG at build time (`{{icon "users"}}`). Filled variants are used only for selected states. The triangle glyphs are banned outside revision marks.
- **Keyboard:** every interactive component is fully operable without a mouse. Tables get arrow-key row navigation in Phase 4.

---

## Critique summary

**Method:** dual-agent (A: design review · B: detector and browser evidence, run in isolation, then combined).

| Finding | Source | Resolution |
|---|---|---|
| Tasks green and default blue collided with success and info | Review | Hue bands reserved; Tasks → Indigo; Info → graphite |
| Triangle reads as "warning" | Review | Triangle reserved for revision marks; warnings use circle and octagon |
| Per-module hand-picked values break "a module only chooses an accent" | Review | One hue and chroma input per module, OKLCH derivation |
| Title block on list pages was costume ("Sheet", "Rev C") | Review | Slim header on lists; plain-word cells on records only |
| "Changed · 2" was not actionable | Review | "Show 2 changed" filter and "Mark all as seen" |
| Revision marks would cover every live Telemetry row | Review | Marks only discrete changes, never streaming values |
| Focus "lift" contradicted rules before shadows | Review | Focus is a 2px accent edge rule |
| Green tag 3.9:1, faded rail label 4.0:1, grey text on canvas 4.4:1 | Detector | New pairs ≥ 4.5:1; no opacity text on the rail |
| 10–11.5px labels and emails | Detector | 12px floor |
| No `:focus-visible` styles | Detector | Global focus token and rule |
| Mono date wrapped in the title block | Detector | Dates use Archivo tabular figures |
| Spacing, motion and breakpoints were stock defaults | Review | Rhythm rule, live-data motion rule, and per-breakpoint behaviour added |

Dropped as false positives: "cramped padding" on the topbar and tab strip (bordered bars, not cramped text).

## Open decisions for you

1. **Product name** shown in the UI (BT24 is a placeholder).
2. **Suite default colour:** Prussian blue for login, settings and the styleguide.
3. **Incident mode for Telemetry** (a reduced-colour, high-contrast view during outages): I can design it in Phase 4, or leave it out.
