# 11: Reviewer send-backs

**What to build:** When a Reviewer checklist item fails, the Reviewer sends the Technology Plan back to the Tech Advisor, or the questions back to the Interviewer, once each. The side panel shows the send-back and the reason. If the second version still fails, the Run continues and the remaining concerns appear in the side panel and the Kickoff Summary. See docs/requirements.md §5.3 and §5.6.

**Blocked by:** 08

**Status:** done

- [x] A failing plan is sent back once, visibly, and the fixed plan is re-checked
- [x] Failing questions are sent back once, visibly, and re-checked
- [x] There is never more than one send-back per checkpoint
- [x] Concerns that remain after the second check appear in the Kickoff Summary's risk notes

## Comments

**2026-11-28, implemented (Claude):**

- Run state: `technology_plan_send_back` and `interview_questions_send_back` hold the failed review that sent the work back. Being set is also the "already sent back" flag, so each checkpoint sends back at most once, even though the browser holds the Run state. The server rejects a send-back with no failed item.
- Router: a failed review with no send-back yet goes back with a `send_back` side-panel event listing the failed items. The fixed version is checked again ("to check the fixed Technology Plan"). If that second check fails, the checklist says the concerns are carried and the Run moves on.
- New tasks: `revise_technology_plan` (Tech Advisor) and `revise_interview_questions` (Interviewer). Each gets its earlier output and the Reviewer's concerns. The Reviewer re-checks with the same checklist.
- Main panel: under the Technology Plan and the Interview, "Fixed once: the Reviewer sent … back because …", plus any concerns still open.
- Kickoff Summary risk notes: "Reviewer concern about the Technology Plan, still open after one send-back: …". Fixed concerns don't appear.
- Reviewer quality fix, found in live testing: the Reviewer once failed "Sample Answers are correct" with a 150-word note that ended "the answers are technically sound". Now that a fail triggers a send-back, that matters, so:
  - the note now comes before the verdict;
  - a fail needs a named, real problem;
  - "correct but could say more" passes;
  - notes are capped at 35 words, with 2 retries.
- Tested:
  - No-LLM checks through the real router and stream: one send-back, re-check, no second send-back, state sent from the browser, invalid send-back rejected, risk notes.
  - Live Interviewer fix task.
  - Browser runs: the made-up Brightpath Tutors Brief (3-week deadline) is sent back every time, and the deadline concern stays open. The questions send-back was seen once and was fixed on the re-check. The Grocery and Clinic samples run with no send-back.

**Try it:** type a Brief with an impossible deadline, e.g. "Brightpath Tutors (a made-up company) wants student and tutor apps for iPhone and Android, a web admin portal, live video lessons with a shared whiteboard, card payments with tutor payouts, ratings and reviews, and automatic tutor matching. It must be fully live in 3 weeks. Budget is fixed at 3 developers. Technology: Flutter for the apps, Firebase backend."
