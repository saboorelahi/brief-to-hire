# 14: Clarifying questions

**What to build:** If the Brief is too short or unclear, the Project Reader asks the user one follow-up question (Human Gate) before going on. On the technology-open path, the user can ask the Tech Advisor up to 3 questions about the options, and can edit an option or write their own instead of picking one as-is; the Tech Advisor checks an edited or user-written option and points out risks before building the Technology Plan. Until the Bench Matcher runs, the user can change the technology: after a warning, the Technology Plan and the Reviewer's check are cleared and the Run returns to the options. See docs/requirements.md §5.2 and §5.3.

**Blocked by:** 03

**Status:** done

- [x] A very short Brief triggers exactly one follow-up question, and the answer is used
- [x] The user can ask up to 3 questions about the options and gets short answers; after 3, only pick, edit or write remain
- [x] An edited option is used to build the Technology Plan
- [x] The user can write their own technology option, and it is used to build the Technology Plan
- [x] An edited or user-written option gets the Tech Advisor's check and risks in the side panel before the Technology Plan is built
- [x] Before the Bench Matcher runs, "Change technology" warns that the Technology Plan will be rebuilt, then returns to the options with the plan and the Reviewer's check cleared
- [x] After the Bench Matcher has run, the technology can only be changed by starting a new Run

## Comments

**2026-11-29, implemented (Claude):**

- **Follow-up question:** on the first reading, the Project Reader returns either the reading or, only when the Brief is too thin to name 3 needs, one question (`BriefReading`). The Run waits at a new `answer_follow_up` Human Gate. Then `read_brief_with_answer` reads the Brief with the answer and can't ask again. Every later agent reads the Brief with the question and answer (`Run.brief_for_agents()`).
- **Questions about the options:** at the options gate the user can ask the Tech Advisor up to 3 questions (`technology_questions`, the `answer_question` task, answers of at most 3 sentences). The server rejects a 4th question, and a question asked after picking.
- **Edit or write an option** (`own_option`): the Tech Advisor's `check_technology` checks it, with the user's notes. The side panel shows the verdict and the risks themselves; this now applies to the client's choice too. `TechnologyCheck.user_option` keeps the user's option, so the Tech Advisor and the Reviewer see it labelled as the user's, not the client's. The user's option wins over the client's choice in `Run.technology_choice()` and the router, as ticket 09 asked.
- **Change technology:** offered on the technology-open path once a technology is chosen, until the Bench Matcher has a result. That includes while the plan is being built, because the Bench Matcher runs in the same request: it warns, stops the request, clears the choice, check, Technology Plan and Reviewer's check, and returns to the options. After the Bench Matcher, a note says to start a New Run, and the server rejects a Bench Matcher result without a planned technology.
- **Technology name:** the Technology Plan's name is now set in code from the chosen technology. Before, the model sometimes wrote a sentence, e.g. "… plus Stripe for card payments and a React web dashboard".
- **Known limits:**
  - A question whose answer keeps failing blocks picking until Retry works (or New Run).
  - Change technology while the Bench Matcher runs stops the browser's stream; whether Vercel also stops the server function isn't certain. Any wasted cost is a fraction of a cent.
  - The chosen-technology path has no options, so no Change technology there.
- **Tested:**
  - Fake-model tests: 117 in total, adding routing for every new branch, the new agent tasks, and the Run checks.
  - Live in the browser: a one-line Brief got one sensible question, and the answer was used. 3 questions got short answers, then only pick, edit or write remained. An edited option was checked, with its risks in the side panel, before the plan. Writing your own option, then Change technology during the plan, then picking a suggested option rebuilt the plan. The Grocery and Clinic samples got no follow-up question. A full Clinic Run reached a one-page Kickoff Summary.
