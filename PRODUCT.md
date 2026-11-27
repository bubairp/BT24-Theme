# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Vite (multi-page build), Tailwind CSS v4 (tokens via `@theme` in CSS), Alpine.js 3 (+ @alpinejs/focus, @alpinejs/collapse), vite-plugin-handlebars for layouts and partials, Tabler Icons. Output is framework-neutral HTML templates plus a CSS/JS bundle; the backend that will consume them is not decided yet.

## Users

- **HR:** HR managers and administrators who manage employee records, leave, attendance and payroll every day. Employees may use self-service screens.
- **Task management:** project teams (members, leads, managers) who plan and track work on boards and lists.
- **Telemetry:** operations and IoT engineers who monitor devices, metrics, logs and alerts, often for long sessions and sometimes during incidents.

The products are used internally now and are planned to be sold or white-labelled to client organisations later.

## Product Purpose

A suite of daily-use internal tools (HR, Task Management, Telemetry, and future modules) that share one design system and one theme, so every module feels like the same product family. Success means users move fast through dense information, and new modules can be built from the system without new visual decisions.

## Positioning

One coherent suite instead of three unrelated tools: the same shell, controls, tables and states everywhere, with each module identified only by its accent colour. Clarity, density and speed matter more than decoration.

## Operating Context

- Long, repeated sessions on desktop; also used on phones down to 360px wide.
- Core workflows: scanning and filtering large tables (employees, tasks, devices), bulk actions, forms with validation, detail side panels, Kanban boards, live charts and alerts.
- Module identity is set with `data-module="hr|tasks|telemetry"`.

## Capabilities and Constraints

- Light and dark mode are both required.
- UI language: English only. No Bangla or right-to-left requirement.
- White-label readiness: brand values (accent, logo, product name) must be swappable through tokens without touching components.
- Components use token classes only (for example `bg-accent`, `border-line`); no hard-coded colours or arbitrary values.
- Templates must stay framework-neutral until the backend is chosen.
- Work proceeds in phases with approval between each: direction, foundations, components, patterns, sample pages.

## Brand Commitments

None yet: no logo, brand colours or typeface. The palette and typeface are to be proposed. Working name for the system: "BT24 UI" (placeholder).

## Evidence on Hand

No real data, screenshots or customer content yet. Sample pages must use realistic but clearly illustrative content and must not imply real customers or metrics.

## Product Principles

1. Density with clarity: show more information per screen without making it harder to read.
2. One system, many modules: a new module only chooses an accent and its nav; everything else comes from the system.
3. State is always visible: status, errors, loading and empty states are designed, never left to chance.
4. Keyboard first: every interactive component is fully operable without a mouse.
5. Swappable brand: everything brand-specific lives in tokens so the suite can be white-labelled.

## Accessibility & Inclusion

WCAG 2.2 AA contrast, visible keyboard focus, full keyboard support for interactive components, and `prefers-reduced-motion` respected. Responsive down to 360px.
