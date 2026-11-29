# LangGraph for routing only, with no checkpointer; the browser holds the Run state

A Run stops at several Human Gates (picking a technology, picking the role to staff, a Bench Member decision, entering interview scores). LangGraph normally handles these pauses with `interrupt()`, but that needs a checkpointer that keeps graph state between requests. On Vercel's serverless functions, memory doesn't last between requests. The alternative was a hosted database such as Neon or Supabase, which adds a service, a secret and a point of failure during judging.

We decided to use LangGraph only to route between agents. Each request sends the full Run state from the browser. A router node starts at the right step, the graph runs until the next Human Gate, and then it ends. Pydantic AI handles everything inside each agent, and every LLM call goes through it.

## Considered options

- **LangGraph with `interrupt()` and a Postgres checkpointer:** built-in pausing, but it needs a database, and that conflicts with the decision that Runs are never saved.
- **Pydantic AI with a plain Python orchestrator:** fewer dependencies. Rejected because we want the explicit graph structure, the conditional edges and the Reviewer send-back cycle in LangGraph, plus its Mermaid export for the README.

## Consequences

- Nodes must never call `interrupt()`, and the graph is compiled without a checkpointer.
- Every request carries the whole Run state, and the server trusts it. That's acceptable because there is no login, nothing is stored, and all data is made up.
- Refreshing the page loses the Run. That is intended.
