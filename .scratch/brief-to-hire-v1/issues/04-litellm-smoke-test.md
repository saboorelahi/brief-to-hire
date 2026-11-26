# 04: LiteLLM smoke test

**What to build:** Run the stages from tickets 02 and 03 through the hackathon's LiteLLM gateway instead of OpenRouter, by changing only environment variables, and fix any differences in tool calls or structured JSON output. See docs/requirements.md §9 step 3 and CLAUDE.md (LLM providers).

**Blocked by:** 03

**Status:** ready-for-agent

**Needs from the user:** The LiteLLM key and base URL in the local `.env`.

- [ ] The technology-open sample Brief runs through to the Reviewer's checklist on LiteLLM with no code changes beyond fixes for real differences
- [ ] Any differences found (model names, tool calls, JSON output) and their fixes are written down in Comments
- [ ] Switching back to OpenRouter still works
- [ ] Whether LiteLLM reports the key's spend (for ticket 17) is checked and noted in Comments
