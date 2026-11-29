# 07: Interviewer → Reviewer → Interview

**What to build:** For the chosen Candidate, the Interviewer writes 10 questions aimed at that Candidate's weak spots, each with a Sample Answer. The Reviewer checks the questions against its checklist (they fit the Focus Role, target the weak spots, Sample Answers are correct) with ✓/✗ in the side panel. The Interview screen shows each question with its Sample Answer and a 1–5 score input; the app shows the average and the Fit (≥ 3.5) or Not a fit label. No AI grades answers. See docs/requirements.md §5.6.

**Blocked by:** 06

**Status:** done

- [x] 10 questions with Sample Answers appear for the chosen Candidate
- [x] The Reviewer's checklist for the questions shows in the side panel
- [x] The user can enter a 1–5 score per question, and the average and Fit/Not a fit label update
- [x] The Hire / Interview another Candidate / End the Run choices are visible (only Hire needs to work, in ticket 08)

## Comments

**2026-11-27, implemented (Claude):**

- `api/agents/interviewer.py`: one agent, one task (`write_interview_questions`). It sees the chosen Candidate's anonymised profile (no name or location, reusing the Candidate Finder's `anonymous_profile`), the Focus Role, the Candidate Finder's strength and risk, and the Focus Role skills that code finds missing or only basic in the profile (`skill_gaps`). Output: 2 to 5 weak spots and exactly 10 questions, each tagged with the weak spot it probes and a Sample Answer. 2 retries for a wrong question count.
- `api/agents/reviewer.py`: new task `review_interview_questions` with the three §5.6 checks (fit the Focus Role, target the weak spots, Sample Answers correct), sent to the side panel as "Interview questions checklist". `_checklist_items` is now shared by both Reviewer tasks. No send-back yet (ticket 11).
- Routing: after the Candidate is chosen, the order is → Interviewer → Reviewer, then a new `interview` Human Gate.
- Run state: `interview_questions`, `interview_questions_review` and `interview_scores`. The scores are a list of 1–5 or null, one per question, and the server checks the length and range. Scores stay in the browser until the user decides, which is ticket 08.
- Interview screen (`InterviewView.tsx`): each question shows its weak-spot tag, its Sample Answer and 1–5 score buttons. It shows the average and how many of the 10 are scored. The Fit or Not a fit label (an average of at least 3.5 is Fit) appears once all 10 are scored and updates whenever a score changes. If the Reviewer failed a check, an amber note above the questions says so, so a wrong Sample Answer doesn't mislead the interviewer. Hire, Interview another Candidate and End the Run are visible but disabled ("Not built yet").
- Both the Interviewer and the Reviewer are told that, for a question about past work, a Sample Answer that says what a good answer includes is correct. In the first live run, the Reviewer had failed those answers.
- Checked with fake models: the retry on a wrong count, the checklist event, the gate, no name or location in anything the model saw, bad scores rejected, and re-sending a Run at the gate makes no LLM calls. Checked live on Haiku through the development provider with the grocery sample → React Native + Node.js → top Candidate: the stage took about 28 s and produced 10 specific questions with sound Sample Answers.
- For later tickets: ticket 08 needs the average and Fit label on the server for the Kickoff Summary. The threshold is currently only in `InterviewView.tsx`. Ticket 12 needs to keep the finished Interview and clear the three interview fields for the next Candidate.
