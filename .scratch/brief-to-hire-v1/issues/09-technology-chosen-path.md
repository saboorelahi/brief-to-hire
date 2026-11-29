# 09: Technology-chosen path

**What to build:** Show the technology-chosen sample Brief button. When the client has chosen technology, the Tech Advisor checks that the choice makes sense and points out risks instead of offering options, then builds the Technology Plan as usual. See docs/requirements.md §5.1 and §5.3.

**Blocked by:** 03

**Status:** done

- [x] The technology-chosen sample Brief skips the options Human Gate and shows the Tech Advisor's check and risks
- [x] The Technology Plan and Reviewer checklist follow as on the technology-open path
- [x] A typed Brief that names its technology takes this path

## Comments

**2026-11-27, implemented (Claude):**

- `api/agents/tech_advisor.py`: a third task, `check_technology`, returns a `TechnologyCheck`: a short name for the client's technology, whether it makes sense, a one- or two-sentence assessment and 2–3 risks. It is told not to propose different technology, and to say plainly if the choice can't do part of the job. `build_technology_plan` now takes the picked `TechnologyOption` or the `TechnologyCheck`; `technology_choice_block` labels which one it is.
- The Reviewer now also gets the picked option or the checked choice, so its "technology fits the platform" item agrees with the Tech Advisor's check. It is told that adding pieces the check called missing (a web front end, an email service) is fine. Before this, it failed a plan for adding the React dashboard the Tech Advisor itself said was needed.
- Run state: `technology_check`. `Run.technology_choice()` gives the technology to plan with: the picked option when the technology was open, the check when the client chose it. Routing: a chosen-technology Run goes Project Reader → Tech Advisor check ("because the client chose …, to check that choice") → Technology Plan → Reviewer → Bench Matcher, with no options gate. If the check says the choice doesn't make sense, the Run still goes on (the client decided), the screen shows "Has concerns", and the Kickoff Summary carries it as a risk note.
- Kickoff Summary: on this path the risk notes list the check's risks ("Risks of …") instead of an option's trade-offs.
- Screen: both sample buttons show. A "Technology check" section shows the technology, a Makes sense / Has concerns badge, the assessment and the risks.
- Prompts: the check's risks are one sentence each (at most 20 words), and the plan copies the technology's short name instead of describing it.
- Checked live on Haiku through the development provider: the clinic sample took about 20 s to reach a Close Match for "Tech lead / Django architect", and the Run stops there until ticket 10. A typed Brief naming Flutter, Express and MongoDB took the same path through to the Candidate gate. The technology-open sample still works with the changed plan and Reviewer prompts.
- For later tickets: ticket 14 lets the user edit or write an option and wants it checked "the way it checks a client's chosen technology". `check_technology` currently reads the client's choice from the Brief, so it will need the user's option as an argument. A user's pick will also have to override the client's choice in `Run.technology_choice()` and `next_step`. The side panel shows only the number of risks; the risks themselves are on the screen.
