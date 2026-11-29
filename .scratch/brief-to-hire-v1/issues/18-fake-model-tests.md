# 18: Fake-model tests

**What to build:** Add tests that use only a fake model (Pydantic AI's test models, with live model requests disabled) so they cost nothing from the LLM budget. Cover graph routing (which Human Gate each kind of Run state stops at: technology open vs chosen, Strong/Close/No Match, send-backs, Placeholder Candidate) and each agent's output shape. See docs/requirements.md §7 and CLAUDE.md.

**Blocked by:** 08

**Status:** done

- [x] Tests run with one command and make no live model calls
- [x] Every branch in the §4 flow diagram has at least one routing test
- [x] Each agent has a test of its typed output

## Comments

**2026-11-29, implemented (Claude):**

- **Run all tests with** `.venv/bin/python -m pytest`: 96 tests in about a second. pytest 8.4.2 is in `requirements-dev.txt`, and `tests/` is left out of the Vercel upload.
- **No live calls:**
  - `tests/conftest.py` sets `ALLOW_MODEL_REQUESTS = False` and removes the LLM environment variables for every test.
  - Agents get a fake model (TestModel or FunctionModel) through the one LLM-call wrapper.
  - The spend tests answer `/key/info` with httpx's MockTransport.
  - The suite also passes with real-looking provider settings in the environment.
- **`test_routing.py`:** every built branch of the §4 flow:
  - technology open / chosen;
  - send-backs (sent once, fixed version checked again, never twice) for both the Technology Plan and the questions;
  - Strong / Close (assign and train, hire instead) / No Match;
  - the Placeholder Candidate;
  - the Interview gate, Hire, End the Run, Interview another;
  - a finished Run.
  - Not covered: "Brief too thin" and "ask up to 3 questions", which come with ticket 14.
- **`test_agents.py`:** each agent's tasks return their typed output. Tool-calling agents run their real search tools under TestModel. The validators that keep model answers in line (option names, the Focus Role, note length, Bench Match rules, the placeholder rules) reject bad answers.
- **Beyond the ticket, guarding tickets 11–17:**
  - `test_stream.py`: a failure at every stage on both paths is recovered by Retry without redoing work; progress events; a send-back end to end; the spend cap; error messages from the LLM-call wrapper.
  - `test_kickoff_summary.py`: every way a Run ends.
  - `test_run_state.py`: the server rejects an inconsistent Run.
- **Dates:** the tests use the sample Bench dates. bm-01 is free now; bm-17 (busy until 1 Apr 2027) is the "not free within 30 days" case, so that test holds until early March 2027.
