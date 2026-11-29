# 08: Hire → Kickoff Summary, first full path live

**What to build:** Choosing Hire fills the Focus Role with the Candidate (start date one month from today) and produces the Kickoff Summary: project needs, chosen technology and timeline, the team (Focus Role filled, other roles to be staffed), start date, first-day onboarding notes and risk notes. Copy copies it as Markdown; Download PDF opens a print-styled page for the browser to save. Deploy so the whole technology-open path works on the live URL. See docs/requirements.md §5.6, §5.7 and §9 step 4.

**Blocked by:** 07

**Status:** done

- [x] The technology-open sample Brief runs end to end, from Brief to Kickoff Summary, locally
- [x] The Kickoff Summary shows every section listed in §5.7 that applies to a hire
- [x] Copy puts Markdown on the clipboard; Download PDF produces a clean one-page print
- [x] The same path works on the live Vercel URL


## Comments

**2026-11-27, implemented (Claude):**

- `api/kickoff_summary.py`: the Kickoff Summary is built by plain code from the Run state, with no LLM call (no agent in §6 owns it, and it costs nothing). `KickoffSummary` holds the structured sections, and its computed `markdown` is what the screen shows, Copy copies and the print uses. Sections: project (the Project Reader's summary), needs (names on one line, to keep to one page; skills stay in the Technology Plan), technology and timeline, the team (the Focus Role filled by the hired Candidate with their Interview average and Fit label, extra places in the Focus Role and every other role "to be staffed"), start date, first-day onboarding notes and risk notes. Training notes for a Close Match are ticket 10.
- Onboarding notes: setup before day one, a walk through the Brief and plan, the needs the Focus Role works on, and pairing on the weak spots whose Interview answers averaged below 3 (or a week-one check-in if none did). Risk notes: every failed Reviewer item from both checklists, "Not a fit" if hired anyway, the Candidate Finder's risk, the picked option's trade-offs, how many people are still to be staffed, and the one-month wait for the start date.
- Hire: the start date is one month from today (`one_month_after`, clamped to the month's end, e.g. 31 Jan → 28 Feb). The Run state gets `interview_decision` ("hire"; ticket 12 adds ending the Run) and `kickoff_summary`. The server rejects Hire unless the questions were reviewed and every answer is scored. `FIT_THRESHOLD` and the average now live on the server too (`Run.interview_average`, `Run.interview_is_fit`), mirrored in `types.ts`.
- Routing: after Hire the router hands off to "Kickoff Summary" ("because you hired …"), and the `write_kickoff_summary` node calls `build_kickoff_summary`. The Run then ends with no Human Gate. `HandoffEvent.to` now accepts "Kickoff Summary" as well as the six agents.
- Screen: the Hire button works once all 10 answers are scored (it is allowed on "Not a fit", since the label is advice only); the other two choices stay disabled for ticket 12. The summary appears below the Interview and scrolls into view. Copy writes the Markdown to the clipboard; Download PDF calls the browser's print dialog, where `print:` styles hide everything except the summary and add a "made-up sample data" footer. The side panel ends with "Run finished: the Kickoff Summary is ready". `react-markdown` added (§7).
- Checked: a no-LLM script for the gate, Hire rejected with a missing score, the handoff, the start date, re-sending a finished Run doing nothing, and the month-end dates. Live on Haiku through the development provider in headless Chrome: grocery sample → first option → top Candidate → 10 scores → Hire → Kickoff Summary in about 50 s, Copy put the Markdown on the clipboard, and the print-to-PDF is one page on A4 and on Letter (with 7 needs, 8 roles and a long Reviewer concern).
- Known limits: "today" is the server's date; Vercel runs in UTC, so between 00:00 and 05:00 PKT the start date (and the Bench Matcher's "tomorrow") is a day early. A Run with many failed Reviewer items could print onto a second page.

**2026-11-27, deployed (Claude):** `vercel deploy --prod` from commit 5e5b1d8; https://brief-to-hire.vercel.app is public (page, `/api/health` and `/api/sample-briefs` all HTTP 200 with no login). Download PDF stays as browser print (the user chose it over a PDF library). The same headless-Chrome path on the live URL (still on the interim key): options at 14 s, Candidates ranked at 28 s, Interview ready at 41 s, Kickoff Summary 1 s after Hire. Copy worked and the print is one page.
