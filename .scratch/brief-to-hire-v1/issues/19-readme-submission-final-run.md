# 19: README, submission summary, and final live Run

**What to build:** Prepare the entry for judging. Write the README with an architecture diagram of the agents and handoffs, how to run it locally, and the hackathon notes (sample data only, no secrets). Write the short summary for the submission form (what the app does and how the agents work together). Run one full Run through LiteLLM, do the final deploy, and confirm the public repo matches the live app. See docs/requirements.md §8 and §9 step 7.

**Blocked by:** All of 01–18

**Status:** ready-for-agent

**Needs from the user:** Making the GitHub repo public and submitting on the portal.

- [x] README has the architecture diagram, local setup and the agent list
- [x] The submission summary is written
- [x] Vercel production is switched to LiteLLM: `LLM_BASE_URL` and `LLM_API_KEY` set to the LiteLLM values, and the `*_MODEL` variables set to `claude-haiku` for the Project Reader and Candidate Finder and `claude-sonnet-5-5` for the other four (CLAUDE.md: the deployed app uses LiteLLM)
- [ ] The key used for interim deploys is revoked once Vercel runs on LiteLLM
- [x] One full Run through LiteLLM on the live URL succeeds
- [ ] The public GitHub repo matches the deployed app, and no keys or base URLs are in it

## Comments

**2026-11-27 (Claude):** interim deploys run on a separate provider at the user's request, with its own credit-limited key in Vercel's Production environment variables, to save the $25 LiteLLM budget for judging. The switch back to LiteLLM is the first two items above. Vercel's `env update NAME --environment production --yes` changes a value in place; `env rm` needs the user's approval.

**2026-11-30, README and summary (Claude):** `README.md` written for a first-time reader: the problem, a two-minute tour of the three sample Briefs, the six agents, the agent-and-handoff diagram (from requirements §4), a "who decides what" table, how the Reviewer checks work, an architecture diagram and a one-request sequence diagram, design decisions (no database on purpose and how little adding one would take; not tied to one model or provider; staying up), local setup, checks, deploy and layout. At the user's request the README names no specific provider or gateway. The form text is in `docs/submission-summary.md` (a ~100-word and a ~300-word version). Left for the end, at the user's request: the provider switch on Vercel, revoking the interim key, the final live Run and the public-repo check.

**2026-11-30, local check on LiteLLM (Claude):** all three sample Briefs reached a Kickoff Summary through the local API on LiteLLM, each on its expected path (hiring, Bench, hiring), with no errors and every Reviewer item passed: 52 s, 21 s and 47 s, about $0.23 for the three together. Models: Haiku for the Project Reader and Candidate Finder, `claude-sonnet-5-5` for the other four. Tests, ruff and typecheck pass, and no key or gateway URL is in the git history. Still open: Vercel's variables are unchanged since 27 Nov, the live deployment is older than `main`, no live Run on LiteLLM yet, and the repo is not public.

**2026-11-30, live on LiteLLM (Claude):** Vercel Production's model variables were set to the LiteLLM values and commit `de5687b` was deployed from a clean copy of the repo. All three sample Briefs reached a Kickoff Summary on https://brief-to-hire.vercel.app, each on its expected path, with no errors, no send-backs and every Reviewer item passed: 53 s, 22 s and 59 s (the Bench Brief got a Close Match this time, a Strong Match locally). The key had spent $0.59 of $25 after six Runs, which also answers ticket 17's open check that spend can be read. Still open: revoking the interim key and making the repo public.
