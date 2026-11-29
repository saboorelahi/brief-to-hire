# 22: Staff more roles in one Run

**What to build:** When the chosen role is settled (filled from the Bench, filled by a hire, or left open), the Run doesn't end at once. A Human Gate lists the plan's roles not yet staffed. The user can staff another one, which runs the same flow (Bench Matcher → Candidate Finder → Interview → Hire), or finish. Finish writes one Kickoff Summary covering every role staffed in the Run. A user who wants only one role clicks Finish, which is the skip.

See docs/requirements.md §5.4–§5.7 and GLOSSARY.md (Focus Role, Run, Kickoff Summary), both to be updated with the user's approval.

**Blocked by:** 21

**Status:** ready-for-agent

## Design

- **Run state:** the existing per-role fields stay at the top level for the role being staffed now:
  - `chosen_role`, `bench_match`, `bench_member_decision`;
  - `ranked_candidates`, `earlier_interviews`, `candidate_to_interview`;
  - `interview_questions`, `interview_questions_review`, `interview_questions_send_back`, `interview_scores`, `interview_decision`.

  A new `staffed_roles: list[RoleStaffing]` keeps each settled role's copy of those fields, oldest first. That keeps today's code and tests valid for the current role. The server validates each settled role with the same Run rules, so nothing new is trusted from the browser.
- **Moving on to another role:** "Staff another role" moves the current role into `staffed_roles`, clears the per-role fields and sets the next `chosen_role`. This is the same pattern as "Interview another Candidate". Finish sets `staffing_finished`.
- **Routing:** once the role is settled → `next_role` gate (only when roles are left and the user hasn't finished) → Bench Matcher for the next role, or the Kickoff Summary.
- **No double booking:** Bench Members assigned and Candidates hired for earlier roles aren't offered again. They are filtered out of the search tools, and the decision validators reject them.
- **Interview:** "End the Run" becomes "Leave this role open". The role is marked still open and the Run goes to the `next_role` gate, where Finish ends the Run.
- **Technology can't change** once any role has been staffed.
- **Kickoff Summary:** one summary for every staffed role.
  - **Team section:** who fills each staffed role, or that it is open, plus the roles still to be staffed.
  - **Start date section:** one line per staffed role.
  - **Notes:** onboarding and training notes per person.
  - **Risk notes:** per role, plus the project-wide ones.

  The aim is still one printed page for two or three roles.
- **Screen:** each settled role shows as a compact card ("Backend developer: Tamsin Vell from the Bench, starts 30 Nov"). The current role's Bench, Candidates and Interview sections show below. The next-role gate lists the remaining roles with "Staff this role", plus "Finish and write the Kickoff Summary".

## Acceptance criteria

- [ ] After a role is settled, the user can staff another role from the plan or finish; finishing after one role gives today's Kickoff Summary
- [ ] A second role runs the full flow (Bench, Candidates, Interview, Hire or leave open) for that role
- [ ] A Bench Member assigned or Candidate hired for one role is not offered for another
- [ ] The Kickoff Summary lists every staffed role with who fills it (or that it is open) and when they start; it stays one page for up to three roles
- [ ] Change technology is not offered once any role is staffed
- [ ] The server rejects a settled role that breaks the Run rules, or a role staffed twice
