# 03: Technology options → Technology Plan → Reviewer

**What to build:** For a technology-open Brief, the Tech Advisor offers 2–3 technology options with plain-word reasons and trade-offs, and the Run stops at a Human Gate for the user to pick one. The Tech Advisor then builds the Technology Plan: roles, rough size and the Focus Role with a one-line reason. The Reviewer checks the plan against its checklist and the side panel shows every item as ✓ or ✗, even when all pass. No send-back yet (ticket 11). See docs/requirements.md §5.3.

**Blocked by:** 02

**Status:** done

- [x] The technology-open sample Brief leads to 2–3 options the user can pick from
- [x] After picking, the Technology Plan shows roles, rough size and the Focus Role with its reason
- [x] The Reviewer's checklist items appear in the side panel with ✓/✗
- [x] Each handoff in the side panel says why it happened (for example "→ Reviewer, to check the plan")
- [x] The pick reaches the server as part of the Run state; refreshing is not required to continue

## Comments

**2026-11-27, implemented (Claude):**

- `api/agents/tech_advisor.py` holds two Pydantic AI agents, both shown as the Tech Advisor: `options_advisor` (2–3 `TechnologyOption`s with why and trade-offs) and `technology_plan_advisor` (`TechnologyPlan`: roles with counts, skills and the needs each covers, a rough duration, the Focus Role and its reason). `team_size` is computed from the roles, not written by the model. A validator makes role titles unique and makes the Focus Role one of them; the model gets 2 retries to fix it.
- `api/agents/reviewer.py`: the three §5.3 checklist items are fixed fields on `TechnologyPlanCheck`, each with its label as the field title, so every item always appears. The side panel gets them as one `ChecklistEvent` (✓/✗ plus a one-sentence note).
- Run state gains `technology_options`, `picked_option` (the whole option, so ticket 14 can let the user edit it), `technology_plan` and `technology_plan_review`. The router's `next_step` returns the next agent with its handoff reason, or the `HumanGate` the Run waits at; the server sends that gate with the final Run update, so the browser doesn't repeat the router's logic.
- After any failure the page shows **Try again**, which re-sends the Run as it stands. The server keeps every finished agent's work, so only the failed step re-runs. Ticket 16 should build its Retry on this.
- Verified with fake models (options gate, pick, plan and checklist, Reviewer failure then retry with only the Reviewer re-running) and live on Haiku through the development provider: options gate after ~10 s, plan and checklist ~6 s after the pick, about 1 US cent a Run.
- Prompts were tightened after the first live run: option names at most 6 words, duration 2–4 words, Reviewer notes one sentence.
- For later tickets: ticket 09 will need `build_technology_plan` to take the client's chosen technology instead of a `TechnologyOption` (or build one from it). Ticket 11 needs a send-back counter on the Run and a way to pass the failed items to the Tech Advisor. Ticket 14's edited options won't match any card exactly, so the options view will need a "you edited this option" state.

**2026-11-27, refactor (Claude):** following the clarified CLAUDE.md rule (one Pydantic AI agent per file, one function per task), `tech_advisor.py` now has one `tech_advisor` agent with two tasks, `suggest_options` and `build_technology_plan`, each passing its own instructions and output type through `call_agent`. The Project Reader and Reviewer follow the same pattern. Checked with fake models (including the Focus Role validator retry) and live on the development provider.
