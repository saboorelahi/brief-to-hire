# Brief-to-Hire: Requirements

> **Source of truth.** This file is the living version of the requirements; update it when requirements change. `Brief-to-Hire-Requirements.pdf` is the original from November 2026 and is not kept up to date. Capitalised terms (Brief, Focus Role, Bench Member…) are defined in [`GLOSSARY.md`](../GLOSSARY.md).

From a Brief to a ready team, powered by a team of AI agents.

Author: Saboor Elahi · Event: Company Agent-A-Thon 2026 · Last updated: 30 November 2026

## 1. The problem and the idea

When a software services company wins a new project, turning the client's description into the right technology plan and the right team takes time and effort. Staffing from people already available in the company (the Bench) first, and hiring only for the gaps, saves both time and cost.

Brief-to-Hire does this work with several AI agents, each with its own job, that hand work to one another and check each other's results, so a Brief (a project description, or just a role's technical details) becomes a staffed role and a Kickoff Summary in minutes instead of days.

## 2. Starting scope (first version)

The first version keeps things deliberately small and complete, covering one full journey end to end:

**One project → one Focus Role → one hire (after one or more Interviews)**

The Technology Plan lists every role the project needs, but a Run staffs only the Focus Role: the Tech Advisor recommends the most important one, and the user picks which role to staff. The other roles are listed as "to be staffed".

## 3. At a glance

| | |
|---|---|
| **What goes in** | A Brief: product details (a client's project description) or technical details only (a role posting, or a list of skills and technologies). Typed in, or picked from the samples. |
| **What comes out** | A Technology Plan, the Focus Role filled by a Bench Member or a hired Candidate (or marked open), and a one-page Kickoff Summary. |
| **Who it helps** | Project, delivery and hiring teams at a software services company. |
| **Speed** | Every agent step shows its progress live and finishes in about 30 seconds or less. The rest of a Run moves at the user's pace. |

## 4. How it flows

Hexagons are **Human Gates**, where the Run stops and waits for the user. Dashed arrows are the Reviewer sending work back (at most once each).

```mermaid
flowchart TD
    A(["Brief"]) --> PR["Project Reader<br/>needs, skills, technology chosen or open"]
    PR -.->|"Brief too thin"| G0{{"Answer one follow-up question"}}
    G0 --> PR
    PR -->|"technology open"| TO["Tech Advisor<br/>suggests 2–3 options"]
    TO --> G1{{"Ask up to 3 questions,<br/>then pick, edit or write an option"}}
    G1 --> TP
    PR -->|"technology chosen"| TP["Tech Advisor<br/>checks the technology, proposes roles<br/>and size, and recommends the Focus Role"]
    TP --> R1["Reviewer<br/>checks the Technology Plan"]
    R1 -.->|"sent back"| TP
    R1 --> GR{{"Pick the role to staff<br/>(the Focus Role)"}}
    GR --> BM["Bench Matcher<br/>searches the Bench"]
    BM -->|"Strong or Close Match"| G2{{"Assign (and train, for a Close Match),<br/>or look at Candidates instead?"}}
    G2 -->|"assign"| KS
    G2 -->|"look at Candidates"| CF
    BM -->|"No Match"| CF["Candidate Finder<br/>searches and ranks Candidates<br/>(Placeholder Candidate if none fit)"]
    CF --> GC{{"Pick a Candidate to interview"}}
    GC --> IV["Interviewer<br/>10 questions with Sample Answers"]
    IV --> R2["Reviewer<br/>checks the questions"]
    R2 -.->|"sent back"| IV
    R2 --> G3{{"Interview: score each answer 1–5"}}
    G3 --> G4{{"Hire, interview another Candidate,<br/>or end the Run?"}}
    G4 -->|"interview another"| GC
    G4 -->|"hire"| KS
    G4 -->|"end the Run"| KS(["Kickoff Summary"])
```

## 5. What the app does

### 5.1 Share the Brief

- The user types a Brief in one of two ways:
  - **Product details:** what needs to be built, who will use it and any timeline, with the technology named or left open.
  - **Technical details only:** a role posting, or a list of skills and technologies, with no product story. This is a complete Brief: a request to staff the role it describes.
- Or the user tries a sample Brief with one click:
  - **Technology open:** the client hasn't chosen technology, and no Bench Member fits the Focus Role, so the Run goes through hiring and an Interview.
  - **Technology chosen:** the client has chosen technology, and the Bench has a Strong or Close Match.
  - **Technical details only:** a role posting for a Node.js backend developer with no product story. No Bench Member fits, so the Run goes through hiring.
- The app reminds users not to share real client or personal details.

### 5.2 Understand the Brief

- The Project Reader lists what the project needs (for example payments, a mobile app, live updates) and the skills that calls for.
- It decides whether the Brief names the technology or leaves it open.
- For a Brief with only technical details, the needs are the work and skill areas those details call for, and the technology counts as chosen when it names technologies. Missing product details are not a reason to ask a question.
- If the Brief is too short or unclear, it asks the user **one** follow-up question before going on.

### 5.3 Plan the team

- **Technology open:** the Tech Advisor recommends 2–3 options, explains why in plain words, and lists the trade-offs. The user can ask up to 3 questions, then picks an option, edits one, or writes their own. The Tech Advisor checks an edited or user-written option the way it checks technology named in the Brief, pointing out risks, before it builds the Technology Plan.
- **Changing the technology:** until the Bench Matcher runs, the user can go back and change the technology. The app warns that the Technology Plan will be rebuilt, clears the plan, the Reviewer's check and the chosen role, and returns to the options. Once the Bench Matcher has run, changing the technology means starting a new Run.
- **Technology chosen:** the Tech Advisor checks that the choice makes sense and points out risks. For a Brief with only technical details, it checks that the technologies fit together and suit the role, and doesn't count unknown product scope as a risk.
- The Tech Advisor lists the roles needed, gives a rough size (such as "about 3 months, 4 people"), and recommends the **Focus Role** with a one-line reason. For a Brief with only technical details, the plan centres on the role it describes, which is the Focus Role, and the Reviewer doesn't fail the plan because the product isn't described.
- After the Reviewer's check, the user picks the role to staff (a Human Gate), with the Tech Advisor's recommendation marked. The Bench Matcher, Candidate Finder, Interviewer and Kickoff Summary all work on the picked role.
- The Reviewer checks the Technology Plan against a checklist: every need in the Brief is covered by a role, the timeline and team size are plausible, and the technology fits the platform. The side panel shows each item as ✓ or ✗, even when everything passes. If something fails, the Reviewer sends the plan back to the Tech Advisor **once**. Concerns that remain after the second version are shown and carried into the Kickoff Summary.

### 5.4 Staff from the Bench first

- The Bench is a sample list of about 20 made-up Bench Members. Each has a name, title, seniority, skills with levels, an available-from date and a current project.
- The Bench Matcher searches the Bench with a tool and reports one of three results. Only Bench Members free within the next 30 days can be a match; when fits are similar, it prefers whoever can start sooner. A matched Bench Member starts on the day they are free, or tomorrow if they are free already:
  - **Strong Match:** the app shows the Bench Member and when they can start, and the user chooses to assign them (they start when free, and the Run goes to the Kickoff Summary) or to look at Candidates instead, for example when they know the Bench Member isn't right for this client.
  - **Close Match:** the app shows the skill gap and the user chooses to assign and train (starts when free, with training notes in the Kickoff Summary) or to hire instead.
  - When the user passes over a matched Bench Member, the Kickoff Summary notes who it was and when they could have started.
  - **No Match:** the Run moves on to Candidates.
- Bench Members are never interviewed.
- When the role is filled from the Bench, the summary says so, gives the start date, and notes how much sooner this is than hiring (a hired Candidate starts one month from today).

### 5.5 Find Candidates for the Focus Role

- The app holds about 10 made-up Candidate profiles across common role types (frontend, backend, full-stack, mobile, data/ML, DevOps, QA). There is no resume upload.
- The Candidate Finder searches them with a tool and ranks them only on skills and fit, showing one strength and one risk for each. Names and other personal details are not used for ranking.
- If no Candidate fits the Focus Role, the Candidate Finder writes one **Placeholder Candidate** for it, labelled: "Placeholder: no Candidate in the sample pool fits this role. In practice, applicants would apply against this role."
- The user then picks which ranked Candidate to interview (a Human Gate).

### 5.6 Interview and decide

- The Interviewer writes **10 questions** aimed at the chosen Candidate's weak spots, each with a **Sample Answer**.
- The Reviewer checks the questions against a checklist: they fit the Focus Role, they target this Candidate's weak spots, and the Sample Answers are correct. It can send them back to the Interviewer **once**.
- The person running the Interview asks the questions and types a score from 1 to 5 next to each answer. The app does not grade answers.
- An average of 3.5 or higher is labelled **Fit**; lower is **Not a fit**. The label is advice only.
- The user then chooses one of:
  - **Hire:** the Candidate fills the Focus Role and starts one month from today.
  - **Interview another Candidate:** any ranked Candidate not yet interviewed. The Interviewer writes new questions for them.
  - **End the Run:** the Focus Role is marked as still open.

### 5.7 Kickoff Summary

- At the end of every Run, the app creates a one-page summary: project needs, chosen technology and timeline, the team (who fills the Focus Role, or that it is open, plus the other roles to be staffed), start date, first-day onboarding notes, training notes for a Close Match, and risk notes, including any concerns the Reviewer still has.
- **Copy** copies it as Markdown. **Download PDF** opens a print-styled page for the browser to save as PDF.

### Throughout the app

- A side panel streams each agent's work live: which agent is working, what it is doing, each Reviewer checklist item, and every handoff with its reason (for example "→ Candidate Finder, because no Bench Member fits").
- There is no login.
- Nothing is saved. Refreshing or leaving mid-Run shows the browser's "changes may not be saved" warning, and the Run is lost if the user confirms.
- When an LLM call fails or the budget runs out, the app shows a clear message instead of breaking.
- All people and resume data are made up.

## 6. The AI agents

| Agent | Its job | Tools |
|---|---|---|
| **Project Reader** | Reads the Brief, lists needs and skills, decides whether the technology is chosen or open, and asks at most one follow-up question. | |
| **Tech Advisor** | Suggests or checks the technology, answers the user's questions, proposes the roles and rough size, recommends the Focus Role, and fixes the plan when it is sent back. | |
| **Reviewer** | Checks the Technology Plan and the interview questions against checklists, and sends either back once if something fails. | |
| **Bench Matcher** | Searches the Bench for the Focus Role and returns a Strong, Close or No Match. | `search_bench` |
| **Candidate Finder** | Searches and ranks Candidates, and writes a Placeholder Candidate when none fit. | `search_candidates` |
| **Interviewer** | Writes 10 questions with Sample Answers aimed at the Candidate's weak spots, and fixes them when sent back. | |

All agents start on the Haiku model. Each agent reads its model name from an environment variable, so any agent can move to Sonnet if its output quality needs it.

## 7. How it is built

- **Backend:** Python with FastAPI.
- **Agents:** Pydantic AI handles everything inside an agent: prompts, tool calls, typed output and retries. All LLM calls go through Pydantic AI.
- **Routing:** one LangGraph graph routes between agents, with no checkpointer and no `interrupt()`. Each request starts at a router node, runs until the next Human Gate, and ends. The browser holds the Run state and sends it with each request, so there is no database. See [ADR 0001](adr/0001-langgraph-routing-without-checkpointer.md).
- **Live updates:** nodes emit side-panel events through LangGraph's custom stream mode, and FastAPI forwards them to the browser as Server-Sent Events.
- **Frontend:** React, TypeScript, Vite, Tailwind, shadcn/ui, lucide-react (icons), react-markdown (Kickoff Summary) and `@microsoft/fetch-event-source` (SSE over POST). The Run state lives in one `useReducer`.
- **LLM providers:** both use the OpenAI API format. The base URL, key and model names come from environment variables. Development uses OpenRouter and the deployed app uses LiteLLM.
- **Hosting:** one Vercel project and one URL. Vercel serves the React app as static files and runs FastAPI as Python functions under `/api/*` on the same domain, so no CORS setup is needed. Locally, `uvicorn` runs the API and Vite runs the frontend, with Vite forwarding `/api` calls to uvicorn, so the browser code calls `/api/...` the same way in both places.
  - **Fallback:** if the deploy test (build order step 1) shows that Vercel holds back SSE events or starts too slowly, `api/` moves to Railway or a paid Render plan from the same repo, and the frontend points `VITE_API_BASE` at it.
- **Time limits:** one request runs one stage, from the router to the next Human Gate, and Vercel allows 300 seconds per request. Each LLM call has a 60-second timeout that ends in a clear message. If a stage gets close to the limit, it is split into two requests that the browser chains together without asking the user.
- **Repository layout:** `api/` (backend), `web/` (frontend), `data/` (sample Bench, Candidates and Briefs as JSON).
- **Deferred to the end:**
  - **Tests.** When added, they use only a fake model (Pydantic AI's `TestModel` or `FunctionModel`, with live model requests disabled), so they cost nothing from the LLM budget.
  - **Spend tracking.** Either ask LiteLLM for the key's spend, or keep a shared counter.

## 8. How this meets the Agent-A-Thon rules

| The judges look for | Brief-to-Hire |
|---|---|
| Agents that plan, call tools and act on the results | The Tech Advisor plans. The Bench Matcher and Candidate Finder call search tools and act on the results. |
| Distinct roles that hand work to each other | Six agents with one job each: Project Reader → Tech Advisor → Reviewer → Bench Matcher → Candidate Finder → Interviewer → Reviewer. |
| Agents that check each other | The Reviewer checks the plan and the interview questions and can send each back. Its checklist is always visible. |
| Agents decide the flow | The Project Reader picks the technology path. The Bench Matcher's result, with the user's decision on a match, picks the Bench or hiring path. The Reviewer decides pass or send-back. The Candidate Finder decides whether a Placeholder Candidate is needed. |
| Each agent's steps shown in the app | The side panel streams every step and handoff with its reason. |
| Works end to end | Every path ends in a Kickoff Summary. |

**Deliverables:**
- a public GitHub repo that matches the live app
- a README with an architecture diagram of the agents and handoffs
- a live public URL with no login
- the short summary for the submission form, covering what the app does and how the agents work together

## 9. Build order

1. **Deploy test:** a minimal FastAPI endpoint that streams fake agent events over SSE to a bare React page, deployed to Vercel. It confirms that events arrive one at a time and that the cold start is acceptable, before any agent code is written.
2. Get one path working end to end on OpenRouter: the technology-open sample Brief → Project Reader → Tech Advisor → Reviewer → Bench Matcher (No Match) → Candidate Finder → Interviewer → Reviewer → Interview → Hire → Kickoff Summary.
3. As soon as the first stage (Project Reader → Tech Advisor → Reviewer) works, run one smoke test through LiteLLM to catch differences in tool calls or JSON output early.
4. Deploy that first path to Vercel.
5. Add the remaining branches:
   - the technology-chosen path
   - Strong and Close Match
   - Reviewer send-backs
   - interviewing another Candidate
   - ending the Run
   - the Placeholder Candidate
6. Polish the interface.
7. Add spend tracking, tests and the README. Run one full Run through LiteLLM before the final deploy.

## 10. Later, if time allows

- Multiple roles and hires per project.
- Interview difficulty levels.
- Side-by-side Candidate comparison.
- Uploading real resumes.
