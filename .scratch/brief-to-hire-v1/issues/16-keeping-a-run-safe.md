# 16: Keeping a Run safe

**What to build:** Make the app hard to break during judging. After an LLM failure, the user sees a clear message and a Retry button that re-runs the failed stage from the Run state. Leaving or refreshing mid-Run shows the browser's leave-page warning. A New Run button clears the Run. See docs/requirements.md §5 (Throughout the app) and CLAUDE.md (Stays up).

**Blocked by:** 08

**Status:** done

- [x] A simulated LLM failure in any stage shows a clear message and Retry recovers the Run
- [x] Refreshing or closing mid-Run shows the browser's warning; confirming loses the Run
- [x] New Run returns to an empty Brief screen

## Comments

**2026-11-28, implemented (Claude):**

- **Retry:** an LLM failure in any stage ends with the agent's clear message and a **Retry** button (renamed from "Try again"). Retry re-sends the Run state.
- **Progress events:** the server now streams a `progress` event with the Run state after each agent that changes it. If the connection drops mid-stage, the browser still has every finished agent's work, and Retry carries on from there instead of paying for that work twice.
- **Leave-page warning:** while a Run is in progress (no Kickoff Summary yet), refreshing or closing shows the browser's warning. Once the Run ends or is cleared, there's no warning.
- **New Run button** in the header, shown whenever a Run exists. It asks for confirmation if the Run is in progress, stops any running request, and returns to an empty Brief screen. It replaces the old "Start over" link.
- **Hardening:**
  - **Budget:** when the AI service reports its budget used up (LiteLLM "budget_exceeded"), the message says so. Only the provider's error reply is checked, never the model's output.
  - **Rejected Run:** HTTP 422 says "Please start a New Run" and hides Retry, because retrying would fail the same way.
  - **Crashes:** an `ErrorBoundary` shows a message and a New Run button instead of a blank page.
- **Not built:** splitting a stage that nears Vercel's 300 s limit (requirements §7). Stages take 20–90 s today.
- **Tested:**
  - No-LLM: a failure at each of the 8 agent stages, on both the technology-open and technology-chosen paths, gives the message, keeps the earlier work, and recovers on Retry. Only the failed agent runs twice.
  - Browser (Playwright, 14 checks): connection dropped after the Reviewer (the Technology Plan is kept and not rebuilt on Retry), simulated Interviewer failure → Retry, rejected Run (no Retry), refresh warning, and New Run.

**2026-11-28, deployed tickets 11, 12, 13 and 16 to https://brief-to-hire.vercel.app (Claude):** Live tests in the browser:
- Brightpath Tutors Brief: Technology Plan and interview questions each sent back once; open concerns carried into the summary; Hire.
- Grocery: two Interviews, then End the Run, with the Focus Role still open.
- Harbourline Salesforce Brief: Placeholder Candidate interviewed and hired.
- The 14 safety checks.

All passed with one-page summaries. My test script's "Run finished" check once raced the final event, because the summary now arrives a moment earlier with the progress event. The screenshot shows the side panel does end with "Run finished".
