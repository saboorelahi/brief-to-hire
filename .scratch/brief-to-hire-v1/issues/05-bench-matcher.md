# 05: Bench Matcher

**What to build:** After the Technology Plan, the Bench Matcher searches the Bench for the Focus Role using a `search_bench` tool and reports a Strong, Close or No Match with its reasoning. Create the sample Bench: about 20 made-up Bench Members (name, title, seniority, skills with levels, available-from date, current project) across common role types, designed so the technology-open sample Brief gets No Match and the technology-chosen sample Brief gets a Strong or Close Match. On No Match the Run hands off to the Candidate Finder (ticket 06); Strong and Close Match only show their result for now (ticket 10). See docs/requirements.md §5.4.

**Blocked by:** 03

**Status:** done

- [x] The technology-open sample Brief ends the Bench Matcher with No Match and a clear reason
- [x] The tool call and its results are visible as steps in the side panel
- [x] A result card shows the match type and, where relevant, the Bench Member and skill gap
- [x] All Bench data is clearly made up

## Comments

**2026-11-27, implemented (Claude):**

- `data/bench.json`: 20 made-up Bench Members (the file's `note` says so) across backend (Django, FastAPI, Java, .NET, Go, PHP), frontend, full-stack, DevOps, QA, data, design, delivery, security and Salesforce. 11 are free by tomorrow; 9 are busy into 2027. There are no mobile or Node.js developers, and the two experienced React developers are busy, so a React Native or Node.js Focus Role gets No Match. Tamsin Vell (senior Django, free) gives the technology-chosen clinic sample its Strong Match.
- `api/agents/bench_matcher.py`: one agent with the `search_bench` tool and the `match_focus_role` task. The search matches whole words (".js" ignored), so "Django" finds "Django REST Framework" but "React Native" doesn't find "React" and "SQL" doesn't find "PostgreSQL". It lists available people first and returns at most 6. The model returns the match type, the Bench Member's id, reasoning and skill gaps; a validator rejects an id that isn't on the Bench, anyone not free by tomorrow, a Close Match without gaps, and a Strong Match with gaps, and the model gets 2 retries. Code attaches the full Bench Member record.
- Tool steps: the tool reports its call and result through a callback the graph node passes in (`api/tool_steps.py`), and they stream to the side panel live. Pydantic AI's `event_stream_handler` would have done this generically, but it switches model calls to streaming, which the LiteLLM smoke test (ticket 04) didn't cover.
- `api/sample_data.py` now loads both sample Briefs and the Bench.
- Verified with fake models (tool steps; the validator rejecting a busy Bench Member, then accepting the retry) and live on Haiku through the development provider: the technology-open sample with React Native + Node.js → Focus Role "Backend developer (Node.js)" → 3–4 visible searches → No Match. A Run sent straight to the API with the clinic's React + Django + PostgreSQL pick → Strong Match: Tamsin Vell (the page can't reach this until ticket 09).
- Known limitation: picking a Django option on the grocery sample can give a legitimate Close or Strong Match with Tamsin. The demo should take the React Native + Node.js option.
- The availability rule ("free to start by tomorrow") is now written into requirements §5.4.
- For ticket 09: `next_step` returns early when the technology is chosen; that branch must be restructured so a chosen-technology Run still reaches the Reviewer and the Bench Matcher.

**2026-11-27, availability window widened to 30 days (user's decision; Claude implemented):** a Bench Member can now be matched if they are free within the next 30 days, not only by tomorrow, because a hired Candidate starts one month from today anyway. A matched Bench Member starts on the day they are free (tomorrow if free already); `BenchMatch.start_date` holds it and the card shows "Can start". The search lists people who can start in time first, and the Bench Matcher prefers whoever starts sooner when fits are similar. Bastian Quill (Python/FastAPI) now frees up on 15 Dec 2026, so the rule shows up in the sample data; nobody with Node.js or mobile skills moved into the window, so the grocery demo still gets No Match. Live check: a React + FastAPI pick gave a Close Match with Bastian Quill, starting 15 Dec 2026. Requirements §5.4 and ticket 10 updated ("starts when free"; how much sooner than hiring is worked out from the dates).
