# 17: Spend tracking

**What to build:** Stop new Runs before the LLM budget is gone, and show "The demo budget is used up" instead of an error. Use LiteLLM's report of the key's spend if ticket 04 found it works, otherwise a shared counter. See docs/requirements.md §7 (Deferred to the end).

**Blocked by:** 04

**Status:** done

- [x] Spend is read or counted and the cap is configurable by environment variable
- [x] Above the cap, starting a Run shows the friendly message
- [x] A budget error from the gateway mid-Run also shows the friendly message

## Comments

**2026-11-29, implemented (Claude):**

- **Spend:** `api/spend.py` reads the key's spend from LiteLLM's `GET /key/info`, as found in ticket 04. Each server instance caches it for 60 s. The cap is `LLM_SPEND_CAP_USD`, or else the key's `max_budget` minus $0.50. If spend can't be read for any reason, the Run goes ahead, so a failed lookup never blocks the demo. That covers a provider with no `/key/info`, the gateway being down, or an odd reply.
- **A new Run above the cap** (one with no Project Reader result yet) stops at once with "The demo budget is used up, so no more agent steps can run. Thank you for trying Brief-to-Hire!". It shows as a calm grey notice with no Retry, not as a red error. A Run already in progress may finish.
- **A budget refusal from the gateway mid-Run** ("budget_exceeded" or "Budget has been exceeded") gets the same notice. Other provider errors that happen to mention "budget" stay ordinary failures with Retry.
- `ErrorEvent.budget_used_up` is mirrored in TypeScript. `LLM_SPEND_CAP_USD` is added to `.env.example`.
- If the key has no `max_budget` and no cap is set, new Runs are never stopped; only the gateway's own refusal protects the budget then. The app's LiteLLM key has `max_budget` $25.
- **Tested:**
  - No-LLM, against a fake `/key/info` server, 15 checks: under and over the cap, the env-var cap, a bad cap value, a Run in progress, 404, a JSON list, a non-number spend, HTML, the gateway down, the 60 s cache, a budget refusal mid-Run, and an unrelated "budget" error.
  - Browser: the notice shows with no Retry and no red error; a real Run on the development provider starts normally.
- **Still to check in ticket 19:** read the real LiteLLM key's spend once, with no LLM call.
