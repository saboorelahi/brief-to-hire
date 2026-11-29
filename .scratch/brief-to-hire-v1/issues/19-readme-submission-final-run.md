# 19: README, submission summary, and final live Run

**What to build:** Prepare the entry for judging. Write the README with an architecture diagram of the agents and handoffs, how to run it locally, and the hackathon notes (sample data only, no secrets). Write the short summary for the submission form (what the app does and how the agents work together). Run one full Run through LiteLLM, do the final deploy, and confirm the public repo matches the live app. See docs/requirements.md §8 and §9 step 7.

**Blocked by:** All of 01–18

**Status:** ready-for-agent

**Needs from the user:** Making the GitHub repo public and submitting on the portal.

- [x] README has the architecture diagram, local setup and the agent list
- [x] The submission summary is written
- [ ] Vercel production is switched from OpenRouter to LiteLLM: `LLM_BASE_URL` and `LLM_API_KEY` set to the LiteLLM values, and all six `*_MODEL` variables set to `claude-haiku` (CLAUDE.md: the deployed app uses LiteLLM)
- [ ] The OpenRouter key used for interim deploys is revoked once Vercel runs on LiteLLM
- [ ] One full Run through LiteLLM on the live URL succeeds
- [ ] The public GitHub repo matches the deployed app, and no keys or base URLs are in it

## Comments

**2026-11-27 (Claude):** interim deploys run on OpenRouter at the user's request, with a separate, credit-limited OpenRouter key in Vercel's Production environment variables, to save the $25 LiteLLM budget for judging. The switch back to LiteLLM is the first two items above. Vercel's `env update NAME --environment production --yes` changes a value in place; `env rm` needs the user's approval.

**2026-11-30, README and summary (Claude):** `README.md` written for a first-time reader: the problem, a two-minute tour of the three sample Briefs, the six agents, the agent-and-handoff diagram (from requirements §4), a "who decides what" table, how the Reviewer checks work, an architecture diagram and a one-request sequence diagram, design decisions (no database on purpose and how little adding one would take; not tied to one model or provider; staying up), local setup, checks, deploy and layout. At the user's request the README names no specific provider or gateway. The form text is in `docs/submission-summary.md` (a ~100-word and a ~300-word version). Left for the end, at the user's request: the provider switch on Vercel, revoking the interim key, the final live Run and the public-repo check.
