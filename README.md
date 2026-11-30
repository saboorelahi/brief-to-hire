# Brief-to-Hire

**From a client's project Brief to a staffed role and a kickoff plan, worked out by a team of AI agents that hand work to each other and check each other.**

Built for Company Agent-A-Thon 2026

---

## At a glance

**What it is**

- **Input:** a Brief, either a client's project description or just a role's technical details.
- **Output:** a Technology Plan, the key role filled (from the company's Bench first, or by hiring), and a one-page Kickoff Summary.
- **How:** six AI agents, each with one job, hand work to each other. A Reviewer agent checks their work and can send it back. People make every real decision, and a side panel shows each agent's steps live.

**Design choices to know before you read on**

| Choice | Why |
|---|---|
| **Kept small on purpose:** one project → one role → one hire | One complete, reliable journey proves the idea. The demo's model budget is small and fixed and must last through judging. More roles per Run, PDF and image uploads, and saved Runs plug into the same structure. [More](#kept-small-on-purpose-and-whats-next) |
| **No database** | The Run lives in the browser and travels with each request. That means fewer parts to fail, no stored personal data, and a good fit for serverless hosting. Adding storage would be one table and no change to the agents. [More](#nothing-is-saved-on-purpose) |
| **No login, one shared view** | Anyone can open the live app and follow the whole workflow, which is what judging needs. In production, each Human Gate would belong to a role: a delivery lead approves the Technology Plan, HR picks Candidates, and an interviewer scores the Interview. Each person sees and decides only their own steps, and the Run passes from one person to the next. The gates already mark where those handoffs go. |
| **Not tied to one model or provider** | Works with any OpenAI-compatible model API. The URL, key and a model per agent come from settings, so switching is a config change. [More](#not-tied-to-one-model-or-provider) |
| **Built to stay up** | Every model call has a time limit and turns any failure into a clear message. A budget guard and capped review loops keep a Run from breaking or looping. [More](#stays-up-when-things-go-wrong) |
| **Sample data only** | Every person, client and resume is made up, and no keys are in the repo. [More](#sample-data-and-secrets) |

## In action

**Human Gate & live Agent activity** — a Run paused at the Candidates gate (ranked on skills alone, without names or locations) while the side panel shows tool searches, handoffs and the Reviewer's `3/3` Technology Plan checklist:

![Brief-to-Hire Candidates Human Gate and live Agent activity side panel](docs/screenshots/workflow-human-gate.png)

**One-page Kickoff Summary** — every completed Run finishes with a single shareable brief (Focus Role, staffing outcome, technology and timeline, team roster, onboarding and risk notes) ready to copy as Markdown or save as PDF:

![Brief-to-Hire Kickoff Summary and completed Agent activity side panel](docs/screenshots/kickoff-summary.png)

## The problem

When a software services company wins a project, someone has to turn the client's description into a technology plan, work out which roles the project needs, check whether anyone already in the company is free to take them, and hire for whatever is left. That usually means days of back-and-forth between delivery, engineering and hiring.

Brief-to-Hire does that work in minutes. You paste a **Brief** (a client's project description, or just a role's technical details) and six specialist agents take it from there: they read it, plan the technology and the team, look for a free colleague on the **Bench** first, find and rank outside **Candidates** only when nobody fits, and prepare an Interview. You stay in charge: the app stops at every real decision and waits for you. Every Run ends with a one-page **Kickoff Summary** you can copy or save as PDF.

> Capitalised terms in **bold** (Brief, Bench, Focus Role, Human Gate…) have exact meanings, defined in [GLOSSARY.md](GLOSSARY.md). The code uses the same names.

## Try it in two minutes

Open the live app (link on the submission form) and pick one of the sample Briefs. Each one takes a different path:

| Sample Brief | What happens |
|---|---|
| **Grocery delivery app** (technology open) | The Tech Advisor suggests 2–3 technology options and you pick one. Nobody on the Bench fits, so the Candidate Finder ranks outside Candidates, the Interviewer writes 10 questions, and you score an Interview and hire. |
| **Clinic booking portal** (technology chosen) | The Tech Advisor checks the client's chosen technology. The Bench Matcher finds a colleague who is free soon, and you assign them (or look at Candidates instead). |
| **Node.js backend developer** (technical details only) | A plain role posting with no product story. The app plans around that one role and goes to hiring. |

Keep an eye on the **side panel**: it streams what each agent is doing, every tool call, every Reviewer checklist item (✓ or ✗) and every handoff with its reason, for example *"→ Candidate Finder, because no Bench Member fits the Focus Role"*.

You can also type your own Brief. Please use made-up details only.

## The six agents

Each agent has one job, its own instructions and a typed output. Two of them use tools to search data.

| Agent | Its job | Tools |
|---|---|---|
| **Project Reader** | Reads the Brief, lists what the project needs and the skills that calls for, and decides whether the technology is already chosen or still open. Asks you one follow-up question if the Brief is too thin. | |
| **Tech Advisor** | Suggests 2–3 technology options (or checks the client's choice), answers your questions about them, proposes the roles and a rough size such as "about 3 months, 4 people", and recommends the **Focus Role**: the one role this Run staffs. | |
| **Reviewer** | Checks the Technology Plan and the interview questions against written checklists, and sends either back once if an item fails. | |
| **Bench Matcher** | Searches the Bench for the Focus Role and reports a **Strong Match**, a **Close Match** (with the skill gap to train) or **No Match**. | `search_bench` |
| **Candidate Finder** | Searches and ranks outside Candidates on skills and fit only (names are not used for ranking), with one strength and one risk each. Writes a clearly labelled **Placeholder Candidate** if none fit. | `search_candidates` |
| **Interviewer** | Writes 10 interview questions aimed at the chosen Candidate's weak spots, each with a **Sample Answer** to judge the real answer against. | |

The last step, the **Kickoff Summary**, is plain code rather than an agent: it puts together what the agents and you decided.

## How the agents work together

**Diagram:** [docs/agent-flow.md](docs/agent-flow.md) shows every agent, every handoff and every point where the app waits for you.

In short (agents in **bold**, *your decisions* in italics):

> Brief → **Project Reader** → **Tech Advisor** → **Reviewer** → *pick the role to staff* → **Bench Matcher** →
> - a Strong or Close Match → *assign the Bench Member* → Kickoff Summary (or *look at Candidates instead*), or
> - No Match → **Candidate Finder** → *pick a Candidate* → **Interviewer** → **Reviewer** → *interview, then hire, interview another or end the Run* → Kickoff Summary

The Reviewer can send the Technology Plan or the interview questions back once to be fixed.

### Who decides what

The route through a Run is not fixed. Agents' results decide it, and people make the calls that should stay with people.

| Decision | Made by |
|---|---|
| Technology path: suggest options, or check the client's choice | Project Reader |
| Whether the Technology Plan or the interview questions are good enough, or goes back to be fixed | Reviewer |
| Bench path or hiring path | Bench Matcher's result, then your decision on any match |
| Whether a Placeholder Candidate is needed | Candidate Finder |
| Technology, the role to staff, assigning a colleague, which Candidate to interview, asking for different questions, interview scores, hire or not | You, at a Human Gate |

### How the agents check each other

The **Reviewer** is a separate agent whose only job is to check other agents' work:

- **The Technology Plan:** is every need in the Brief covered by a role? Are the timeline and team size plausible? Does the technology fit the platform?
- **The interview questions:** do they fit the Focus Role, target this Candidate's weak spots, and have correct Sample Answers?

Every checklist item is shown in the side panel, passed or failed. A failed item sends the work back to its author once, with the Reviewer's concerns. If something still fails after the fix, the Run goes on rather than looping, and the remaining concern is carried into the Kickoff Summary's risk notes so nothing is hidden.

## Architecture

```mermaid
flowchart LR
    subgraph Browser["Browser · React + TypeScript"]
        UI["Screens and Human Gates"]
        State[("Run state<br/>(one useReducer)")]
        Panel["Side panel<br/>(live agent steps)"]
    end

    subgraph API["API · FastAPI (Python)"]
        Endpoint["POST /api/run<br/>streams Server-Sent Events"]
        subgraph Graph["LangGraph: routes only"]
            Router{"Router<br/>picks the next step<br/>from the Run state"}
            Nodes["One node per step<br/>calls one agent,<br/>or plain code for the Kickoff Summary"]
        end
        Agents["Six Pydantic AI agents<br/>typed outputs, tools"]
        Wrapper["One LLM-call wrapper<br/>75 s limit, clear error messages"]
        Factory["One model factory<br/>reads URL, key, model names<br/>from environment variables"]
        Data[("Sample data (JSON)<br/>Bench, Candidates, Briefs")]
    end

    LLM["Any OpenAI-compatible<br/>model API"]

    UI --> State
    State -- "whole Run state (JSON)" --> Endpoint
    Endpoint --> Router
    Router --> Nodes --> Router
    Nodes --> Agents --> Wrapper --> Factory --> LLM
    Agents -- "search_bench, search_candidates" --> Data
    Endpoint -- "agent steps, handoffs, checklists" --> Panel
    Endpoint -- "updated Run state" --> State
```

**One request runs one stage of a Run.** When you act (start a Run, pick an option, enter scores), the browser sends the whole Run state to `POST /api/run`. A LangGraph router looks at the state, picks the next step, and the graph runs agent after agent until it reaches the next Human Gate, then ends. While it runs, each agent's steps, tool calls, checklists and handoffs stream back to the side panel as Server-Sent Events. The last event carries the updated Run state and the Human Gate the Run is now waiting at.

```mermaid
sequenceDiagram
    actor You
    participant B as Browser
    participant A as API (FastAPI)
    participant G as LangGraph router
    participant Ag as Agents
    You->>B: Decide at a Human Gate (for example, pick the role to staff)
    B->>A: POST /api/run with the whole Run state
    A->>G: Start at the router
    loop until the next Human Gate
        G->>Ag: Hand off to the next agent, with a reason
        Ag-->>A: Steps, tool calls, checklist items
        A-->>B: Stream each one to the side panel
        Ag->>G: Updated Run state
    end
    A-->>B: Final Run state and the Human Gate it waits at
    B->>You: Show the next decision
```

**How the work is split between the libraries:**

- **Pydantic AI** handles everything inside an agent: instructions, tool calls, typed output and retries. Each agent lives in its own file in [api/agents/](api/agents/).
- **LangGraph** only routes between agents ([api/graph.py](api/graph.py)). Every agent node returns to one router, which reads the Run state and picks the next step, or ends the request at a Human Gate. That single router is what makes branches, send-back loops and "interview another Candidate" easy to follow.
- **Pydantic models** describe the Run state, every agent's output and every API request and response. The TypeScript types in [web/src/api/types.ts](web/src/api/types.ts) mirror them, so the browser and the server agree on the shape of a Run.

## Design decisions

### Nothing is saved, on purpose

Brief-to-Hire has **no database**. The whole Run lives in the browser, and every request carries it to the server and back. The server keeps nothing between requests. Refreshing the page mid-Run warns you, and then the Run is gone.

This is a deliberate choice for a demo that has to work end to end, reliably, on a public URL:

- **Fewer moving parts.** No database means no extra service, no extra secret and nothing else that can fail during judging.
- **It fits serverless hosting.** The API runs as serverless functions, which don't keep memory between requests. Sending the Run state with each request avoids that problem without any storage.
- **Nothing personal is ever stored.** Visitors to a public demo type into it; with no storage, nothing they type is kept.

**Adding storage would be little work.** The Run is already a single Pydantic model that travels as one JSON document. Saving it means one table with an id and a JSON column, a write at the end of each stage, and a read by id when someone comes back. LangGraph's own checkpointer could then pause and resume the graph instead. Sign-in and team sharing would follow from that. None of it changes the agents. The trade-off is recorded in [docs/adr/0001-langgraph-routing-without-checkpointer.md](docs/adr/0001-langgraph-routing-without-checkpointer.md).

### Not tied to one model or provider

The app talks to models through the OpenAI-compatible API format, which most model providers and LLM gateways support. One module, [api/model_factory.py](api/model_factory.py), builds every model client from environment variables:

- `LLM_BASE_URL` and `LLM_API_KEY`: where to send requests.
- One model name per agent (`PROJECT_READER_MODEL`, `TECH_ADVISOR_MODEL`, …).

Changing provider, or moving one agent to a larger model, is a configuration change with no code change. The live demo uses a small, fast model to read the Brief and rank Candidates, and a larger one to plan the technology, check work, search the Bench and write interview questions.

### Stays up when things go wrong

- **Every agent call goes through one wrapper** ([api/llm_call.py](api/llm_call.py)) with a 75-second limit. Any failure (timeout, rejected key, rate limit, unreadable answer) becomes a plain-language message in the app instead of a crash. The work of agents that already finished is kept, so **Retry step** doesn't redo it.
- **Budget guard.** The demo has a fixed model budget. If the model gateway reports how much the key has spent, new Runs stop before the budget runs out and show a friendly notice. The limit is an optional cap (`LLM_SPEND_CAP_USD`), or the key's own budget minus a small margin when no cap is set. A Run already in progress may finish.
- **Bounded loops.** The Reviewer sends work back at most once, the Project Reader asks at most one follow-up question, and you can ask the Tech Advisor at most 3 questions, so no Run can loop forever.

## Tech stack

| Layer | Tools |
|---|---|
| Agents | [Pydantic AI](https://ai.pydantic.dev/) (instructions, tools, typed output) |
| Routing | [LangGraph](https://langchain-ai.github.io/langgraph/), compiled without a checkpointer |
| API | Python 3.13, FastAPI, Server-Sent Events |
| Frontend | React, TypeScript (strict), Vite, Tailwind CSS, lucide-react, react-markdown, `@microsoft/fetch-event-source` |
| Hosting | Vercel: the React app as static files and the API as Python functions under `/api`, on one domain |
| Quality | pytest with a fake model, ruff, `tsc` |

## Run it locally

You need **Python 3.13**, **Node.js 22** or newer, and an API key for any OpenAI-compatible model API.

**1. Configure.** Copy the example settings and fill them in. `.env` is ignored by git, so your key stays on your machine.

```bash
cp .env.example .env
```

Set `LLM_BASE_URL`, `LLM_API_KEY` and the six `*_MODEL` names (each is the model ID as your provider names it; all six can be the same model). The other settings are optional and explained in [.env.example](.env.example).

**2. Start the API** (from the repo root):

```bash
python3.13 -m venv .venv
.venv/bin/pip install -r requirements-dev.txt
.venv/bin/uvicorn api.index:app --reload --port 8000 --env-file .env
```

**3. Start the frontend** (in a second terminal):

```bash
cd web
npm ci
npm run dev
```

Open http://localhost:5173. Vite forwards `/api` calls to the API on port 8000, so the browser code calls `/api/...` the same way locally and on Vercel. If port 8000 is taken, run uvicorn on another port and set `API_PROXY_TARGET=http://127.0.0.1:<port>` in `.env`.

uvicorn reads `.env` only at start, so restart it after changing the settings.

### Checks

```bash
.venv/bin/pytest                      # tests use a fake model: no live calls, no cost
.venv/bin/ruff check .                # Python lint
npm run typecheck --prefix web        # TypeScript in strict mode
```

The tests never call a real model. They replace it with Pydantic AI's fake models, so they run offline and cost nothing.

### Deploy

The repo deploys to Vercel as is: [vercel.json](vercel.json) builds the frontend and serves [api/index.py](api/index.py) as a Python function under `/api`. Set the same variables as in `.env` in the Vercel project's environment variables. The API is an ordinary FastAPI app, so it also runs on any host that runs `uvicorn`; point the frontend at it with `VITE_API_BASE`.

## Repository layout

```
api/                  FastAPI app, LangGraph routing and the agents
  agents/             one file per agent: its role, tools and tasks
  graph.py            the router and the graph's nodes
  run_state.py        the Run state (Pydantic)
  model_factory.py    builds model clients from environment variables
  llm_call.py         the wrapper every agent call goes through
  kickoff_summary.py  builds the Kickoff Summary from the Run
web/                  React frontend
  src/api/            the one API client and the mirrored types
  src/runReducer.ts   the Run state in the browser
  src/components/     screens, Human Gates and the side panel
data/                 sample Bench, Candidates and Briefs (all made up)
tests/                pytest suite, with a fake model
docs/                 requirements and the architecture decision record
GLOSSARY.md           the shared vocabulary used in the UI and the code
```

## Sample data and secrets

- **All data is made up.** The 20 Bench Members, 11 Candidates and 3 sample Briefs in [data/](data/) are invented: no real clients, colleagues, applicants or company data. The app asks users not to type real client or personal details.
- **No secrets in the repo.** The model URL and key live only in a local `.env` file (ignored by git) and in the host's environment variables.
- **This public repo is the code running in the live app.**

## Kept small on purpose, and what's next

The first version deliberately covers one complete journey: **one project → one Focus Role → one hire**. That is enough to show the whole idea working end to end: agents planning, calling tools, handing work to each other, checking each other, and people deciding at each Human Gate.

Many more features would make sense in a full product, and leaving them out was a choice, not a limit of the design:

- **A fixed model budget.** The demo runs on a small, fixed model budget that also has to last through judging. Every extra feature means more model calls per Run, so the scope stays tight to keep the live app working for everyone who tries it.
- **Enough to prove the idea.** One complete, reliable journey shows more than many half-finished ones.

The structure makes these features straightforward to add. A new job is a new agent in its own file, a new step is one more branch in the router, and the Run state is one typed model that grows with new fields. Likely next steps:

- **Staff every role** in the Technology Plan, and interview Candidates for several roles in one Run.
- **Upload documents and images:** a client's Brief as a PDF, real resumes for the Candidate pool, or screenshots and diagrams that come with a Brief.
- **Save Runs**, with sign-in and team sharing (see [Nothing is saved, on purpose](#nothing-is-saved-on-purpose)).
- **Compare Candidates** side by side, and choose the interview difficulty.

## More detail

- [docs/requirements.md](docs/requirements.md): the full product requirements and flow.
- [GLOSSARY.md](GLOSSARY.md): what each term means.
- [docs/adr/](docs/adr/): architecture decisions and their trade-offs.
