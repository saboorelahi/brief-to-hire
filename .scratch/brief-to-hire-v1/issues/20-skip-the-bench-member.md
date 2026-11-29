# 20: Skip the Bench Member and look at Candidates

**What to build:** A Strong Match no longer ends the Run on its own. Like a Close Match, it stops at a Human Gate showing the Bench Member, why they fit and when they can start. The user either assigns them (the Run goes to the Kickoff Summary as today) or chooses "Look at Candidates instead", for example because they know the Bench Member isn't right for this client. Then the Run continues to the Candidate Finder, Interview and Hire. One gate covers both kinds of match:
- Strong Match: "Assign {name}" or "Look at Candidates instead".
- Close Match: "Assign and train {name}" or "Hire a Candidate instead".

When the user skips a matched Bench Member, the side panel says so in the Candidate Finder's handoff. The Kickoff Summary notes that the Bench Member could have started sooner. See docs/requirements.md §4 and §5.4.

**Blocked by:** 10

**Status:** done

- [x] A Strong Match stops at a Human Gate with "Assign {name}" and "Look at Candidates instead"
- [x] Assign goes to the Kickoff Summary as before (Bench Member, start date, how much sooner than hiring)
- [x] Look at Candidates instead continues to the Candidate Finder, with the reason in the side panel, and the Run can finish with a Hire or End the Run
- [x] Close Match keeps working as before, through the same gate
- [x] When a matched Bench Member was skipped, the Kickoff Summary's risk notes say who it was and when they could have started
- [x] The server rejects a decision about the Bench Member when there is no Strong or Close Match

## Comments

**2026-11-29, implemented (Claude):**

- **The user's decision:** asked for by the user, with "stop and ask" chosen over "assign, then offer a skip". `docs/requirements.md` §4 and §5.4 were updated with their approval, in the same commit as the removal of PDF upload from §3, §5.1 and build step 6.
- **Run state:** `close_match_decision` became `bench_member_decision`, with the values `assign` and `look_at_candidates`. It applies to a Strong or a Close Match, and the server rejects it when there's no match. Helpers: `Run.has_bench_member_match()`, `focus_role_from_bench()` (the user assigned the match) and `skipped_bench_member()`.
- **Routing:** a Strong or Close Match waits at the `decide_bench_match` gate, with prompts for each kind. Assign goes to the Kickoff Summary ("because you assigned … from the Bench (Strong Match)"). Skipping goes to the Candidate Finder ("because you chose to look at Candidates instead of assigning …", or "…to hire instead of training …" for a Close Match).
- **Screen:** one decision panel with wording per match type. Strong Match: "Assign {name}" / "Look at Candidates instead". Close Match: unchanged.
- **Kickoff Summary:** when a matched Bench Member was skipped, a risk note says who, which kind of match, when they could have started and how much sooner than hiring.
- **Tested:**
  - 121 fake-model tests, including a Strong Match waiting, assign, skip, a skipped Close Match note, and the server rejecting a decision with no match.
  - Live: Clinic sample, Strong Match → Look at Candidates instead → Interview → Hire (with the risk note). Close Match → assign and train. Close Match → hire instead, twice. The Clinic sample's match varies between runs (Strong, Close or No Match).
- **Left for the user's approval:** the glossary's Strong Match entry ("well enough to assign now"), requirements §8 ("The Bench Matcher's result picks the Bench or hiring path") and ADR 0001's "Close Match decision" still describe the old flow.
- **Seen once, not caused by this ticket:** the Interviewer failed with "the AI's answer couldn't be read" after its retries. Retry was offered. Looked at in ticket 19.
