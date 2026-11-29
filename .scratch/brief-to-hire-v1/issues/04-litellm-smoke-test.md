# 04: LiteLLM smoke test

**What to build:** Run the stages from tickets 02 and 03 through the hackathon's LiteLLM gateway instead of the development provider, by changing only environment variables, and fix any differences in tool calls or structured JSON output. See docs/requirements.md §9 step 3 and CLAUDE.md (LLM providers).

**Blocked by:** 03

**Status:** done

**Needs from the user:** The LiteLLM key and base URL in the local `.env`.

- [x] The technology-open sample Brief runs through to the Reviewer's checklist on LiteLLM with no code changes beyond fixes for real differences
- [x] Any differences found (model names, tool calls, JSON output) and their fixes are written down in Comments
- [x] Switching back to the development provider still works
- [x] Whether LiteLLM reports the key's spend (for ticket 17) is checked and noted in Comments

## Comments

**2026-11-27, smoke test (Claude; the user set the LiteLLM values in the local `.env`):**

- Gateway: LiteLLM 1.98.0. `/health/liveliness` is up; `/v1/models` lists `claude-sonnet-5-5` and `claude-haiku`. `claude-haiku` is served as Claude Haiku 5.5 through AWS Bedrock (Converse API).
- Key: $25 `max_budget`, no refill (`budget_duration` null), 60 requests a minute, expires 29 Dec 2026, allowed models `claude-sonnet-5-5` and `claude-haiku`.
- **Model names differ from the development provider's:** set every `*_MODEL` to `claude-haiku` on LiteLLM (`claude-sonnet-5-5` for Sonnet). Added to `.env.example`. No other config change.
- **No code differences needed for tool calls or JSON output:** the technology-open sample ran through Project Reader → Tech Advisor options → pick → Technology Plan → Reviewer checklist with no errors. Options gate after 8.5 s; plan and checklist 7 s after the pick. Output quality matched the development provider's, and the Focus Role validator and typed outputs worked as before.
- **Error difference:** LiteLLM answers an unknown or disallowed model name with 401, not 400, so it reached the user as "key rejected". The message now reads "the server's AI key was rejected, or isn't allowed this model". Invalid key and unreachable gateway give the same messages as on the development provider.
- **Spend (for ticket 17):** both ways work with the app's own key. `GET /key/info` returns `spend` and `max_budget`, and every reply carries `x-litellm-key-spend`, `x-litellm-key-max-budget` and `x-litellm-response-cost` headers. This test, one full Run plus one tiny ping, cost $0.0023, so a Run costs about a fifth of a US cent.
- After this test, switch the local `.env` back to the development provider so the LiteLLM budget is kept for the deployed app and judging.
