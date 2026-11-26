# 05: Bench Matcher

**What to build:** After the Technology Plan, the Bench Matcher searches the Bench for the Focus Role using a `search_bench` tool and reports a Strong, Close or No Match with its reasoning. Create the sample Bench: about 20 made-up Bench Members (name, title, seniority, skills with levels, available-from date, current project) across common role types, designed so the technology-open sample Brief gets No Match and the technology-chosen sample Brief gets a Strong or Close Match. On No Match the Run hands off to the Candidate Finder (ticket 06); Strong and Close Match only show their result for now (ticket 10). See docs/requirements.md §5.4.

**Blocked by:** 03

**Status:** ready-for-agent

- [ ] The technology-open sample Brief ends the Bench Matcher with No Match and a clear reason
- [ ] The tool call and its results are visible as steps in the side panel
- [ ] A result card shows the match type and, where relevant, the Bench Member and skill gap
- [ ] All Bench data is clearly made up
