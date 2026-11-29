# 10: Strong and Close Match

**What to build:** Strong Match: the Bench Member is assigned, starts when free (tomorrow if free already, otherwise on their free date within 30 days), and the Run goes to the Kickoff Summary, which says the role was filled from the Bench and how much sooner that is than hiring (a hired Candidate starts one month from today). Close Match: the app shows the skill gap and stops at a Human Gate; "assign and train" goes to the Kickoff Summary with training notes and the Bench Member's start date, and "hire instead" continues to the Candidate Finder. See docs/requirements.md §5.4 and §5.7.

**Blocked by:** 05, 08

**Status:** done

- [x] The technology-chosen sample Brief reaches a Strong or Close Match and can finish at a Kickoff Summary
- [x] A Strong Match Kickoff Summary shows the Bench Member, their start date and how much sooner that is than hiring
- [x] A Close Match offers both choices; assign and train adds training notes; hire instead continues to Candidates
- [x] Bench Members are never interviewed

## Comments

**2026-11-27, implemented (Claude):**

- Routing after the Bench Matcher:
  - **Strong Match:** straight to the Kickoff Summary ("because … from the Bench is a Strong Match").
  - **Close Match:** stops at a new `decide_close_match` Human Gate.
    - "Assign and train" goes to the Kickoff Summary.
    - "Hire a Candidate instead" goes to the Candidate Finder ("because you chose to hire instead of training …"), then the usual Interview and Hire.
  - **No Match:** unchanged.
- Bench Members never reach the Interviewer.
- Run state: `close_match_decision` (`assign_and_train` or `hire_instead`). The server rejects it unless the match is a Close Match.
- `Run.focus_role_from_bench()` is the one rule for "a Bench Member fills the Focus Role". The router and the Kickoff Summary both use it.
- `BenchMatch` now checks that a Strong or Close Match carries its Bench Member and start date. The Run comes back from the browser, so a malformed Run is rejected up front instead of failing while the summary is written.
- Kickoff Summary: the staffing parts are split into hire and Bench versions. Shared parts stay shared: needs, technology, team, onboarding basics and risks.
  - **Bench version, Team:** "…, Backend Developer (Python/Django) from the Bench, Strong Match" (or "Close Match, assigned with training").
  - **Bench version, start date:** "… starts in the Focus Role from the Bench, 29 days sooner than hiring (a hired Candidate would start 27 Dec 2026)".
  - **Bench version, waiting:** if they are free later than tomorrow, a risk note says they finish their current project first.
  - **Close Match:** adds a Training notes section (one line per skill gap, plus a check after two weeks) and a risk note about slower first weeks.
  - The start date is worked out again when the summary is written, in case the Run waited at the gate past midnight.
  - New `KickoffSummary` fields: `start_note` and `training_notes`.
- Screen: the Bench section says a Strong Match is assigned. For a Close Match it shows the skill gap and two buttons, "Assign and train …" and "Hire a Candidate instead", then the choice made.
- Checked:
  - **No-LLM script:** Strong Match free now; Close Match free on 15 Dec, both choices; the decision rejected without a Close Match; a malformed `BenchMatch` rejected; the ticket 08 hire path unchanged.
  - **Live on Haiku through the development provider:** the clinic sample reached a Strong Match (Tamsin Vell, starts tomorrow) and went straight to the Kickoff Summary. An earlier run of the same sample got a Close Match; the model varies.
  - **Close Match from the same Run:** "hire instead" reached the Candidate gate live. In headless Chrome, the gate showed both buttons, and "Assign and train" produced a one-page summary with Training notes.
- Open question: Bench Members count if they are free within 30 days, but a hire starts one calendar month from today (28–31 days). Near a short month a Bench Member can start a day or two *after* a hire would, and the summary then says "N days later than a hire, with no hiring needed". Leave as is, or change the window to "within one month".

**2026-11-27, tested and deployed (Claude):** three browser runs in headless Chrome, locally and then on https://brief-to-hire.vercel.app (still on the interim key), all reached a one-page Kickoff Summary with Copy working and no browser errors:

- the grocery sample: pick → No Match → Candidates → Interview → Hire, about 45 s;
- the clinic sample: Close Match → assign and train → Training notes, about 20 s;
- a typed Angular + Spring Boot Brief: Close Match → hire instead → Candidates → Interview → Hire, about 42 s.

Testing found option names drifting into descriptions or running long. A validator now keeps them to 6 words besides '+' (commit 5065843).
