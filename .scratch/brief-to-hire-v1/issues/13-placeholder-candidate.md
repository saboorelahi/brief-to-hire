# 13: Placeholder Candidate

**What to build:** When no sample Candidate fits the Focus Role, the Candidate Finder writes one Placeholder Candidate for it, with relevant skills and one deliberate weak spot, labelled: "Placeholder: no Candidate in the sample pool fits this role. In practice, applicants would apply against this role." It can be interviewed like any Candidate. See docs/requirements.md §5.5.

**Blocked by:** 07

**Status:** done

- [x] A typed Brief whose Focus Role no sample Candidate fits produces a labelled Placeholder Candidate
- [x] The Placeholder Candidate appears only when nothing else fits, and is ranked last
- [x] The Placeholder Candidate can be interviewed and hired, and the Kickoff Summary says it was a placeholder

## Comments

**2026-11-28, implemented (Claude):**

- **Who decides:** the Candidate Finder writes the Placeholder Candidate in the same ranking call, so there's no extra LLM call. A validator holds it to the rule: a placeholder if and only if no sample Candidate ranks strong or good.
- **"Nothing else fits" means no strong or good match.** The placeholder is ranked last: after any partial matches, or alone when nobody fits at all. Open question for the user: should a placeholder also appear next to partial matches (current behaviour), or only when the ranking is empty?
- **The profile:** a realistic headline, years of experience, the role's skills, and exactly one skill at basic level (the deliberate weak spot, which the Interviewer then probes). It has no name or personal details. It shows as "Placeholder Candidate" on a dashed amber card with the label from §5.5, word for word. It has no ranking level, because it is written for the role, not ranked against it.
- **The server checks** that a Placeholder Candidate can only be ranked last.
- **Interview and Hire work as for any Candidate.** The Kickoff Summary says "Placeholder Candidate, hired as a stand-in for a real Candidate" and calls them "the new team member" in its notes. A risk note says to post the role and interview real Candidates with these questions.
- **Tested:**
  - No-LLM checks: the validator cases, describe_ranking, the placeholder ranked last, and the Kickoff Summary after hiring a placeholder.
  - Live: a made-up Salesforce Brief gives a placeholder only (browser run: interview, Hire, one-page summary, no errors). A Ruby on Rails Brief gives 2 partial matches with the placeholder last (weak spot: basic Hotwire). The Grocery sample gives 5 real Candidates and no placeholder.
