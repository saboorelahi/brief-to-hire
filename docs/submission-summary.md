# Submission summary

Text for the Company Agent-A-Thon 2026 submission form. Use the short version if the form limits length.

**Live app:** (find from form) · **Repo:** https://github.com/saboorelahi/brief-to-hire

## Short version (about 100 words)

Brief-to-Hire turns a client's project Brief into a Technology Plan, a staffed role and a one-page Kickoff Summary in minutes. Six AI agents with one job each hand work to one another: the Project Reader reads the Brief, the Tech Advisor plans the technology and team, the Bench Matcher searches for a free colleague first, the Candidate Finder ranks outside Candidates only when nobody fits, and the Interviewer writes targeted questions. A separate Reviewer agent checks the Technology Plan and the interview questions and sends them back if they fail. People make every real decision, and a side panel shows each agent's steps live.

## Full version (about 300 words)

**What it does.** When a services company wins a project, turning the client's description into a technology plan and a team takes days. Brief-to-Hire does it in minutes. You paste a Brief (a project description, or just a role's technical details) and get a Technology Plan, the key role filled from the company's Bench or by a hired Candidate, and a one-page Kickoff Summary to copy or save as PDF.

**How the agents work together.** Six agents, each with one job, hand work to one another:

- The **Project Reader** lists the project's needs and decides whether the technology is chosen or open.
- The **Tech Advisor** suggests or checks the technology, proposes the roles and size, and recommends the role to staff.
- The **Bench Matcher** searches the Bench with a tool and reports a Strong, Close or No Match.
- The **Candidate Finder** searches and ranks outside Candidates on skills alone, only when the Bench can't fill the role.
- The **Interviewer** writes 10 questions aimed at the Candidate's weak spots, with Sample Answers.
- The **Reviewer** checks the Technology Plan and the interview questions against visible checklists and sends failed work back once.

Agents' results decide the route: technology options or a check, the Bench or hiring. People decide at Human Gates: the technology, the role, assigning a colleague, which Candidate to interview, asking for different questions, interview scores and the hire. A live side panel shows every step, tool call, checklist and handoff with its reason.

**How it's built.** Pydantic AI agents, LangGraph routing and FastAPI streaming to a React app. The app works with any OpenAI-compatible model, uses only made-up data, saves nothing, and turns any model failure into a clear message. The first version covers one complete journey (one project, one role, one hire) on purpose, to stay within a fixed model budget; more roles per Run, document uploads and saved Runs plug into the same structure.
