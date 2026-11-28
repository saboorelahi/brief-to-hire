# 12: Interview another Candidate, and End Run

**What to build:** After an Interview, "Interview another Candidate" lets the user pick any ranked Candidate not yet interviewed, and the Interviewer writes new questions for them. "End the Run" produces the Kickoff Summary with the Focus Role marked as still open. See docs/requirements.md §5.6 and §5.7.

**Blocked by:** 08

**Status:** ready-for-agent

- [ ] Interview another Candidate offers only Candidates not yet interviewed and produces fresh questions
- [ ] Several Interviews in one Run work, and Hire after any of them works
- [ ] End the Run produces a Kickoff Summary with the Focus Role marked open

## Comments

**2026-11-28, from ticket 11 (Claude):** when the Interviewer writes questions for another Candidate, clear `interview_questions_send_back` along with the questions, review and scores. Otherwise the new Candidate's questions can never be sent back.
