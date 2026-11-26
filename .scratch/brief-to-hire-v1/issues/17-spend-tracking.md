# 17: Spend tracking

**What to build:** Stop new Runs before the LLM budget is gone, and show "The demo budget is used up" instead of an error. Use LiteLLM's report of the key's spend if ticket 04 found it works, otherwise a shared counter. See docs/requirements.md §7 (Deferred to the end).

**Blocked by:** 04

**Status:** ready-for-agent

- [ ] Spend is read or counted and the cap is configurable by environment variable
- [ ] Above the cap, starting a Run shows the friendly message
- [ ] A budget error from the gateway mid-Run also shows the friendly message
