# 18: Fake-model tests

**What to build:** Add tests that use only a fake model (Pydantic AI's test models, with live model requests disabled) so they cost nothing from the LLM budget. Cover graph routing (which Human Gate each kind of Run state stops at: technology open vs chosen, Strong/Close/No Match, send-backs, Placeholder Candidate) and each agent's output shape. See docs/requirements.md §7 and CLAUDE.md.

**Blocked by:** 08

**Status:** ready-for-agent

- [ ] Tests run with one command and make no live model calls
- [ ] Every branch in the §4 flow diagram has at least one routing test
- [ ] Each agent has a test of its typed output
