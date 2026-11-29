# Brief-to-Hire

Multi-agent app that turns a client project brief into a technology plan, a staffed role and a kickoff summary. Requirements: `docs/requirements.md` is the source of truth for the product flow, agents, tech stack and build order; update it when requirements change. `Brief-to-Hire-Requirements.pdf` is the original and is not kept up to date.

## Hackathon rules (Company Agent-A-Thon 2026)

Breaking any of these can disqualify the entry. Deadline: Mon 30 Nov 2026, 2:00 PM PKT.

- **Secrets:** the LiteLLM key and base URL live only in `.env` locally (listed in `.gitignore`) and in the host's environment variables. Never write them into code, tests, docs or commits.
- **Data:** sample or made-up data only. No real client, customer, personal or internal company data, including in fixtures and sample resumes.
- **Public:** the repo is public on GitHub and must match the live app. The live app works on a public URL with no login.
- **Agentic:** multiple agents with distinct roles that hand work to each other and check each other. The UI shows each agent's steps.
- **LLM budget:** $25 total, no refill, and it must also cover judging. Limit is 60 requests a minute. Use `claude-sonnet-5-5` for reasoning and the Haiku model for quick steps. Tests use a fake model and never make live calls.
- **LLM providers:** local testing may use any OpenAI-compatible provider; the deployed app uses LiteLLM. Both speak the OpenAI API, so code reads the base URL, key and model names from environment variables and never hard-codes a provider. Before deploying, run one real flow through LiteLLM, since the two can differ on tool calls and JSON output.
- **Stays up:** the app must not crash during judging. When an LLM call fails or the budget runs out, show a clear message instead of breaking.
- **Agent settings:** Claude Code runs in Accept Edits mode, not full auto.

## Code conventions

- **Glossary names in code:** classes, functions and fields use the terms in `GLOSSARY.md` (`Brief`, `FocusRole`, `BenchMember`, `HumanGate`), never the words it lists under _Avoid_.
- **One file per agent** in `api/agents/`: one Pydantic AI agent with the agent's role and its tools, plus one function per task, each with that task's instructions and typed output model. A separate job with its own role is a separate agent in its own file. A tool is a function the model calls during its run (such as `search_bench`); a task is a call our code makes to the agent.
- **Pydantic models at every boundary:** the Run state, each agent's output, and every API request and response. TypeScript types in `web/` mirror them.
- **Thin graph nodes:** a LangGraph node calls one agent, updates the Run state and emits one side-panel event, plus its agent's tool steps as they happen. A node that ends the Run, such as the Kickoff Summary, may call plain code instead of an agent; the router's handoff to it is its side-panel event. Logic lives in agents or plain functions. LangGraph only routes; it is compiled without a checkpointer and never calls `interrupt()` (see `docs/adr/0001-langgraph-routing-without-checkpointer.md`).
- **One model factory:** a single module builds model clients from the environment variables, and agents get their model from it. That is what keeps switching providers a config change.
- **One LLM-call wrapper:** every agent call goes through it, and it turns any failure into a user-facing error event, so a Run ends with a clear message.
- **One API client:** every frontend request goes through one small client module, which reads its base URL from `VITE_API_BASE` (default `/api`).
- **Portable API:** the backend is an ordinary FastAPI app that runs with `uvicorn` anywhere. Vercel-only configuration stays in `vercel.json`. Together with the API client rule, this keeps moving `api/` to another host to about an hour's work.
- **Concrete first:** write the direct code, and pull out a shared helper, base class or interface once a second real use exists.
- **Typed and linted:** Python is fully type-hinted and passes `ruff`; TypeScript runs in `strict` mode.

## Agent skills

### Issue tracker

Issues live as local markdown files under `.scratch/<feature>/`. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`), recorded as a `Status:` line in each issue file. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
