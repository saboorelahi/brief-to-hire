# 14: Clarifying questions

**What to build:** If the Brief is too short or unclear, the Project Reader asks the user one follow-up question (Human Gate) before going on. On the technology-open path, the user can ask the Tech Advisor up to 3 questions about the options, and can edit an option or write their own instead of picking one as-is; the Tech Advisor checks an edited or user-written option and points out risks before building the Technology Plan. Until the Bench Matcher runs, the user can change the technology: after a warning, the Technology Plan and the Reviewer's check are cleared and the Run returns to the options. See docs/requirements.md §5.2 and §5.3.

**Blocked by:** 03

**Status:** ready-for-agent

- [ ] A very short Brief triggers exactly one follow-up question, and the answer is used
- [ ] The user can ask up to 3 questions about the options and gets short answers; after 3, only pick, edit or write remain
- [ ] An edited option is used to build the Technology Plan
- [ ] The user can write their own technology option, and it is used to build the Technology Plan
- [ ] An edited or user-written option gets the Tech Advisor's check and risks in the side panel before the Technology Plan is built
- [ ] Before the Bench Matcher runs, "Change technology" warns that the Technology Plan will be rebuilt, then returns to the options with the plan and the Reviewer's check cleared
- [ ] After the Bench Matcher has run, the technology can only be changed by starting a new Run
