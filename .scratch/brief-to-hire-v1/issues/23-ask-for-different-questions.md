# 23: Ask the Interviewer for different questions

**What to build:** At the Interview Human Gate, before scoring, the user can ask the Interviewer to change the questions once for this Candidate, in their own words (for example "harder", "more on system design", "fewer theory questions"). The Interviewer rewrites the 10 questions with Sample Answers, the Reviewer checks the new set, and the Run comes back to the Interview.

Why: today people only choose between options. This adds the one thing the demo doesn't show yet: a person steering an agent with their own instruction, with the Reviewer re-checking the result. The Interviewer's quality is already good (see Comments), so this is about the demo, not a fix.

See docs/requirements.md §5.6 (Interview and decide) and docs/agent-flow.md. Both change: see Docs.

**Blocked by:** 19 (submit first; build this only once the entry is live and submitted)

**Status:** ready-for-agent

## Design

- **Where:** on the Interview screen, directly above question 1, so it is the first thing the user reads before starting. A compact **Change the questions** bar: one optional text box (placeholder with the examples above, at most 300 characters) and an **Ask the Interviewer** button on the same line, wrapping onto two lines on narrow screens. Shown only while no score has been entered and no change has been asked for this Candidate.
- **Once per Candidate:** after one change, the control is replaced by a line such as "You asked for: harder questions". It comes back for the next Candidate after **Interview another Candidate**. This keeps every Run bounded, like the Reviewer's one send-back.
- **Reuse the revise task:** no new agent or prompt. The router sends the Run to `revise_interview_questions` with the user's note in place of the Reviewer's concerns, framed as the interviewer's request (for example "The person running the Interview asked: …"). The note is user data inside the prompt's data blocks, never instructions that override the Interviewer's role, and the 10-question rule still applies.
- **The Reviewer always re-checks:** the changed set goes to `review_interview_questions`. Its checklist shows as **Changed interview questions checklist**. If an item fails, the Reviewer does not send it back again (one change, one check); the failed items are shown and carried into the Kickoff Summary's risk notes like any other remaining concern.
- **Side panel:** the router's handoff reads "→ Interviewer, to change the questions as you asked: <note>", then the Interviewer's step, then "→ Reviewer, to check the changed questions", then the checklist.
- **Run state:** two new fields for the current Interview: `question_change: QuestionChange | None` (with `note: str`), set by the browser when the user asks, and `questions_changed: bool`, set by the server once the Interviewer has rewritten the questions. The router uses them to send the Run to the Interviewer or to the Reviewer, and `questions_changed` is what refuses a second change for the same Candidate on the server (the browser replaces `question_change` whole, so it can't carry that flag). Both are cleared when the browser moves the Interview into `earlier_interviews`. Mirrored in `web/src/api/types.ts`. Nothing else in the Run state changes.
- **Routing (thin graph):** in `next_step`, after the questions pass review and before the `INTERVIEW` gate: a question change that is asked for and not applied goes to the revise node; an applied change whose new set has no review goes to the review node. No `interrupt()`, no checkpointer (ADR 0001).
- **Empty note:** allowed; it means "a different set of questions on the same weak spots".

## Acceptance criteria

- [ ] The Interview screen offers **Change the questions** directly above question 1, once per Candidate, before any score is entered
- [ ] The user's note reaches the Interviewer as data, and the new set still has exactly 10 questions with Sample Answers
- [ ] The Reviewer checks the changed set; a failed item is shown and carried into the Kickoff Summary, with no second send-back
- [ ] The side panel shows the handoff with the user's note, the Interviewer's step, the Reviewer handoff and its checklist
- [ ] After **Interview another Candidate**, the control is available again for the new Candidate
- [ ] Tests (fake model only): routing for the new branch (asked, applied, reviewed, and once-only), the note passed into the revise prompt, the Run state validation (note length, cleared with the Interview), and the stream events
- [ ] `ruff`, `pytest` and `npm run typecheck` pass
- [ ] Docs updated (see below) and one full live Run with a change request succeeds after deploy

## Docs

With the user's OK (requirements changes need it):

- docs/requirements.md §5.6: add the once-per-Candidate change request before scoring.
- docs/agent-flow.md: a dashed "ask for different questions (once)" arrow from the Interview gate to the Interviewer, then through the Reviewer back to the gate.
- README "Who decides what": add "asking for different questions".

## Comments

**2026-11-30 (Claude):** written after the Haiku vs Sonnet tests. The Interviewer's questions were senior-level and aimed at each Candidate's weak spots in every configuration tested (5 configurations, 4 Briefs, plus repeats), and the Reviewer found no errors in the Sample Answers. Estimated 1–2 hours including tests. Keep it out of the submitted build if time runs short; the entry is complete without it.
