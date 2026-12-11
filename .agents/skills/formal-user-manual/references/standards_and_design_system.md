# Standards & Editorial Design System Reference

This reference supports the `formal-user-manual` skill with authoritative industry standards, OpenXML Word formatting rules, and readability benchmarks.

---

## 1. Authoritative Industry Standards Referenced

| Standard / Guide | Governing Body | Applied Rule in Our Manual |
| :--- | :--- | :--- |
| **ISO/IEC/IEEE 26514:2022** | ISO / IEC / IEEE | Formal document control block, audience matrix, task-oriented procedures, verification results, troubleshooting table, and glossary. |
| **Microsoft Writing Style Guide** | Microsoft | Imperative mood (`Tap **Submit**`), input-neutral verbs (`Select`, `Enter`, `Tap`), bold UI control names, concise single-action steps, accessible alt-text on every screenshot. |
| **Diátaxis Framework** | Daniele Procida | Strict separation between Quick-Start Tutorials, Task How-To Guides, Conceptual Explanations, and Lookup Reference Tables. |
| **PlainLanguage.gov Guidelines** | U.S. Federal Plain Language | Short sentences (12–18 words avg), everyday vocabulary, active voice ("You"), logical headings, scannable tables for non-technical citizens & responders. |
| **RA 10173 & Philippine DRRM Alignment** | NPC / NDRRMC / LGU San Pedro | Plain-language explanation of PAGASA Rainfall Warnings (Yellow/Orange/Red/All-Clear), Staff Gauge water levels, hybrid non-smartphone coexistence, and Data Privacy protection. |

---

## 2. Callout Box Specifications (OpenXML Single-Cell Shaded Tables)

To ensure callout boxes remain 100% editable and never break across pages in Microsoft Word:
- Implement each callout as a **1-row × 1-column table** (`cantSplit` enabled), full content width (`6.8 in`), internal cell padding (`100 dxa` top/bottom, `160 dxa` left/right).
- **Borders:** Top/Right/Bottom = `none`; Left = `24` (3 pt solid accent color).

| Callout Type | Left Border | Background Fill | Label Prefix | Use Case |
| :--- | :--- | :--- | :--- | :--- |
| **NOTE** | `#0F2D4A` (Civic Navy) | `#F1F5F9` | `NOTE` | Helpful context, offline behavior, or cross-screen sync note |
| **EASY-READ TIP** | `#15803D` (Emerald) | `#ECFDF5` | `TIP FOR FIRST-TIME & SENIOR USERS` | Plain-language reassurance for non-techy users |
| **IMPORTANT** | `#B45309` (Amber) | `#FFFBEB` | `IMPORTANT` | Operational rules (e.g., locked dispatch, 160-char SMS limits) |
| **PRIVACY / SAFETY** | `#9B0F18` (Crimson) | `#FEF2F2` | `SAFETY & PRIVACY NOTICE (RA 10173)` | Life-safety disclaimers or PII protection rules |

---

## 3. Data Table Styling (Harmonized Enterprise Grid)

- **Header Row:** Solid `#0F2D4A` fill, `#FFFFFF` `Segoe UI Bold 9.5 pt`, `tblHeader` repeat-on-page-break enabled.
- **Body Rows:** Alternating `#FFFFFF` and `#F8FAFC`, `Segoe UI Regular 9.5 pt` `#1E293B`, `cantSplit` enabled so no row splits awkwardly across a page break.
- **Borders:** Top & Bottom outer borders `8` (1 pt `#0F2D4A`); inner horizontal hairlines `4` (0.5 pt `#CBD5E1`); vertical borders `none` (clean modern editorial book tables, never cramped Excel grids!).

---

## 4. Annotated Screenshot Craft Rules

1. **Mobile Phone Frames:** Capture at `390×844` (`2×` = `780×1688 px`), add subtle rounded corner mask + `1px` `#CBD5E1` bezel frame + soft outer whitespace padding (`24 px`), insert into Word at `2.65 in` width (2 phones side-by-side cleanly fit inside `6.8 in` printable width!).
2. **Desktop Command Frames:** Capture at `1440×900` (`2×` = `2880×1800 px`), add subtle `1px` `#CBD5E1` border, insert into Word at `6.5 in` width (`keep_with_next = True` directly above its italic `Figure X.Y` caption).
3. **Numbered Callout Badges:** Crisp `#9B0F18` crimson circles (`32px` diameter at 2×) with `3px` white halo border and centered bold white numeral (`1`, `2`, `3`...), placed slightly offset from text so they NEVER cover readable labels.
4. **Callout Legend:** Directly under each annotated figure, list concise 1-line mappings (`1 — Orange Rainfall Banner`, `2 — EN/FIL & A+ Senior Mode`, etc.) in a clean 2-column borderless legend.
