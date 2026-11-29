"""The browser holds the Run state and sends it whole (ADR 0001), so the server checks it."""

from typing import Any

import pytest
from pydantic import ValidationError

from tests import builders as make


@pytest.mark.parametrize(
    ("stage", "overrides", "error"),
    [
        (
            "ranked_candidates",
            {"candidate_to_interview": "cand-99"},
            "one of the ranked Candidates",
        ),
        ("interview_questions", {"interview_scores": [4] * 9}, "one entry per interview question"),
        (
            "interview_questions",
            {"interview_scores": [4] * 10, "interview_decision": "hire"},
            "needs a reviewed Interview",
        ),
        (
            "interview_scores",
            {"interview_scores": [4] * 9 + [None], "interview_decision": "end_run"},
            "every answer scored",
        ),
        (
            "bench_match",
            {"bench_member_decision": "look_at_candidates"},
            "only for a Strong or Close",
        ),
        ("chosen_role", {"chosen_role": "Designer"}, "one of the Technology Plan's roles"),
        (
            "technology_plan",
            {"chosen_role": "Backend developer"},
            "chosen from a checked Technology Plan",
        ),
        ("bench_match", {"chosen_role": None}, "the role the user chose"),
        (
            "chosen_role",
            {"technology_plan_review": make.technology_plan_review(True, False)},
            "chosen from a checked Technology Plan",
        ),
        (
            "technology_options",
            {"technology_questions": [{"question": "Q?", "answer": "A."}] * 4},
            "at most 3 questions",
        ),
        (
            "technology_options",
            {"technology_questions": [{"question": "Q?"}, {"question": "Q2?"}]},
            "only the last question",
        ),
        (
            "picked_option",
            {"technology_questions": [{"question": "Q?"}]},
            "before picking an option",
        ),
        ("picked_option", {"own_option": {"name": "Vue"}}, "not both"),
        (
            "technology_options",
            {"technology_questions": [{"question": "   "}]},
            "at least 1 character",
        ),
        ("technology_options", {"own_option": {"name": "  "}}, "at least 1 character"),
        ("project_reading", {"brief": {"text": "   \n\t  "}}, "at least 1 character"),
        (
            "bench_match",
            {"picked_option": None},
            "searched for a Technology Plan and its technology",
        ),
        (
            "bench_match",
            {"technology_plan": None, "technology_plan_review": None},
            "searched for a Technology Plan and its technology",
        ),
        (
            "project_reading",
            {"follow_up": {"question": "Who?"}},
            "answered before the reading",
        ),
        (
            "technology_plan",
            {"technology_plan_send_back": make.technology_plan_review(True)},
            "at least one failed checklist item",
        ),
        (
            "candidate_to_interview",
            {"earlier_interviews": [make.finished_interview(make.CANDIDATE_IDS[0])]},
            "already been interviewed",
        ),
        (
            "ranked_candidates",
            {"earlier_interviews": [make.finished_interview(make.CANDIDATE_IDS[0], answers=9)]},
            "score for every question",
        ),
        (
            "ranked_candidates",
            {"earlier_interviews": [make.finished_interview(c) for c in make.CANDIDATE_IDS]},
            "every ranked Candidate has already been interviewed",
        ),
        (
            "interview_questions_review",
            {"question_change": {"note": "x" * 301}},
            "at most 300 characters",
        ),
        (
            # Cleared with the Interview: "Interview another Candidate" clears it too.
            "ranked_candidates",
            {
                "earlier_interviews": [make.finished_interview(make.CANDIDATE_IDS[0])],
                "question_change": {"note": "Harder"},
                "questions_changed": True,
            },
            "for the current Interview",
        ),
        (
            # The server's record of a change goes with the request it applied.
            "interview_questions_review",
            {"questions_changed": True},
            "needs the question change it applied",
        ),
        (
            "interview_questions",
            {"question_change": {"note": "Harder"}},
            "once the Reviewer has checked the questions",
        ),
        (
            "interview_questions_review",
            {"question_change": {"note": "Harder"}, "interview_scores": [4] + [None] * 9},
            "before any answer is scored",
        ),
    ],
)
def test_an_inconsistent_run_is_rejected(stage: str, overrides: dict[str, Any], error: str) -> None:
    with pytest.raises(ValidationError, match=error):
        make.run_until(stage, **overrides)


def test_the_placeholder_candidate_is_always_ranked_last() -> None:
    ranked = make.ranked(placeholder=True)
    with pytest.raises(ValidationError, match="ranked last"):
        make.run_until("ranked_candidates", ranked_candidates=[ranked[-1], *ranked[:-1]])


def test_later_agents_read_the_brief_with_the_follow_up_answer() -> None:
    run = make.run(follow_up={"question": "Who uses it?", "answer": "  Shoppers.  "})
    assert run.follow_up is not None and run.follow_up.answer == "Shoppers."
    assert run.brief_for_agents().endswith("The user answered: Shoppers.")
    assert make.run().brief_for_agents() == "A made-up Brief."


def test_interview_average_and_fit() -> None:
    run = make.run_until("interview_scores", interview_scores=[3, 4] * 5)
    assert run.interview_average() == 3.5 and run.interview_is_fit()
    run = make.run_until("interview_scores", interview_scores=[3] * 10)
    assert run.interview_is_fit() is False


def test_candidates_not_interviewed_leaves_out_earlier_and_current_ones() -> None:
    run = make.run_until(
        "candidate_to_interview",
        earlier_interviews=[make.finished_interview(make.CANDIDATE_IDS[0])],
        candidate_to_interview=make.CANDIDATE_IDS[1],
    )
    assert [entry.candidate.id for entry in run.candidates_not_interviewed()] == [
        make.CANDIDATE_IDS[2]
    ]
