# 02: Brief → Project Reader, with a live side panel

**What to build:** The user types a Brief or clicks the technology-open sample Brief, and the Project Reader lists the project's needs and skills and decides whether the technology is chosen or open. Its work streams into the side panel live. This ticket lays the shared foundations: the model factory (base URL, key and per-agent model names from environment variables, Haiku for all agents), the one LLM-call wrapper (60-second timeout; any failure becomes a clear message event), the LangGraph graph with a router that ends at the next Human Gate and no checkpointer (ADR 0001), and the Run state held in the browser and sent with each request. Write both sample Brief texts as data now; only the technology-open button is shown. See docs/requirements.md §5.1, §5.2, §7.

**Blocked by:** 01

**Status:** done

- [x] Clicking the technology-open sample Brief runs the Project Reader and shows its needs, skills and chosen/open decision
- [x] The side panel shows the agent's steps live as they stream in
- [x] A typed Brief works the same way as the sample
- [x] The reminder not to share real client or personal details is visible on the Brief screen
- [x] With an invalid key or an unreachable model, the user sees a clear message and the page does not break
- [x] Works locally against the development provider

## Comments

**2026-11-27, implemented (Claude):**

- Backend: `api/model_factory.py` (the one model factory: `LLM_BASE_URL`, `LLM_API_KEY`, per-agent `*_MODEL`), `api/llm_call.py` (the one wrapper: 60 s timeout via `Agent.run(timeout=...)`; every failure becomes `LlmCallError` with a user-facing message, which `api/index.py` streams as an `ErrorEvent`), `api/agents/project_reader.py` (agent, prompt, `ProjectReading` output), `api/graph.py` (router node → agent node → router; the router emits the handoff, the agent node emits one step; ends when the next step is a Human Gate or not built yet; no checkpointer, no `interrupt()`), `api/run_state.py` (`Run`, `Brief`), `api/events.py` (SSE event models). `POST /api/run` takes the Run state and streams events, then the updated Run. On failure it sends the Run as far as it got, then the error, so a retry doesn't redo finished agents. `GET /api/sample-briefs` serves `data/sample_briefs.json` (both Briefs; only the technology-open one is shown).
- Frontend: the Run state lives in one `useReducer` (`web/src/runReducer.ts`); Brief screen with the made-up-data reminder, sample button and typed Brief; live side panel with a "… is working" line; results view.
- Live on the development provider (Haiku): the technology-open sample took about 5 s and returned 7 needs with their skills, technology open. A typed Brief naming Flutter and Firebase came back "technology is chosen (Flutter for the app and Firebase for the backend)".
- Failures, each ending in a clear message with the page still working: no model set up ("the AI model isn't set up on the server"), invalid key ("the server's AI key was rejected"), unreachable base URL ("the AI service couldn't be reached"), unknown model name ("the AI service rejected the request; check the model name and settings"). The development provider answers an unknown model name with a plain 400, not a 404.
- Locally, run uvicorn with `--env-file .env` (python-dotenv is in `requirements-dev.txt`).
- Extras not in the ticket: a one-line project summary in `ProjectReading`, a "Start over with a new Brief" button (ticket 16 should build its New Run on it), and a 20,000-character Brief limit.
- shadcn/ui is not set up yet; only `lucide-react` is in. Add it when polishing the interface (build order step 6).
