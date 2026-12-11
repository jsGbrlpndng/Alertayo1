---
name: formal-user-manual
description: >-
  Author, visually annotate, and generate publication-grade, fully editable
  Microsoft Word (.docx) user manuals for civic, emergency-response, and web/PWA
  applications (such as ALERTAYO). Enforces ISO/IEC/IEEE 26514 structure,
  Microsoft Writing Style Guide procedures, Diataxis information separation,
  PlainLanguage.gov accessibility for non-technical users, brand-harmonized
  typography/colors, and annotated live Playwright screenshots. Use when the
  user asks to create, revise, or standardize a formal user manual or handbook.
---

# Formal User Manual Production Skill

This skill produces **publication-grade, editable Microsoft Word (`.docx`) user manuals** that read like they were written by a senior technical writer and laid out by an editorial book designer—never like an AI-generated draft.

For full standard citations, OpenXML styling specifications, and anti-AI writing checklists, see [Standards & Design System Reference](./references/standards_and_design_system.md).

---

## 1. Foundational Standards (Always Enforced)

1. **ISO/IEC/IEEE 26514 (Information for Users):**
   - Modular formal structure: Cover Page → Document Control & Revision History → Automatic Table of Contents & List of Figures → About This Manual & Typographic Conventions → System Overview → Role-Based Task Chapters → Offline & Hybrid Emergency Procedures → Troubleshooting & FAQ → Glossary & Emergency Directory.
2. **Diátaxis Framework (Strict Content Separation):**
   - Keep **Quick-Start Walkthroughs**, **Task-Oriented How-To Procedures**, **Reference Tables** (icons, badges, alert levels, permissions), and **Conceptual Explanations** (how offline mode or privacy works) strictly separated so beginners are never overwhelmed.
3. **Microsoft Writing Style Guide (Actionable Precision):**
   - Imperative voice for steps (`Tap **Safe Map**.` — never `"The user may now proceed to click on..."`).
   - One clear action per numbered step, paired with the visible expected result (`Action → What You Will See`).
   - Bold every exact UI control name (`**Merge into Parent**`, `**Dispatch Team**`, `**A+ Easy-Read**`).
4. **PlainLanguage.gov & Non-Technical Inclusivity:**
   - Written at a **Grade 7–8 reading level** with zero unexplained technical jargon so barangay tanods, senior citizens, and first-time smartphone users can follow every step effortlessly under storm stress.
   - Whenever an essential term appears (`GeoJSON`, `IndexedDB`, `Staff Gauge`, `RA 10173`), explain it immediately in one plain everyday sentence.

---

## 2. Harmonized Visual & Editorial Design System (ALERTAYO Standard)

Every color, font, margin, table, and callout box is harmonized with the live **ALERTAYO** brand identity while staying 100% crisp when printed on A4/Letter paper or edited in Microsoft Word.

### A. Color Palette (Print-Safe & Brand-Harmonized)

| Token Role | Hex | Usage in `.docx` |
| :--- | :--- | :--- |
| **Primary Civic Navy** | `#0F2D4A` | Cover header band, Chapter (`Heading 1`) accents, Table header fills, Running header divider, Primary callout border |
| **Brand Alertayo Crimson** | `#9B0F18` | Cover emblem accent rule, Numbered screenshot callout pins (`① ② ③`), Critical/SOS warning border |
| **Body Ink (Deep Slate)** | `#1E293B` | Primary body prose (softer and more refined than harsh pure `#000000`) |
| **Muted Metadata Slate** | `#475569` | Running headers/footers, Figure captions, Table sub-labels |
| **Porcelain Tint Fill** | `#F8FAFC` | Alternating table rows, Tip/Note box shading, Screenshot framing backdrop |
| **Hairline Rule Gray** | `#CBD5E1` | Subtle horizontal dividers, table inner borders, screenshot frame outline |
| **Amber Caution Accent** | `#B45309` / `#FFFBEB` | Caution/Important callout left bar & soft tint fill |
| **Emerald Safe Accent** | `#15803D` / `#ECFDF5` | Verification/Success/All-Clear callout left bar & soft tint fill |

### B. Typography Scale (Universal Cross-Platform Word Harmony)

- **Primary Typeface:** `Segoe UI` (standard across Windows & Office 365; gracefully pairs with ALERTAYO's `Plus Jakarta Sans` / `Inter Tight` geometric proportions with zero missing-font reflow when edited on another computer!).
- **Monospace (Codes & Paths):** `Consolas` (`9.5 pt`, `#0F2D4A` on `#F1F5F9` subtle pill/inline run for tracking codes like `ALR-2026-0102` and URLs like `/map`).

| Style Name | Font & Weight | Size | Line Spacing | Space Before / After | Color & Treatment |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `Title` (Cover) | `Segoe UI Bold` | `28 pt` | `1.10` | `0 / 6 pt` | `#0F2D4A`, tight editorial tracking |
| `Subtitle` (Cover) | `Segoe UI Semibold` | `13 pt` | `1.30` | `0 / 16 pt` | `#475569` |
| `Heading 1` (Chapter) | `Segoe UI Bold` | `18 pt` | `1.15` | `Page Break / 10 pt` | `#0F2D4A` with `1.5 pt` bottom rule (`#9B0F18` chapter tag above) |
| `Heading 2` (Task / Section) | `Segoe UI Bold` | `13.5 pt` | `1.20` | `16 pt / 6 pt` | `#0F2D4A`, `keep_with_next = True` |
| `Heading 3` (Sub-step) | `Segoe UI Semibold` | `11 pt` | `1.20` | `10 pt / 4 pt` | `#1E293B`, `keep_with_next = True` |
| `Normal` (Body) | `Segoe UI Regular` | `10.5 pt` | `1.25` | `0 / 6 pt` | `#1E293B`, left-aligned (never full-justified with awkward rivers) |
| `List Number` (Steps) | `Segoe UI Regular` | `10.5 pt` | `1.25` | `0 / 5 pt` | Hanging indent `0.25 in`, bold UI controls |
| `Caption` (Figures/Tables) | `Segoe UI Italic` | `9 pt` | `1.15` | `4 pt / 12 pt` | `#475569`, centered under figure |
| `Header` / `Footer` | `Segoe UI Regular` | `8.5 pt` | `1.0` | `0 / 0` | `#64748B`, thin bottom/top `#CBD5E1` hairline, suppressed on Cover Page |

### C. Page Geometry & Rhythm
- **Paper Size:** Standard US Letter (`8.5 × 11 in`) with generous editorial margins (`0.85 in` left/right, `0.90 in` top/bottom).
- **Orphan & Widow Protection:** Set `keep_with_next = True` on all Headings, Figure images (bound to their Caption), and Callout header rows; set `cantSplit` on every table row and `tblHeader` on every table header row so multi-page tables repeat headers cleanly.
- **Native Word Styles & Fields:** Always use Word's native `Heading 1–3` styles and insert an authentic OpenXML `TOC \o "1-3" \h \z \u` field (plus `PAGE` and `NUMPAGES` footer fields) so the user can edit text in Word and right-click → **Update Field** to refresh all page numbers automatically!

---

## 3. Anti-AI Editorial Guardrails (Mandatory)

Never produce writing or formatting that screams "AI-generated template":
1. **Zero Emojis in Formal Prose:** Never scatter `🚀`, `✨`, `🔥`, `💡`, or `✅` icons inside formal manual headings or body paragraphs. Use clean typographic labels (`NOTE`, `TIP FOR SENIORS`, `IMPORTANT`, `CAUTION`) inside left-accented callout boxes.
2. **Zero AI Filler Phrases:** Ban clichés such as *"In today's fast-paced digital landscape"*, *"seamlessly empowers"*, *"comprehensive suite"*, *"delve into"*, *"cutting-edge"*, *"robust solution"*, and *"In this section, we will explore..."*. Start every section directly with what the reader needs to know or do.
3. **Real App Truth Only:** Every button name, route, badge color, phone number, shelter name, and tracking code format (`ALR-2026-0102`, `ALR-LOCAL-02`) must be verified against the live running codebase—never invented.
4. **Human-Crafted Visual Restraint:** Max 2 brand colors per page (`#0F2D4A` Navy + `#9B0F18` Crimson) plus semantic alert tones (`Amber`, `Emerald`) strictly when illustrating real PAGASA/shelter statuses. Generous whitespace around every figure and table.

---

## 4. Visual Capture & Annotation Pipeline

A great manual for non-technical users relies on **crystal-clear, annotated live screenshots**, never cluttered raw browser dumps:
1. **Live Capture (Playwright @ 2× Retina):**
   - Capture Mobile screens at `390×844` (`deviceScaleFactor: 2`) and Desktop command screens at `1440×900` (`deviceScaleFactor: 2`) against the live production build (`http://localhost:4173`).
   - Pre-seed clean role sessions (`alertayo_staff_v1`) so every screen displays realistic, uncluttered states (and capture key interactive states like `A+ Senior Mode`, `<15 KB Low-Data List`, `Offline Saved ALR-LOCAL-02`, `35m Duplicate Banner`, `Locked Dispatch`, `Relief Distribution Modal`, `Emerald All-Clear + 160-Char SMS`, and `RA 10173 Audit Log`).
2. **Automated Precision Callout Annotation (Pillow / `PIL`):**
   - Place screenshots inside a crisp rounded frame with a subtle `#CBD5E1` border and soft studio margin.
   - Draw high-contrast numbered crimson pins (`1`, `2`, `3` — `#9B0F18` circle with crisp white ring & bold white numeral) at exact UI coordinates, paired with a compact **Visual Callout Key** table directly beneath the figure so even a non-techy reader can match ① → ② → ③ in two seconds!
   - Side-by-side Mobile pairs (2 phone screenshots cleanly aligned in a borderless 2-column grid with individual sub-captions) to avoid giant half-empty pages.

---

## 5. Production & Verification Workflow

1. **Plan & Align First:** Present the complete Document Architecture, Visual Screenshot Inventory, and Design System to the user for approval before writing `.docx` files.
2. **Ensure Tooling:** Confirm `python-docx`, `Pillow`, and Playwright are available.
3. **Capture & Annotate Visuals:** Run the Playwright capture + Pillow annotation script; visually inspect sample annotated PNGs via `read_file` to verify zero clipped elements or misplaced callout pins.
4. **Build Editable `.docx`:** Generate the Word document programmatically with native Word styles, running headers/footers, native TOC/Page fields, `cantSplit`/`tblHeader` XML flags, embedded high-DPI annotated figures with alt-text, and complete plain-language steps.
5. **Visual QA Audit:** Inspect the generated `.docx` structure (section count, heading tree, embedded figure count, zero broken images, and visual preview if LibreOffice/Word conversion is available) before delivering the clickable file link.
