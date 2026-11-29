"""Routing: where each kind of Run state goes next (docs/requirements.md §4).

`next_step` is the router's whole decision, so these tests need no model at all. The two
branches of §4 that come with ticket 14 (a follow-up question for a thin Brief, and asking
the Tech Advisor questions) are not built yet.
"""

from api.events import HandoffEvent, SendBackEvent
from api.graph import (
    ANSWER_FOLLOW_UP,
    CHOOSE_ANOTHER_CANDIDATE,
    CHOOSE_CANDIDATE,
    CHOOSE_ROLE,
    DECIDE_CLOSE_MATCH,
    DECIDE_STRONG_MATCH,
    INTERVIEW,
    PICK_TECHNOLOGY_OPTION,
    NextStep,
    next_step,
)
from api.kickoff_summary import build_kickoff_summary
from api.run_state import Run
from tests import builders as make


def _goes_to(run: Run, node: str) -> NextStep:
    step = next_step(run)
    assert isinstance(step, NextStep), f"expected {node}, got {step}"
    assert step.node == node
    return step


def _handoff(step: NextStep) -> HandoffEvent:
    assert isinstance(step.handoff, HandoffEvent)
    return step.handoff


# --- From the Brief to the Technology Plan --------------------------------------------------


def test_a_new_run_starts_with_the_project_reader() -> None:
    step = _goes_to(make.run(), "project_reader")
    assert _handoff(step).to == "Project Reader"


def test_a_thin_brief_waits_for_the_answer_to_one_question() -> None:
    run = make.run(follow_up={"question": "Who will use the app?"})
    assert next_step(run) == ANSWER_FOLLOW_UP


def test_the_answer_goes_back_to_the_project_reader() -> None:
    run = make.run(follow_up={"question": "Who will use the app?", "answer": "Shoppers."})
    step = _goes_to(run, "project_reader")
    assert "with your answer" in _handoff(step).reason


def test_technology_open_goes_to_the_options() -> None:
    step = _goes_to(make.run(project_reading=make.reading("open")), "suggest_options")
    assert "leaves the technology open" in _handoff(step).reason


def test_options_wait_for_the_user_to_pick() -> None:
    assert next_step(make.run_until("technology_options")) == PICK_TECHNOLOGY_OPTION


def test_a_question_about_the_options_goes_to_the_tech_advisor() -> None:
    run = make.run_until("technology_options", technology_questions=[{"question": "Cheapest?"}])
    step = _goes_to(run, "answer_technology_question")
    assert "your question" in _handoff(step).reason


def test_an_answered_question_returns_to_the_options() -> None:
    asked = [{"question": "Cheapest?", "answer": "Flutter."}]
    assert next_step(make.run_until("technology_options", technology_questions=asked)) == (
        PICK_TECHNOLOGY_OPTION
    )


def test_an_edited_or_written_option_is_checked_first() -> None:
    own = {"name": "Vue + Laravel", "edited_from": "React Native + Node.js"}
    step = _goes_to(make.run_until("technology_options", own_option=own), "check_technology")
    assert "edited React Native + Node.js, to check Vue + Laravel" in _handoff(step).reason

    written = make.run_until("technology_options", own_option={"name": "Vue + Laravel"})
    assert "wrote your own option" in _handoff(_goes_to(written, "check_technology")).reason


def test_a_checked_own_option_goes_to_the_technology_plan() -> None:
    run = make.run_until(
        "technology_options",
        own_option={"name": "Vue + Laravel"},
        technology_check=make.technology_check(),
    )
    step = _goes_to(run, "build_technology_plan")
    assert "React + Node.js" in _handoff(step).reason  # the check's short name


def test_a_picked_option_goes_to_the_technology_plan() -> None:
    step = _goes_to(make.run_until("picked_option"), "build_technology_plan")
    assert make.option().name in _handoff(step).reason


def test_technology_chosen_goes_to_the_tech_advisor_check() -> None:
    step = _goes_to(make.run(project_reading=make.reading("chosen")), "check_technology")
    assert "the Brief names React + Node.js" in _handoff(step).reason


def test_a_checked_choice_goes_to_the_technology_plan() -> None:
    run = make.run(project_reading=make.reading("chosen"), technology_check=make.technology_check())
    step = _goes_to(run, "build_technology_plan")
    assert "React + Node.js" in _handoff(step).reason


def test_the_technology_plan_goes_to_the_reviewer() -> None:
    step = _goes_to(make.run_until("technology_plan"), "review_technology_plan")
    assert _handoff(step).to == "Reviewer"


# --- Reviewer send-backs --------------------------------------------------------------------


def test_a_failed_technology_plan_check_sends_it_back_once() -> None:
    run = make.run_until(
        "technology_plan_review", technology_plan_review=make.technology_plan_review(True, False)
    )
    step = _goes_to(run, "revise_technology_plan")
    assert isinstance(step.handoff, SendBackEvent)
    assert step.handoff.to == "Tech Advisor"
    assert [item.note for item in step.handoff.failed_items] == ["Note 1."]


def test_the_fixed_technology_plan_is_checked_again() -> None:
    run = make.run_until(
        "technology_plan",
        technology_plan_send_back=make.technology_plan_review(False),
    )
    step = _goes_to(run, "review_technology_plan")
    assert "fixed Technology Plan" in _handoff(step).reason


def test_a_technology_plan_is_never_sent_back_twice() -> None:
    run = make.run_until(
        "technology_plan_review",
        technology_plan_review=make.technology_plan_review(False),
        technology_plan_send_back=make.technology_plan_review(False),
    )
    assert next_step(run) == CHOOSE_ROLE  # the Run moves on, to the user's choice of role


def test_failed_questions_are_sent_back_once_then_not_again() -> None:
    failed = make.questions_review(True, False, True)
    step = _goes_to(
        make.run_until("interview_questions_review", interview_questions_review=failed),
        "revise_interview_questions",
    )
    assert isinstance(step.handoff, SendBackEvent) and step.handoff.to == "Interviewer"

    again = make.run_until(
        "interview_questions_review",
        interview_questions_review=failed,
        interview_questions_send_back=failed,
    )
    assert next_step(again) == INTERVIEW


# --- The Bench ------------------------------------------------------------------------------


def test_a_passed_technology_plan_waits_for_the_user_to_choose_the_role() -> None:
    assert next_step(make.run_until("technology_plan_review")) == CHOOSE_ROLE


def test_the_chosen_role_goes_to_the_bench_matcher() -> None:
    step = _goes_to(make.run_until("chosen_role"), "match_bench")
    assert "the role you chose (Backend developer)" in _handoff(step).reason


def test_the_plan_for_role_carries_the_chosen_role() -> None:
    run = make.run_until("chosen_role", chosen_role="Mobile developer")
    plan_for_role = run.technology_plan_for_chosen_role()
    assert plan_for_role is not None
    assert plan_for_role.focus_role == "Mobile developer"
    assert plan_for_role.focus_planned_role().skills == ["React Native"]
    # The Tech Advisor's recommendation is kept; its reason doesn't carry over to the chosen role.
    assert run.technology_plan is not None and run.technology_plan.focus_role == "Backend developer"
    assert plan_for_role.focus_role_reason.startswith("The user chose to staff this role")


def test_a_strong_match_waits_for_the_user() -> None:
    run = make.run_until("bench_match", bench_match=make.bench_match("strong_match"))
    assert next_step(run) == DECIDE_STRONG_MATCH


def test_an_assigned_strong_match_goes_to_the_kickoff_summary() -> None:
    run = make.run_until(
        "bench_match",
        bench_match=make.bench_match("strong_match"),
        bench_member_decision="assign",
    )
    step = _goes_to(run, "write_kickoff_summary")
    assert "you assigned Tamsin Vell from the Bench (Strong Match)" in _handoff(step).reason


def test_a_skipped_strong_match_goes_to_the_candidate_finder() -> None:
    run = make.run_until(
        "bench_match",
        bench_match=make.bench_match("strong_match"),
        bench_member_decision="look_at_candidates",
    )
    step = _goes_to(run, "find_candidates")
    assert "look at Candidates instead of assigning Tamsin Vell" in _handoff(step).reason


def test_a_close_match_waits_for_the_user() -> None:
    run = make.run_until("bench_match", bench_match=make.bench_match("close_match"))
    assert next_step(run) == DECIDE_CLOSE_MATCH


def test_assign_and_train_goes_to_the_kickoff_summary() -> None:
    run = make.run_until(
        "bench_match",
        bench_match=make.bench_match("close_match"),
        bench_member_decision="assign",
    )
    step = _goes_to(run, "write_kickoff_summary")
    assert "assign and train" in _handoff(step).reason


def test_hiring_instead_of_a_close_match_goes_to_the_candidate_finder() -> None:
    run = make.run_until(
        "bench_match",
        bench_match=make.bench_match("close_match"),
        bench_member_decision="look_at_candidates",
    )
    step = _goes_to(run, "find_candidates")
    assert "hire instead" in _handoff(step).reason


def test_no_match_goes_to_the_candidate_finder() -> None:
    step = _goes_to(make.run_until("bench_match"), "find_candidates")
    assert "no Bench Member fits" in _handoff(step).reason


# --- Candidates and Interviews --------------------------------------------------------------


def test_ranked_candidates_wait_for_the_user_to_choose() -> None:
    assert next_step(make.run_until("ranked_candidates")) == CHOOSE_CANDIDATE


def test_a_placeholder_candidate_can_be_chosen_and_interviewed() -> None:
    run = make.run_until(
        "candidate_to_interview",
        ranked_candidates=make.ranked(placeholder=True),
        candidate_to_interview="placeholder",
    )
    step = _goes_to(run, "write_interview_questions")
    assert "Placeholder Candidate" in _handoff(step).reason


def test_a_chosen_candidate_goes_to_the_interviewer_then_the_reviewer() -> None:
    _goes_to(make.run_until("candidate_to_interview"), "write_interview_questions")
    _goes_to(make.run_until("interview_questions"), "review_interview_questions")


def test_the_fixed_questions_are_checked_again() -> None:
    run = make.run_until(
        "interview_questions",
        interview_questions_send_back=make.questions_review(False),
    )
    step = _goes_to(run, "review_interview_questions")
    assert "fixed interview questions" in _handoff(step).reason


def test_a_ranking_with_a_placeholder_waits_for_the_user_to_choose() -> None:
    run = make.run_until("ranked_candidates", ranked_candidates=make.ranked(placeholder=True))
    assert next_step(run) == CHOOSE_CANDIDATE


def test_checked_questions_wait_for_the_interview() -> None:
    assert next_step(make.run_until("interview_scores")) == INTERVIEW


def test_hire_goes_to_the_kickoff_summary() -> None:
    step = _goes_to(
        make.run_until("interview_scores", interview_decision="hire"), "write_kickoff_summary"
    )
    assert "you hired" in _handoff(step).reason


def test_end_the_run_goes_to_the_kickoff_summary() -> None:
    step = _goes_to(
        make.run_until("interview_scores", interview_decision="end_run"), "write_kickoff_summary"
    )
    assert "ended the Run" in _handoff(step).reason


def test_interview_another_waits_to_choose_another_candidate() -> None:
    finished = make.finished_interview(make.CANDIDATE_IDS[0])
    run = make.run_until("ranked_candidates", earlier_interviews=[finished])
    assert next_step(run) == CHOOSE_ANOTHER_CANDIDATE


def test_another_candidate_chosen_gets_fresh_questions() -> None:
    finished = make.finished_interview(make.CANDIDATE_IDS[0])
    run = make.run_until(
        "ranked_candidates",
        earlier_interviews=[finished],
        candidate_to_interview=make.CANDIDATE_IDS[1],
    )
    step = _goes_to(run, "write_interview_questions")
    assert "Ayodele Brandt" in _handoff(step).reason


def test_a_finished_run_has_no_next_step() -> None:
    run = make.run_until("interview_scores", interview_decision="hire")
    run = run.model_copy(update={"kickoff_summary": build_kickoff_summary(run)})
    assert next_step(run) is None


# --- Asking the Interviewer for different questions (once per Candidate) --------------------


def test_a_question_change_goes_to_the_interviewer_with_the_note() -> None:
    run = make.run_until(
        "interview_questions_review", question_change={"note": "More on system design"}
    )
    step = _goes_to(run, "revise_interview_questions")
    handoff = _handoff(step)
    assert handoff.to == "Interviewer"
    assert handoff.reason == "to change the questions as you asked: More on system design"


def test_an_empty_note_asks_for_different_questions_on_the_same_weak_spots() -> None:
    run = make.run_until("interview_questions_review", question_change={"note": "  "})
    step = _goes_to(run, "revise_interview_questions")
    assert "same weak spots" in _handoff(step).reason


APPLIED: dict[str, object] = {"question_change": {"note": "Harder"}, "questions_changed": True}


def test_the_changed_questions_go_to_the_reviewer() -> None:
    run = make.run_until("interview_questions", **APPLIED)
    step = _goes_to(run, "review_interview_questions")
    assert _handoff(step) == HandoffEvent(to="Reviewer", reason="to check the changed questions")


def test_checked_changed_questions_wait_for_the_interview_even_if_they_fail() -> None:
    passed = make.run_until("interview_questions_review", **APPLIED)
    assert next_step(passed) == INTERVIEW
    # One change, one check: a failed item is carried, not sent back.
    failed = make.run_until(
        "interview_questions_review",
        interview_questions_review=make.questions_review(True, False, True),
        **APPLIED,
    )
    assert next_step(failed) == INTERVIEW


def test_a_second_question_change_for_the_same_candidate_is_ignored() -> None:
    # The changed set was checked; the browser then sends a fresh request, as if it were the
    # first. The server keeps its own record of the change, so the questions stay as they are.
    run = make.run_until(
        "interview_questions_review",
        questions_changed=True,
        question_change={"note": "Even harder"},
    )
    assert next_step(run) == INTERVIEW
