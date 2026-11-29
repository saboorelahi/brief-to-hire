# How the agents work together

This diagram shows every agent, every handoff and every point where the app waits for you. It is referenced from the [README](../README.md#how-the-agents-work-together).

- **Rectangles** are agents.
- **Hexagons** are **Human Gates**: the Run stops and waits for your decision.
- **Dashed arrows** are detours that happen only sometimes: a follow-up question, a question about the options, changing the technology, asking the Interviewer for different questions (then checked by the Reviewer), or the Reviewer sending work back to be fixed (at most once each).

```mermaid
flowchart TD
    A(["Brief"]) --> PR["Project Reader<br/>needs, skills, technology chosen or open"]
    PR -.->|"Brief too thin"| G0{{"Answer one follow-up question"}}
    G0 --> PR

    PR -->|"technology open"| TO["Tech Advisor<br/>suggests 2–3 options"]
    TO --> G1{{"Pick, edit or write an option"}}
    G1 -.->|"ask a question (up to 3)"| TQ["Tech Advisor<br/>answers your question"]
    TQ --> G1
    G1 -->|"picked a suggested option"| TP
    G1 -->|"edited or wrote an option"| TC

    PR -->|"technology chosen"| TC["Tech Advisor<br/>checks the technology<br/>and points out risks"]
    TC --> TP["Tech Advisor<br/>proposes roles and size,<br/>recommends the Focus Role"]
    TP --> R1["Reviewer<br/>checks the Technology Plan"]
    R1 -.->|"sent back once"| TP
    R1 --> GR{{"Pick the role to staff<br/>(the Focus Role)"}}
    GR -.->|"change technology<br/>(technology open only)"| G1

    GR --> BM["Bench Matcher<br/>searches the Bench"]
    BM -->|"Strong or Close Match"| G2{{"Assign (and train, for a Close Match),<br/>or look at Candidates instead?"}}
    G2 -->|"assign"| KS
    G2 -->|"look at Candidates"| CF
    BM -->|"No Match"| CF["Candidate Finder<br/>searches and ranks Candidates<br/>(Placeholder Candidate if none fit)"]
    CF --> GC{{"Pick a Candidate to interview"}}
    GC --> IV["Interviewer<br/>10 questions with Sample Answers"]
    IV --> R2["Reviewer<br/>checks the questions"]
    R2 -.->|"sent back once"| IV
    R2 --> GI{{"Interview: score each answer 1–5,<br/>then hire, interview another Candidate,<br/>or end the Run"}}
    GI -.->|"ask for different questions (once)"| IV
    GI -->|"interview another"| GC
    GI -->|"hire"| KS
    GI -->|"end the Run"| KS(["Kickoff Summary"])
```

The code that routes between these steps is the router in [api/graph.py](../api/graph.py).
