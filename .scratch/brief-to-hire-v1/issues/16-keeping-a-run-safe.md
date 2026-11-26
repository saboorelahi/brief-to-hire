# 16: Keeping a Run safe

**What to build:** Make the app hard to break during judging. After an LLM failure, the user sees a clear message and a Retry button that re-runs the failed stage from the Run state. Leaving or refreshing mid-Run shows the browser's leave-page warning. A New Run button clears the Run. See docs/requirements.md §5 (Throughout the app) and CLAUDE.md (Stays up).

**Blocked by:** 08

**Status:** ready-for-agent

- [ ] A simulated LLM failure in any stage shows a clear message and Retry recovers the Run
- [ ] Refreshing or closing mid-Run shows the browser's warning; confirming loses the Run
- [ ] New Run returns to an empty Brief screen
