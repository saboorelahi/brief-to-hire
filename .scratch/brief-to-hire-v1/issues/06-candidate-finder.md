# 06: Candidate Finder

**What to build:** On No Match, the Candidate Finder searches the sample Candidates with a `search_candidates` tool and ranks them only on skills and fit, showing one strength and one risk each. Names and personal details are not used for ranking. Create about 10 made-up Candidate profiles across frontend, backend, full-stack, mobile, data/ML, DevOps and QA, with 3–4 that fit the technology-open sample Brief's Focus Role to different degrees. The user picks a Candidate to interview (Human Gate). See docs/requirements.md §5.5.

**Blocked by:** 05

**Status:** done

- [x] The technology-open sample Brief produces a ranked list of fitting Candidates, each with one strength and one risk
- [x] The tool call and its results show in the side panel
- [x] The user can choose any ranked Candidate to interview
- [x] All Candidate data is clearly made up

## Comments

**2026-11-27, implemented (Claude):**

- `data/candidates.json`: 11 made-up Candidates (the file's `note` says so) across frontend, backend, full-stack, mobile (React Native, Flutter, iOS), data science, DevOps and QA. For the grocery sample's usual Focus Roles: Node.js backend has a strong senior (cand-01), a good full-stack developer (cand-02), a Python developer with basic Node.js (cand-03) and a junior (cand-04); React Native mobile has a strong match (cand-05) and a Flutter developer (cand-06).
- `api/agents/candidate_finder.py`: one agent with the `search_candidates` tool and the `rank_candidates` task. **Names and personal details are kept out structurally:** the tool returns anonymised profiles (id, headline, years, skills, experience summary), so the model never sees a name or location, and the side panel shows ids like `cand-01 (Node.js, PostgreSQL; 7 yrs)`. Code attaches the full profile after ranking. The model returns up to 5 Candidates, best first, each with a ranking level (strong, good or partial on skills; deliberately not called "fit", which the glossary keeps for the Interview), one strength and one risk. A validator rejects unknown or repeated ids; 2 retries.
- Routing: on No Match, "→ Candidate Finder, because no Bench Member fits the Focus Role"; then the Human Gate "choose a Candidate to interview". The choice goes back as `candidate_to_interview`, and a `Run` validator refuses an id that isn't in `ranked_candidates` (422).
- Shared helpers now that there are two real uses: `api/skill_search.py` (keyword matching, `matched_skills`), `report_tool_step` in `api/tool_steps.py`, and `focus_role_prompt` / `TechnologyPlan.focus_planned_role` in `tech_advisor.py`. `BenchSkill` became the shared `Skill`.
- Verified with fake models (tool steps, no names in anything the model saw, validator rejecting a duplicate and an unknown id then accepting the retry, the gate, a 422 for an unranked choice) and live on Haiku through the development provider: grocery sample with React Native + Node.js → No Match → 4 ranked Candidates with strengths and risks → choosing one works.
- Not enforced: that ranked ids came from this run's searches (the model only learns ids through the search, so low risk).
- For later tickets: ticket 12 needs a list of interviewed Candidates next to `candidate_to_interview`, and the view currently hides the other buttons once one is chosen. Ticket 13's Placeholder Candidate isn't in `candidates.json`, so the id validator and `Candidate` fields will need a placeholder path; for now an empty ranking ends the Run.
