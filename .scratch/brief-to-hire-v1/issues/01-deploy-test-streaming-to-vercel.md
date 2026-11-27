# 01: Deploy test: streaming to Vercel

**What to build:** Prove the hosting plan before any agent code exists. Set up the backend (FastAPI) and frontend (React, TypeScript, Vite, Tailwind) folders, the one frontend API client that reads `VITE_API_BASE` (default `/api`), and an `.env.example` listing every environment variable with no real values. One endpoint streams a handful of fake agent events over Server-Sent Events, a few seconds apart, and a bare page shows them as they arrive. Deploy it to Vercel as one project with the API under `/api` on the same domain. See docs/requirements.md §7 (Hosting, Time limits) and §9 step 1.

**Blocked by:** None (can start immediately)

**Status:** done

**Needs from the user:** Vercel login and project creation (use `/wizard` if helpful).

- [x] Locally, uvicorn and Vite run together, and the page shows the fake events one at a time through the `/api` proxy
- [x] Deployed to Vercel on a public URL with no login, and the page shows the fake events one at a time, not all at once at the end
- [x] Cold start (first request after the function has been idle) is measured and written down in this ticket's Comments
- [x] The backend is an ordinary FastAPI app with no Vercel-specific code; Vercel-only settings live in Vercel's config
- [x] Outcome recorded in Comments: Vercel confirmed, or the fallback host from §7 is needed

## Comments

**2026-11-27, local build (Claude):**

- Layout: `api/index.py` is the FastAPI app (`GET /api/health`, `POST /api/demo-run` streaming 5 fake events 2 s apart as SSE). `api/demo_events.py` holds the fake events and is imported by `api/index.py` to prove that files in `api/` can import each other on Vercel. `web/` is React + TypeScript + Vite + Tailwind; `web/src/api/client.ts` is the one API client (reads `VITE_API_BASE`, default `/api`) and uses `@microsoft/fetch-event-source` (SSE over POST), as the real app will.
- Vercel-only settings are all in `vercel.json` (static build of `web/` to `web/dist`, `api/index.py` as a Python function with `maxDuration` 300, rewrite `/api/(.*)` → `/api/index`). `.vercelignore` keeps `.env` and the PDFs out of uploads. Python 3.13 via `.python-version`; runtime deps in `requirements.txt`, dev deps in `requirements-dev.txt`.
- Local check passed: through the Vite proxy, curl and a headless-Chrome run of the page both showed events at +0, +2, +4, +6, +8 s, then "Stream finished." With the API stopped, the page showed "The server could not start the stream (HTTP 502)." instead of breaking.
- Locally, the one `.env` at the repo root serves both uvicorn and Vite (`envDir` is set to the repo root).
- Run locally: `python3.13 -m venv .venv && .venv/bin/pip install -r requirements-dev.txt`, `npm ci --prefix web`, then `.venv/bin/uvicorn api.index:app --reload --port 8000` and `npm run dev --prefix web`. If ports 8000/5173 are taken, pick other ports and set `API_PROXY_TARGET=http://127.0.0.1:<api port>` for Vite.
- Still to do (needs the user's Vercel login): deploy, streaming check on the live URL, cold start measurement, whether the `from api.demo_events import ...` import works on Vercel, and whether `api/demo_events.py` became its own function. Vercel's docs say every `.py` in `api/` becomes a function when no framework preset applies; if so, `GET /api/demo_events` will not return FastAPI's `{"detail":"Not Found"}`, or the build may fail outright. Either way, settle where agent modules live (CLAUDE.md says `api/agents/`) before ticket 02. Also check in the build log that Vercel used Python 3.13 from `.python-version`. Record the outcome here.

**2026-11-27, Vercel deploy (user ran the wizard, Claude recorded):**

- Live at https://brief-to-hire.vercel.app, public with no login: page and `/api/health` both HTTP 200.
- Streaming works on Vercel: `curl -N -X POST /api/demo-run` got the events at +0.5, 2.4, 4.4, 6.4, 8.4 s, and in the browser they appeared one at a time.
- Helper modules in `api/` do not become their own functions: `GET /api/demo_events` reached FastAPI and returned `{"detail":"Not Found"}` (404). The `from api.demo_events import ...` import works on Vercel, so agent modules can live in `api/agents/` as CLAUDE.md says.
- Build log: "Using Python 3.13 from .python-version", deps from `requirements.txt` via uv, build done in 7 s.
- Cold start: first `GET /api/health` after 15 min idle took 1.81 s to first byte; the next three (warm) took 0.47 s each. So about 1.3 s of cold start on top of the ~0.47 s round trip from Pakistan to Vercel. This build only imported FastAPI. Pydantic AI and LangGraph (ticket 02) add import time, so measure again after the first real deploy (build order step 4).

**Outcome: Vercel confirmed.** Events stream one at a time, the cold start is acceptable, and the app is public with no login. The fallback host from §7 is not needed.

**2026-11-27, cold start re-measured after the first real deploy (Claude):** with Pydantic AI and LangGraph loaded (tickets 02–04), the first `GET /api/health` after 15 min idle took 4.09 s; warm requests 0.46–0.50 s. The agent libraries add about 2.3 s to a cold start. On a cold visit the static page appears at once and the sample Brief button about 4 s later. Possible improvement: import the graph only when a Run starts, so the cold cost moves into the first Run's "working" spinner.

**2026-11-27, faster cold start (Claude):** most of the extra cold-start time was Pydantic AI and the OpenAI client, not LangGraph, and `index.py` loaded them at startup because `/api/run` declared the Run model in its signature. `api/index.py` now imports only FastAPI and the sample data; the Run stream lives in `api/run_stream.py`, which `/api/run` imports on the first Run and validates the body with the same Pydantic `RunRequest` model (a bad body still gets a 422). Local startup import went from 1.36 s to 0.27 s. Measure again on Vercel after the next deploy.
