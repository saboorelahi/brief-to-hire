# 01: Deploy test: streaming to Vercel

**What to build:** Prove the hosting plan before any agent code exists. Set up the backend (FastAPI) and frontend (React, TypeScript, Vite, Tailwind) folders, the one frontend API client that reads `VITE_API_BASE` (default `/api`), and an `.env.example` listing every environment variable with no real values. One endpoint streams a handful of fake agent events over Server-Sent Events, a few seconds apart, and a bare page shows them as they arrive. Deploy it to Vercel as one project with the API under `/api` on the same domain. See docs/requirements.md §7 (Hosting, Time limits) and §9 step 1.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

**Needs from the user:** Vercel login and project creation (use `/wizard` if helpful).

- [ ] Locally, uvicorn and Vite run together, and the page shows the fake events one at a time through the `/api` proxy
- [ ] Deployed to Vercel on a public URL with no login, and the page shows the fake events one at a time, not all at once at the end
- [ ] Cold start (first request after the function has been idle) is measured and written down in this ticket's Comments
- [ ] The backend is an ordinary FastAPI app with no Vercel-specific code; Vercel-only settings live in Vercel's config
- [ ] Outcome recorded in Comments: Vercel confirmed, or the fallback host from §7 is needed
