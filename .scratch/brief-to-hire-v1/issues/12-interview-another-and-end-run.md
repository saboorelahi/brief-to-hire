# 12: Interview another Candidate, and End Run

**What to build:** After an Interview, "Interview another Candidate" lets the user pick any ranked Candidate not yet interviewed, and the Interviewer writes new questions for them. "End the Run" produces the Kickoff Summary with the Focus Role marked as still open. See docs/requirements.md §5.6 and §5.7.

**Blocked by:** 08

**Status:** done

- [x] Interview another Candidate offers only Candidates not yet interviewed and produces fresh questions
- [x] Several Interviews in one Run work, and Hire after any of them works
- [x] End the Run produces a Kickoff Summary with the Focus Role marked open

## Comments

**2026-11-28, from ticket 11 (Claude):** when the Interviewer writes questions for another Candidate, clear `interview_questions_send_back` along with the questions, review and scores. Otherwise the new Candidate's questions can never be sent back.

**2026-11-28, implemented (Claude):**

- **Interview another Candidate:** the browser moves the finished Interview (Candidate, questions, scores) into `Run.earlier_interviews` and clears the Interview fields, including `interview_questions_send_back`. It then sends the Run back, and the router stops at the choose-Candidate gate ("choose another Candidate") with no LLM call. In the Candidate list, interviewed Candidates show "Interviewed: 2.4 of 5, Not a fit. Not hired." and can't be chosen again. "Interview another Candidate" is disabled once nobody is left.
- **Server-side checks:** an earlier Interview needs every answer scored; each Candidate is interviewed at most once and must be ranked; a Run can't wait to choose when every Candidate has been interviewed.
- **End the Run:** `interview_decision = "end_run"` hands off to the Kickoff Summary "because you ended the Run; the Focus Role stays open".
  - Team: "Still open, no Candidate hired after 2 Interviews".
  - Start date: "Not set".
  - Onboarding: next step (the ranked Candidates not yet interviewed, or post the role) plus what to do once someone fills the Focus Role.
  - Risk notes: the Focus Role's work waits until someone is hired.
- **The Kickoff Summary lists every Interview** ("Interviews for the Focus Role: …, 4.0 of 5, Fit (hired)") when there was more than one, or when the Focus Role is still open.
- **All three choices need every answer scored**, the same rule Hire already had.
- **Known limit:** after "Interview another Candidate", the choose gate has no End the Run button. The user has to interview someone first.
- **Tested:**
  - No-LLM checks through the real router and stream: the choose gate with no agent call, fresh questions for Candidate 2, Hire and End after the second Interview, End after the first, and the rejected Run states.
  - Browser runs: Grocery (two Interviews, then End), Grocery (two Interviews, then Hire), and Clinic (Close Match → hire instead, two Interviews, then End). All passed with one-page summaries. In one run the second Candidate's questions were sent back and fixed, so the ticket 11 reset works.
