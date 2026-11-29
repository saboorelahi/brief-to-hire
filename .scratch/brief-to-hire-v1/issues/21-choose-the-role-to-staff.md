# 21: Choose the role to staff

**What to build:** Today the Tech Advisor picks the Focus Role and the Run staffs it without asking. Instead, after the Reviewer's check of the Technology Plan, the Run stops at a new Human Gate listing the plan's roles. The Tech Advisor's pick is marked "Recommended", with its one-line reason. The user picks which role to staff. The Bench Matcher, the Candidate Finder, the Interviewer, the Reviewer's check of the questions and the Kickoff Summary all work on the picked role.

See docs/requirements.md §5.3–§5.7 and GLOSSARY.md (Focus Role), both to be updated with the user's approval.

**Blocked by:** 20

**Status:** done

## Design

- **Run state:** `chosen_role: str | None`, set at the new `choose_role` Human Gate. The server checks that it is one of the Technology Plan's roles. `Run.staffing_plan()` returns the Technology Plan with its Focus Role set to the chosen role. Every agent and the Kickoff Summary read the Focus Role from that one method, so the agents themselves don't change. The Tech Advisor's own pick stays in `technology_plan.focus_role`, shown as the recommendation.
- **Routing:** Reviewer passed (after any send-back) → `choose_role` gate → Bench Matcher for the chosen role, with the handoff "to search the Bench for the role you chose (…)".
- **Screen:** under the Technology Plan, each role gets a "Staff this role" button, and the recommended one is highlighted. After the pick, the plan's table marks the role being staffed.
- **Change technology** still works until the Bench Matcher runs. It clears the chosen role too.
- **No extra LLM calls.** Each Run gets one more click.

## Acceptance criteria

- [x] After the Reviewer's check, the Run waits for the user to pick a role, with the Tech Advisor's pick marked Recommended and its reason shown
- [x] Picking a role other than the recommended one makes the Bench Matcher, Candidate Finder, Interviewer and Kickoff Summary work on that role (handoff reasons, search keywords, questions, Team line)
- [x] The server rejects a chosen role that isn't in the Technology Plan
- [x] Change technology before the Bench Matcher clears the chosen role and the plan
- [x] Both sample Briefs still finish end to end

## Comments

**2026-11-29, implemented (Claude):**

- **Run state:** `chosen_role` is set at the new `choose_role` Human Gate. The server accepts it only once the Reviewer's check is settled (passed, or the one send-back done) and only if it is one of the plan's roles. A Bench Matcher result needs a chosen role.
- **`Run.technology_plan_for_chosen_role()`** is the plan with the chosen Focus Role. If it isn't the recommended one, its reason says the user chose it. The five staffing nodes (Bench Matcher, Candidate Finder, Interviewer, Reviewer's check of the questions and its fix) and the Kickoff Summary all read it. The agents didn't change. The Tech Advisor's recommendation stays in `technology_plan.focus_role`, and the side panel calls it "recommended Focus Role".
- **Screen:** the Technology Plan shows "Recommended Focus Role" with its reason. Each role has "Staff this role", with the recommended one highlighted. The chosen row shows "Staffing this role". Change technology also clears the chosen role, and its warning says so.
- **Docs, with the user's approval:**
  - GLOSSARY: Focus Role, and Strong Match (left over from ticket 20).
  - requirements: §2, §4 (diagram, with the new gate), §5.3 (the "can't change the Focus Role" rule removed; Change technology clears the chosen role), §6, §8, and §10 (the later item about changing the Focus Role removed).
  - ADR 0001's list of Human Gates.
- **Tested:**
  - 129 fake-model tests: routing (the gate; send-back then the gate), the plan for the chosen role and its reason, every staffing agent getting the chosen role, the Kickoff Summary's Focus Role line, and the server's checks.
  - Live in the browser:
    - Grocery, a non-recommended role ("Payments developer", then "Payments and security specialist"): Bench, Candidates, Interview, Hire and a one-page summary, all for that role.
    - Clinic, the recommended role, Close Match → assign and train.
    - The safety checks (14) and the Change technology test passed with the new gate.
