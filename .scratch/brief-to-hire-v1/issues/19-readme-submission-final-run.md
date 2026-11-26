# 19: README, submission summary, and final live Run

**What to build:** Prepare the entry for judging. Write the README with an architecture diagram of the agents and handoffs, how to run it locally, and the hackathon notes (sample data only, no secrets). Write the short summary for the submission form (what the app does and how the agents work together). Run one full Run through LiteLLM, do the final deploy, and confirm the public repo matches the live app. See docs/requirements.md §8 and §9 step 7.

**Blocked by:** All of 01–18

**Status:** ready-for-agent

**Needs from the user:** Making the GitHub repo public and submitting on the portal.

- [ ] README has the architecture diagram, local setup and the agent list
- [ ] The submission summary is written
- [ ] Vercel production is switched from OpenRouter to LiteLLM: `LLM_BASE_URL` and `LLM_API_KEY` set to the LiteLLM values, and all six `*_MODEL` variables set to `claude-haiku` (CLAUDE.md: the deployed app uses LiteLLM)
- [ ] The OpenRouter key used for interim deploys is revoked once Vercel runs on LiteLLM
- [ ] One full Run through LiteLLM on the live URL succeeds
- [ ] The public GitHub repo matches the deployed app, and no keys or base URLs are in it

## Comments

**2026-11-27 (Claude):** interim deploys run on OpenRouter at the user's request, with a separate, credit-limited OpenRouter key in Vercel's Production environment variables, to save the $25 LiteLLM budget for judging. The switch back to LiteLLM is the first two items above. Vercel's `env update NAME --environment production --yes` changes a value in place; `env rm` needs the user's approval.
