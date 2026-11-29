---
name: Brief-to-Hire
description: Executive-ready Operate-mode design system for multi-agent project planning and Bench-first staffing.
colors:
  obsidian-navy: "#0f1a2b"
  obsidian-navy-hover: "#1e2d45"
  petrol-accent: "#0f5c66"
  petrol-accent-hover: "#0b4750"
  petrol-subtle: "#eaf4f5"
  petrol-border: "#b4d9dd"
  gate-ochre: "#9a5b0a"
  gate-ochre-border: "#d99b43"
  gate-ochre-subtle: "#fef7ec"
  forest-emerald: "#146c43"
  forest-emerald-subtle: "#ecfdf3"
  forest-emerald-border: "#a7dfc2"
  crimson-alert: "#b42318"
  crimson-alert-subtle: "#fef3f2"
  crimson-alert-border: "#f5b7b1"
  mineral-canvas: "#f7f8fa"
  pure-paper: "#ffffff"
  rail-slate: "#f0f2f6"
  ink-primary: "#0f1a2b"
  ink-secondary: "#334155"
  ink-muted: "#526075"
  border-hairline: "#dde3ec"
  border-control: "#8896aa"
  focus-ring: "#0f5c66"
typography:
  headline:
    fontFamily: "Geist, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Geist, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "-0.015em"
  subtitle:
    fontFamily: "Geist, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Geist, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "0em"
  label:
    fontFamily: "Geist, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "0.04em"
  mono:
    fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
rounded:
  sm: "4px"
  md: "8px"
  lg: "12px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.obsidian-navy}"
    textColor: "{colors.pure-paper}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
  button-primary-hover:
    backgroundColor: "{colors.obsidian-navy-hover}"
  button-accent:
    backgroundColor: "{colors.petrol-accent}"
    textColor: "{colors.pure-paper}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
  button-secondary:
    backgroundColor: "{colors.pure-paper}"
    textColor: "{colors.ink-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "10px 14px"
  card-stage:
    backgroundColor: "{colors.pure-paper}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.lg}"
    padding: "24px"
  card-rail:
    backgroundColor: "{colors.rail-slate}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.lg}"
    padding: "20px"
  input-field:
    backgroundColor: "{colors.pure-paper}"
    textColor: "{colors.ink-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "10px 12px"
---

<!-- IMPLEMENTED: Verified against web/src/ and web/src/index.css. -->

# Design System: Brief-to-Hire

## Overview

**Creative North Star: "The Executive Delivery Dossier"**

Brief-to-Hire operates as a calm, high-trust staffing and project-scoping workbench for software services leadership. Its visual world draws from architectural specification binders and executive delivery memos: crisp daylight surfaces, strict structural alignment, disciplined typography with tabular numerals, and clear separation between machine-generated analysis and human-owned decisions.

In Operate mode, the interface stays out of the way of judgment. There are no decorative gradients, glowing "AI" accents, sparkle icons, or cluttered chrome. Authority comes from generous breathing room, unmistakable hierarchy between active Human Gates and completed decision receipts, a persistent stage stepper that anchors orientation across the entire Run, and a sticky Agent Activity rail that renders multi-agent orchestration like a structured audit ledger.

**Key Characteristics:**
- **Daylight architectural clarity:** Three calibrated neutral surfaces separate page canvas, active work cards, and the live Agent Activity ledger without heavy borders.
- **Unmistakable Human Gates:** Active decision points carry a warm ochre perimeter border, a subtle tinted header band, and an inline `Human Gate` status badge beside the heading so leadership can tell at a glance where AI advice stops and human judgment acts.
- **Single-focus progression:** A sticky top stage stepper (`Brief → Tech Plan → Bench / Candidates → Interview → Kickoff`) plus locked Run context (`Technology`, `Focus Role`) eliminates scroll disorientation while completed stages visually recede cleanly without contrast-breaking opacity dimming.
- **Print-native executive payoff:** The final Kickoff Summary reads like a boardroom one-pager on screen while strictly preserving its 1-page `@page { margin: 12mm }` print/PDF stylesheet.

## Colors

A restrained architectural light palette grounded in cool mineral neutrals, anchored by Deep Obsidian Navy and a single Deep Petrol Accent, with semantic tones reserved strictly for state and governance meaning.

### Primary
- **Deep Obsidian Navy** (`obsidian-navy`): Primary text ink, default high-authority primary actions (`Read this Brief`, `Pick this option`, `Assign`, `Hire`, `Download PDF`), and the executive header band of the Kickoff Summary.
- **Deep Petrol Accent** (`petrol-accent` / `petrol-subtle` / `petrol-border`): Active stage indicator in the top stepper, selected options/roles/candidates, active streaming accent, keyboard focus rings, and technical recommendations (`Recommended Focus Role`). Replaces ad-hoc `blue-700`, `violet-700`, and `sky-100`.

### Semantic & Governance
- **Burnished Ochre** (`gate-ochre` / `gate-ochre-subtle` / `gate-ochre-border`): Reserved strictly for **Human Gate** status indicators, `Close Match` skill-gap badges, `Placeholder Candidate` framing, `Has concerns` technology checks, and Reviewer send-backs / open risks.
- **Forest Emerald** (`forest-emerald` / `forest-emerald-subtle` / `forest-emerald-border`): `Strong Match`, `Makes sense`, `Fit` advisory badge, passed Reviewer checklist items, completed stepper stages, and finished Run confirmation.
- **Deep Crimson** (`crimson-alert` / `crimson-alert-subtle` / `crimson-alert-border`): Failed Reviewer checklist items, `Not a fit` advisory badge, and recoverable error alerts (`role="alert"`).

### Neutral
- **Mineral Canvas** (`mineral-canvas`): Application page ground (`#f7f8fa`), lifting white work cards without dark borders.
- **Pure Paper** (`pure-paper`): Primary stage work cards, interactive form fields, and the Kickoff Summary sheet.
- **Rail Slate** (`rail-slate`): Recessed secondary surface for the sticky Agent Activity panel, completed stage receipts, and nested Sample Answer callouts.
- **Ink Scale** (`ink-primary`, `ink-secondary`, `ink-muted`): Every text level guarantees ≥ 4.5:1 WCAG AA contrast on both `pure-paper` and `mineral-canvas` (`ink-muted` `#526075` measures 6.1:1 on white and 5.7:1 on canvas — replacing failing `slate-400` and `opacity-50` text).
- **Structural vs. Control Borders** (`border-hairline` vs. `border-control`): Structural dividers stay quiet (`#dde3ec`); interactive inputs, secondary buttons, and score radio borders use `border-control` (`#8896aa`, ≥ 3.05:1 against white) to pass WCAG 1.4.11 non-text contrast.

### Named Rules
- **The Ten-Percent Signal Rule.** Petrol accent and semantic hues appear only on active state, selection, or governance badges—never as decorative fills or multi-color gradients.
- **The No-Opacity-Dimming Rule.** Never apply `opacity-50` to historical cards or unselected options with readable copy. Recede completed or unselected items using surface (`rail-slate`) and hairline border hierarchy while keeping text ≥ 4.5:1.
- **The Print-White Lock Rule.** `@media print` always forces `#ffffff` background, `#000000` primary ink, `#334155` secondary ink, and `12mm` `@page` margins on `KickoffSummaryView` regardless of any screen surface styling.

## Typography

**Primary UI & Headings Font:** Geist (with `-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` fallback)  
**Data & Tooling Mono Font:** JetBrains Mono (with `ui-monospace, SFMono-Regular, Menlo, monospace` fallback)

**Character:** Precision-engineered neo-grotesque clarity designed for high-density operational screens, paired with crisp tabular numerals (`tabular-nums`) for scores, headcounts, durations, and tool-call logs. One primary family carries all headings, buttons, tables, and prose to prevent visual noise.

### Hierarchy
- **Headline (`h1`)** (600, `1.25rem` / 20px, line-height `1.3`, `-0.02em`): App wordmark and Kickoff Summary document title.
- **Title (`h2`)** (600, `1.125rem` / 18px, line-height `1.35`, `-0.015em`): Stage card headings (`Share the Brief`, `Technology Plan`, `Staffing from the Bench`, `Candidates`, `Interview`).
- **Subtitle (`h3`)** (600, `0.9375rem` / 15px, line-height `1.4`): Individual option names, need titles, candidate names, and Kickoff Summary section headers.
- **Body** (400, `0.875rem` / 14px, line-height `1.55`, max-measure `68ch` for prose): Reasoning paragraphs, Sample Answers, assessment copy, and form inputs.
- **Label / Eyebrow** (600, `0.75rem` / 12px, line-height `1.35`, `0.04em` tracking): Stage stepper labels, `"HUMAN GATE"` tags, table column headers, and skill chips.
- **Mono** (400/500, `0.75rem` / 12px, `tabular-nums`): Agent tool invocations (`search_bench`, `search_candidates`), interview averages (`3.8 / 5.0`), question numbers, and headcount metrics.

### Named Rules
- **The Fixed-Scale Rule.** Use a tight, fixed `rem` scale (1.125–1.2 ratio)—no fluid `clamp()` display typography on Operate views.
- **The Tabular-Alignment Rule.** Apply `tabular-nums` to all scores, counts, ranks, dates, and step indices so live interview scoring and tables never jitter horizontally.

## Layout

- **Application Shell:** Compact sticky top chrome containing:
  1. **Header bar** (`h-14`, `pure-paper`, bottom hairline): `Brief-to-Hire` wordmark + concise subtitle on the left; `New Run` button (when active) on the right.
  2. **Stage Stepper & Run Context Bar** (`pure-paper`, bottom hairline, shown during an active Run or cleanly previewed at idle): 5-stage horizontal pipeline (`1. Brief` → `2. Tech Plan` → `3. Bench / Candidates` → `4. Interview` → `5. Kickoff`) with clear completed (`✓`), active (petrol ring + label), skipped (e.g. Candidates/Interview bypassed on Bench assign), and upcoming states. When locked, displays a compact inline context strip (`Stack: … · Focus Role: …`) so users never scroll up to recall earlier choices.
- **Primary Workspace Grid (`max-w-[1280px] mx-auto px-4 sm:px-6 py-6`):**
  - Desktop (`lg:` ≥ 1024px): Two-column grid `lg:grid-cols-[minmax(0,1fr)_23rem]` with `gap-8` (32px). Both grid children declare `min-w-0` to guarantee zero horizontal blowout.
  - Main column (`minmax(0, 1fr)`): Generous `space-y-6` (24px) vertical rhythm between stage cards; active stage card elevated in `pure-paper` with `p-6` (24px) internal padding; completed earlier stages collapsible into compact single-row **Decision Receipts** (expandable on demand) while keeping all DOM state intact.
  - Sticky Desktop Agent Activity Rail (`23rem` / 368px): `lg:sticky lg:top-[7.5rem] lg:max-h-[calc(100vh-9rem)]` with fixed header, internally scrolling chronological timeline (`overflow-y-auto`, smart auto-scroll when pinned to bottom), and pinned bottom live-status bar (working spinner / Human Gate prompt / Run finished).
  - Mobile (`< 1024px`): Single column with a compact collapsible **Live Agent Status Bar** pinned near the top during active Runs so real-time progress and Human Gate prompts stay immediately visible instead of buried below all stages.
- **Responsive Stage Refinements:**
  - `TechnologyOptionsView`: Single-column structured comparison cards (or 2-col only when card width ≥ 340px) — never cramped 192px 3-column columns inside the sidebar layout.
  - `TechnologyPlanView`: Desktop table inside `overflow-x-auto` with `scope="col"` + responsive stacked role cards below `md:` so 390px viewports never overflow horizontally.

## Elevation & Depth

**Flat-by-default tonal layering with micro-elevation reserved strictly for sticky overlays.**

Depth is communicated primarily through surface contrast (`mineral-canvas` → `pure-paper` vs. `rail-slate`) and crisp `1px` hairlines (`border-hairline`), keeping the workspace calm and scannable on projectors and high-DPI monitors.

### Shadow Vocabulary
- **Card Rest (`shadow-card`):** `0 1px 2px 0 rgba(15, 26, 43, 0.04)` — whisper-subtle lift for primary `pure-paper` stage cards on `mineral-canvas`.
- **Sticky Surface (`shadow-sticky`):** `0 -4px 16px -2px rgba(15, 26, 43, 0.08)` — upward separation for the sticky Interview scoring decision bar so scrolled questions never collide visually with controls.
- **Modal / Dialog (`shadow-modal`):** `0 16px 40px -8px rgba(15, 26, 43, 0.16)` — reserved for accessible `<dialog>` confirmations (replacing native `window.confirm()`).

### Named Rules
- **The No-Decoration-Shadow Rule.** Never add drop shadows to badges, chips, inputs, or nested sub-cards. Only top-level stage cards, sticky bars, and confirmation dialogs carry elevation.

## Shapes

- **Stage Cards & Rails:** Gently structured corners (`12px` / `rounded-xl` or `rounded-lg` mapped to `12px`) with `1px` hairlines.
- **Buttons, Inputs, & Sub-cards:** Crisp operational radius (`8px` / `rounded-md`).
- **Status Badges & Skill Tags:** Tight rectangular chips (`4px`–`6px`) for structured data tags (`Skills`, `Weak Spot`); pill (`9999px`) reserved strictly for stage-stepper step numbers and live status indicators.
- **Human Gate Framing:** A full-perimeter `1px` `gate-ochre-border` (`ring-1 ring-gate-border/30`) plus a subtle `gate-ochre-subtle` header band and inline `Human Gate` badge beside the heading (no one-sided border bars and no kickers above headings).

## Components

Every interactive component shares a unified set of primitives (`Button`, `StageCard`, `Badge`, `Callout`, `ConfirmDialog`) enforcing consistent padding, cursor (`cursor-pointer disabled:cursor-not-allowed`), hover/active transitions (`150ms ease`), `min-h-10` (≥ 44px on touch viewports), and `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)]`.

### Buttons
- **Shape:** `8px` radius, `font-medium`, `14px` text, `min-h-[40px]` desktop / `min-h-[44px]` touch.
- **Primary:** `obsidian-navy` fill, `pure-paper` text, `obsidian-navy-hover` on hover, crisp offset petrol focus ring.
- **Accent (Selected / Executive Emphasis):** `petrol-accent` fill, `pure-paper` text, `petrol-accent-hover` on hover (used selectively for primary confirmation when distinguishing from neutral actions).
- **Secondary:** `pure-paper` fill, `1px solid border-control`, `ink-primary` text, `mineral-canvas` hover fill.
- **Quiet / Destructive Ghost:** Transparent fill, `ink-secondary` or `crimson-alert` text on hover, used for `End the Run` or `Change technology` so destructive/secondary exits never visually compete with the primary CTA.

### Top Stage Stepper (`RunStepper`)
- **Stages:** `Brief` → `Tech Plan` → `Bench / Candidates` → `Interview` → `Kickoff`.
- **States:** Completed (emerald check + clickable anchor jump to that stage), Current (petrol filled circle + semibold label + live pulse dot when `running`), Skipped (muted dash, e.g., `Interview` skipped when Bench Member assigned), Upcoming (subtle numbered circle).
- **Context Strip:** Displays locked `Technology` and `Focus Role` chips beside/below the stepper once established, keeping key Run facts in working memory across every stage.

### Sticky Agent Activity Rail (`SidePanel`)
- **Container:** Recessed `rail-slate` card (`12px` radius, `border-hairline`), sticky on desktop with internal scroll and `aria-live="polite"`.
- **Idle State:** Instead of a blank gray box, shows a calm 6-agent roster preview (`Project Reader · Tech Advisor · Reviewer · Bench Matcher · Candidate Finder · Interviewer`) so evaluators immediately understand the architecture before starting a Run.
- **Timeline Grammar:** Compact vertical rail line connecting entries:
  - `handoff`: subtle directional badge + bold agent name + plain reason.
  - `step`: emerald check + agent name + outcome summary.
  - `tool`: recessed mono pill (`search_bench` / `search_candidates`) with `break-words` arguments and concise result line.
  - `checklist`: structured mini-card listing every `✓` / `✗` Reviewer item cleanly.
  - `send_back`: burnished ochre bordered callout showing what was sent back and why.
- **Pinned Footer:** Always visible at the bottom of the sticky rail showing either the active agent spinner (`motion-reduce:animate-none`), the ochre `"Waiting for your decision"` Human Gate prompt, or the emerald `"Kickoff Summary ready"` completion state.

### Interview Scoring (`InterviewView`)
- **Candidate Context Strip:** Compact summary header showing Candidate name, headline, years, and weak spots targeted, plus a visual `X / 10 scored` progress bar.
- **Score Controls:** Accessible native `<fieldset>` + `<legend>` + styled radio inputs (providing native Arrow-key navigation and single Tab stop per question), `44×44px` touch targets on mobile (`40×40px` desktop), with explicit `1 (Weak)` to `5 (Excellent)` anchors and `aria-label` descriptions.
- **Sticky Decision Footer:** Pinned only while `decision === null`, carrying `shadow-sticky`, `z-10`, live `aria-live="polite"` average (`tabular-nums`), advisory `Fit` / `Not a fit` badge, and clear primary (`Hire`) vs. secondary (`Interview another Candidate`) vs. quiet (`End the Run`) hierarchy.

### Kickoff Summary Sheet (`KickoffSummaryView`)
- **On-Screen Presentation:** Styled like a formal one-page executive memo with a deep `obsidian-navy` top accent bar, a 4-cell KPI metadata strip (`Focus Role`, `Staffing Outcome`, `Target Start`, `Technology & Size`), clean typographic hierarchy for Markdown sections, and clear `Copy Markdown` + `Print / Save PDF` buttons.
- **Print Fidelity:** Preserves exact `@page { margin: 12mm }`, `print:hidden` chrome suppression, `print:text-[10pt] print:leading-snug print:text-black`, temporary `"Kickoff Summary"` PDF title, and single-page layout.

## Do's and Don'ts

### Do:
- **Do** preserve every `GLOSSARY.md` term verbatim (`Brief`, `Technology Plan`, `Focus Role`, `Run`, `Human Gate`, `Kickoff Summary`, `Bench`, `Bench Member`, `Candidate`, `Placeholder Candidate`, `Strong Match`, `Close Match`, `No Match`, `Interview`, `Sample Answer`, `Fit / Not a fit`).
- **Do** maintain ≥ 4.5:1 text contrast and ≥ 3:1 interactive border contrast across all active, completed, and historical states.
- **Do** ensure every interactive control has explicit `:hover`, `:focus-visible`, `:disabled`, and `prefers-reduced-motion` behavior.
- **Do** keep `SidePanel` sticky with internal scrolling on desktop (`lg:`) and accessible via a top live status bar on mobile (`< lg`).
- **Do** verify 1-page `@page` print output on `KickoffSummaryView` after any styling change.

### Don't:
- **Don't** use generic AI-slop aesthetics: no purple/cyan gradients, no glowing cards, no `Sparkles` icons on business controls, no animated hero gimmicks.
- **Don't** use `opacity-50` to dim readable historical cards or unselected options.
- **Don't** use native `window.confirm()` for in-app confirmations; use accessible `<dialog>` confirmations instead.
- **Don't** touch `runReducer.ts` action shapes, `api/types.ts` contracts, SSE streaming logic, or `beforeunload` behavior during UI styling work.
- **Don't** let any 5-column table or mono tool string cause horizontal page overflow at `390px`.
