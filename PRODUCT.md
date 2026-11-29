# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary users:** Delivery managers, project leads, engineering leads, and hiring managers at a software services company who take a newly won client project brief and need to plan the technology approach, check internal Bench availability, hire for gaps, and assemble a project kickoff brief quickly.
- **Secondary / evaluation audience:** Technical and commercial leadership evaluating Brief-to-Hire as a live demo for Company Agent-A-Thon 2026 — checking both multi-agent technical rigor (tool calls, handoffs, reviewer loops, graceful failure handling) and commercial credibility (executive-ready staffing and delivery workflow).

## Product Purpose

Turn a client's project Brief into a Technology Plan, a staffed Focus Role (filling from the company's internal Bench first and hiring external Candidates only for gaps), and a one-page Kickoff Summary in minutes instead of days.

Success means a delivery or hiring lead can walk through an entire Run from Brief to Kickoff Summary with full visibility into each agent's work, clear human decision points at every Human Gate, and an exportable one-page summary ready to share at project kickoff.

## Positioning

Unlike generic AI chat assistants or standalone ATS screening tools, Brief-to-Hire orchestrates six distinct specialist agents — Project Reader, Tech Advisor, Reviewer, Bench Matcher, Candidate Finder, and Interviewer — with explicit handoffs, automated Reviewer checklist audits (with up to one send-back loop per artifact), Bench-first staffing logic, blind skills-only Candidate ranking (names and locations withheld from ranking), and strict Human Gates where people own every technology, staffing, scoring, and hiring decision.

## Operating Context

- **Live demo & public access:** Hosted as a public web app (Vercel frontend + FastAPI backend under `/api/*`, no login required) matching a public GitHub repository.
- **Stateless Run lifecycle:** Nothing is persisted server-side. The browser holds the full `Run` state in one React reducer (`web/src/runReducer.ts`), streams live agent events over POST SSE, and warns via `beforeunload` if a user tries to leave mid-Run.
- **One-page Kickoff deliverable:** Every Run ends in a Markdown-formatted Kickoff Summary with one-click Markdown copy and one-page `@page` print/PDF export (`12mm` margins).
- **Real-time agent transparency:** Agent steps, tool calls (`search_bench`, `search_candidates`), handoff reasons, Reviewer checklists (`✓`/`✗`), and send-backs stream live alongside the main workflow.
- **Demo guardrails:** Made-up sample data only (no real client, personal, or internal company data); total LLM budget capped at $25 including judging, with graceful calm notices if the budget runs out or an LLM call fails.

## Capabilities and Constraints

- **End-to-end scope (v1):** One project Brief → one Technology Plan → one Focus Role → Bench Match or external Candidate Interview(s) → one-page Kickoff Summary. Other roles in the Technology Plan remain listed as "to be staffed."
- **Six agents & Human Gates:**
  1. **Project Reader** (optional single follow-up Human Gate for thin Briefs).
  2. **Tech Advisor** (technology options Human Gate with up to 3 questions, pick/edit/write-own, and change-technology until Bench search runs; or technology check if client chose the stack).
  3. **Reviewer** (checks Technology Plan and Interview questions against explicit checklists; can send each back at most once; unresolved concerns carry into the Kickoff Summary).
  4. **Bench Matcher** (searches ~20 sample Bench Members available within 30 days via `search_bench`; Strong Match, Close Match with skill gaps/training, or No Match; Bench Members are never interviewed; Human Gate on Strong/Close Match to assign or look at Candidates).
  5. **Candidate Finder** (searches ~10 sample Candidates via `search_candidates` without names/locations; ranks by skills/fit with strength & risk; generates a labelled Placeholder Candidate if none fit; Human Gate to pick Candidate to interview).
  6. **Interviewer** (writes 10 targeted questions + Sample Answers around weak spots; Reviewer checks; Human Gate for 1–5 human scoring with advisory 3.5+ Fit / Not a fit threshold, and decision to Hire, Interview another Candidate, or End the Run).
- **Strict domain terminology:** UI copy and code MUST follow `GLOSSARY.md` (`Brief`, `Technology Plan`, `Focus Role`, `Run`, `Human Gate`, `Kickoff Summary`, `Bench`, `Bench Member`, `Candidate`, `Placeholder Candidate`, `Strong Match`, `Close Match`, `No Match`, `Interview`, `Sample Answer`, `Fit / Not a fit`) and avoid forbidden synonyms.
- **Preservation constraints:** Preserve all existing state management, reducer actions (`runReducer.ts`), API contracts/types (`api/types.ts`), SSE streaming, interactive flows, and the 1-page `@page` print/PDF styling on `KickoffSummaryView`.

## Brand Commitments

- **Product name:** Brief-to-Hire (Company Agent-A-Thon 2026 entry).
- **Binding tone & register:** Serious, executive-ready B2B staffing and delivery tool. Crisp visual hierarchy, restrained palette, refined typography, generous breathing room, and zero generic AI-slop gradients or visual clutter.
- **Open decision:** Whether company brand colors or an official company logo mark should be incorporated, or whether Brief-to-Hire should use an understated product-native visual identity.

## Evidence on Hand

- **Authoritative docs:** `docs/requirements.md`, `GLOSSARY.md`, `CLAUDE.md`.
- **Sample datasets:** `data/sample_briefs.json` (2 sample Briefs: *Grocery delivery app (technology open)* and *Clinic booking portal (technology chosen)*), `data/bench.json` (~20 made-up Bench Members), `data/candidates.json` (~10 made-up Candidates).
- **Working application:** Full FastAPI + LangGraph + Pydantic AI backend (`api/`) and React 19 + TypeScript + Vite + Tailwind CSS v4 frontend (`web/`).
- **Absences not to fabricate:** No real client logos, no customer testimonials, no fabricated staffing metrics or benchmarks, no real employee or candidate PII.

## Product Principles

1. **Bench first, hire for real gaps:** Surface internal Bench availability, start-date advantage, and training trade-offs clearly before external hiring.
2. **Transparent multi-agent orchestration:** Show every agent's role, tool call, handoff reason, and Reviewer check as structured evidence — never a black box.
3. **Humans hold the gates:** The agents advise, structure, and audit; the user explicitly decides on technology, Focus Role, Bench assignment, interview scores, and hiring.
4. **Fair, structured evaluation:** Keep Candidate ranking visibly skills-first and keep Interview scoring clearly human-owned with advisory thresholds.
5. **Resilient under live evaluation:** Never crash, lose user orientation, or hide failures; handle thin briefs, send-backs, retries, and budget exhaustion with calm clarity.

## Accessibility & Inclusion

- Target WCAG 2.1 AA compliance across color contrast, focus visibility, keyboard navigation, and touch/click target sizing.
- Preserve and strengthen existing semantic landmarks, accessible form labels (`htmlFor`/`sr-only`), `role="radiogroup"`/`role="radio"` interview scoring controls, `role="status"` and `role="alert"` live feedback regions, and clear print legibility.
