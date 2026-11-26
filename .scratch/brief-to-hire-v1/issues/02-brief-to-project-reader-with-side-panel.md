# 02: Brief → Project Reader, with a live side panel

**What to build:** The user types a Brief or clicks the technology-open sample Brief, and the Project Reader lists the project's needs and skills and decides whether the technology is chosen or open. Its work streams into the side panel live. This ticket lays the shared foundations: the model factory (base URL, key and per-agent model names from environment variables, Haiku for all agents), the one LLM-call wrapper (60-second timeout; any failure becomes a clear message event), the LangGraph graph with a router that ends at the next Human Gate and no checkpointer (ADR 0001), and the Run state held in the browser and sent with each request. Write both sample Brief texts as data now; only the technology-open button is shown. See docs/requirements.md §5.1, §5.2, §7.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Clicking the technology-open sample Brief runs the Project Reader and shows its needs, skills and chosen/open decision
- [ ] The side panel shows the agent's steps live as they stream in
- [ ] A typed Brief works the same way as the sample
- [ ] The reminder not to share real client or personal details is visible on the Brief screen
- [ ] With an invalid key or an unreachable model, the user sees a clear message and the page does not break
- [ ] Works locally against OpenRouter
